/* ON RED · FASE 3 — SOBREVIVÊNCIA ELÉTRICA
 * Runtime independente: Hexágono Emissor, sucção elétrica,
 * teletransporte aleatório e Boss que recebe dano dos próprios Minions.
 * Não modifica os runtimes das Fases 1 e 2.
 */
(() => {
  "use strict";
  const canvas = document.getElementById("gameCanvas");
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext("2d");
  const keys = new Set();
  const hasTouchInput = typeof navigator !== "undefined" &&
    (navigator.maxTouchPoints > 0 || "ontouchstart" in window);
  const JOYSTICK_SIDE_KEY = "onRedJoystickSide";
  let joystickSide = "left";
  function readJoystickSide() {
    try { joystickSide = localStorage.getItem(JOYSTICK_SIDE_KEY) === "right" ? "right" : "left"; }
    catch (_) { joystickSide = "left"; }
    return joystickSide;
  }
  function getActionButtonX() {
    return joystickSide === "right" ? 28 : state.w - 92;
  }
  function getElectricButtonX() {
    // Alinha o ataque ao centro do teletransporte, mas em uma linha separada.
    return getActionButtonX() + 32;
  }
  function getElectricButtonY() {
    // Mantém um espaço visual entre o botão circular e o quadrado.
    return state.h - 160;
  }
  readJoystickSide();
  const T = {
    playerSpeed: 250, playerRadius: 11, maxHP: 50, maxLives: 8, bossAtSeconds: 105,
    teleportCooldown: 5, teleportMinDistance: 150,
    emitterInterval: 6, emitterWarning: .9, emitterActive: 3.2,
    emitterMinSpeed: .55, emitterMaxSpeed: 1.2, emitterSpeedChangeMin: .9, emitterSpeedChangeMax: 1.8, emitterSurpriseChance: .16, emitterSurpriseMultiplier: 2.15, emitterSurpriseDuration: .72,
    zoneRadius: 54, suctionDamagePerSecond: 5, suctionDamageInterval: 1, suctionPullMinSpeed: 240, suctionPullMaxSpeed: 620, zoneMinInterval: 2.8, zoneMaxInterval: 5.5, zoneRecovery: 1.2, zoneMinLife: 5.5, zoneMaxLife: 8.5,
    safeZoneHalfSize: 122, safeZoneLifeDrainInterval: 1, safeZoneWarning: .45, safeZoneCollapseInterval: .58, safeZoneRespawnDelay: .55,
    minionLimit: 5, minionSpeed: 145, minionDashSpeed: 430, minionWaveDelay: 33, minionClearRespawnDelay: 15,
    minionSeparation: 54, minionSeparationForce: 2.05,
    minionApproachSpeed: 108, minionSurroundDuration: 5.5,
    minionInterceptSpeed: 175, minionWindup: .7, minionChargeSpeed: 470,
    minionChargeCooldown: 3.2,
    mergeHeal: 25, mergeScore: 1000, mergeInterval: 7, mergeLifetime: 13,
    pingPongMinInterval: 16, pingPongMaxInterval: 22, pingPongSpeed: 560, pingPongLifetime: 12,
    bonusPingPongMinInterval: 8, bonusPingPongMaxInterval: 12, bonusPingPongLifetime: 2.4, bonusPingPongMinDistance: 165,
    electricCost: 1, electricDamage: 200, electricHitChance: .65, electricCooldown: 2.5,
    bossHP: 2400, bossRegenDelay: 40, bossRegenPerSecond: 5, bossContactDamage: 40, bossOrbDamage: 10
  };
  const ui = {
    mainMenu: document.getElementById("mainMenu"),
    pauseButton: document.getElementById("pauseButton"),
    pauseScreen: document.getElementById("pauseScreen"),
    resumeButton: document.getElementById("resumeButton"),
    pauseRestartButton: document.getElementById("pauseRestartButton"),
    pauseMenuButton: document.getElementById("pauseMenuButton"),
    gameOverScreen: document.getElementById("gameOverScreen"),
    finalScore: document.getElementById("finalScore"),
    bestScoreGameOver: document.getElementById("bestScoreGameOver"),
    reviveButton: document.getElementById("reviveButton"),
    reviveUnavailable: document.getElementById("reviveUnavailable"),
    retryButton: document.getElementById("retryButton"),
    gameOverMenuButton: document.getElementById("gameOverMenuButton"),
    victoryScreen: document.getElementById("victoryScreen"),
    victoryFinalScore: document.getElementById("victoryFinalScore"),
    victoryBestScore: document.getElementById("victoryBestScore"),
    victoryRetryButton: document.getElementById("victoryRetryButton"),
    victoryMenuButton: document.getElementById("victoryMenuButton")
  };
  // Helpers must exist before the initial state evaluates zoneTimer.
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const rand=(a,b)=>a+Math.random()*(b-a);
  // A pressão sobe suavemente durante a preparação, sem picos bruscos.
  function getPressure(){
    const progress=clamp(state.time/T.bossAtSeconds,0,1);
    return progress*progress*(3-2*progress);
  }
  const getPlayerRadius=()=>T.playerRadius*(state.playerScale||1);
  const state = {
    active:false, paused:false, over:false, victory:false, gameOverShown:false, revivesUsed:0, last:0, time:0,
    w:0,h:0,x:0,y:0,hp:T.maxHP,lives:T.maxLives,score:0,best:0,teleport:0,invuln:0,
    emitter:null,emitterTimer:2,emitterDelay:-1,safeZone:null,safeZoneTimer:.35,zones:[],zoneTimer:rand(1.5,3.2),suction:0,suctionTarget:null,recovery:0,suctionDamageTimer:0,
    merges:[],mergeTimer:3,fullHpMerges:0,mergeMessage:"",mergeMessageTimer:0,
    freeze:0,freezeNext:0,minions:[],minionsSpawned:0,minionRespawnTimer:0,minionWavePending:false,minionWaveReady:false,boss:null,spawnTimer:0,
    pingPong:null,pingPongTimer:rand(T.pingPongMinInterval,T.pingPongMaxInterval),
    bonusPingPongTimer:rand(T.bonusPingPongMinInterval,T.bonusPingPongMaxInterval),
    electricCooldown:0,lightningEffects:[],damageLock:0,
    playerScale:1,effectMessage:"",effectMessageTimer:0,
    driftTimer:0,driftCooldown:0,driftUsed:false,moveDirX:0,moveDirY:0,playerVx:0,playerVy:0,
    bossExplosion:0,joystick:null,joyPointer:null
  };
  function showScreen(element){
    if(!element)return;
    element.classList.add("active");
    element.setAttribute("aria-hidden","false");
  }
  function hideScreen(element){
    if(!element)return;
    element.classList.remove("active");
    element.setAttribute("aria-hidden","true");
  }
  function hideAllScreens(){
    hideScreen(ui.pauseScreen);
    hideScreen(ui.gameOverScreen);
    hideScreen(ui.victoryScreen);
  }
  function updateReviveOffer(){
    const available=state.revivesUsed<1;
    if(ui.reviveButton){
      ui.reviveButton.hidden=!available;
      ui.reviveButton.innerHTML='REVIVER <span>↻</span>';
    }
    if(ui.reviveUnavailable){
      ui.reviveUnavailable.hidden=available;
      ui.reviveUnavailable.textContent="CONTINUAÇÃO UTILIZADA · FIM DE JOGO";
    }
  }
  function triggerGameOver(){
    if(state.gameOverShown)return;
    state.gameOverShown=true;
    updateReviveOffer();
    saveBest();
    if(window.ONREDPlaygama&&typeof window.ONREDPlaygama.saveLastRun==="function"){window.ONREDPlaygama.saveLastRun({score:Math.floor(state.score),best:Math.floor(state.best),mode:window.ONREDGameMode?.mode||"original",phase:3});}
    if(window.ONREDModeManager)window.ONREDModeManager.saveRunScore(state.score);
    if(window.ONREDSetGameOverTaunt)window.ONREDSetGameOverTaunt();
    if(ui.pauseButton)ui.pauseButton.style.display="none";
    hideScreen(ui.pauseScreen);
    if(ui.finalScore)ui.finalScore.textContent=String(window.ONREDModeManager?window.ONREDModeManager.getDisplayScore(state.score):Math.floor(state.score)).padStart(6,"0");
    if(ui.bestScoreGameOver){
      const best=window.ONREDGameMode?.mode==="original"&&window.ONREDModeManager?.getClassicBest
        ?window.ONREDModeManager.getClassicBest():state.best;
      ui.bestScoreGameOver.textContent=String(best).padStart(6,"0");
    }
    showScreen(ui.gameOverScreen);
    if(window.ONREDAudio){
      window.ONREDAudio.stopMusic();
      window.ONREDAudio.play("gameOver");
    }
    if(window.ONREDPlaygama&&typeof window.ONREDPlaygama.showInterstitialAtNaturalBreak==="function"){
      window.ONREDPlaygama.showInterstitialAtNaturalBreak();
    }
  }
  function reviveGame(){
    if(!state.active||!state.over||state.revivesUsed>=1)return false;
    state.revivesUsed+=1;
    state.over=false;
    state.gameOverShown=false;
    state.paused=false;
    state.lives=1;
    state.hp=Math.min(50,T.maxHP);
    state.invuln=2;
    state.x=state.w/2;
    state.y=state.h/2;
    state.teleport=0;
    state.damageLock=0;
    // A morte pode ocorrer dentro de uma zona de sucção/congelamento.
    // Esses estados sobreviviam ao revive e continuavam anulando o controle.
    state.suction=0;
    state.suctionTarget=null;
    state.suctionDamageTimer=0;
    state.recovery=0;
    state.freeze=0;
    state.playerVx=0;
    state.playerVy=0;
    state.moveDirX=0;
    state.moveDirY=0;
    if(window.ONREDModeManager?.clearHeldInput)window.ONREDModeManager.clearHeldInput();
    state.joystick=null;
    state.joyPointer=null;
    keys.clear();
    state.last=0;
    updateReviveOffer();
    hideScreen(ui.gameOverScreen);
    if(ui.pauseButton)ui.pauseButton.style.display="flex";
    if(window.ONREDAudio){
      window.ONREDAudio.play("revive");
      window.ONREDAudio.playMusic(state.boss?"boss":"gameplay");
    }
    requestAnimationFrame(frame);
    return true;
  }
  function pauseGame(){
    if(!state.active||state.paused||state.over||state.victory)return false;
    state.paused=true;
    keys.clear();
    state.joystick=null;
    state.joyPointer=null;
    state.last=0;
    if(ui.pauseButton)ui.pauseButton.style.display="none";
    showScreen(ui.pauseScreen);
    if(window.ONREDAudio){
      window.ONREDAudio.pauseMusic();
      window.ONREDAudio.pauseEffects();
    }
    return true;
  }
  function resumeGame(){
    if(!state.active||!state.paused)return false;
    state.paused=false;
    keys.clear();
    state.joystick=null;
    state.joyPointer=null;
    state.last=0;
    hideScreen(ui.pauseScreen);
    if(ui.pauseButton)ui.pauseButton.style.display="flex";
    if(window.ONREDAudio){
      window.ONREDAudio.resumeMusic();
      window.ONREDAudio.resumeEffects();
    }
    requestAnimationFrame(frame);
    return true;
  }
  function exit(){
    state.active=false;
    state.paused=false;
    keys.clear();
    state.joystick=null;
    state.joyPointer=null;
    hideAllScreens();
    if(ui.pauseButton)ui.pauseButton.style.display="none";
    if(window.ONREDAudio)window.ONREDAudio.stopMusic();
    if(ui.mainMenu)ui.mainMenu.classList.remove("hidden");
  }
  function resize(){
    // A Fase 3 usa a mesma escala global das Fases 1 e 2.
    // O mundo lógico diminui proporcionalmente enquanto o Canvas ocupa
    // toda a viewport física, mantendo desenho, colisões e controles alinhados.
    if(window.ONREDWorld&&typeof window.ONREDWorld.resize==="function"){
      window.ONREDWorld.resize();
    }
    const dpr=Math.max(1,Number(devicePixelRatio)||1);
    const scale=window.ONREDWorld&&typeof window.ONREDWorld.getScale==="function"
      ?window.ONREDWorld.getScale():1;
    const viewportWidth=Math.max(1,innerWidth);
    const viewportHeight=Math.max(1,innerHeight);
    state.w=viewportWidth/scale;
    state.h=viewportHeight/scale;
    canvas.style.position="fixed"; canvas.style.inset="0";
    canvas.style.width=viewportWidth+"px";
    canvas.style.height=viewportHeight+"px";
    canvas.style.zIndex="0"; canvas.style.display="block";
    canvas.width=Math.round(viewportWidth*dpr);
    canvas.height=Math.round(viewportHeight*dpr);
    ctx.setTransform(dpr*scale,0,0,dpr*scale,0,0);
    state.x=clamp(state.x||state.w/2,18,state.w-18);
    state.y=clamp(state.y||state.h/2,18,state.h-18);
  }
  function safePoint(){
    for(let i=0;i<60;i++){
      const x=rand(35,state.w-35),y=rand(45,state.h-45);
      const inZone=state.zones.some(z=>Math.hypot(x-z.x,y-z.y)<z.r+35);
      const onLaser=state.emitter?.phase==="active" && laserHit(x,y,state.emitter.angle,16);
      const nearBoss=state.boss && Math.hypot(x-state.boss.x,y-state.boss.y)<state.boss.r+80;
      const nearMinion=state.minions.some(m=>Math.hypot(x-m.x,y-m.y)<m.r+32);
      if(!inZone&&!onLaser&&!nearBoss&&!nearMinion&&Math.hypot(x-state.x,y-state.y)>T.teleportMinDistance) return {x,y};
    }
    return {x:state.w/2,y:state.h/2};
  }
  function teleport(){
    if(state.teleport>0||state.over||state.victory)return;
    let p=null;
    const safe=state.safeZone;
    if(safe?.teleportAssist){
      const offsets=[
        [-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]
      ];
      const available=offsets.filter((_,index)=>!safe.brokenQuadrants.includes(index));
      const offset=available[Math.floor(Math.random()*available.length)]||[.5,.5];
      p={
        x:clamp(safe.x+offset[0]*safe.half,getPlayerRadius()+8,state.w-getPlayerRadius()-8),
        y:clamp(safe.y+offset[1]*safe.half,getPlayerRadius()+8,state.h-getPlayerRadius()-8)
      };
      safe.teleportAssist=false;
    }else{
      p=safePoint();
    }
    state.x=p.x;state.y=p.y;
    state.teleport=T.teleportCooldown;state.invuln=.35;
    state.freeze=0;state.suction=0;state.suctionTarget=null;state.recovery=0;
    burst(state.x,state.y,"#FFFFFF");
  }
  function burst(x,y,color){
    for(let i=0;i<12;i++){const a=i*Math.PI/6;state.particles.push({x,y,vx:Math.cos(a)*90,vy:Math.sin(a)*90,t:.35,color});}
  }
  state.particles=[];
  function laserHit(x,y,angle,width){
    for(let i=0;i<6;i++){
      const a=angle+i*Math.PI/3;
      const dx=Math.cos(a),dy=Math.sin(a);
      const distance=Math.abs((x-state.emitter.x)*dy-(y-state.emitter.y)*dx);
      const along=(x-state.emitter.x)*dx+(y-state.emitter.y)*dy;
      if(distance<width && Math.abs(along)<Math.max(state.w,state.h)*.8)return true;
    }
    return false;
  }
  function spawnZone(){
    if(state.zones.length>=3)return false;
    for(let attempt=0;attempt<35;attempt++){
      const p={x:rand(70,state.w-70),y:rand(90,state.h-70),r:T.zoneRadius,pulse:rand(0,6),rotation:rand(0,Math.PI*2),spin:Math.random()<.5?-1:1,life:rand(T.zoneMinLife,T.zoneMaxLife),maxLife:0};p.maxLife=p.life;
      const farFromPlayer=Math.hypot(p.x-state.x,p.y-state.y)>145;
      const farFromOtherZones=state.zones.every(z=>Math.hypot(p.x-z.x,p.y-z.y)>T.zoneRadius*2.15);
      const clearOfLaser=!state.emitter||state.emitter.phase!=="active"||!laserHit(p.x,p.y,state.emitter.angle,T.zoneRadius*.55);
      if(farFromPlayer&&farFromOtherZones&&clearOfLaser){state.zones.push(p);return true;}
    }
    return false;
  }
  function spawnSafeZone(){
    const half=Math.max(48,Math.min(T.safeZoneHalfSize,(Math.min(state.w,state.h)-36)/2));
    const margin=half+18;
    const minX=Math.min(margin,state.w/2),maxX=Math.max(state.w-margin,state.w/2);
    const minY=Math.min(margin+18,state.h/2),maxY=Math.max(state.h-margin,state.h/2);
    const step=24;
    const desktopLayout=window.innerWidth>=900&&
      (!window.matchMedia||window.matchMedia("(pointer: fine)").matches);
    let selected=null,fallback=null;
    const validCandidates=[];
    for(let y=minY;y<=maxY;y+=step)for(let x=minX;x<=maxX;x+=step){
      const distance=Math.hypot(x-state.x,y-state.y);
      const clearOfOtherZones=state.zones.every(z=>Math.hypot(x-z.x,y-z.y)>z.r+half+18);
      const candidate={x,y,distance};
      if(!fallback||distance>fallback.distance)fallback=candidate;
      if(clearOfOtherZones)validCandidates.push(candidate);
    }
    let teleportAssist=false;
    if(desktopLayout){
      const nearLimit=Math.min(state.w,state.h)*.42;
      const farLimit=Math.min(state.w,state.h)*.52;
      const nearCandidates=validCandidates.filter(p=>p.distance<=nearLimit);
      const farCandidates=validCandidates.filter(p=>p.distance>farLimit);
      teleportAssist=farCandidates.length>0&&Math.random()<.30;
      const pool=teleportAssist?farCandidates:nearCandidates;
      const fallbackPool=validCandidates.length?validCandidates:[fallback].filter(Boolean);
      const chosenPool=pool.length?pool:fallbackPool;
      selected=chosenPool[Math.floor(Math.random()*chosenPool.length)]||fallback;
    }else{
      selected=validCandidates.reduce((best,p)=>!best||p.distance>best.distance?p:best,null)||fallback;
    }
    if(!selected)selected={x:state.w/2,y:state.h/2};
    const quadrantOrder=[0,1,2,3];
    for(let i=3;i>0;i--){const j=Math.floor(Math.random()*(i+1));[quadrantOrder[i],quadrantOrder[j]]=[quadrantOrder[j],quadrantOrder[i]];}
    state.safeZone={x:selected.x,y:selected.y,half,pulse:rand(0,6.28),warning:T.safeZoneWarning,
      lifeDrainTimer:0,active:false,brokenQuadrants:[],quadrantOrder,collapseTimer:T.safeZoneCollapseInterval,
      teleportAssist};
    return true;
  }
  function isSafeZoneProtected(z,x,y){
    const half=z.half,px=x-z.x,py=y-z.y,r=getPlayerRadius();
    if(Math.abs(px)>half-r||Math.abs(py)>half-r||Math.abs(px)<r||Math.abs(py)<r)return false;
    const quadrant=py<0?(px<0?0:1):(px>=0?2:3);
    return !z.brokenQuadrants.includes(quadrant);
  }
  function spawnEmitter(){
    if(state.boss||state.emitter)return false;
    const pressure=getPressure(),speedScale=1+pressure*.35;
    state.emitter={x:state.w/2,y:state.h/2,angle:rand(0,6),spin:Math.random()<.5?-1:1,
      speed:rand(.65,.95)*speedScale,targetSpeed:rand(.65,.95)*speedScale,
      speedTimer:rand(1.5-pressure*.5,2.2-pressure*.5),surpriseTimer:rand(3.5,6),
      surpriseActive:0,surpriseSpeed:0,phase:"warning",timer:.42-pressure*.08};
    state.emitterTimer=6-pressure*1.2;
    return true;
  }
  function createMinion(x,y,index=state.minionsSpawned){
    const type=index%3===0?"chaser":index%3===1?"interceptor":"charger";
    return {x,y,vx:0,vy:0,r:12,type,dash:rand(1.4,3),hitLock:0,stun:0,
      windup:0,chargeCooldown:rand(1.8,T.minionChargeCooldown),attackDelay:rand(.25,1.45),electrified:false,driftPassLock:0};
  }
  function spawnMinion(){
    if(!state.boss||state.minions.length>=T.minionLimit)return;
    const a=rand(0,Math.PI*2),d=state.boss.r+30;
    state.minions.push(createMinion(state.boss.x+Math.cos(a)*d,state.boss.y+Math.sin(a)*d,state.minionsSpawned));
  }
  function setRandomEffectMessage(message){state.effectMessage=message;state.effectMessageTimer=2;}
  function spawnDuplicateMinions(x,y){
    for(let i=0;i<2;i++){
      const angle=(Math.PI*2*i/2)+Math.PI/4,distance=25;
      const sx=clamp(x+Math.cos(angle)*distance,14,state.w-14);
      const sy=clamp(y+Math.sin(angle)*distance,14,state.h-14);
      state.minions.push(createMinion(sx,sy,state.minionsSpawned+i));
    }
    state.minionsSpawned+=2;
  }
  function applyRandomSquareEffect(targetIndex){
    const target=state.minions[targetIndex];if(!target)return;
    const x=target.x,y=target.y,effect=Math.floor(Math.random()*5);
    if(effect===0){
      state.minions.splice(targetIndex,1);
      const previous=state.playerScale||1;state.playerScale=Math.min(2,previous+0.25);
      const increase=Math.round((state.playerScale/previous-1)*100);
      setRandomEffectMessage(state.playerScale>=2&&previous>=2?"AUMENTO · TAMANHO MÁXIMO":"AUMENTO · JOGADOR +"+increase+"%");
      burst(x,y,"#FFFFFF");return;
    }
    if(effect===1){
      state.minions.splice(targetIndex,1);spawnDuplicateMinions(x,y);
      setRandomEffectMessage("DUPLICAÇÃO · +2 QUADRADOS");burst(x,y,"#58BFFF");return;
    }
    if(effect===2){
      // A descarga se propaga por toda a formação: qualquer Minion eletrificado
      // passa a causar o dobro de perda de vidas no contato.
      for(const minion of state.minions){minion.electrified=true;minion.hitLock=0;}
      setRandomEffectMessage("ELETRIFICAÇÃO GLOBAL · TODOS OS QUADRADOS: 2 VIDAS");
      burst(x,y,"#A8F3FF");return;
    }
    if(effect===3){
      state.minions.splice(targetIndex,1);
      setRandomEffectMessage("ELIMINAÇÃO");burst(x,y,"#58BFFF");return;
    }
    const additional=state.minions.map((minion,index)=>({minion,index}))
      .filter(item=>item.index!==targetIndex)
      .sort((a,b)=>Math.hypot(a.minion.x-x,a.minion.y-y)-Math.hypot(b.minion.x-x,b.minion.y-y))
      .slice(0,2);
    const indices=[targetIndex,...additional.map(item=>item.index)].sort((a,b)=>b-a);
    for(const index of indices){const removed=state.minions.splice(index,1)[0];if(removed)burst(removed.x,removed.y,"#FFFFFF");}
    setRandomEffectMessage("ULTRA KILL · ATÉ 3 QUADRADOS ELIMINADOS");
  }
  // Pontos de ajuda nunca podem nascer sobre inimigos ou outros objetos.
  function findClearPickupPoint(radius,minPlayerDistance,marginX=42,marginY=80){
    const minX=Math.min(marginX,state.w/2),maxX=Math.max(state.w-marginX,state.w/2);
    const minY=Math.min(marginY,state.h/2),maxY=Math.max(state.h-marginY,state.h/2);
    for(let attempt=0;attempt<100;attempt++){
      const x=rand(minX,maxX),y=rand(minY,maxY);
      if(Math.hypot(x-state.x,y-state.y)<minPlayerDistance)continue;
      if(state.boss&&Math.hypot(x-state.boss.x,y-state.boss.y)<state.boss.r+radius+20)continue;
      if(state.minions.some(m=>Math.hypot(x-m.x,y-m.y)<m.r+radius+18))continue;
      if(state.merges.some(o=>Math.hypot(x-o.x,y-o.y)<o.r+radius+14))continue;
      if(state.zones.some(z=>Math.hypot(x-z.x,y-z.y)<z.r+radius+10))continue;
      return {x,y};
    }
    return null;
  }
  function spawnMerge(){
    const radius=9,p=findClearPickupPoint(radius,90,42,90);
    if(!p)return false;
    state.merges.push({x:p.x,y:p.y,r:radius,life:T.mergeLifetime,pulse:rand(0,6.28)});
    if(state.merges.length>3)state.merges.shift();
    return true;
  }
  function spawnPingPong(isBonus=false){
    if(!state.boss||state.pingPong||state.minions.length===0)return false;
    const radius=10,minDistance=isBonus?T.bonusPingPongMinDistance:100;
    const p=findClearPickupPoint(radius,minDistance,35,80);
    if(!p)return false;
    state.pingPong={x:p.x,y:p.y,vx:0,vy:0,r:radius,life:isBonus?T.bonusPingPongLifetime:T.pingPongLifetime,launched:false,bonus:isBonus};
    return true;
  }
  function electricStrike(){
    // Preserve the final life: the electric strike is unavailable at 1 life.
    if(!state.active||state.paused||state.over||state.victory||!state.boss||state.electricCooldown>0||state.lives<=1)return false;
    state.lives-=T.electricCost;state.electricCooldown=T.electricCooldown;
    const b=state.boss,hit=Math.random()<T.electricHitChance;
    const endX=hit?b.x:state.x+(b.x-state.x)*rand(.45,.8),endY=hit?b.y:state.y+(b.y-state.y)*rand(.45,.8);
    const points=[],dx=endX-state.x,dy=endY-state.y,length=Math.hypot(dx,dy)||1,nx=-dy/length,ny=dx/length;
    for(let i=0;i<=8;i++){const t=i/8,off=(i===0||i===8)?0:rand(-18,18);points.push({x:state.x+dx*t+nx*off,y:state.y+dy*t+ny*off});}
    state.lightningEffects.push({points,life:.38,maxLife:.38,hit});
    if(hit){b.hp=Math.max(0,b.hp-T.electricDamage);b.idleTimer=0;burst(b.x,b.y,"#8CEBFF");if(window.ONREDAudio)window.ONREDAudio.play("damage");}
    else burst(endX,endY,"#58BFFF");
    if(b.hp<=0){state.victory=true;state.bossExplosion=.8;if(window.ONREDAudio)window.ONREDAudio.play("victory");finishVictory();}
    else if(state.lives<=0){state.hp=0;state.over=true;triggerGameOver();}
    return hit;
  }
  function updateMerges(dt){
    state.mergeTimer-=dt;
    if(state.mergeTimer<=0){state.mergeTimer=spawnMerge()?T.mergeInterval:1.5;}
    for(const orb of state.merges){
      orb.life-=dt;orb.pulse+=dt*3.2;
      if(Math.hypot(state.x-orb.x,state.y-orb.y)<orb.r+getPlayerRadius()){
        // O Merge concede exatamente a mesma recompensa durante toda a Fase 3,
        // inclusive antes da Boss Fight: uma vida extra por coleta.
        if(state.lives<T.maxLives){
          state.lives++;
          state.mergeMessage="MERGE · +1 VIDA";
          burst(state.x,state.y,"#FF5264");
        }else{
          state.mergeMessage="VIDAS NO MÁXIMO";
        }
        state.mergeMessageTimer=1.2;orb.life=0;
      }
    }
    state.merges=state.merges.filter(orb=>orb.life>0);
  }
  function updatePingPong(dt){
    if(!state.boss)return;
    state.pingPongTimer-=dt;
    state.bonusPingPongTimer-=dt;
    if(!state.pingPong){
      // O bônus tem um relógio independente: não altera nem reinicia o ciclo normal.
      if(state.bonusPingPongTimer<=0){
        if(spawnPingPong(true))state.bonusPingPongTimer=rand(T.bonusPingPongMinInterval,T.bonusPingPongMaxInterval);
        else state.bonusPingPongTimer=1.5;
      }else if(state.pingPongTimer<=0){
        if(!spawnPingPong(false))state.pingPongTimer=2;
        else state.pingPongTimer=rand(T.pingPongMinInterval,T.pingPongMaxInterval);
      }
    }
    const ball=state.pingPong;if(!ball)return;
    ball.life-=dt;
    if(!ball.launched){
      if(Math.hypot(state.x-ball.x,state.y-ball.y)<getPlayerRadius()+ball.r){
        const target=state.minions.reduce((best,m)=>!best||Math.hypot(m.x-state.x,m.y-state.y)<Math.hypot(best.x-state.x,best.y-state.y)?m:best,null);
        if(target){const dx=target.x-state.x,dy=target.y-state.y,d=Math.hypot(dx,dy)||1;ball.vx=dx/d*T.pingPongSpeed;ball.vy=dy/d*T.pingPongSpeed;ball.launched=true;ball.life=4;burst(ball.x,ball.y,"#FFFFFF");}
      }
    }else{
      ball.x+=ball.vx*dt;ball.y+=ball.vy*dt;
      const hit=state.minions.findIndex(m=>Math.hypot(m.x-ball.x,m.y-ball.y)<m.r+ball.r);
      if(hit>=0){
        applyRandomSquareEffect(hit);
        // O impacto da bolinha libera uma onda não letal que paralisa os Minions restantes.
        for(const minion of state.minions){minion.stun=Math.max(minion.stun||0,2);minion.vx=0;minion.vy=0;}
        setRandomEffectMessage("ONDA DE CHOQUE · 2s DE RESPIRO");
        burst(ball.x,ball.y,"#B8F4FF");
        ball.life=0;
      }
    }
    if(ball.life<=0||ball.x<-20||ball.x>state.w+20||ball.y<-20||ball.y>state.h+20)state.pingPong=null;
  }
  function startBoss(){
    state.emitter=null;state.safeZone=null;state.zones=[];
    state.boss={x:state.w/2,y:state.h/2,r:Math.min(66,Math.min(state.w,state.h)*.16),
      hp:T.bossHP,max:T.bossHP,angle:0,orbit:0,idleTimer:0};
    state.minions=[];state.minionsSpawned=0;state.minionRespawnTimer=0;state.minionWavePending=true;state.minionWaveReady=false;state.spawnTimer=.6;state.minionSurroundTimer=0;
    state.pingPong=null;state.pingPongTimer=rand(T.pingPongMinInterval,T.pingPongMaxInterval);
    state.bonusPingPongTimer=rand(T.bonusPingPongMinInterval,T.bonusPingPongMaxInterval);
    if(window.ONREDAudio)window.ONREDAudio.playMusic("boss");
  }
  function saveBest(){
    if(window.ONREDGameMode?.mode!=="training")return;
    const score=Math.floor(state.score);
    if(score>state.best){state.best=score;try{localStorage.setItem("onRedTrainingPhase3Best",String(score));}catch(_){}if(window.ONREDPlaygama&&typeof window.ONREDPlaygama.saveProgress==="function"){window.ONREDPlaygama.saveProgress("onRedTrainingPhase3Best",String(score));}}
  }
  function finishVictory(){
    saveBest();
    if(window.ONREDGameMode?.mode==="original"&&window.ONREDModeManager?.handlePhaseVictory){
      if(window.ONREDModeManager.handlePhaseVictory(3,state.score))return;
    }
    // Treino: a Fase 2 já mostra a tela de vitória compartilhada; a Fase 3
    // não mostrava nada e travava no celular (só Enter saía). Espelha o
    // padrão da Fase 2: placar + botões na tela compartilhada.
    if(ui.pauseButton)ui.pauseButton.style.display="none";
    if(ui.victoryFinalScore)ui.victoryFinalScore.textContent=String(window.ONREDModeManager?window.ONREDModeManager.getDisplayScore(state.score):Math.floor(state.score)).padStart(6,"0");
    if(ui.victoryBestScore)ui.victoryBestScore.textContent=String(state.best).padStart(6,"0");
    const label=ui.victoryScreen?.querySelector(".game-over-label");
    const title=ui.victoryScreen?.querySelector(".victory-title");
    const copy=ui.victoryScreen?.querySelector(".victory-copy strong");
    if(label)label.textContent="FASE 3 CONCLUÍDA";
    if(title)title.textContent="VOCÊ DERROTOU O BOSS HEXAGONAL.";
    if(copy)copy.textContent="MODO TREINO · FASE 3 CONCLUÍDA";
    showScreen(ui.victoryScreen);
    // O som de vitória já tocou na morte do boss; só para a música do boss.
    if(window.ONREDAudio)window.ONREDAudio.stopMusic();
  }
  function damage(amount){
    if(state.invuln>0||state.over||state.victory)return;
    state.hp=Math.max(0,state.hp-amount);
    state.invuln=.65;
    if(window.ONREDAudio)window.ONREDAudio.play("damage");
    if(state.hp<=0){
      state.lives=Math.max(0,state.lives-1);
      if(state.lives>0){
        state.hp=T.maxHP;
        state.invuln=1.8;
        burst(state.x,state.y,"#FF3040");
      }else{
        state.hp=0;
        state.over=true;
        triggerGameOver();
      }
    }
  }
  function bossMinionHit(livesLost=1){
    if(state.invuln>0||state.over||state.victory)return false;
    state.lives=Math.max(0,state.lives-livesLost);state.invuln=.65;
    if(window.ONREDAudio)window.ONREDAudio.play("damage");
    if(state.lives<=0){state.hp=0;state.over=true;triggerGameOver();}
    else burst(state.x,state.y,"#FF3040");
    return true;
  }
  function distanceToSegmentFromOrigin(ax,ay,bx,by){
    const dx=bx-ax,dy=by-ay,lengthSq=dx*dx+dy*dy;
    if(lengthSq<=.0001)return Math.hypot(ax,ay);
    const t=clamp(-(ax*dx+ay*dy)/lengthSq,0,1);
    return Math.hypot(ax+dx*t,ay+dy*t);
  }
  function update(dt){
    if(state.paused||state.over||state.victory)return;
    if(window.ONREDModeManager?.getHeldKeys){
      keys.clear();
      window.ONREDModeManager.getHeldKeys().forEach(code=>keys.add(code));
    }
    const carriedTouch=window.ONREDModeManager?.getTouchVector?window.ONREDModeManager.getTouchVector():null;
    if(!state.joystick&&carriedTouch)state.joystick={x:carriedTouch.x,y:carriedTouch.y,carried:true};
    else if(state.joystick?.carried&&!carriedTouch)state.joystick=null;
    state.time+=dt;state.score+=dt*100;if(window.ONREDModeManager?.updateLiveRunScore)window.ONREDModeManager.updateLiveRunScore(state.score);
    state.teleport=Math.max(0,state.teleport-dt);
    state.invuln=Math.max(0,state.invuln-dt);
    state.damageLock=Math.max(0,state.damageLock-dt);
    state.electricCooldown=Math.max(0,state.electricCooldown-dt);
    state.effectMessageTimer=Math.max(0,state.effectMessageTimer-dt);
    state.mergeMessageTimer=Math.max(0,state.mergeMessageTimer-dt);
    for(const fx of state.lightningEffects)fx.life-=dt;
    state.lightningEffects=state.lightningEffects.filter(fx=>fx.life>0);
    updateMerges(dt);
    if(!state.boss&&state.time>=T.bossAtSeconds)startBoss();
    let mx=(keys.has("ArrowRight")||keys.has("KeyD")?1:0)-(keys.has("ArrowLeft")||keys.has("KeyA")?1:0);
    let my=(keys.has("ArrowDown")||keys.has("KeyS")?1:0)-(keys.has("ArrowUp")||keys.has("KeyW")?1:0);
    if(state.joystick){mx=state.joystick.x;my=state.joystick.y;}
    const len=Math.hypot(mx,my)||1;
    const inputMagnitude=Math.hypot(mx,my);
    const hasMoveInput=inputMagnitude>.2;
    const previousPlayerX=state.x,previousPlayerY=state.y;
    state.driftTimer=Math.max(0,state.driftTimer-dt);
    state.driftCooldown=Math.max(0,state.driftCooldown-dt);
    // Curva brusca em movimento rápido abre uma janela curta de esquiva.
    if(hasMoveInput&&inputMagnitude>=.72&&state.suction<=0&&state.freeze<=0){
      const dirX=mx/len,dirY=my/len;
      const previousLength=Math.hypot(state.moveDirX,state.moveDirY);
      const actualSpeed=Math.hypot(state.playerVx,state.playerVy);
      if(previousLength>.5&&actualSpeed>=T.playerSpeed*.72&&state.driftCooldown<=0){
        const directionDot=dirX*state.moveDirX+dirY*state.moveDirY;
        if(directionDot<.35){
          state.driftTimer=.22;
          state.driftCooldown=.48;
          state.driftUsed=false;
        }
      }
      state.moveDirX=dirX;state.moveDirY=dirY;
    }
    if(state.suction>0&&state.suctionTarget){
      // Uma vez capturada, a bolinha perde o controle direcional e é arrastada
      // continuamente para o núcleo. O teleporte é a única saída manual.
      const dx=state.suctionTarget.x-state.x,dy=state.suctionTarget.y-state.y;
      const distance=Math.hypot(dx,dy);
      if(distance>1){
        const pullSpeed=clamp(240+distance*2.4,T.suctionPullMinSpeed,T.suctionPullMaxSpeed);
        const step=Math.min(distance,pullSpeed*dt);
        state.x+=dx/distance*step;state.y+=dy/distance*step;
      }
    }else if(state.freeze>0)state.freeze=Math.max(0,state.freeze-dt);
    else{
      state.x+=mx/len*T.playerSpeed*dt;state.y+=my/len*T.playerSpeed*dt;
    }
    state.x=clamp(state.x, getPlayerRadius(),state.w-getPlayerRadius());
    state.y=clamp(state.y, getPlayerRadius()+22,state.h-getPlayerRadius());
    if(dt>0){state.playerVx=(state.x-previousPlayerX)/dt;state.playerVy=(state.y-previousPlayerY)/dt;}
    if(state.emitter){
      const e=state.emitter;e.timer-=dt;
      const pressure=getPressure();
      e.speedTimer-=dt;
      if(e.surpriseTimer===undefined)e.surpriseTimer=rand(3.5,6);
      e.surpriseTimer-=dt;
      if(e.surpriseTimer<=0&&!e.surpriseActive){
        if(Math.random()<(.14+pressure*.1)){
          e.surpriseActive=.55+pressure*.15;
          e.surpriseSpeed=e.speed*(1.85+pressure*.25);
        }else e.surpriseTimer=rand(1.8,3.2);
      }
      if(e.surpriseActive>0){
        e.surpriseActive=Math.max(0,e.surpriseActive-dt);
        e.speed+=(e.surpriseSpeed-e.speed)*Math.min(1,dt*12);
        if(e.surpriseActive===0){e.targetSpeed=rand(T.emitterMinSpeed,T.emitterMaxSpeed);e.surpriseTimer=rand(3.5,7);}
      }else{
        e.speedTimer-=dt;
        if(e.speedTimer<=0){
          const speedScale=1+pressure*.35;
          e.targetSpeed=rand(.65,.95)*speedScale;
          e.speedTimer=rand(1.5-pressure*.5,2.2-pressure*.5);
        }
        e.speed+=(e.targetSpeed-e.speed)*Math.min(1,dt*1.8);
      }
      if(e.phase==="warning"){
        e.angle+=dt*e.speed*.55*e.spin;
        if(e.timer<=0){e.phase="active";e.timer=3.2;}
      }
      else {e.angle+=dt*e.speed*e.spin;if(laserHit(state.x,state.y,e.angle,13))damage(25);if(e.timer<=0)state.emitter=null;}
    }
    // Zona segura e emissor coexistem durante o colapso.
    if(!state.boss){
      if(!state.safeZone&&!state.emitter&&state.emitterDelay<0){
        state.safeZoneTimer-=dt;
        if(state.safeZoneTimer<=0)spawnSafeZone();
      }
      if(state.safeZone){
        const safe=state.safeZone;safe.pulse+=dt*3;
        if(safe.teleportAssist&&isSafeZoneProtected(safe,state.x,state.y))safe.teleportAssist=false;
        if(safe.warning>0){safe.warning=Math.max(0,safe.warning-dt);if(safe.warning===0)safe.active=true;}
        else if(safe.active){
          safe.collapseTimer-=dt;
          while(safe.collapseTimer<=0&&safe.brokenQuadrants.length<4){
            safe.brokenQuadrants.push(safe.quadrantOrder[safe.brokenQuadrants.length]);
            safe.collapseTimer+=T.safeZoneCollapseInterval;
          }
          if(safe.brokenQuadrants.length>=4){state.safeZone=null;state.safeZoneTimer=T.safeZoneRespawnDelay;state.emitterDelay=1.25;}
          else if(!isSafeZoneProtected(safe,state.x,state.y)){
            safe.lifeDrainTimer+=dt;
            while(safe.lifeDrainTimer>=T.safeZoneLifeDrainInterval&&!state.over){
              safe.lifeDrainTimer-=T.safeZoneLifeDrainInterval;state.lives=Math.max(0,state.lives-1);
              if(window.ONREDAudio)window.ONREDAudio.play("damage");
              if(state.lives<=0){state.hp=0;state.over=true;triggerGameOver();}
            }
          }else safe.lifeDrainTimer=0;
        }
      }
      // O emissor só pode começar depois que os quatro quadrantes desaparecerem.
      // A pausa cria distância entre a leitura da zona segura e o início dos lasers.
      if(state.emitterDelay>=0){
        state.emitterDelay-=dt;
        if(state.emitterDelay<=0&&!state.safeZone&&!state.emitter){
          state.emitterDelay=-1;
          spawnEmitter();
        }
      }
    }
    if(!state.boss){
      state.zoneTimer-=dt;
      if(state.zoneTimer<=0){
        spawnZone();
        state.zoneTimer=rand(T.zoneMinInterval,T.zoneMaxInterval);
      }
      let caughtZone=null;
      for(const z of state.zones){
        z.pulse+=dt*3;z.rotation+=dt*1.8*z.spin;z.life-=dt;
        if(!caughtZone&&Math.hypot(state.x-z.x,state.y-z.y)<z.r+getPlayerRadius())caughtZone=z;
      }
      state.zones=state.zones.filter(z=>z.life>0);
      // A captura só existe enquanto a zona que prendeu o jogador continuar ativa.
      // Quando a zona expira, libera movimento e interrompe imediatamente o dano.
      if(state.suctionTarget&&!state.zones.includes(state.suctionTarget)){
        state.suctionTarget=null;
        state.suction=0;
        state.recovery=0;
        state.suctionDamageTimer=0;
      }
      if(caughtZone&&!state.suctionTarget){
        state.suction=1;
        state.suctionTarget=caughtZone;
        state.recovery=0;
        state.freeze=0;
        burst(state.x,state.y,"#58BFFF");
      }
      if(state.suctionTarget){
        // Enquanto a zona existir, apenas o teleporte consegue libertar o jogador.
        state.suction=1;
        if(state.suctionDamageTimer<=0)state.suctionDamageTimer=T.suctionDamageInterval;
        state.suctionDamageTimer-=dt;
        if(state.suctionDamageTimer<=0){
          damage(T.suctionDamagePerSecond);
          state.suctionDamageTimer=T.suctionDamageInterval;
        }
      }else state.suctionDamageTimer=0;
    } else {
      const b=state.boss;b.orbit+=dt*1.3;b.idleTimer+=dt;if(b.idleTimer>=T.bossRegenDelay)b.hp=Math.min(b.max,b.hp+T.bossRegenPerSecond*dt);
      state.minionSurroundTimer=Math.max(0,(state.minionSurroundTimer||0)-dt);
      const minionCombatReady=state.minionSurroundTimer<=0;
      // As quatro cargas orbitais causam dano leve ao contato.
      // A invulnerabilidade compartilhada impede dano repetido a cada frame.
      for(let i=0;i<4;i++){
        const angle=b.orbit+i*Math.PI/2;
        const orbX=b.x+Math.cos(angle)*(b.r+20);
        const orbY=b.y+Math.sin(angle)*(b.r+20);
        if(Math.hypot(state.x-orbX,state.y-orbY)<getPlayerRadius()+11){
          damage(T.bossOrbDamage);
          break;
        }
      }
      const bossDx=state.x-b.x,bossDy=state.y-b.y,bossDistance=Math.hypot(bossDx,bossDy)||1;
      const bossContact=b.r+getPlayerRadius();
      if(bossDistance<bossContact){
        damage(T.bossContactDamage);
        state.x=b.x+bossDx/bossDistance*(bossContact+1);
        state.y=b.y+bossDy/bossDistance*(bossContact+1);
      }
      // Formações se renovam a cada 33s. Se o jogador eliminar todos,
      // recebe a recompensa e a próxima formação chega em 15s.
      if(state.minionWavePending){
        if(state.minions.length<T.minionLimit){
          state.spawnTimer-=dt;
          if(state.spawnTimer<=0){
            spawnMinion();
            state.minionsSpawned++;
            state.spawnTimer=1.8;
          }
        }
        if(state.minions.length>=T.minionLimit){
          state.minionWavePending=false;
          state.minionWaveReady=true;
          state.minionSurroundTimer=T.minionSurroundDuration;
          state.minionRespawnTimer=T.minionWaveDelay;
        }
      }else if(state.minionRespawnTimer>0){
        state.minionRespawnTimer-=dt;
        if(state.minionRespawnTimer<=0){
          state.minionWavePending=true;
          state.minionWaveReady=false;
          state.minionsSpawned=0;
          state.spawnTimer=.6;
        }
      }
      for(let i=0;i<state.minions.length;i++){
        const m=state.minions[i];
        const previousMinionX=m.x,previousMinionY=m.y;
        m.hitLock=Math.max(0,m.hitLock-dt);
        m.driftPassLock=Math.max(0,(m.driftPassLock||0)-dt);
        m.stun=Math.max(0,(m.stun||0)-dt);
        m.attackDelay=Math.max(0,(m.attackDelay||0)-dt);
        if(m.stun>0){m.vx=0;m.vy=0;continue;}
        m.dash-=dt;
        const dx=state.x-m.x,dy=state.y-m.y,d=Math.hypot(dx,dy)||1;
        let targetX=state.x,targetY=state.y,speed=minionCombatReady?T.minionSpeed:T.minionApproachSpeed;
        if(m.type==="interceptor"&&minionCombatReady){
          const lead=Math.min(.55,d/Math.max(1,T.minionInterceptSpeed));
          targetX+=mx*T.playerSpeed*lead;targetY+=my*T.playerSpeed*lead;
          speed=T.minionInterceptSpeed;
        }else if(m.type==="charger"&&minionCombatReady){
          m.chargeCooldown-=dt;
          if(m.windup>0){
            m.windup-=dt;
            speed=0;
            if(m.windup<=0){m.dash=.38;m.chargeCooldown=T.minionChargeCooldown;}
          }else if(m.dash>0){
            speed=T.minionChargeSpeed;
          }else if(m.chargeCooldown<=0&&d<280){
            m.windup=T.minionWindup;
          }
          if(m.dash>0)m.dash-=dt;
        }else if(m.type==="chaser"&&minionCombatReady){
          if(m.dash<=0&&d<220&&m.attackDelay<=0){m.dash=rand(1.8,3.1);m.attackDelay=rand(.8,1.7);}
          speed=m.dash<=0?T.minionDashSpeed:T.minionSpeed;
        }
        if(!minionCombatReady){speed=T.minionApproachSpeed;m.windup=0;m.dash=Math.max(0,m.dash);}
        else if(m.attackDelay>0&&m.type!=="chaser"){speed=Math.min(speed,T.minionSpeed*.78);if(m.type==="charger")m.windup=0;}
        const tx=targetX-m.x,ty=targetY-m.y,td=Math.hypot(tx,ty)||1;
        // Pursuit plus local separation: they flank instead of occupying the same point.
        let sepX=0,sepY=0;
        for(let j=0;j<state.minions.length;j++){
          if(i===j)continue;
          const other=state.minions[j],sx=m.x-other.x,sy=m.y-other.y,sd=Math.hypot(sx,sy)||.001;
          const minGap=m.r+other.r+T.minionSeparation;
          if(sd<minGap){const weight=(minGap-sd)/minGap;sepX+=(sx/sd)*weight;sepY+=(sy/sd)*weight;}
        }
        let steerX=tx/td+sepX*T.minionSeparationForce;
        let steerY=ty/td+sepY*T.minionSeparationForce;
        if(m.type==="charger"&&m.windup>0){steerX=0;steerY=0;}
        const steerLength=Math.hypot(steerX,steerY)||1;
        m.vx=steerX/steerLength*speed;m.vy=steerY/steerLength*speed;
        m.x+=m.vx*dt;m.y+=m.vy*dt;
        m.x=clamp(m.x,12,state.w-12);m.y=clamp(m.y,12,state.h-12);
        const relativeStartX=previousPlayerX-previousMinionX;
        const relativeStartY=previousPlayerY-previousMinionY;
        const relativeEndX=state.x-m.x,relativeEndY=state.y-m.y;
        const sweptDistance=distanceToSegmentFromOrigin(relativeStartX,relativeStartY,relativeEndX,relativeEndY);
        if(sweptDistance<getPlayerRadius()+m.r){
          if(state.driftTimer>0&&!state.driftUsed){
            // Uma curva bem executada atravessa a rota de um quadrado sem dano.
            state.driftUsed=true;
            m.driftPassLock=.3;
            burst(state.x,state.y,"#B8F4FF");
          }else if(m.driftPassLock<=0){
            if(m.electrified){
              if(bossMinionHit(2)){const hitIndex=state.minions.indexOf(m);if(hitIndex>=0)state.minions.splice(hitIndex,1);}
            }else bossMinionHit(1);
          }
        }
        // Minions perseguem o jogador, mas nunca causam dano ao Boss.
        if(m.hitLock<=0&&Math.hypot(m.x-b.x,m.y-b.y)<b.r+m.r)m.hitLock=.45;
      }
      // Hard separation pass prevents residual overlap after fast dashes or close spawns.
      for(let pass=0;pass<3;pass++){
        for(let i=0;i<state.minions.length;i++)for(let j=i+1;j<state.minions.length;j++){
          const a=state.minions[i],other=state.minions[j],dx=a.x-other.x,dy=a.y-other.y;
          const distance=Math.hypot(dx,dy)||.001,gap=a.r+other.r+T.minionSeparation;
          if(distance<gap){
            const nx=distance>.01?dx/distance:(i%2===0?1:-1),ny=distance>.01?dy/distance:0;
            const push=(gap-distance)/2;
            a.x=clamp(a.x+nx*push,12,state.w-12);a.y=clamp(a.y+ny*push,12,state.h-12);
            other.x=clamp(other.x-nx*push,12,state.w-12);other.y=clamp(other.y-ny*push,12,state.h-12);
          }
        }
      }
      updatePingPong(dt);
      if(state.minionWaveReady&&state.minions.length===0){
        state.minionWaveReady=false;
        state.minionWavePending=false;
        state.minionRespawnTimer=T.minionClearRespawnDelay;
        state.hp=T.maxHP;
        state.lives=T.maxLives;
        state.mergeMessage="FORMAÇÃO ELIMINADA · HP E VIDAS RESTAURADOS";
        state.mergeMessageTimer=2.4;
        burst(state.x,state.y,"#8CEBFF");
      }
      if(b.hp<=0){state.victory=true;state.bossExplosion=.8;if(window.ONREDAudio)window.ONREDAudio.play("victory");finishVictory();}
    }
    for(const p of state.particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.t-=dt;}
    state.particles=state.particles.filter(p=>p.t>0);

    // Mantém o recorde individual atualizado em tempo real durante o Treino.
    saveBest();
  }
  function polygon(x,y,r,sides,rotation,fill,stroke){
    ctx.beginPath();for(let i=0;i<sides;i++){const a=rotation+i*Math.PI*2/sides;const px=x+Math.cos(a)*r,py=y+Math.sin(a)*r;if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);}ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=3;ctx.stroke();}
  }
  function drawSuctionZone(z){
    const pulse=Math.sin(z.pulse),fade=clamp(Math.min(z.life/0.65,(z.maxLife-z.life)/0.45+1),0,1);
    const t=z.pulse;
    ctx.save();
    ctx.translate(z.x,z.y);
    ctx.globalAlpha=fade;

    // Abertura dimensional: órbitas profundas e estruturas suspensas,
    // inspiradas na atmosfera cósmica do PS2, sem reproduzir sua marca.
    const atmosphere=ctx.createRadialGradient(0,0,5,0,0,z.r+24);
    atmosphere.addColorStop(0,"rgba(2,8,22,.96)");
    atmosphere.addColorStop(.38,"rgba(5,28,62,.76)");
    atmosphere.addColorStop(.72,"rgba(15,93,158,.28)");
    atmosphere.addColorStop(1,"rgba(22,139,255,0)");
    ctx.fillStyle=atmosphere;
    ctx.beginPath();ctx.arc(0,0,z.r+24,0,Math.PI*2);ctx.fill();

    // Anéis elípticos em planos diferentes para dar profundidade.
    ctx.save();
    ctx.rotate(z.rotation*.45);
    for(let ring=0;ring<3;ring++){
      const rx=z.r*(.48+ring*.19),ry=rx*(.42+ring*.12);
      ctx.beginPath();
      ctx.ellipse(0,0,rx,ry,(ring-1)*.42,0,Math.PI*2);
      ctx.strokeStyle=ring===1?"rgba(178,232,255,.7)":"rgba(55,158,235,"+(.34+ring*.08)+")";
      ctx.lineWidth=ring===1?1.5:1;
      ctx.shadowColor="#168BFF";ctx.shadowBlur=ring===1?12:6;
      ctx.stroke();
    }
    ctx.restore();

    // Fios espirais convergem para o vazio central.
    ctx.save();
    ctx.rotate(-z.rotation*.7);
    for(let arm=0;arm<4;arm++){
      ctx.beginPath();
      for(let i=0;i<=42;i++){
        const p=i/42,a=arm*Math.PI/2+p*Math.PI*2.25+t*.35;
        const radius=z.r*(.88-p*.72);
        const x=Math.cos(a)*radius,y=Math.sin(a)*radius*.72;
        if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
      }
      ctx.strokeStyle=arm%2===0?"rgba(115,207,255,.72)":"rgba(35,125,220,.52)";
      ctx.lineWidth=1.5;ctx.shadowColor="#168BFF";ctx.shadowBlur=9;ctx.stroke();
    }
    ctx.restore();

    // Monólitos geométricos flutuam em órbita, com escalas e inclinações distintas.
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3+t*.48*z.spin;
      const orbit=z.r*(.58+Math.sin(t*.7+i*1.9)*.08);
      const x=Math.cos(a)*orbit,y=Math.sin(a)*orbit*.68;
      const w=5+(i%3)*2,h=12+(i%2)*7;
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(-a*.55+Math.sin(t+i)*.18);
      ctx.shadowColor="#58BFFF";ctx.shadowBlur=10;
      const block=ctx.createLinearGradient(-w/2,-h/2,w/2,h/2);
      block.addColorStop(0,"rgba(205,242,255,.92)");
      block.addColorStop(.35,"rgba(75,177,245,.82)");
      block.addColorStop(1,"rgba(12,67,130,.58)");
      ctx.fillStyle=block;ctx.fillRect(-w/2,-h/2,w,h);
      ctx.strokeStyle="rgba(220,248,255,.72)";ctx.lineWidth=.8;ctx.strokeRect(-w/2,-h/2,w,h);
      ctx.restore();
    }

    // Pequenos fragmentos luminosos percorrem a órbita externa.
    for(let i=0;i<14;i++){
      const a=i*Math.PI*2/14-t*(.72+(i%3)*.08)*z.spin;
      const r=z.r*(.82+Math.sin(t*1.4+i*2.1)*.09);
      const x=Math.cos(a)*r,y=Math.sin(a)*r*.7;
      const size=i%4===0?3:1.7;
      ctx.save();
      ctx.globalAlpha=fade*(.45+.45*(.5+.5*Math.sin(t*2+i)));
      ctx.fillStyle=i%3===0?"#DDF7FF":"#58BFFF";
      ctx.shadowColor="#58BFFF";ctx.shadowBlur=8;
      ctx.translate(x,y);ctx.rotate(a);
      ctx.fillRect(-size/2,-size/2,size,size);
      ctx.restore();
    }

    // Núcleo escuro com borda energética pulsante.
    const coreRadius=12+Math.sin(t*1.6)*1.5;
    const core=ctx.createRadialGradient(0,0,1,0,0,coreRadius+13);
    core.addColorStop(0,"rgba(0,3,12,1)");
    core.addColorStop(.48,"rgba(2,13,31,.98)");
    core.addColorStop(.72,"rgba(36,139,218,.72)");
    core.addColorStop(1,"rgba(22,139,255,0)");
    ctx.fillStyle=core;ctx.shadowColor="#168BFF";ctx.shadowBlur=18;
    ctx.beginPath();ctx.arc(0,0,coreRadius+13,0,Math.PI*2);ctx.fill();
    ctx.shadowBlur=0;
    ctx.beginPath();ctx.arc(0,0,coreRadius,0,Math.PI*2);
    ctx.fillStyle="rgba(1,5,16,.96)";ctx.fill();
    ctx.strokeStyle="rgba(190,239,255,"+(.5+.25*Math.sin(t*2))+")";
    ctx.lineWidth=1.4;ctx.stroke();
    ctx.restore();
  }
  function drawSafeZone(z){
    const h=z.half,left=z.x-h,right=z.x+h,top=z.y-h,bottom=z.y+h,cx=z.x,cy=z.y;
    const broken=new Set(z.brokenQuadrants);
    const lines=[
      [0,[left,top,cx,top]],[1,[cx,top,right,top]],
      [1,[right,top,right,cy]],[2,[right,cy,right,bottom]],
      [2,[right,bottom,cx,bottom]],[3,[cx,bottom,left,bottom]],
      [3,[left,bottom,left,cy]],[0,[left,cy,left,top]]
    ];
    const inner=[[[left,cy,cx,cy],0,3],[[cx,cy,right,cy],1,2],[[cx,top,cx,cy],0,1],[[cx,cy,cx,bottom],3,2]];
    ctx.save();ctx.lineCap="square";ctx.lineWidth=3;ctx.shadowColor="#168BFF";ctx.shadowBlur=15;
    ctx.strokeStyle=z.warning>0?"rgba(88,191,255,.75)":"#58BFFF";ctx.setLineDash(z.warning>0?[8,7]:[]);
    for(const [q,line] of lines){if(broken.has(q))continue;ctx.beginPath();ctx.moveTo(line[0],line[1]);ctx.lineTo(line[2],line[3]);ctx.stroke();}
    ctx.setLineDash([]);
    for(const [line,a,b] of inner){if(!broken.has(a)&&!broken.has(b)){ctx.beginPath();ctx.moveTo(line[0],line[1]);ctx.lineTo(line[2],line[3]);ctx.stroke();}}
    const centers=[[cx-h/2,cy-h/2],[cx+h/2,cy-h/2],[cx+h/2,cy+h/2],[cx-h/2,cy+h/2]];
    for(const q of z.brokenQuadrants){const p=centers[q],r=13;ctx.strokeStyle="rgba(88,191,255,.32)";ctx.lineWidth=2;ctx.shadowBlur=5;
      ctx.beginPath();ctx.moveTo(p[0]-r,p[1]-r);ctx.lineTo(p[0]+r,p[1]+r);ctx.moveTo(p[0]+r,p[1]-r);ctx.lineTo(p[0]-r,p[1]+r);ctx.stroke();}
    ctx.fillStyle="#FFFFFF";ctx.textAlign="center";ctx.font="bold 10px Arial";ctx.shadowColor="#168BFF";ctx.shadowBlur=9;
    const label=z.warning>0?"ZONA SEGURA · "+z.warning.toFixed(1)+"s":"ZONA SEGURA · "+(4-z.brokenQuadrants.length)+"/4";
    ctx.fillText(label,z.x,z.y-h-14);ctx.restore();
  }
  function drawMerge(orb) {
    const pulse = 1 + Math.sin(orb.pulse) * 0.12;
    const radius = orb.r * pulse;
    ctx.save();
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, radius + 3, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255,48,63,.45)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, radius, 0, Math.PI * 2);
    ctx.fillStyle = "#FF303F";
    ctx.shadowColor = "#FF303F";
    ctx.shadowBlur = 18;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.arc(orb.x - radius * 0.3, orb.y - radius * 0.3, radius * 0.3, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,255,255,.7)";
    ctx.fill();
    ctx.restore();
  }


  function draw(){
    ctx.clearRect(0,0,state.w,state.h);
    ctx.fillStyle="#080B12";ctx.fillRect(0,0,state.w,state.h);
    ctx.strokeStyle="rgba(50,145,220,.07)";ctx.lineWidth=1;
    for(let x=0;x<state.w;x+=36){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,state.h);ctx.stroke();}
    for(let y=0;y<state.h;y+=36){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(state.w,y);ctx.stroke();}
    if(state.emitter){
      const e=state.emitter;
      // Visual only: the emitter timing, angles and collision logic stay untouched.
      polygon(e.x,e.y,28,6,e.angle,"#168BFF","#000000");
      ctx.save();
      ctx.translate(e.x,e.y);
      ctx.rotate(e.angle);
      for(let i=0;i<6;i++){
        ctx.rotate(Math.PI/3);
        ctx.beginPath();
        ctx.moveTo(28,0);
        ctx.lineTo(Math.max(state.w,state.h),0);
        if(e.phase==="warning"){
          ctx.setLineDash([9,8]);
          ctx.strokeStyle="rgba(55,155,255,.72)";
          ctx.lineWidth=2.5;
          ctx.shadowColor="#168BFF";
          ctx.shadowBlur=8;
          ctx.stroke();
        }else{
          ctx.setLineDash([]);
          ctx.lineCap="round";
          // Wide atmospheric glow, saturated beam, then a bright energy core.
          ctx.strokeStyle="rgba(0,105,255,.42)";
          ctx.lineWidth=15;
          ctx.shadowColor="#087CFF";
          ctx.shadowBlur=22;
          ctx.stroke();
          ctx.shadowBlur=10;
          ctx.strokeStyle="#087CFF";
          ctx.lineWidth=7;
          ctx.stroke();
          ctx.shadowBlur=5;
          ctx.strokeStyle="#DDF5FF";
          ctx.lineWidth=2;
          ctx.stroke();
        }
      }
      ctx.restore();
      ctx.setLineDash([]);
      ctx.shadowBlur=0;
      ctx.lineCap="butt";
    }
    for(const z of state.zones)drawSuctionZone(z);
    if(state.safeZone)drawSafeZone(state.safeZone);
    state.merges.forEach(drawMerge);
    if(state.boss){
      const b=state.boss;polygon(b.x,b.y,b.r,6,Math.PI/6,"#168BFF","#8CCBFF");
      for(let i=0;i<4;i++){const a=b.orbit+i*Math.PI/2;const x=b.x+Math.cos(a)*(b.r+20),y=b.y+Math.sin(a)*(b.r+20);ctx.save();ctx.translate(x,y);ctx.rotate(-a);ctx.fillStyle="#58BFFF";ctx.fillRect(-8,-8,16,16);ctx.restore();}
      ctx.fillStyle="#263648";ctx.fillRect(state.w*.2,51,state.w*.6,10);ctx.fillStyle="#168BFF";ctx.fillRect(state.w*.2,51,state.w*.6*(b.hp/b.max),10);
      ctx.fillStyle="#FFF";ctx.font="bold 10px Arial";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText("BOSS HEXAGONAL · "+Math.ceil(b.hp),state.w/2,43);
      for(const m of state.minions){
         polygon(m.x,m.y,m.r,4,Math.PI/4,m.stun>0?"#DDFBFF":(m.electrified?"#00DFFF":"#58BFFF"),"#FFFFFF");
         if(m.stun>0){ctx.save();ctx.strokeStyle="#B8F4FF";ctx.lineWidth=2;ctx.shadowColor="#B8F4FF";ctx.shadowBlur=15;ctx.beginPath();ctx.arc(m.x,m.y,m.r+5,0,Math.PI*2);ctx.stroke();ctx.restore();}
         if(m.electrified){ctx.save();ctx.strokeStyle="#B9FAFF";ctx.lineWidth=2;ctx.shadowColor="#00DFFF";ctx.shadowBlur=12;ctx.beginPath();ctx.moveTo(m.x-5,m.y-15);ctx.lineTo(m.x+2,m.y-4);ctx.lineTo(m.x-3,m.y+2);ctx.lineTo(m.x+6,m.y+14);ctx.stroke();ctx.restore();}
       }
      if(state.pingPong){ctx.save();ctx.shadowColor=state.pingPong.bonus?"#8CCBFF":"#FFFFFF";ctx.shadowBlur=state.pingPong.bonus?24:16;ctx.beginPath();ctx.arc(state.pingPong.x,state.pingPong.y,state.pingPong.r,0,Math.PI*2);ctx.fillStyle="#FFFFFF";ctx.fill();ctx.strokeStyle=state.pingPong.bonus?"#8CCBFF":"#58BFFF";ctx.lineWidth=state.pingPong.bonus?3:2;ctx.stroke();ctx.restore();}
    }
    for(const fx of state.lightningEffects){ctx.save();ctx.globalAlpha=clamp(fx.life/fx.maxLife,0,1);ctx.strokeStyle=fx.hit?"#A8F3FF":"#58BFFF";ctx.lineWidth=fx.hit?5:3;ctx.shadowColor="#58BFFF";ctx.shadowBlur=18;ctx.beginPath();fx.points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.stroke();ctx.restore();}
    if(state.victory&&state.bossExplosion>0){
      const progress=1-state.bossExplosion/.8, radius=18+progress*150;
      ctx.save();ctx.globalCompositeOperation="lighter";ctx.globalAlpha=state.bossExplosion/.8;
      const flash=ctx.createRadialGradient(state.boss?.x||state.w/2,state.boss?.y||state.h/2,2,state.boss?.x||state.w/2,state.boss?.y||state.h/2,radius);
      flash.addColorStop(0,"rgba(255,255,255,.9)");flash.addColorStop(.3,"rgba(88,191,255,.65)");flash.addColorStop(1,"rgba(22,139,255,0)");
      ctx.fillStyle=flash;ctx.beginPath();ctx.arc(state.boss?.x||state.w/2,state.boss?.y||state.h/2,radius,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle="#FFFFFF";ctx.lineWidth=5;ctx.beginPath();ctx.arc(state.boss?.x||state.w/2,state.boss?.y||state.h/2,radius,0,Math.PI*2);ctx.stroke();ctx.restore();
    }
    if(state.driftTimer>0){
      ctx.save();ctx.globalAlpha=clamp(state.driftTimer/.22,0,1);
      ctx.beginPath();ctx.arc(state.x,state.y,getPlayerRadius()+7,0,Math.PI*2);
      ctx.strokeStyle="#8CEBFF";ctx.lineWidth=2.5;ctx.shadowColor="#58BFFF";ctx.shadowBlur=14;ctx.stroke();ctx.restore();
    }
    ctx.beginPath();ctx.arc(state.x,state.y,getPlayerRadius(),0,Math.PI*2);ctx.fillStyle="#FFFFFF";ctx.shadowColor="#FFFFFF";ctx.shadowBlur=18;ctx.fill();ctx.shadowBlur=0;
    for(const p of state.particles){ctx.globalAlpha=clamp(p.t/.35,0,1);ctx.fillStyle=p.color;ctx.fillRect(p.x,p.y,3,3);}ctx.globalAlpha=1;
    ctx.fillStyle="#FFF";ctx.font="bold 18px Arial";ctx.textAlign="center";ctx.textBaseline="top";ctx.fillText(String(window.ONREDModeManager?window.ONREDModeManager.getDisplayScore(state.score):Math.floor(state.score)).padStart(6,"0"),state.w/2,18);
    // HUD de vida e HP alinhado ao padrão visual da Fase 2.
    const hudX=22,hudY=74,lifeRadius=7,lifeSpacing=23;
    for(let i=0;i<T.maxLives;i++){
      const lifeX=hudX+lifeRadius+i*lifeSpacing;
      ctx.beginPath();ctx.arc(lifeX,hudY,lifeRadius,0,Math.PI*2);
      if(i<state.lives){
        ctx.shadowColor="#FF303F";ctx.shadowBlur=10;ctx.fillStyle="#FF303F";ctx.fill();ctx.shadowBlur=0;
        ctx.beginPath();ctx.arc(lifeX,hudY-lifeRadius*.35,lifeRadius*.24,0,Math.PI*2);
        ctx.fillStyle="rgba(255,255,255,.7)";ctx.fill();
      }else{ctx.fillStyle="#54232B";ctx.fill();}
    }
    const barX=hudX,barY=hudY+25,barWidth=125,barHeight=9,hpRatio=clamp(state.hp/T.maxHP,0,1);
    ctx.fillStyle="#303743";ctx.fillRect(barX,barY,barWidth,barHeight);
    if(hpRatio>0){
      ctx.shadowColor="#FF303F";ctx.shadowBlur=10;ctx.fillStyle="#FF303F";
      ctx.fillRect(barX,barY,barWidth*hpRatio,barHeight);ctx.shadowBlur=0;
    }
    ctx.strokeStyle="rgba(255,255,255,.15)";ctx.lineWidth=1;ctx.strokeRect(barX,barY,barWidth,barHeight);
    ctx.fillStyle="#FFFFFF";ctx.font="bold 10px Arial";ctx.textAlign="left";ctx.textBaseline="middle";
    ctx.fillText("HP",barX,barY+19);ctx.textAlign="right";
    ctx.fillText(Math.ceil(state.hp)+"/"+T.maxHP,barX+barWidth,barY+19);
    // Recorde no mesmo padrão das outras fases, logo abaixo do HP.
    ctx.textAlign="left";ctx.textBaseline="alphabetic";ctx.font="bold 9px Arial";ctx.fillStyle="#AAB4C3";
    ctx.fillText("RECORDE "+String(state.best).padStart(6,"0"),barX,barY+39);
    ctx.textAlign="left";ctx.textBaseline="alphabetic";
    const buttonSize=64,buttonMargin=28,tx=getActionButtonX(),ty=state.h-buttonMargin-buttonSize;
    const charge=1-clamp(state.teleport/T.teleportCooldown,0,1),padding=5,inner=buttonSize-padding*2;
    ctx.fillStyle="#101820";ctx.fillRect(tx,ty,buttonSize,buttonSize);
    ctx.fillStyle=state.teleport<=0?"#168BFF":"#07539C";
    ctx.fillRect(tx+padding,ty+buttonSize-padding-inner*charge,inner,inner*charge);
    ctx.strokeStyle=state.teleport<=0?"#FFFFFF":"#168BFF";ctx.lineWidth=3;ctx.strokeRect(tx,ty,buttonSize,buttonSize);
    ctx.fillStyle="#FFFFFF";ctx.font="bold 20px Arial";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText("↯",tx+buttonSize/2,ty+buttonSize/2);
    ctx.textBaseline="alphabetic";ctx.textAlign="center";ctx.font="bold 9px Arial";ctx.fillText(state.teleport<=0?"TELETRANSPORTE":state.teleport.toFixed(1)+"s",tx+buttonSize/2,ty+buttonSize+13);
    if(hasTouchInput){
      const j=state.joystick;
      const hasFloatingOrigin=j&&Number.isFinite(j.originX)&&Number.isFinite(j.originY);
      const baseX=hasFloatingOrigin?j.originX:(joystickSide==="right"?state.w-115:115);
      const baseY=hasFloatingOrigin?j.originY:state.h-115;
      const knobX=j?baseX+(Number(j.x)||0)*55:baseX;
      const knobY=j?baseY+(Number(j.y)||0)*55:baseY;
      ctx.beginPath();ctx.arc(baseX,baseY,55,0,Math.PI*2);
      ctx.fillStyle="rgba(180,180,180,0.3)";ctx.fill();
      ctx.beginPath();ctx.arc(knobX,knobY,22,0,Math.PI*2);
      ctx.fillStyle="#FFFFFF";ctx.fill();
    }
    if(state.boss){const ax=getElectricButtonX(),ay=getElectricButtonY(),ready=state.electricCooldown<=0&&state.lives>1;ctx.beginPath();ctx.arc(ax,ay,27,0,Math.PI*2);ctx.fillStyle=ready?"rgba(255,48,64,.9)":"rgba(75,65,75,.85)";ctx.fill();ctx.strokeStyle="#FFFFFF";ctx.lineWidth=2;ctx.stroke();ctx.fillStyle="#FFFFFF";ctx.font="bold 15px Arial";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText("ϟ",ax,ay);ctx.textBaseline="alphabetic";ctx.font="bold 9px Arial";ctx.fillText(state.lives<=1?"BLOQUEADO":"RAIO · 1 VIDA",ax,ay+43);}
    if(state.mergeMessageTimer>0){ctx.fillStyle="#FF7180";ctx.font="bold 11px Arial";ctx.textAlign="center";ctx.fillText(state.mergeMessage||"",state.w/2,state.h-112);}
     if(state.effectMessageTimer>0){ctx.save();ctx.globalAlpha=clamp(state.effectMessageTimer/.35,0,1);ctx.fillStyle="#FFFFFF";ctx.font="bold 12px Arial";ctx.textAlign="center";ctx.shadowColor="#58BFFF";ctx.shadowBlur=12;ctx.fillText(state.effectMessage,state.w/2,state.h-136);ctx.restore();}
    if(state.fullHpMerges>0){ctx.fillStyle="#FFFFFF";ctx.font="bold 10px Arial";ctx.textAlign="left";ctx.fillText("MERGES "+state.fullHpMerges+"/3",14,155);}
    if(state.victory){
      ctx.fillStyle="rgba(0,0,0,.78)";ctx.fillRect(0,0,state.w,state.h);ctx.textAlign="center";
      ctx.fillStyle="#FFF";ctx.font="900 30px Arial";ctx.fillText("FASE 3 CONCLUÍDA",state.w/2,state.h/2-12);
      ctx.fillStyle="#58BFFF";ctx.font="bold 13px Arial";ctx.fillText("OS MINIONS DERROTARAM O PRÓPRIO BOSS",state.w/2,state.h/2+22);
    }
  }
  function frame(ts){if(!state.active)return;const dt=state.last?Math.min((ts-state.last)/1000,.04):0;state.last=ts;update(dt);if(state.victory&&state.bossExplosion>0)state.bossExplosion=Math.max(0,state.bossExplosion-dt);draw();if(!state.paused&&!state.over&&(!state.victory||state.bossExplosion>0))requestAnimationFrame(frame);}
  function launch(){
    if(window.ONREDModeManager)window.ONREDModeManager.consumeLaunch();
    const needsLoop=!state.active||state.paused||state.over||state.victory;
    resize();
    const mode=window.ONREDGameMode?.mode==="training"?"training":"original";
    let best=0;
    try{
      best=mode==="training"
        ?(Number(localStorage.getItem("onRedTrainingPhase3Best")||0)||0)
        :(window.ONREDModeManager?.getClassicBest?.()||0);
    }catch(_){}
    Object.assign(state,{active:true,paused:false,over:false,victory:false,gameOverShown:false,revivesUsed:0,last:0,time:0,x:state.w/2,y:state.h*.72,hp:T.maxHP,lives:T.maxLives,score:0,best,teleport:0,invuln:1.2,emitter:null,emitterTimer:2,emitterDelay:-1,safeZone:null,safeZoneTimer:.35,zones:[],zoneTimer:rand(1.5,3.2),suction:0,suctionTarget:null,recovery:0,suctionDamageTimer:0,merges:[],mergeTimer:3,fullHpMerges:0,mergeMessage:"",mergeMessageTimer:0,freeze:0,freezeNext:0,minions:[],minionsSpawned:0,minionRespawnTimer:0,boss:null,spawnTimer:0,pingPong:null,pingPongTimer:rand(T.pingPongMinInterval,T.pingPongMaxInterval),bonusPingPongTimer:rand(T.bonusPingPongMinInterval,T.bonusPingPongMaxInterval),electricCooldown:0,lightningEffects:[],damageLock:0,playerScale:1,effectMessage:"",effectMessageTimer:0,driftTimer:0,driftCooldown:0,driftUsed:false,moveDirX:0,moveDirY:0,playerVx:0,playerVy:0,particles:[],bossExplosion:0,joystick:null,joyPointer:null});
    hideAllScreens();
    if(ui.mainMenu)ui.mainMenu.classList.add("hidden");
    if(ui.pauseButton)ui.pauseButton.style.display="flex";
    if(window.ONREDAudio)window.ONREDAudio.playMusic("gameplay");
    if(needsLoop)requestAnimationFrame(frame);
  }
  function togglePause(){
    if(!state.active||state.over||state.victory)return;
    if(state.paused)resumeGame();else pauseGame();
  }
  window.addEventListener("keydown",e=>{
    if(!state.active)return;
    if(["Space","Escape","Enter","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.code))e.preventDefault();
    if((e.code==="ShiftLeft"||e.code==="ShiftRight")&&!e.repeat&&!state.paused&&!state.over&&!state.victory){e.preventDefault();teleport();e.stopImmediatePropagation();return;}
    if(e.code==="Space"&&!e.repeat&&!state.paused&&!state.over&&!state.victory){e.preventDefault();electricStrike();e.stopImmediatePropagation();return;}
    if(e.code==="Escape"||e.code==="KeyP"){
      e.stopImmediatePropagation();
      if(state.over||state.victory){if(e.code==="Escape")exit();}
      else togglePause();
      return;
    }
    if(state.over&&e.code==="Enter"){launch();return;}
    if(state.victory&&e.code==="Enter"){exit();return;}
    if(state.paused&&e.code==="Enter"){resumeGame();return;}
    if(state.paused||state.over||state.victory)return;
    keys.add(e.code);
  },true);
  window.addEventListener("keyup",e=>keys.delete(e.code),true);
  function canvasPoint(e){
    const rect=canvas.getBoundingClientRect(),scaleX=state.w/rect.width,scaleY=state.h/rect.height;
    return {x:(e.clientX-rect.left)*scaleX,y:(e.clientY-rect.top)*scaleY};
  }
  canvas.addEventListener("pointerdown",e=>{if(!state.active||state.paused||state.over||state.victory)return;
    const p=canvasPoint(e),buttonSize=64,buttonMargin=28,bx=getActionButtonX(),by=state.h-buttonMargin-buttonSize;
    if(p.x>=bx-10&&p.x<=bx+buttonSize+10&&p.y>=by-10&&p.y<=by+buttonSize+10){e.preventDefault();teleport();return;}
    if(state.boss&&Math.hypot(p.x-getElectricButtonX(),p.y-getElectricButtonY())<=34){e.preventDefault();electricStrike();return;}
    if(e.pointerType==="touch"||e.pointerType==="pen"){
      const onSelectedSide=joystickSide==="right"?p.x>=state.w/2:p.x<state.w/2;
      if(!onSelectedSide)return;
      const originX=clamp(p.x,55,state.w-55),originY=clamp(p.y,55,state.h-55);
      state.joyPointer=e.pointerId;state.joystick={x:0,y:0,originX,originY};
      canvas.setPointerCapture?.(e.pointerId);
    }},true);
  canvas.addEventListener("pointermove",e=>{if(state.joyPointer!==e.pointerId||!state.joystick)return;
    const p=canvasPoint(e),dx=p.x-state.joystick.originX,dy=p.y-state.joystick.originY,l=Math.max(1,Math.hypot(dx,dy));
    state.joystick.x=clamp(dx/Math.max(48,l),-1,1);state.joystick.y=clamp(dy/Math.max(48,l),-1,1);},true);
  function release(e){if(state.joyPointer===e.pointerId){state.joyPointer=null;state.joystick=null;}}
  canvas.addEventListener("pointerup",release);canvas.addEventListener("pointercancel",release);
  window.addEventListener("onred:joystick-side-change",()=>{
    readJoystickSide();
    state.joystick=null;
    state.joyPointer=null;
  });
  function bindPhaseThreeAction(element,action){
    if(!element)return;
    element.addEventListener("click",event=>{
      if(!state.active)return;
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      action();
    },true);
  }
  bindPhaseThreeAction(ui.resumeButton,resumeGame);
  bindPhaseThreeAction(ui.pauseRestartButton,launch);
  bindPhaseThreeAction(ui.pauseMenuButton,exit);
  bindPhaseThreeAction(ui.retryButton,launch);
  bindPhaseThreeAction(ui.reviveButton,async function onReviveButtonClick(){
    if(!state.active||!state.over||state.revivesUsed>=1)return;
    if(ui.reviveButton.disabled)return;
    ui.reviveButton.disabled=true;
    try{
      const granted=window.ONREDPlaygama&&typeof window.ONREDPlaygama.showRewardedAd==="function"
        ?await window.ONREDPlaygama.showRewardedAd("revive")
        :true;
      if(granted)reviveGame();
    }finally{
      ui.reviveButton.disabled=false;
    }
  });
  bindPhaseThreeAction(ui.gameOverMenuButton,exit);
  // Vitória no Treino: CONTINUAR rejoga a Fase 3; MAIN MENU volta ao menu.
  bindPhaseThreeAction(ui.victoryRetryButton,launch);
  bindPhaseThreeAction(ui.victoryMenuButton,exit);
  if(ui.pauseButton){
    ui.pauseButton.addEventListener("click",event=>{
      if(!state.active)return;
      event.preventDefault();event.stopPropagation();event.stopImmediatePropagation();pauseGame();
    },true);
  }
  document.addEventListener("pointerdown",event=>{
    if(!state.active||state.paused||state.over||state.victory||!ui.pauseButton)return;
    const rect=ui.pauseButton.getBoundingClientRect();
    if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)return;
    event.preventDefault();event.stopPropagation();event.stopImmediatePropagation();pauseGame();
  },true);
  window.addEventListener("resize",()=>{if(state.active)resize();});
  document.addEventListener("visibilitychange",()=>{if(document.hidden&&state.active&&!state.paused&&!state.over&&!state.victory)pauseGame();});
  window.ONREDPhase3Game={start:launch,exit,electricStrike,getState:()=>({...state,minions:state.minions.length,zones:state.zones.length,merges:state.merges.length,pingPong:!!state.pingPong})};
})();