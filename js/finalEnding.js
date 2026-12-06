(() => {
  "use strict";
  let root=null,canvas=null,ctx=null,raf=0,resizeHandler=null,shown=false;
  const SITE="https://alvexz555.github.io/A.RISE-CORP/";
  const $=id=>root?.querySelector("#"+id);
  function build(){
    root=document.createElement("section");
    root.id="onRedFinalEnding";
    root.style.cssText="position:fixed;inset:0;z-index:900;background:#050609;color:#fff;display:grid;place-items:center;overflow:hidden;font-family:Arial,sans-serif;opacity:0;transition:opacity 900ms ease;";
    root.innerHTML=`
      <canvas id="onRedEndingCanvas" aria-hidden="true" style="position:absolute;inset:0;width:100%;height:100%;"></canvas>
      <div id="onRedEndingPanel" style="position:relative;z-index:2;width:min(88vw,390px);display:flex;flex-direction:column;align-items:center;gap:18px;text-align:center;opacity:0;transform:translateY(12px);transition:opacity 850ms ease,transform 850ms ease;">
        <h1 style="margin:0;font-size:clamp(25px,6vw,34px);font-weight:900;letter-spacing:2px;">OBRIGADO POR APOIAR!</h1>
        <div style="width:54px;height:2px;background:#d51e32;margin:2px 0 8px;"></div>
        <button id="onRedCreativeButton" type="button" style="width:100%;min-height:54px;border:1px solid #d51e32;border-radius:7px;background:#a91427;color:#fff;font-weight:900;font-size:13px;letter-spacing:1.2px;">CONHEÇA A ÁREA CRIATIVA</button>
        <div style="height:8px;"></div>
        <button id="onRedEndMenuButton" type="button" style="width:100%;min-height:48px;border:1px solid rgba(255,255,255,.32);border-radius:7px;background:rgba(255,255,255,.04);color:#fff;font-weight:800;font-size:12px;letter-spacing:1px;">VOLTAR AO MENU</button>
        <button id="onRedEndContinueButton" type="button" style="width:100%;min-height:48px;border:1px solid rgba(255,255,255,.16);border-radius:7px;background:transparent;color:#ff5968;font-weight:800;font-size:12px;letter-spacing:1px;">CONTINUAR NO MODO INFINITO</button>
      </div>`;
    document.body.appendChild(root);
    canvas=$("onRedEndingCanvas");ctx=canvas.getContext("2d");
    $("onRedCreativeButton").addEventListener("click",()=>window.open(SITE,"_blank","noopener,noreferrer"));
    $("onRedEndMenuButton").addEventListener("click",()=>{
      stop();
      window.ONREDMenu?.showMenu?.();
    });
    $("onRedEndContinueButton").addEventListener("click",()=>{
      stop();
      window.ONREDModeManager?.startMode?.("original",1,true);
    });
    resizeHandler=resize;window.addEventListener("resize",resize);resize();
  }
  let W=0,H=0,D=1,particles=[],started=0;
  function resize(){
    if(!canvas)return;
    D=Math.min(2,window.devicePixelRatio||1);W=innerWidth;H=innerHeight;
    canvas.width=Math.round(W*D);canvas.height=Math.round(H*D);
    ctx.setTransform(D,0,0,D,0,0);
  }
  function seed(){
    particles=[];
    const cx=W/2,cy=H/2;
    for(let i=0;i<125;i++){
      const a=Math.random()*Math.PI*2,dist=25+Math.random()*110;
      particles.push({x:cx+Math.cos(a)*dist,y:cy+Math.sin(a)*dist,vx:Math.cos(a)*(75+Math.random()*115),vy:Math.sin(a)*(75+Math.random()*115),r:1.2+Math.random()*2.6,life:1.35+Math.random()*.85});
    }
  }
  function draw(now){
    if(!ctx)return;
    const elapsed=(now-started)/1000;
    ctx.clearRect(0,0,W,H);
    const cx=W/2,cy=H/2;
    const logoFade=elapsed<2.65?1:Math.max(0,1-(elapsed-2.65)/1.35);
    if(logoFade>0){
      ctx.save();ctx.globalAlpha=logoFade;
      ctx.textAlign="center";ctx.textBaseline="middle";
      ctx.font="900 "+Math.min(72,Math.max(42,W*.13))+"px Arial";
      ctx.shadowColor="#e51c35";ctx.shadowBlur=24;
      ctx.fillStyle="#fff";ctx.fillText("ON",cx-54,cy);
      ctx.fillStyle="#ed263d";ctx.fillText("RED",cx+54,cy);
      ctx.restore();
    }
    for(const p of particles){
      const age=Math.max(0,elapsed-.18),alpha=Math.max(0,1-age/p.life);
      if(!alpha)continue;
      ctx.globalAlpha=alpha;ctx.fillStyle="#ff3048";
      ctx.shadowColor="#e51c35";ctx.shadowBlur=10;
      ctx.beginPath();ctx.arc(p.x+p.vx*age,p.y+p.vy*age,p.r*(1-age/p.life),0,Math.PI*2);ctx.fill();
    }
    ctx.globalAlpha=1;ctx.shadowBlur=0;
    if(elapsed<4.25)raf=requestAnimationFrame(draw);
    else reveal();
  }
  function reveal(){
    if(!root||shown)return;shown=true;
    const panel=$("onRedEndingPanel");
    panel.style.opacity="1";panel.style.transform="translateY(0)";
  }
  function show(){
    if(root)stop();
    shown=false;build();seed();started=performance.now();
    requestAnimationFrame(()=>{if(root)root.style.opacity="1";});
    raf=requestAnimationFrame(draw);
  }
  function stop(){
    if(raf)cancelAnimationFrame(raf);raf=0;
    if(root)root.remove();root=null;canvas=null;ctx=null;shown=false;
    if(resizeHandler)window.removeEventListener("resize",resizeHandler);resizeHandler=null;
  }
  window.ONREDFinalEnding={show,close:stop};
})();