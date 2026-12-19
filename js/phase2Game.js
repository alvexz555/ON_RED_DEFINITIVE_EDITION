/* ON RED · FASE 2
 * Runtime isolado para playtest.
 * Reutiliza padrões visuais da Fase 1, com regras próprias da Fase 2.
 * REGRA ZERO: nenhum arquivo ou sistema da Fase 1 é alterado.
 */
(() => {
  "use strict";

  const canvas = document.getElementById("gameCanvas");
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext("2d");

  const TUNING = Object.freeze({
    maxHP: 80,
    startingLives: 1,
    maxLives: 4,
    energyPerZone: 25,
    maxEnergy: 100,
    dashCost: 25,
    dashDuration: 0.22,
    dashCooldown: 1.15,
    playerSpeed: 245,
    playerRadius: 12,
    initialSaws: 6,
    maxSaws: 10,
    sawRadius: 22,
    sawDamage: 20,
    laserWarning: 0.95,
    laserActive: 0.78,
    laserInterval: 4.35,
    laserDamage: 20,
    laserGap: 100,
    mergeHeal: 25,
    mergeScore: 1000,
    mergeInterval: 7,
    bossTriggerSeconds: 105,
    bossHP: 1200,
    bossDashDamage: 200,
    bossNormalDashDamage: 40,
    chargedDashReach: 48,
    bossDashWarning: 0.85,
    bossDashCooldown: 3.8,
    bossDashSpeed: 1050,
    bossKnockback: 720,
    bossCrossGap: 0.25,
    bossCrossRecovery: 1,
    bossCrossCooldown: 8,
    bossCrossLead: 0.28,
    sawKnockback: 420,
    gravityDuration: 5,
    ghostDuration: 5,
    inversionDuration: 3,
    freezeDuration: 3,
    pingPongDamage: 50,
    pingPongSpeed: 950
  });

  const keys = new Set();
  const hasTouchInput = typeof navigator !== "undefined" &&
    (navigator.maxTouchPoints > 0 || "ontouchstart" in window);
  const joystick = {
    baseX: 115, baseY: 0, knobX: 115, knobY: 0,
    radius: 55, knobRadius: 22, x: 0, y: 0,
    active: false, pointerId: null, side: "left"
  };
  const button = { size: 64, margin: 28, x: 0, y: 0, flash: 0 };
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
  const state = {
    active: false, paused: false, over: false, victory: false,
    time: 0, score: 0, hp: TUNING.maxHP, lives: TUNING.startingLives,
    bossWarningTimer: 0, bossWarningShown: false,
    energy: 0, dashCooldown: 0, dashTime: 0, dashCharged: false, bossDashHit: false,
    bossImpactTimer: 0, bossImpactX: 0, bossImpactY: 0,
    bossBounceTimer: 0, bossBounceX: 0, bossBounceY: 0,
    overloadTimer: 0, lifeLosses: 0, weaknessParticles: [],
    effects: { gravity: 0, ghost: 0, invert: 0, freeze: 0 },
    gravityPoint: null, pingPongs: [],
    invuln: 0, x: 0, y: 0, vx: 0, vy: 0, knockbackTime: 0, dashEffectRolled: false, shieldHitsRemaining: 0, last: 0,
    lastDirX: 0, lastDirY: -1,
    saws: [], zones: [], merges: [], lasers: [], laserTimer: 3.2,
    sawSpawnTimer: 0, sawRestTimer: 0, sawRoleIndex: 0, zoneTimer: 1, mergeTimer: 3,
    boss: null, pointer: null, pointerId: null,
    revivesUsed: 0, bossDefeated: false, postBoss: false,
    gameOverShown: false, victoryShown: false,
    message: "", messageTimer: 0, best: 0
  };

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // A Fase 2 usa o mesmo mundo lógico e o mesmo perfil de escala da Fase 1.
  // No mobile a escala permanece 1; no desktop o Canvas aplica a escala global.
  function getWorldScale() {
    return window.ONREDWorld && typeof window.ONREDWorld.getScale === "function"
      ? window.ONREDWorld.getScale()
      : 1;
  }

  function getWorldWidth() {
    return window.ONREDWorld && typeof window.ONREDWorld.getWorld === "function"
      ? window.ONREDWorld.getWorld().width
      : window.innerWidth;
  }

  function getWorldHeight() {
    return window.ONREDWorld && typeof window.ONREDWorld.getWorld === "function"
      ? window.ONREDWorld.getWorld().height
      : window.innerHeight;
  }
  const rand = (a, b) => a + Math.random() * (b - a);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const circleHit = (a, ar, b, br) => dist(a, b) <= ar + br;

  function updateJoystickPosition() {
    let side = "left";
    try { side = localStorage.getItem("onRedJoystickSide") === "right" ? "right" : "left"; } catch (_) {}
    joystick.side = side;
    joystick.baseX = side === "right" ? getWorldWidth() - 115 : 115;
    joystick.baseY = getWorldHeight() - 115;
    if (!joystick.active) {
      joystick.knobX = joystick.baseX;
      joystick.knobY = joystick.baseY;
    }
  }

  function updateButtonPosition() {
    button.x = joystick.side === "right"
      ? button.margin
      : getWorldWidth() - button.margin - button.size;
    button.y = getWorldHeight() - button.margin - button.size;
  }

  function getCanvasPosition(event) {
    const rect = canvas.getBoundingClientRect();
    const scale = getWorldScale();
    return {
      x: (event.clientX - rect.left) / scale,
      y: (event.clientY - rect.top) / scale
    };
  }

  function updateJoystick(event) {
    const pos = getCanvasPosition(event);
    const dx = pos.x - joystick.baseX;
    const dy = pos.y - joystick.baseY;
    const distance = Math.hypot(dx, dy);
    const limitedDistance = Math.min(distance, joystick.radius);
    if (distance > 0) {
      const angle = Math.atan2(dy, dx);
      joystick.knobX = joystick.baseX + Math.cos(angle) * limitedDistance;
      joystick.knobY = joystick.baseY + Math.sin(angle) * limitedDistance;
      const strength = Math.min(distance / joystick.radius, 1);
      joystick.x = (dx / distance) * strength;
      joystick.y = (dy / distance) * strength;
    } else {
      joystick.x = 0;
      joystick.y = 0;
      joystick.knobX = joystick.baseX;
      joystick.knobY = joystick.baseY;
    }
  }

  function resetJoystick() {
    const activePointerId = joystick.pointerId;
    if (activePointerId !== null &&
        typeof canvas.hasPointerCapture === "function" &&
        canvas.hasPointerCapture(activePointerId)) {
      try { canvas.releasePointerCapture(activePointerId); } catch (_) {}
    }
    joystick.x = 0;
    joystick.y = 0;
    joystick.knobX = joystick.baseX;
    joystick.knobY = joystick.baseY;
    joystick.active = false;
    joystick.pointerId = null;
    updateJoystickPosition();
  }

  function reset() {
    state.active = true;
    state.paused = false;
    state.over = false;
    state.victory = false;
    state.revivesUsed = 0;
    state.bossDefeated = false;
    state.postBoss = false;
    state.gameOverShown = false;
    state.victoryShown = false;
    state.time = 0;
    state.score = 0;
    state.bossWarningTimer = 0;
    state.bossWarningShown = false;
    state.hp = TUNING.maxHP;
    state.lives = TUNING.startingLives;
    state.energy = 0;
    state.effects = { gravity: 0, ghost: 0, invert: 0, freeze: 0 };
    state.gravityPoint = null;
    state.pingPongs = [];
    state.dashCooldown = 0;
    state.dashTime = 0;
    state.dashCharged = false;
    state.bossDashHit = false;
    state.bossImpactTimer = 0;
    state.bossBounceTimer = 0;
    state.overloadTimer = 0;
    state.lifeLosses = 0;
    state.weaknessParticles = [];
    state.invuln = 1.2;
    state.shieldHitsRemaining = 0;
    state.x = getWorldWidth() / 2;
    state.y = getWorldHeight() / 2;
    state.vx = 0;
    state.vy = 0;
    state.lastDirX = 0;
    state.lastDirY = -1;
    state.knockbackTime = 0;
    state.saws = [];
    state.zones = [];
    state.merges = [];
    state.lasers = [];
    state.laserTimer = 3.2;
    state.sawSpawnTimer = 0;
    state.sawRestTimer = 0;
    state.sawRoleIndex = 0;
    state.zoneTimer = 1;
    state.mergeTimer = 3;
    state.boss = null;
    state.pointer = null;
    state.pointerId = null;
    resetJoystick();
    state.message = "CARREGUE ENERGIA. SOBREVIVA.";
    state.messageTimer = 2.5;
    button.flash = 0;
    updateButtonPosition();
    for (let i = 0; i < TUNING.initialSaws; i++) spawnSaw();
    try {
      const training = window.ONREDGameMode?.mode === "training";
      state.best = training
        ? (Number(localStorage.getItem("onRedTrainingPhase2Best") || 0) || 0)
        : (window.ONREDModeManager?.getClassicBest?.() || 0);
    } catch (_) {
      state.best = 0;
    }
    state.last = 0;
    hideScreen(ui.pauseScreen);
    hideScreen(ui.gameOverScreen);
    hideScreen(ui.victoryScreen);
    if (ui.pauseButton) ui.pauseButton.style.display = "flex";
    updateReviveOffer();
  }

  function hideScreen(element) {
    if (!element) return;
    element.classList.remove("active");
    element.setAttribute("aria-hidden", "true");
  }

  function showScreen(element) {
    if (!element) return;
    element.classList.add("active");
    element.setAttribute("aria-hidden", "false");
  }

  function hideAllScreens() {
    hideScreen(ui.pauseScreen);
    hideScreen(ui.gameOverScreen);
    hideScreen(ui.victoryScreen);
  }

  function saveBestScore() {
    if (window.ONREDGameMode?.mode !== "training") return;
    const score = Math.floor(state.score);
    if (score <= state.best) return;
    state.best = score;
    try { localStorage.setItem("onRedTrainingPhase2Best", String(score)); }
    catch (error) { console.warn("[ON RED] Não foi possível salvar o recorde local da Fase 2.", error); }
    if (window.ONREDPlaygama && typeof window.ONREDPlaygama.saveProgress === "function") {
      window.ONREDPlaygama.saveProgress("onRedTrainingPhase2Best", String(score));
    }
    if (typeof window.ONREDRefreshRecords === "function") window.ONREDRefreshRecords();
  }

  function updateReviveOffer() {
    const available = state.revivesUsed < 1 ||
      (state.bossDefeated && state.revivesUsed < 2);
    if (ui.reviveButton) {
      ui.reviveButton.hidden = !available;
      ui.reviveButton.textContent = state.revivesUsed === 0
        ? "REVIVER GRATUITAMENTE"
        : "REVIVER · 2ª CHANCE";
    }
    if (ui.reviveUnavailable) {
      ui.reviveUnavailable.hidden = available;
      ui.reviveUnavailable.textContent = state.bossDefeated
        ? "AS DUAS CONTINUAÇÕES FORAM UTILIZADAS · FIM DE JOGO"
        : "CONTINUAÇÃO UTILIZADA · VENÇA O BOSS PARA DESBLOQUEAR A SEGUNDA";
    }
  }

  function triggerGameOver() {
    if (state.gameOverShown) return;
    state.gameOverShown = true;
    resetJoystick();
    saveBestScore();
    // Registro da partida na Playgama (garante um save por partida, mesmo sem novo recorde).
    if (window.ONREDPlaygama && typeof window.ONREDPlaygama.saveLastRun === "function") {
      window.ONREDPlaygama.saveLastRun({
        score: Math.floor(state.score),
        best: Math.floor(state.best),
        mode: window.ONREDGameMode?.mode || "original",
        phase: 2
      });
    }
    if (window.ONREDModeManager) window.ONREDModeManager.saveRunScore(state.score);
    if (window.ONREDSetGameOverTaunt) window.ONREDSetGameOverTaunt();
    updateReviveOffer();
    if (ui.pauseButton) ui.pauseButton.style.display = "none";
    hideScreen(ui.pauseScreen);
    if (ui.finalScore) ui.finalScore.textContent = String(window.ONREDModeManager ? window.ONREDModeManager.getDisplayScore(state.score) : Math.floor(state.score)).padStart(6, "0");
    if (ui.bestScoreGameOver) {
      const best = window.ONREDGameMode?.mode === "original" && window.ONREDModeManager?.getClassicBest
        ? window.ONREDModeManager.getClassicBest() : state.best;
      ui.bestScoreGameOver.textContent = String(best).padStart(6, "0");
    }
    showScreen(ui.gameOverScreen);
    // Exibe a oferta depois da tela de Game Over para que ela fique acima dela.
    window.ONREDTutorial?.onGameOver?.();
    if (window.ONREDAudio) {
      window.ONREDAudio.stopMusic();
      window.ONREDAudio.play("gameOver");
    }
    if (window.ONREDPlaygama &&
        typeof window.ONREDPlaygama.showInterstitialAtNaturalBreak === "function") {
      window.ONREDPlaygama.showInterstitialAtNaturalBreak();
    }
  }

  function triggerVictory() {
    if (state.victoryShown) return;
    state.victoryShown = true;
    saveBestScore();
    if (window.ONREDModeManager && window.ONREDModeManager.handlePhaseVictory(2, state.score)) return;
    if (ui.pauseButton) ui.pauseButton.style.display = "none";
    hideScreen(ui.pauseScreen);
    if (ui.victoryFinalScore) ui.victoryFinalScore.textContent = String(window.ONREDModeManager ? window.ONREDModeManager.getDisplayScore(state.score) : Math.floor(state.score)).padStart(6, "0");
    if (ui.victoryBestScore) ui.victoryBestScore.textContent = String(state.best).padStart(6, "0");
    const label = ui.victoryScreen?.querySelector(".game-over-label");
    const title = ui.victoryScreen?.querySelector(".victory-title");
    const copy = ui.victoryScreen?.querySelector(".victory-copy strong");
    if (label) label.textContent = "FASE 2 CONCLUÍDA";
    if (title) title.textContent = "VOCÊ DERROTOU A SERRA GIGANTE.";
    if (copy) copy.textContent = "FASE 3 DESBLOQUEADA · CONTINUE A SOBREVIVÊNCIA";
    showScreen(ui.victoryScreen);
    if (window.ONREDAudio) {
      window.ONREDAudio.stopMusic();
      window.ONREDAudio.play("victory");
    }
  }

  function pauseGame() {
    if (!state.active || state.paused || state.over || state.victory) return false;
    state.paused = true;
    keys.clear();
    resetJoystick();
    state.vx = 0;
    state.vy = 0;
    state.last = 0;
    if (ui.pauseButton) ui.pauseButton.style.display = "none";
    showScreen(ui.pauseScreen);
    if (window.ONREDAudio && typeof window.ONREDAudio.pauseMusic === "function") {
      window.ONREDAudio.pauseMusic();
    }
    return true;
  }

  function resumeGame() {
    if (!state.active || !state.paused) return false;
    state.paused = false;
    keys.clear();
    resetJoystick();
    state.vx = 0;
    state.vy = 0;
    state.last = 0;
    hideScreen(ui.pauseScreen);
    if (ui.pauseButton) ui.pauseButton.style.display = "flex";
    if (window.ONREDAudio && typeof window.ONREDAudio.resumeMusic === "function") {
      window.ONREDAudio.resumeMusic();
    }
    return true;
  }

  function reviveGame() {
    const available = state.revivesUsed < 1 ||
      (state.bossDefeated && state.revivesUsed < 2);
    if (!state.active || !state.over || !available) return false;
    state.revivesUsed += 1;
    state.over = false;
    state.gameOverShown = false;
    state.paused = false;
    state.lives = 1;
    state.hp = Math.min(50, TUNING.maxHP);
    state.invuln = 2;
    state.x = clamp(getWorldWidth() / 2, TUNING.playerRadius, getWorldWidth() - TUNING.playerRadius);
    state.y = clamp(getWorldHeight() / 2, TUNING.playerRadius, getWorldHeight() - TUNING.playerRadius);
    // O Game Over pausa os timers dos efeitos. Limpar todos eles evita
    // voltar com inversão, gravidade ou qualquer estado residual de controle.
    state.vx = 0;
    state.vy = 0;
    state.knockbackTime = 0;
    state.effects = { gravity: 0, ghost: 0, invert: 0, freeze: 0 };
    state.gravityPoint = null;
    state.pingPongs = [];
    state.dashTime = 0;
    state.dashCharged = false;
    state.dashEffectRolled = false;
    resetJoystick();
    keys.clear();
    window.ONREDModeManager?.clearHeldInput?.();
    state.last = 0;
    updateReviveOffer();
    hideScreen(ui.gameOverScreen);
    if (ui.pauseButton) ui.pauseButton.style.display = "flex";
    if (window.ONREDAudio) {
      window.ONREDAudio.play("revive");
      window.ONREDAudio.playMusic(state.boss && state.bossDefeated ? "boss" : "gameplay");
    }
    return true;
  }

  function continueAfterBoss() {
    if (!state.active || !state.victory || !state.bossDefeated) return false;
    state.victory = false;
    state.victoryShown = false;
    state.postBoss = true;
    state.boss = null;
    state.saws = [];
    state.lasers = [];
    state.pingPongs = [];
    state.sawRestTimer = 4;
    state.sawSpawnTimer = 0;
    state.laserTimer = 2.5;
    state.invuln = 1.5;
    state.last = 0;
    hideScreen(ui.victoryScreen);
    updateReviveOffer();
    if (window.ONREDAudio) window.ONREDAudio.playMusic("gameplay");
    return true;
  }

  function exit() {
    state.active = false;
    state.paused = false;
    keys.clear();
    resetJoystick();
    state.vx = 0;
    state.vy = 0;
    hideAllScreens();
    if (ui.pauseButton) ui.pauseButton.style.display = "none";
    if (window.ONREDAudio && typeof window.ONREDAudio.stopMusic === "function") {
      window.ONREDAudio.stopMusic();
    }
    if (ui.mainMenu) ui.mainMenu.classList.remove("hidden");
  }

  // Faixa livre do HUD: a mensagem central termina em y≈179 e a maior serra
  // tem raio 25 — com o centro em y>=205, nenhuma serra cobre score, vidas,
  // HP, energia, recorde ou mensagem.
  const HUD_SAFE_TOP = 205;

  function spawnSaw() {
    const side = Math.floor(Math.random() * 4);
    const pad = TUNING.sawRadius + 8;
    const x = side === 0 ? pad : side === 1 ? getWorldWidth() - pad : rand(pad, getWorldWidth() - pad);
    const y = side === 2 ? HUD_SAFE_TOP : side === 3 ? getWorldHeight() - pad : rand(HUD_SAFE_TOP, getWorldHeight() - pad);
    const roleOrder = ["chase", "intercept", "chase", "flank", "chase", "intercept", "chase", "flank", "chase", "intercept"];
    const roleIndex = state.sawRoleIndex++ % roleOrder.length;
    state.saws.push({
      x, y, r: TUNING.sawRadius + rand(-2, 3),
      angle: rand(0, Math.PI * 2), speed: rand(58, 86), hp: 1, stun: 0,
      role: roleOrder[roleIndex], flankSide: roleIndex % 2 === 0 ? 1 : -1,
      roleOffset: roleIndex
    });
  }

  function desiredSawCount() {
    if (state.time >= 48) return TUNING.maxSaws;
    if (state.time >= 22) return 8;
    return TUNING.initialSaws;
  }

  function spawnZone() {
    const margin = 48;
    state.zones.push({
      x: rand(margin, Math.max(margin, getWorldWidth() - margin)),
      y: rand(85, Math.max(85, getWorldHeight() - 75)),
      r: 22, life: 10, pulse: rand(0, 6.28)
    });
    if (state.zones.length > 4) state.zones.shift();
  }

  function spawnMerge() {
    const margin = 45;
    state.merges.push({
      x: rand(margin, Math.max(margin, getWorldWidth() - margin)),
      y: rand(80, Math.max(80, getWorldHeight() - 55)),
      r: 9, life: 13, pulse: rand(0, 6.28)
    });
    if (state.merges.length > 3) state.merges.shift();
  }

  function spawnLaser() {
    const maxLasers = state.time >= 55 ? 3 : state.time >= 20 ? 2 : 1;
    if (state.lasers.length >= maxLasers) return;
    const moving = Math.hypot(state.vx, state.vy) > 35;
    const leadTime = 0.62;
    const projectedX = clamp(state.x + (moving ? state.vx * leadTime : 0), 24, getWorldWidth() - 24);
    const projectedY = clamp(state.y + (moving ? state.vy * leadTime : 0), 24, getWorldHeight() - 24);
    // O feixe aparece à frente do deslocamento dominante do jogador.
    const axis = moving
      ? (Math.abs(state.vx) >= Math.abs(state.vy) ? "v" : "h")
      : (Math.random() < 0.5 ? "h" : "v");
    const span = axis === "h" ? getWorldWidth() : getWorldHeight();
    const at = axis === "h"
      ? clamp(projectedY, 70, getWorldHeight() - 70)
      : clamp(projectedX, 70, getWorldWidth() - 70);
    // A brecha fica deslocada da trajetória prevista, exigindo uma mudança de rota.
    const safeOffset = Math.min(175, span * 0.22);
    const side = Math.random() < 0.5 ? -1 : 1;
    const projectedAlong = axis === "h" ? projectedX : projectedY;
    const gapCenter = clamp(projectedAlong + safeOffset * side, 55, span - 55);
    state.lasers.push({
      axis, at, gapCenter, gap: TUNING.laserGap,
      phase: "warning", t: TUNING.laserWarning,
      id: Math.random().toString(36).slice(2)
    });
  }

  function activateRandomEffect() {
    // 10% para o efeito negativo raro. Os outros 90% são divididos entre os cinco efeitos escolhidos.
    const roll = Math.random();
    if (roll < 0.10) {
      const side = Math.floor(Math.random() * 4);
      const targetX = state.x, targetY = state.y;
      let x = 0, y = 0;
      const radius = 11;
      if (side === 0) { x = radius; y = rand(radius, getWorldHeight() - radius); }
      else if (side === 1) { x = getWorldWidth() - radius; y = rand(radius, getWorldHeight() - radius); }
      else if (side === 2) { x = rand(radius, getWorldWidth() - radius); y = radius; }
      else { x = rand(radius, getWorldWidth() - radius); y = getWorldHeight() - radius; }
      const dx = targetX - x, dy = targetY - y;
      const length = Math.hypot(dx, dy) || 1;
      state.pingPongs.push({ x, y, vx: dx / length * TUNING.pingPongSpeed,
        vy: dy / length * TUNING.pingPongSpeed, r: radius, life: 7, bounces: 0, maxBounces: 12 });
      state.message = "PING PONG FANTASMA · PERIGO";
      state.messageTimer = 1.4;
      return "pingpong";
    }

    const effects = ["gravity", "ghost", "invert", "freeze"];
    const chosen = effects[Math.floor(Math.random() * effects.length)];
    if (chosen === "gravity") {
      state.effects.gravity = TUNING.gravityDuration;
      state.gravityPoint = { x: rand(getWorldWidth() * 0.25, getWorldWidth() * 0.75),
        y: rand(getWorldHeight() * 0.25, getWorldHeight() * 0.75) };
      state.message = "GRAVIDADE · SERRAS ATRAÍDAS";
    } else if (chosen === "ghost") {
      state.effects.ghost = TUNING.ghostDuration;
      state.message = "FANTASMA · SERRAS NÃO CAUSAM DANO";
    } else if (chosen === "invert") {
      state.effects.invert = TUNING.inversionDuration;
      state.message = "INVERSÃO · CONTROLES ALTERADOS";
    } else if (chosen === "freeze") {
      state.effects.freeze = TUNING.freezeDuration;
      state.message = "TEMPO CONGELADO";
    }
    state.messageTimer = 1.4;
    return chosen;
  }

  function segmentDistanceSquared(px, py, ax, ay, bx, by) {
    const abx = bx - ax, aby = by - ay;
    const lengthSq = abx * abx + aby * aby;
    const t = lengthSq > 0 ? clamp(((px - ax) * abx + (py - ay) * aby) / lengthSq, 0, 1) : 0;
    const dx = px - (ax + abx * t), dy = py - (ay + aby * t);
    return dx * dx + dy * dy;
  }

  function segmentCircleFirstHitT(ax, ay, bx, by, radius) {
    const dx = bx - ax;
    const dy = by - ay;
    const a = dx * dx + dy * dy;
    const c = ax * ax + ay * ay - radius * radius;
    if (c <= 0) return 0;
    if (a <= 0) return null;
    const b = 2 * (ax * dx + ay * dy);
    const discriminant = b * b - 4 * a * c;
    if (discriminant < 0) return null;
    const t = (-b - Math.sqrt(discriminant)) / (2 * a);
    return t >= 0 && t <= 1 ? t : null;
  }

  function updatePingPongs(dt) {
    if (state.effects.freeze > 0) return;
    for (const ball of state.pingPongs) {
      ball.life -= dt;
      // Subpassos curtos mantêm a colisão precisa mesmo em alta velocidade
      // e permitem refletir a trajetória nas quatro paredes da arena.
      const distanceToTravel = Math.hypot(ball.vx, ball.vy) * dt;
      const steps = Math.max(1, Math.ceil(distanceToTravel / 7));
      const stepDt = dt / steps;
      for (let step = 0; step < steps && ball.life > 0; step++) {
        const oldX = ball.x, oldY = ball.y;
        ball.x += ball.vx * stepDt;
        ball.y += ball.vy * stepDt;
        let bounced = false;
        const minX = ball.r, maxX = getWorldWidth() - ball.r;
        const minY = ball.r, maxY = getWorldHeight() - ball.r;
        if (ball.x < minX) {
          ball.x = minX;
          ball.vx = Math.abs(ball.vx);
          bounced = true;
        } else if (ball.x > maxX) {
          ball.x = maxX;
          ball.vx = -Math.abs(ball.vx);
          bounced = true;
        }
        if (ball.y < minY) {
          ball.y = minY;
          ball.vy = Math.abs(ball.vy);
          bounced = true;
        } else if (ball.y > maxY) {
          ball.y = maxY;
          ball.vy = -Math.abs(ball.vy);
          bounced = true;
        }
        if (bounced) {
          ball.bounces = (ball.bounces || 0) + 1;
          ball.flash = 0.12;
          if (ball.bounces >= (ball.maxBounces || 8)) {
            ball.life = 0;
            break;
          }
        }
        ball.flash = Math.max(0, (ball.flash || 0) - stepDt);

        // A bola também é interceptada pelo boss em qualquer subpasso.
        if (state.boss) {
          const bossRadius = ball.r + state.boss.r;
          if (segmentDistanceSquared(state.boss.x, state.boss.y, oldX, oldY, ball.x, ball.y) <= bossRadius * bossRadius) {
            ball.life = 0;
            state.message = "PING PONG · BLOQUEADO PELA SERRA";
            state.messageTimer = 0.7;
            break;
          }
        }
        const hitRadius = ball.r + TUNING.playerRadius;
        if (segmentDistanceSquared(state.x, state.y, oldX, oldY, ball.x, ball.y) <= hitRadius * hitRadius) {
          damage(TUNING.pingPongDamage, "PING PONG FANTASMA · -50 HP", true);
          ball.life = 0;
          break;
        }
      }
    }
    state.pingPongs = state.pingPongs.filter(ball => ball.life > 0);
  }

  function damage(amount, message = "IMPACTO", bypassInvulnerability = false) {
    if ((!bypassInvulnerability && state.invuln > 0) || state.over || state.victory || amount <= 0) return false;
    if (state.shieldHitsRemaining > 0) {
      state.shieldHitsRemaining -= 1;
      state.invuln = 0.9;
      state.message = state.shieldHitsRemaining > 0
        ? "ESCUDO · " + state.shieldHitsRemaining + "/3 GOLPES"
        : "ESCUDO DESTRUÍDO";
      state.messageTimer = 0.9;
      return true;
    }
    state.hp = Math.max(0, state.hp - amount);
    state.invuln = 0.9;
    state.message = message;
    state.messageTimer = 0.65;
    if (state.hp <= 0) {
      state.lives = Math.max(0, state.lives - 1);
      if (state.lives <= 0) {
        state.over = true;
        state.message = "GAME OVER";
        triggerGameOver();
      } else {
        state.hp = TUNING.maxHP;
        state.invuln = 1.8;
        state.lifeLosses += 1;
        state.overloadTimer = 1.15;
        for (let i = 0; i < 12; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 24 + Math.random() * 72;
          state.weaknessParticles.push({
            x: state.x + Math.cos(angle) * 8,
            y: state.y + Math.sin(angle) * 8,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 18,
            life: 0.55 + Math.random() * 0.45,
            maxLife: 1
          });
        }
        // A perda de uma vida não teleporta o jogador: preserva a posição
        // exata do impacto e interrompe somente o movimento.
        state.vx = 0;
        state.vy = 0;
        state.knockbackTime = 0;
        resetJoystick();
        keys.clear();
        state.dashTime = 0;
        state.dashCharged = false;
        state.dashCooldown = 0;
        state.energy = 0;
        state.last = 0;
        state.message = "VIDA PERDIDA";
        state.messageTimer = 1.5;
      }
    }
    return true;
  }

  function startDash() {
    if (!state.active || state.paused || state.over || state.victory ||
        state.dashCooldown > 0 || state.energy < TUNING.dashCost) return false;

    state.dashCharged = state.energy >= TUNING.maxEnergy;
    state.bossDashHit = false;
    state.energy = Math.max(0, state.energy - TUNING.dashCost);
    state.dashTime = TUNING.dashDuration;
    state.dashCooldown = TUNING.dashCooldown;
    button.flash = 0.25;

    // O DASH cancela o empurrão recebido: não reutiliza a velocidade do knockback.
    const wasKnockedBack = state.knockbackTime > 0;
    state.knockbackTime = 0;
    state.dashEffectRolled = false;
    if (wasKnockedBack) {
      state.vx = 0;
      state.vy = 0;
    }
    const length = Math.hypot(state.vx, state.vy);
    if (length > 0) {
      state.vx = state.vx / length * 760;
      state.vy = state.vy / length * 760;
    } else {
      // Parado: usa a última direção apontada. Cima só vale antes de
      // o jogador se mover pela primeira vez na partida.
      state.vx = state.lastDirX * 760;
      state.vy = state.lastDirY * 760;
    }
    state.invuln = Math.max(state.invuln, TUNING.dashDuration + 0.08);
    return true;
  }

  function beginBoss() {
    if (state.boss) return;
    state.boss = {
      x: getWorldWidth() / 2,
      y: Math.max(105, getWorldHeight() * 0.24),
      r: 76,
      hp: TUNING.bossHP,
      maxHP: TUNING.bossHP,
      angle: 0,
      speed: 19,
      dashState: "chase",
      dashTimer: 2.2,
      dashX: 0,
      dashY: 0,
      dashVX: 0,
      dashVY: 0,
      dashHit: false,
      crossCombo: false,
      crossStep: 0,
      crossCooldown: 0
    };
    state.saws = [];
    state.lasers = [];
    state.message = "SERRA GIGANTE · DASH COM 100% DE ENERGIA";
    state.messageTimer = 4;
  }

  function updateLasers(dt) {
    if (state.effects.freeze > 0) return;
    state.laserTimer -= dt;
    if (state.laserTimer <= 0) {
      spawnLaser();
      state.laserTimer = state.time >= 55 ? 1.15 : state.time >= 20 ? 2.1 : TUNING.laserInterval;
    }

    if (state.effects.freeze > 0) return;

    for (const laser of state.lasers) {
      laser.t -= dt;
      if (laser.t <= 0 && laser.phase === "warning") {
        laser.phase = "active";
        laser.t = TUNING.laserActive;
      }
    }
    state.lasers = state.lasers.filter(laser => laser.t > 0);

    for (const laser of state.lasers) {
      if (laser.phase !== "active") continue;
      const along = laser.axis === "h" ? state.x : state.y;
      const across = laser.axis === "h" ? state.y : state.x;
      const inSafeGap = Math.abs(along - laser.gapCenter) <= laser.gap / 2 + TUNING.playerRadius;
      const onBeam = Math.abs(across - laser.at) <= 9 + TUNING.playerRadius;
      if (onBeam && !inSafeGap) {
        damage(TUNING.laserDamage, "LASER · -20 HP");
        break;
      }
    }
  }

  function applyKnockback(sourceX, sourceY, force) {
    if (state.dashTime > 0) return;
    const dx = state.x - sourceX, dy = state.y - sourceY;
    const length = Math.hypot(dx, dy) || 1;
    state.vx = dx / length * force;
    state.vy = dy / length * force;
    state.knockbackTime = 0.22;
  }

  function updateSaws(dt, previousPlayerX, previousPlayerY, dashActiveThisFrame) {
    if (state.effects.freeze > 0) return;
    const desired = desiredSawCount();

    if (!state.boss && state.saws.length === 0) {
      if (state.sawRestTimer <= 0) state.sawRestTimer = 8;
      state.sawRestTimer = Math.max(0, state.sawRestTimer - dt);
      if (state.sawRestTimer === 0) {
        for (let i = 0; i < desired; i++) spawnSaw();
        state.sawSpawnTimer = 6;
      }
      return;
    }

    state.sawRestTimer = 0;
    state.sawSpawnTimer -= dt;
    if (!state.boss && state.saws.length < desired && state.sawSpawnTimer <= 0) {
      spawnSaw();
      state.sawSpawnTimer = 6;
    }

    let sawKillsThisFrame = 0;
    for (const saw of state.saws) {
      if (saw.hp <= 0) continue;
      const previousSawX = saw.x;
      const previousSawY = saw.y;
      saw.angle += dt * 5.2;
      saw.stun = Math.max(0, saw.stun - dt);
      if (saw.stun <= 0) {
        let targetX = state.x;
        let targetY = state.y;

        if (state.effects.gravity > 0 && state.gravityPoint) {
          targetX = state.gravityPoint.x;
          targetY = state.gravityPoint.y;
        } else if (saw.role === "intercept") {
          // Interceptadores miram um ponto à frente da trajetória atual do jogador.
          const lead = 0.72;
          targetX = clamp(state.x + state.vx * lead, saw.r + 12, getWorldWidth() - saw.r - 12);
          targetY = clamp(state.y + state.vy * lead, saw.r + 12, getWorldHeight() - saw.r - 12);
        } else if (saw.role === "flank") {
          // Flanqueadores procuram uma posição lateral, sem convergir para o mesmo ponto.
          const toPlayerX = state.x - saw.x;
          const toPlayerY = state.y - saw.y;
          const toPlayerLength = Math.hypot(toPlayerX, toPlayerY) || 1;
          const sideX = -toPlayerY / toPlayerLength;
          const sideY = toPlayerX / toPlayerLength;
          const offset = 145 + (saw.roleOffset % 3) * 28;
          targetX = clamp(state.x + sideX * offset * saw.flankSide, saw.r + 12, getWorldWidth() - saw.r - 12);
          targetY = clamp(state.y + sideY * offset * saw.flankSide, saw.r + 12, getWorldHeight() - saw.r - 12);
        }

        const dx = targetX - saw.x;
        const dy = targetY - saw.y;
        const length = Math.hypot(dx, dy) || 1;
        saw.x += dx / length * saw.speed * dt;
        saw.y += dy / length * saw.speed * dt;
        // HUD_SAFE_TOP protege apenas o ponto de nascimento. Durante a perseguição,
        // a serra pode atravessar toda a arena, inclusive a faixa superior.
        saw.y = clamp(saw.y, saw.r, getWorldHeight() - saw.r);
      }
      const collisionRadius = saw.r + TUNING.playerRadius +
        (dashActiveThisFrame && state.dashCharged ? TUNING.chargedDashReach : 0);
      const sweptDashHit = dashActiveThisFrame &&
        segmentDistanceSquared(
          0, 0,
          previousPlayerX - previousSawX,
          previousPlayerY - previousSawY,
          state.x - saw.x,
          state.y - saw.y
        ) <= collisionRadius * collisionRadius;
      const touchingPlayer = dashActiveThisFrame
        ? sweptDashHit
        : circleHit(saw, saw.r, state, TUNING.playerRadius);
      if (touchingPlayer) {
        // DASH sempre destrói a serra no contato, inclusive durante o efeito ghost.
        // Ghost só evita dano no movimento normal; não pode cancelar o ataque.
        if (dashActiveThisFrame) {
          saw.hp = 0;
          state.message = "SERRA DESTRUÍDA";
          state.messageTimer = 0.8;
          sawKillsThisFrame++;
        } else if (state.effects.ghost > 0) {
          continue;
        } else {
          if (state.invuln <= 0) applyKnockback(saw.x, saw.y, TUNING.sawKnockback);
          damage(TUNING.sawDamage, "SERRA · -20 HP");
        }
      }
    }

    // Separação reforçada em duas passagens para evitar pilhas mesmo quando
    // várias serras chegam ao mesmo corredor no mesmo frame.
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < state.saws.length; i++) {
        const a = state.saws[i];
        if (a.hp <= 0) continue;
        for (let j = i + 1; j < state.saws.length; j++) {
          const b = state.saws[j];
          if (b.hp <= 0) continue;
          const dx = b.x - a.x, dy = b.y - a.y;
          let length = Math.hypot(dx, dy);
          // Duas serras podem nascer exatamente sobrepostas. Sem direção de
          // separação, dx=dy=0 produz empurrão nulo e elas ficam travadas.
          let nx, ny;
          if (length < 0.001) {
            const angle = ((i + 1) * 2.399963229728653 + (j + 1) * 0.7548776662466927) % (Math.PI * 2);
            nx = Math.cos(angle);
            ny = Math.sin(angle);
            length = 0.001;
          } else {
            nx = dx / length;
            ny = dy / length;
          }
          // Mantém uma folga real para o jogador atravessar entre duas serras.
          const min = a.r + b.r + TUNING.playerRadius * 2 + 10;
          if (length < min) {
            const push = (min - length) * 0.55;
            a.x = clamp(a.x - nx * push, a.r, getWorldWidth() - a.r);
            a.y = clamp(a.y - ny * push, a.r, getWorldHeight() - a.r);
            b.x = clamp(b.x + nx * push, b.r, getWorldWidth() - b.r);
            b.y = clamp(b.y + ny * push, b.r, getWorldHeight() - b.r);
          }
        }
      }
    }

    // Uma única rolagem por evento de DASH, mesmo destruindo várias serras.
    if (sawKillsThisFrame > 0 && !state.dashEffectRolled) {
      state.dashEffectRolled = true;
      activateRandomEffect();
    }
    const beforeFilter = state.saws.length;
    state.saws = state.saws.filter(saw => saw.hp > 0);
    if (beforeFilter > 0 && state.saws.length === 0 && !state.boss) {
      state.hp = TUNING.maxHP;
      if (state.lives < TUNING.maxLives) state.lives += 1;
      state.shieldHitsRemaining = 3;
      state.message = "ONDA CONCLUÍDA · +1 VIDA · HP RESTAURADO · ESCUDO 3 GOLPES";
      state.messageTimer = 2.8;
    }
  }

  function updateBoss(dt, previousPlayerX, previousPlayerY, dashActiveThisFrame) {
    if (!state.boss) return;
    const boss = state.boss;
    const previousBossX = boss.x;
    const previousBossY = boss.y;
    boss.angle += dt * 1.15;
    boss.crossCooldown = Math.max(0, (boss.crossCooldown || 0) - dt);
    const dx = state.x - boss.x;
    const dy = state.y - boss.y;
    const length = Math.hypot(dx, dy) || 1;

    if (boss.dashState === "warning") {
      boss.dashTimer -= dt;
      if (boss.dashTimer <= 0) {
        boss.dashState = "charging";
        boss.dashTimer = 0.42;
        boss.dashVX = boss.dashX * TUNING.bossDashSpeed;
        boss.dashVY = boss.dashY * TUNING.bossDashSpeed;
        boss.dashHit = false;
      }
    } else if (boss.dashState === "cross-gap") {
      boss.dashTimer -= dt;
      if (boss.dashTimer <= 0) {
        // O segundo corte recalcula a mira usando o deslocamento recente do jogador.
        const leadScale = dt > 0 ? TUNING.bossCrossLead / dt : 0;
        const targetX = clamp(state.x + (state.x - previousPlayerX) * leadScale, 24, getWorldWidth() - 24);
        const targetY = clamp(state.y + (state.y - previousPlayerY) * leadScale, 24, getWorldHeight() - 24);
        const aimX = targetX - boss.x;
        const aimY = targetY - boss.y;
        const aimLength = Math.hypot(aimX, aimY) || 1;
        boss.dashX = aimX / aimLength;
        boss.dashY = aimY / aimLength;
        boss.dashState = "charging";
        boss.dashTimer = 0.42;
        boss.dashVX = boss.dashX * TUNING.bossDashSpeed;
        boss.dashVY = boss.dashY * TUNING.bossDashSpeed;
        boss.dashHit = false;
        state.message = "SEGUNDO CORTE · DESVIE!";
        state.messageTimer = 0.55;
      }
    } else if (boss.dashState === "charging") {
      boss.x += boss.dashVX * dt;
      boss.y += boss.dashVY * dt;

      // Ricochete físico e previsível: inverte apenas os eixos que tocaram a parede.
      // A trajetória fica legível e o jogador consegue antecipar o próximo avanço.
      const hitLeft = boss.x < boss.r;
      const hitRight = boss.x > getWorldWidth() - boss.r;
      const hitTop = boss.y < boss.r;
      const hitBottom = boss.y > getWorldHeight() - boss.r;
      if (hitLeft || hitRight || hitTop || hitBottom) {
        boss.x = clamp(boss.x, boss.r, getWorldWidth() - boss.r);
        boss.y = clamp(boss.y, boss.r, getWorldHeight() - boss.r);
        if (hitLeft || hitRight) boss.dashVX = -boss.dashVX;
        if (hitTop || hitBottom) boss.dashVY = -boss.dashVY;
        const dashSpeed = Math.hypot(boss.dashVX, boss.dashVY) || TUNING.bossDashSpeed;
        boss.dashX = boss.dashVX / dashSpeed;
        boss.dashY = boss.dashVY / dashSpeed;
        state.bossBounceX = boss.x;
        state.bossBounceY = boss.y;
        state.bossBounceTimer = 0.32;
        state.message = "RICOCHETE! A SERRA MUDOU DE DIREÇÃO";
        state.messageTimer = 0.65;
      }

      boss.dashTimer -= dt;
      if (!boss.dashHit && circleHit(boss, boss.r, state, TUNING.playerRadius)) {
        boss.dashHit = true;
        if (state.dashTime <= 0) {
          applyKnockback(boss.x, boss.y, TUNING.bossKnockback);
          damage(30, "IMPACTO DO BOSS · -30 HP");
        }
      }
      if (boss.dashTimer <= 0) {
        if (boss.crossCombo && boss.crossStep === 0) {
          boss.crossStep = 1;
          boss.dashState = "cross-gap";
          boss.dashTimer = TUNING.bossCrossGap;
          state.message = "CORTE CRUZADO · SEGUNDO GOLPE!";
          state.messageTimer = TUNING.bossCrossGap;
        } else {
          const completedCrossCut = boss.crossCombo && boss.crossStep === 1;
          boss.crossCombo = false;
          boss.crossStep = 0;
          boss.dashState = "recovery";
          boss.dashTimer = completedCrossCut ? TUNING.bossCrossRecovery : 0.72;
        }
      }
    } else if (boss.dashState === "recovery") {
      boss.dashTimer -= dt;
      if (boss.dashTimer <= 0) {
        boss.dashState = "chase";
        boss.dashTimer = TUNING.bossDashCooldown;
      }
    } else {
      boss.x += dx / length * boss.speed * dt;
      boss.y += dy / length * boss.speed * dt;
      boss.dashTimer -= dt;
      if (boss.dashTimer <= 0) {
        boss.dashState = "warning";
        boss.dashTimer = TUNING.bossDashWarning;
        boss.dashX = dx / length;
        boss.dashY = dy / length;
        boss.crossCombo = boss.hp <= boss.maxHP * 0.70 && boss.crossCooldown <= 0;
        boss.crossStep = 0;
        if (boss.crossCombo) {
          boss.crossCooldown = TUNING.bossCrossCooldown;
          state.message = "CORTE CRUZADO · PREPARE-SE!";
        } else {
          state.message = "BOSS PREPARANDO DASH · DESVIE!";
        }
        state.messageTimer = TUNING.bossDashWarning;
      }
    }

    if (boss.dashState !== "charging" && circleHit(boss, boss.r, state, TUNING.playerRadius)) {
      if (state.dashTime <= 0) {
        if (state.invuln <= 0) applyKnockback(boss.x, boss.y, TUNING.bossKnockback);
        damage(25, "BOSS · -25 HP");
      }
    }

    // Colisão contínua real: calcula o primeiro instante em que o trajeto
    // relativo jogador/boss cruza o círculo de colisão. Ao tocar, interrompe
    // o DASH no ponto de contato, em vez de apenas registrar o dano.
    const bossHitRadius = boss.r + TUNING.playerRadius +
      (state.dashCharged ? TUNING.chargedDashReach : 0);
    const hitT = dashActiveThisFrame && !state.bossDashHit
      ? segmentCircleFirstHitT(
          previousPlayerX - previousBossX,
          previousPlayerY - previousBossY,
          state.x - boss.x,
          state.y - boss.y,
          bossHitRadius
        )
      : null;


    if (hitT !== null) {
      state.bossDashHit = true;
      // Reposiciona no primeiro ponto de contato para nunca atravessar o boss.
      state.x = previousPlayerX + (state.x - previousPlayerX) * hitT;
      state.y = previousPlayerY + (state.y - previousPlayerY) * hitT;
      state.vx = 0;
      state.vy = 0;
      state.dashTime = 0;
      if (state.dashCharged) {
        // O efeito persiste depois que o DASH termina e a carga é consumida.
        state.bossImpactTimer = 0.72;
        state.bossImpactX = boss.x;
        state.bossImpactY = boss.y;
      }
      const charged = state.dashCharged;
      const dealt = charged ? TUNING.bossDashDamage : TUNING.bossNormalDashDamage;
      boss.hp = Math.max(0, boss.hp - dealt);
      if (charged) {
        state.dashCharged = false;
        state.energy = 0;
        state.message = "DASH 100% · IMPACTO AMPLIADO · -" + dealt + " BOSS HP";
      } else {
        state.message = "DASH · -" + dealt + " BOSS HP";
      }
      state.messageTimer = 1.2;
      if (boss.hp <= 0) {
        state.bossDefeated = true;
        state.victory = true;
        state.message = "FASE 2 CONCLUÍDA";
        state.messageTimer = 3;
        state.boss = null;
        state.saws = [];
        state.lasers = [];
        try { localStorage.setItem("onRedPhase3Unlocked", "true"); } catch (_) {}
        triggerVictory();
      }
    }
  }

  function update(dt) {
    if (!state.active || state.paused || state.over || state.victory) return;
    if (window.ONREDModeManager && window.ONREDModeManager.getHeldKeys) {
      keys.clear();
      window.ONREDModeManager.getHeldKeys().forEach(code => keys.add(code));
    }
    const carriedTouch = window.ONREDModeManager && window.ONREDModeManager.getTouchVector
      ? window.ONREDModeManager.getTouchVector() : null;
    if (!joystick.active) {
      joystick.x = carriedTouch ? carriedTouch.x : 0;
      joystick.y = carriedTouch ? carriedTouch.y : 0;
    }
    state.time += dt;
    state.score += dt * 100;
    if (window.ONREDModeManager?.updateLiveRunScore) window.ONREDModeManager.updateLiveRunScore(state.score);
    state.invuln = Math.max(0, state.invuln - dt);
    state.dashCooldown = Math.max(0, state.dashCooldown - dt);
    state.bossImpactTimer = Math.max(0, state.bossImpactTimer - dt);
    state.bossBounceTimer = Math.max(0, state.bossBounceTimer - dt);
    state.overloadTimer = Math.max(0, state.overloadTimer - dt);
    for (const particle of state.weaknessParticles) {
      particle.life -= dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vx *= Math.pow(0.18, dt);
      particle.vy = particle.vy * Math.pow(0.18, dt) + 34 * dt;
    }
    state.weaknessParticles = state.weaknessParticles.filter(particle => particle.life > 0);
    // Snapshot no início do frame: não perder a colisão no último frame
    // quando o contador do DASH chega a zero durante este dt.
    const dashActiveThisFrame = state.dashTime > 0;
    state.dashTime = Math.max(0, state.dashTime - dt);
    button.flash = Math.max(0, button.flash - dt);
    state.messageTimer = Math.max(0, state.messageTimer - dt);
    for (const key of Object.keys(state.effects)) state.effects[key] = Math.max(0, state.effects[key] - dt);
    if (state.effects.gravity <= 0) state.gravityPoint = null;

    const previousPlayerX = state.x;
    const previousPlayerY = state.y;
    let ix = (keys.has("ArrowRight") || keys.has("KeyD") ? 1 : 0) -
             (keys.has("ArrowLeft") || keys.has("KeyA") ? 1 : 0);
    let iy = (keys.has("ArrowDown") || keys.has("KeyS") ? 1 : 0) -
             (keys.has("ArrowUp") || keys.has("KeyW") ? 1 : 0);
    if (hasTouchInput) {
      ix += joystick.x;
      iy += joystick.y;
    }
    if (state.effects.invert > 0) { ix *= -1; iy *= -1; }
    const inputLength = Math.hypot(ix, iy) || 1;
    // Guarda a última direção apontada: o DASH parado usa ela em vez de ir sempre para cima.
    if (Math.hypot(ix, iy) > 0) {
      state.lastDirX = ix / inputLength;
      state.lastDirY = iy / inputLength;
    }
    if (!dashActiveThisFrame && state.knockbackTime <= 0) {
      state.vx = (ix / inputLength) * TUNING.playerSpeed;
      state.vy = (iy / inputLength) * TUNING.playerSpeed;
    }
    state.x = clamp(state.x + state.vx * dt, TUNING.playerRadius, getWorldWidth() - TUNING.playerRadius);
    state.y = clamp(state.y + state.vy * dt, TUNING.playerRadius, getWorldHeight() - TUNING.playerRadius);
    if (!dashActiveThisFrame) {
      if (state.knockbackTime > 0) {
        state.knockbackTime = Math.max(0, state.knockbackTime - dt);
        const damping = Math.pow(0.035, dt);
        state.vx *= damping;
        state.vy *= damping;
      } else {
        state.vx *= Math.pow(0.001, dt);
        state.vy *= Math.pow(0.001, dt);
      }
    }

    state.zoneTimer -= dt;
    if (state.zoneTimer <= 0) {
      spawnZone();
      state.zoneTimer = 5.7;
    }
    state.mergeTimer -= dt;
    if (state.mergeTimer <= 0) {
      spawnMerge();
      state.mergeTimer = TUNING.mergeInterval;
    }

    for (const zone of state.zones) {
      zone.life -= dt;
      zone.pulse += dt * 3;
      if (circleHit(zone, zone.r, state, TUNING.playerRadius)) {
        state.energy = clamp(state.energy + TUNING.energyPerZone, 0, TUNING.maxEnergy);
        zone.life = 0;
        state.message = "ENERGIA +25%";
        state.messageTimer = 0.8;
      }
    }
    state.zones = state.zones.filter(zone => zone.life > 0);

    for (const orb of state.merges) {
      orb.life -= dt;
      orb.pulse += dt * 3.2;
      if (circleHit(orb, orb.r, state, TUNING.playerRadius)) {
        const healed = Math.min(TUNING.mergeHeal, TUNING.maxHP - state.hp);
        if (healed > 0) {
          state.hp += healed;
          state.score += TUNING.mergeScore;
          state.message = "MERGE · +" + healed + " HP · +1000";
        } else {
          state.message = "MERGE · HP COMPLETO";
        }
        orb.life = 0;
        state.messageTimer = 1.1;
      }
    }
    state.merges = state.merges.filter(orb => orb.life > 0);

    updatePingPongs(dt);
    updateSaws(dt, previousPlayerX, previousPlayerY, dashActiveThisFrame);
    updateLasers(dt);
    if (!state.bossDefeated && !state.boss && !state.bossWarningShown && state.time >= TUNING.bossTriggerSeconds) {
      state.bossWarningShown = true;
      state.saws = [];
      state.lasers = [];
      state.pingPongs = [];
      beginBoss();
    }
    if (state.effects.freeze <= 0) updateBoss(dt, previousPlayerX, previousPlayerY, dashActiveThisFrame);

    // Mantém o recorde individual atualizado em tempo real durante o Treino.
    saveBestScore();
  }

  function drawSawShape(x, y, radius, angle, teeth = 24, boss = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = "#168BFF";
    ctx.strokeStyle = boss ? "#D5F0FF" : "#9BD8FF";
    ctx.lineWidth = boss ? 4 : 2;
    ctx.beginPath();
    for (let i = 0; i < teeth * 2; i++) {
      const a = i * Math.PI / teeth;
      const r = i % 2 === 0 ? radius : radius * 0.78;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.28, 0, Math.PI * 2);
    ctx.fillStyle = "#0B2340";
    ctx.fill();
    ctx.strokeStyle = "#B9E6FF";
    ctx.lineWidth = boss ? 3 : 1.5;
    ctx.stroke();
    ctx.restore();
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

  function drawLaser(laser) {
    const warning = laser.phase === "warning";
    const halfGap = laser.gap / 2;
    const start = laser.gapCenter - halfGap;
    const end = laser.gapCenter + halfGap;
    const horizontal = laser.axis === "h";
    const span = horizontal ? getWorldWidth() : getWorldHeight();
    const pulse = 0.82 + Math.sin(state.time * 34 + laser.at * 0.03) * 0.18;

    const drawSegments = (callback) => {
      callback(0, start);
      callback(end, span);
    };

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // A prévia pulsa e converge visualmente para o disparo, sem mudar seu tempo.
    if (warning) {
      const charge = 1 - clamp(laser.t / TUNING.laserWarning, 0, 1);
      ctx.globalAlpha = 0.35 + charge * 0.5;
      ctx.strokeStyle = "#FF263F";
      ctx.lineWidth = 3 + charge * 3;
      ctx.setLineDash([12, 9]);
      ctx.lineDashOffset = -state.time * 24;
      ctx.beginPath();
      drawSegments((a, b) => {
        if (horizontal) { ctx.moveTo(a, laser.at); ctx.lineTo(b, laser.at); }
        else { ctx.moveTo(laser.at, a); ctx.lineTo(laser.at, b); }
      });
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.globalAlpha = 0.22 + charge * 0.24;
      ctx.fillStyle = "#FF3948";
      if (horizontal) {
        ctx.fillRect(start - 2, laser.at - 13, 4, 26);
        ctx.fillRect(end - 2, laser.at - 13, 4, 26);
      } else {
        ctx.fillRect(laser.at - 13, start - 2, 26, 4);
        ctx.fillRect(laser.at - 13, end - 2, 26, 4);
      }
    } else {
      ctx.globalCompositeOperation = "lighter";

      // Halo largo, corpo vermelho e núcleo branco criam profundidade de feixe.
      ctx.globalAlpha = 0.42 * pulse;
      ctx.strokeStyle = "#FF102F";
      ctx.lineWidth = 34;
      ctx.shadowColor = "#FF1838";
      ctx.shadowBlur = 34;
      ctx.beginPath();
      drawSegments((a, b) => {
        if (horizontal) { ctx.moveTo(a, laser.at); ctx.lineTo(b, laser.at); }
        else { ctx.moveTo(laser.at, a); ctx.lineTo(laser.at, b); }
      });
      ctx.stroke();

      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = "#FF263F";
      ctx.lineWidth = 17;
      ctx.shadowBlur = 20;
      ctx.beginPath();
      drawSegments((a, b) => {
        if (horizontal) { ctx.moveTo(a, laser.at); ctx.lineTo(b, laser.at); }
        else { ctx.moveTo(laser.at, a); ctx.lineTo(laser.at, b); }
      });
      ctx.stroke();

      ctx.globalAlpha = 0.98;
      ctx.strokeStyle = "#FFF2F4";
      ctx.lineWidth = 4;
      ctx.shadowColor = "#FFFFFF";
      ctx.shadowBlur = 11;
      ctx.beginPath();
      drawSegments((a, b) => {
        if (horizontal) { ctx.moveTo(a, laser.at); ctx.lineTo(b, laser.at); }
        else { ctx.moveTo(laser.at, a); ctx.lineTo(laser.at, b); }
      });
      ctx.stroke();

      // Terminais luminosos deixam a abertura segura claramente delimitada.
      ctx.shadowBlur = 15;
      ctx.fillStyle = "#FFFFFF";
      if (horizontal) {
        ctx.fillRect(start - 2, laser.at - 9, 4, 18);
        ctx.fillRect(end - 2, laser.at - 9, 4, 18);
      } else {
        ctx.fillRect(laser.at - 9, start - 2, 18, 4);
        ctx.fillRect(laser.at - 9, end - 2, 18, 4);
      }
    }
    ctx.restore();
  }

  function drawHealthHUD() {
    const x = 22;
    const y = 74;
    const lifeRadius = 7;
    const spacing = 23;
    for (let i = 0; i < TUNING.maxLives; i++) {
      const lifeX = x + lifeRadius + i * spacing;
      ctx.beginPath();
      ctx.arc(lifeX, y, lifeRadius, 0, Math.PI * 2);
      if (i < state.lives) {
        ctx.shadowColor = "#FF303F";
        ctx.shadowBlur = 10;
        ctx.fillStyle = "#FF303F";
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.arc(lifeX, y - lifeRadius * 0.35, lifeRadius * 0.24, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255,255,255,.7)";
        ctx.fill();
      } else {
        ctx.fillStyle = "#54232B";
        ctx.fill();
      }
    }

    const barX = x;
    const barY = y + 25;
    const barWidth = 125;
    const barHeight = 9;
    const ratio = clamp(state.hp / TUNING.maxHP, 0, 1);
    ctx.fillStyle = "#303743";
    ctx.fillRect(barX, barY, barWidth, barHeight);
    if (ratio > 0) {
      ctx.shadowColor = "#FF303F";
      ctx.shadowBlur = 10;
      ctx.fillStyle = "#FF303F";
      ctx.fillRect(barX, barY, barWidth * ratio, barHeight);
      ctx.shadowBlur = 0;
    }
    ctx.strokeStyle = "rgba(255,255,255,.15)";
    ctx.lineWidth = 1;
    ctx.strokeRect(barX, barY, barWidth, barHeight);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 10px Arial";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("HP", barX, barY + 19);
    ctx.textAlign = "right";
    ctx.fillText(Math.ceil(state.hp) + "/80", barX + barWidth, barY + 19);
    ctx.textAlign = "left";
    ctx.fillStyle = "#AAB4C3";
    ctx.fillText("ENERGIA " + Math.floor(state.energy) + "%", barX, barY + 35);
    ctx.fillStyle = "#303743";
    ctx.fillRect(barX, barY + 42, barWidth, 5);
    ctx.fillStyle = "#168BFF";
    ctx.fillRect(barX, barY + 42, barWidth * state.energy / TUNING.maxEnergy, 5);

    // Recorde individual da Fase 2, abaixo do indicador de energia.
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.font = "bold 9px Arial";
    ctx.fillStyle = "#AAB4C3";
    ctx.fillText("RECORDE " + String(state.best).padStart(6, "0"), barX, barY + 59);
    ctx.textBaseline = "middle";
  }

  // Mesmo quadrado preenchido por carga usado pelo Perfect Timing da Fase 1.
  // Na Fase 2, a carga representa a recarga do DASH.
  function drawJoystick() {
    if (!hasTouchInput) return;
    ctx.beginPath();
    ctx.arc(joystick.baseX, joystick.baseY, joystick.radius, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(180,180,180,0.3)";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(joystick.knobX, joystick.knobY, joystick.knobRadius, 0, Math.PI * 2);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();
  }

  function drawDashButton() {
    const x = button.x, y = button.y, size = button.size;
    const padding = 5;
    const innerSize = size - padding * 2;
    const charge = 1 - clamp(state.dashCooldown / TUNING.dashCooldown, 0, 1);
    const fillHeight = innerSize * charge;

    ctx.fillStyle = "#101820";
    ctx.fillRect(x, y, size, size);
    ctx.fillStyle = charge >= 1 ? "#168BFF" : "#07539C";
    ctx.fillRect(x + padding, y + size - padding - fillHeight, innerSize, fillHeight);
    ctx.strokeStyle = button.flash > 0 ? "#FFFFFF" : "#168BFF";
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, size, size);

    ctx.fillStyle = "#FFFFFF";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold 11px Arial";
    let label;
    if (state.dashCooldown > 0) label = state.dashCooldown.toFixed(1) + "s";
    else if (state.energy >= TUNING.dashCost) label = "DASH";
    else label = "ENERGY";
    ctx.fillText(label, x + size / 2, y + size / 2 - 1);
    if (state.dashCooldown <= 0 && state.energy < TUNING.dashCost) {
      ctx.font = "bold 9px Arial";
      ctx.fillText(state.energy + "/" + TUNING.dashCost, x + size / 2, y + size / 2 + 13);
    }
  }

  function draw() {
    const w = getWorldWidth(), h = getWorldHeight();
    ctx.clearRect(0, 0, w, h);

    // Mesmo fundo hexagonal da Fase 1, preservando a identidade visual.
    ctx.fillStyle = "#03060d";
    ctx.fillRect(0, 0, w, h);

    const hexSize = 28;
    const hexWidth = Math.sqrt(3) * hexSize;
    const hexHeight = hexSize * 1.5;

    for (let row = -1; row < h / hexHeight + 2; row++) {
      for (let col = -1; col < w / hexWidth + 2; col++) {
        const x = col * hexWidth + (row % 2) * hexWidth / 2;
        const y = row * hexHeight;

        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const angle = (Math.PI / 180) * (60 * i - 30);
          const px = x + hexSize * Math.cos(angle);
          const py = y + hexSize * Math.sin(angle);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = "#16080D";
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 38, 63, 0.28)";
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    for (const zone of state.zones) {
      ctx.beginPath();
      ctx.arc(zone.x, zone.y, zone.r + Math.sin(zone.pulse) * 2, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(22,139,255,.18)";
      ctx.fill();
      ctx.strokeStyle = "#58BFFF";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "bold 10px Arial";
      ctx.textAlign = "center";
      ctx.fillText("+25", zone.x, zone.y + 4);
    }

    state.merges.forEach(drawMerge);
    state.lasers.forEach(drawLaser);
    for (const ball of state.pingPongs) {
      ctx.save();
      ctx.strokeStyle = "#FF263F";
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      ctx.shadowColor = "#FF263F";
      ctx.shadowBlur = 20;
      ctx.beginPath();
      ctx.moveTo(ball.x - ball.vx * 0.045, ball.y - ball.vy * 0.045);
      ctx.lineTo(ball.x, ball.y);
      ctx.stroke();
      if (ball.bounces > 0 || ball.flash > 0) {
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, ball.r + 8 + Math.sin(state.time * 38) * 3, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(255,65,82,.95)";
        ctx.lineWidth = ball.flash > 0 ? 4 : 2.5;
        ctx.shadowBlur = 24;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
      ctx.fillStyle = "#FFFFFF";
      ctx.shadowColor = "#FF263F";
      ctx.shadowBlur = ball.flash > 0 ? 34 : 25;
      ctx.fill();
      ctx.restore();
    }
    state.saws.forEach(saw => drawSawShape(saw.x, saw.y, saw.r, saw.angle));

    // DASH 100%: campo elétrico, arcos ramificados e rastro de energia.
    if (state.dashTime > 0 && state.dashCharged) {
      const t = state.time * 34;
      const pulse = 1 + Math.sin(t * 0.7) * 0.12;
      const dir = Math.atan2(state.vy, state.vx);
      ctx.save();
      ctx.translate(state.x, state.y);
      ctx.rotate(dir);
      ctx.globalCompositeOperation = "lighter";
      const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, 62 * pulse);
      aura.addColorStop(0, "rgba(255,255,255,.95)");
      aura.addColorStop(0.22, "rgba(54,215,255,.72)");
      aura.addColorStop(1, "rgba(22,139,255,0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, 62 * pulse, 0, Math.PI * 2);
      ctx.fill();
      for (let bolt = 0; bolt < 8; bolt++) {
        const angle = bolt * Math.PI / 4 + Math.sin(t + bolt) * 0.18;
        const length = 35 + 22 * Math.sin(t * 0.8 + bolt * 2);
        ctx.save();
        ctx.rotate(angle - dir);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        for (let p = 1; p <= 5; p++) {
          const x = length * p / 5;
          const y = (Math.sin(t + bolt * 7 + p * 2.4) * 9) * (p === 5 ? 0.3 : 1);
          ctx.lineTo(x, y);
        }
        ctx.strokeStyle = bolt % 2 ? "#FFFFFF" : "#45E8FF";
        ctx.lineWidth = bolt % 2 ? 2.5 : 4;
        ctx.shadowColor = "#36D7FF";
        ctx.shadowBlur = 18;
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }

    if (state.boss) {
      const boss = state.boss;
      if (boss.dashState === "warning" || boss.dashState === "cross-gap") {
        ctx.save();
        ctx.strokeStyle = "rgba(255,48,63,.9)";
        ctx.lineWidth = 5;
        ctx.setLineDash([12, 8]);
        ctx.beginPath();
        ctx.moveTo(boss.x, boss.y);
        ctx.lineTo(boss.x + boss.dashX * Math.max(w, h) * 1.4,
          boss.y + boss.dashY * Math.max(w, h) * 1.4);
        ctx.stroke();
        ctx.restore();
      }
      if (boss.dashState === "charging") {
        ctx.save();
        ctx.strokeStyle = "rgba(255,55,70,.42)";
        ctx.lineWidth = 3;
        ctx.setLineDash([7, 9]);
        ctx.beginPath();
        ctx.moveTo(boss.x - boss.dashX * 42, boss.y - boss.dashY * 42);
        ctx.lineTo(boss.x - boss.dashX * 118, boss.y - boss.dashY * 118);
        ctx.stroke();
        ctx.restore();
      }
      drawSawShape(boss.x, boss.y, boss.r, boss.angle, 32, true);
      // Título e barra com folga: antes o título encostava no topo da barra.
      ctx.fillStyle = "#263648";
      ctx.fillRect(w * 0.2, 51, w * 0.6, 10);
      ctx.fillStyle = "#168BFF";
      ctx.fillRect(w * 0.2, 51, w * 0.6 * (boss.hp / boss.maxHP), 10);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "bold 11px Arial";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("SERRA GIGANTE", w / 2, 43);
    }

    // Pulso no ponto de ricochete para comunicar a mudança de direção.
    if (state.bossBounceTimer > 0) {
      const progress = 1 - state.bossBounceTimer / 0.32;
      ctx.save();
      ctx.globalAlpha = 1 - progress;
      ctx.strokeStyle = "#FF5364";
      ctx.lineWidth = 3;
      ctx.shadowColor = "#FF263F";
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(state.bossBounceX, state.bossBounceY, 12 + progress * 42, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Efeito de impacto renderizado DEPOIS do boss para não ficar escondido
    // pela serra. Continua visível mesmo após consumir o DASH 100%.
    if (state.bossImpactTimer > 0) {
      const progress = 1 - state.bossImpactTimer / 0.72;
      const fade = 1 - progress;
      const radius = 28 + progress * 118;
      const pulse = 1 + Math.sin(state.time * 70) * 0.08;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const flash = ctx.createRadialGradient(state.bossImpactX, state.bossImpactY, 2,
        state.bossImpactX, state.bossImpactY, radius * pulse);
      flash.addColorStop(0, "rgba(255,255,255," + (0.9 * fade) + ")");
      flash.addColorStop(0.22, "rgba(54,215,255," + (0.58 * fade) + ")");
      flash.addColorStop(1, "rgba(22,139,255,0)");
      ctx.fillStyle = flash;
      ctx.beginPath();
      ctx.arc(state.bossImpactX, state.bossImpactY, radius * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(state.bossImpactX, state.bossImpactY, radius, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(190,248,255," + fade + ")";
      ctx.lineWidth = 7 * fade + 1;
      ctx.shadowColor = "#36D7FF";
      ctx.shadowBlur = 30;
      ctx.stroke();
      for (let bolt = 0; bolt < 12; bolt++) {
        const angle = bolt * Math.PI / 6 + state.time * 3;
        const inner = 18 + progress * 28;
        const outer = radius * (0.72 + 0.18 * Math.sin(state.time * 45 + bolt));
        ctx.beginPath();
        ctx.moveTo(state.bossImpactX + Math.cos(angle) * inner,
          state.bossImpactY + Math.sin(angle) * inner);
        ctx.lineTo(state.bossImpactX + Math.cos(angle + 0.12) * outer,
          state.bossImpactY + Math.sin(angle + 0.12) * outer);
        ctx.strokeStyle = bolt % 2 ? "rgba(255,255,255," + fade + ")" : "rgba(54,215,255," + fade + ")";
        ctx.lineWidth = bolt % 2 ? 3 : 5;
        ctx.stroke();
      }
      ctx.restore();
    }

    if (state.dashTime > 0 && state.dashCharged) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.beginPath();
      ctx.arc(state.x, state.y, 25 + Math.sin(state.time * 55) * 4, 0, Math.PI * 2);
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 3;
      ctx.shadowColor = "#36D7FF";
      ctx.shadowBlur = 25;
      ctx.stroke();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(state.x, state.y, TUNING.playerRadius, 0, Math.PI * 2);
    const colorRatio = clamp(state.energy / TUNING.maxEnergy, 0, 1);
    ctx.fillStyle = state.overloadTimer > 0 ? (Math.sin(state.time * 38) > 0 ? "#FFFFFF" : "#FF1832") :
      state.shieldHitsRemaining > 0 ? "#168BFF" : "rgb(255," +
      Math.round(107 + (255 - 107) * colorRatio) + "," +
      Math.round(112 + (255 - 112) * colorRatio) + ")";
    ctx.save();
    const weaknessRatio = clamp(state.lifeLosses / 3, 0, 1);
    ctx.globalAlpha = 1 - weaknessRatio * 0.18;
    ctx.shadowColor = state.shieldHitsRemaining > 0 ? "#58BFFF" : (weaknessRatio > 0 ? "#A52A35" : ctx.fillStyle);
    ctx.shadowBlur = state.shieldHitsRemaining > 0 ? 22 : (state.dashTime > 0 ? 24 : 10 - weaknessRatio * 7);
    ctx.fill();
    ctx.restore();
    if (state.shieldHitsRemaining > 0) {
      ctx.beginPath();
      ctx.arc(state.x, state.y, TUNING.playerRadius + 5, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(88,191,255,.9)";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
    if (state.invuln > 0 && Math.floor(state.time * 16) % 2 === 0) {
      ctx.beginPath();
      ctx.arc(state.x, state.y, TUNING.playerRadius + 5, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(255,255,255,.65)";
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Enfraquecimento: aura discreta e instável, sem clarão ou raios de ativação.
    const weaknessAuraRatio = clamp(state.lifeLosses / 3, 0, 1);
    if (weaknessAuraRatio > 0) {
      ctx.save();
      ctx.globalAlpha = 0.16 + weaknessAuraRatio * 0.12;
      ctx.strokeStyle = "#9D3540";
      ctx.lineWidth = 1.5 + weaknessRatio;
      ctx.setLineDash([5, 7]);
      ctx.beginPath();
      ctx.arc(state.x, state.y, 25 + Math.sin(state.time * 7) * (2 + weaknessAuraRatio * 2), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    if (state.weaknessParticles.length) {
      ctx.save();
      for (const particle of state.weaknessParticles) {
        ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife) * 0.55;
        ctx.fillStyle = "#A94750";
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, 1.5 + particle.life * 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    if (state.overloadTimer > 0) {
      const fade = state.overloadTimer / 1.15;
      ctx.save();
      ctx.globalAlpha = 0.2 * fade;
      ctx.strokeStyle = "#A94750";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(state.x, state.y, 22 + (1 - fade) * 17, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 18px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText(String(window.ONREDModeManager ? window.ONREDModeManager.getDisplayScore(state.score) : Math.floor(state.score)).padStart(6, "0"), w / 2, 18);

    // PREPARAÇÃO PARA O BOSS: barra e aviso seguem o relógio da fase.
    if (!state.boss && !state.bossDefeated) {
      const appearanceFromSeconds = 50;
      const blinkAtSeconds = TUNING.bossTriggerSeconds - 20;
      const ratio = clamp(state.time / TUNING.bossTriggerSeconds, 0, 1);

      if (state.time >= appearanceFromSeconds) {
        ctx.save();
        ctx.fillStyle = "rgba(48, 55, 67, 0.72)";
        ctx.fillRect(0, 6, w, 4);
        ctx.globalAlpha = state.time >= blinkAtSeconds
          ? (Math.sin(Date.now() / 250) > 0 ? 1 : 0.35)
          : 0.95;
        ctx.fillStyle = "#168BFF";
        ctx.shadowColor = "#168BFF";
        ctx.shadowBlur = 8;
        ctx.fillRect(0, 6, w * ratio, 4);
        ctx.restore();

        ctx.save();
        ctx.fillStyle = "#8CCBFF";
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.font = "bold 10px Arial";
        ctx.shadowColor = "#168BFF";
        ctx.shadowBlur = 9;
        ctx.fillText("O INIMIGO SE APROXIMA", w / 2, 44);
        ctx.restore();
      }
    }

    drawHealthHUD();
    drawJoystick();
    drawDashButton();

    if (state.messageTimer > 0) {
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "bold 13px Arial";
      ctx.fillStyle = "#FFFFFF";
      // Linha própria abaixo do RECORDE (148): antes a mensagem era desenhada
      // em h*0.17, por cima das linhas de HP/energia/recorde do HUD.
      ctx.fillText(state.message, w / 2, 172);
    }

// Game Over usa a tela HTML compartilhada da Fase 1.
    // Não desenhar uma segunda tela no Canvas quando state.over for true.
    if (state.paused || state.victory) {
      ctx.fillStyle = "rgba(0,0,0,.76)";
      ctx.fillRect(0, 0, w, h);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 28px Arial";
      ctx.fillText(state.paused ? "PAUSADO" : "FASE 2 CONCLUÍDA", w / 2, h / 2 - 28);
      ctx.font = "bold 13px Arial";
      ctx.fillStyle = "#58BFFF";
      ctx.fillText("Toque para " + (state.paused ? "continuar" : "reiniciar"), w / 2, h / 2 + 8);
      ctx.fillText("ESC para voltar ao menu", w / 2, h / 2 + 32);
    }
  }

  function frame(ts) {
    if (!state.active) return;
    const dt = state.last ? Math.min((ts - state.last) / 1000, 0.04) : 0;
    state.last = ts;
    update(dt);
    draw();
    requestAnimationFrame(frame);
  }

  function syncCanvasForPhaseTwo() {
    // Replica a estratégia da Fase 1: viewport em CSS pixels, mundo lógico
    // proporcional ao perfil e um único transform DPR × escala.
    if (window.ONREDWorld && typeof window.ONREDWorld.resize === "function") {
      window.ONREDWorld.resize();
    }

    const dpr = Number(window.devicePixelRatio) || 1;
    const scale = getWorldScale();
    const width = Math.max(1, window.innerWidth);
    const height = Math.max(1, window.innerHeight);

    canvas.style.position = "fixed";
    canvas.style.left = "0";
    canvas.style.top = "0";
    canvas.style.zIndex = "0";
    canvas.style.pointerEvents = "auto";
    canvas.style.display = "block";
    canvas.style.margin = "0";
    canvas.style.padding = "0";
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";

    const pixelWidth = Math.round(width * dpr);
    const pixelHeight = Math.round(height * dpr);
    if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
    if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
  }

  function launch() {
    if (window.ONREDModeManager) window.ONREDModeManager.consumeLaunch();
    const startLoop = !state.active;
    syncCanvasForPhaseTwo();
    reset();
    hideAllScreens();
    if (ui.mainMenu) ui.mainMenu.classList.add("hidden");
    if (ui.pauseButton) ui.pauseButton.style.display = "flex";
    if (window.ONREDAudio) window.ONREDAudio.playMusic("gameplay");
    if (startLoop) requestAnimationFrame(frame);
  }


  if (ui.pauseButton) {
    ui.pauseButton.addEventListener("click", event => {
      if (!state.active) return;
      event.preventDefault();
      pauseGame();
    });
  }
  // Estes botões são compartilhados com a Fase 1. Capturamos o clique
  // antes dos listeners do runtime principal para impedir ações duplicadas.
  function bindPhaseTwoAction(element, action) {
    if (!element) return;
    element.addEventListener("click", event => {
      if (!state.active) return;
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      action();
    }, true);
  }
  bindPhaseTwoAction(ui.resumeButton, resumeGame);
  bindPhaseTwoAction(ui.pauseRestartButton, launch);
  bindPhaseTwoAction(ui.pauseMenuButton, exit);
  bindPhaseTwoAction(ui.reviveButton, async function onReviveButtonClick() {
    const available = state.revivesUsed < 1 ||
      (state.bossDefeated && state.revivesUsed < 2);
    if (!state.active || !state.over || !available) return;
    if (ui.reviveButton.disabled) return;
    ui.reviveButton.disabled = true;
    try {
      const granted = window.ONREDPlaygama && typeof window.ONREDPlaygama.showRewardedAd === "function"
        ? await window.ONREDPlaygama.showRewardedAd("revive")
        : true;
      if (granted) reviveGame();
    } finally {
      ui.reviveButton.disabled = false;
    }
  });
  bindPhaseTwoAction(ui.retryButton, launch);
  bindPhaseTwoAction(ui.gameOverMenuButton, exit);
  bindPhaseTwoAction(ui.victoryRetryButton, continueAfterBoss);
  bindPhaseTwoAction(ui.victoryMenuButton, exit);

  // O botão é compartilhado com a Fase 1. A checagem por coordenada
  // mantém o comportamento correto mesmo quando o canvas captura outro toque.
  document.addEventListener("pointerdown", event => {
    if (!state.active || state.paused || state.over || state.victory || !ui.pauseButton) return;
    const rect = ui.pauseButton.getBoundingClientRect();
    const x = event.clientX, y = event.clientY;
    if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) return;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    pauseGame();
  }, true);

  // Captura antes do listener global da Fase 1, sem alterar o runtime dela.
  window.addEventListener("keydown", event => {
    if (!state.active) return;
    if (event.code === "Escape" || event.code === "KeyP") {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      if (state.over || state.victory) {
        if (event.code === "Escape") exit();
      } else if (state.paused) {
        resumeGame();
      } else {
        pauseGame();
      }
      return;
    }
    if (state.paused || state.over || state.victory) {
      if (event.code === "Enter" && state.over) launch();
      else if (event.code === "Enter" && state.victory) continueAfterBoss();
      return;
    }
    keys.add(event.code);
    if (event.code === "ShiftLeft" || event.code === "ShiftRight") startDash();
  }, true);
  window.addEventListener("keyup", event => keys.delete(event.code));

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && state.active && !state.paused && !state.over && !state.victory) {
      pauseGame();
    }
  });

  canvas.addEventListener("pointerdown", event => {
    if (!state.active || state.paused || state.over || state.victory) return;
    const pos = getCanvasPosition(event);
    const hitPadding = 12;
    const onDashButton =
      pos.x >= button.x - hitPadding && pos.x <= button.x + button.size + hitPadding &&
      pos.y >= button.y - hitPadding && pos.y <= button.y + button.size + hitPadding;
    if (onDashButton) {
      event.preventDefault();
      startDash();
      return;
    }
    if (!hasTouchInput || joystick.active ||
        (event.pointerType !== "touch" && event.pointerType !== "pen")) return;
    const split = getWorldWidth() / 2;
    const onSelectedSide = joystick.side === "right" ? pos.x >= split : pos.x < split;
    if (!onSelectedSide) return;
    // Mantém a liberdade do analógico flutuante dentro do lado escolhido.
    joystick.baseX = clamp(pos.x, 60, getWorldWidth() - 60);
    joystick.baseY = clamp(pos.y, 60, getWorldHeight() - 60);
    event.preventDefault();
    joystick.active = true;
    joystick.pointerId = event.pointerId;
    try { canvas.setPointerCapture(event.pointerId); } catch (_) {}
    updateJoystick(event);
  });

  canvas.addEventListener("pointermove", event => {
    if (!state.active || !joystick.active || joystick.pointerId !== event.pointerId) return;
    event.preventDefault();
    updateJoystick(event);
  });

  const releaseJoystick = event => {
    if (joystick.pointerId === event.pointerId) resetJoystick();
  };
  canvas.addEventListener("pointerup", releaseJoystick);
  canvas.addEventListener("pointercancel", releaseJoystick);

  window.addEventListener("onred:joystick-side-change", () => {
    resetJoystick();
    updateJoystickPosition();
    updateButtonPosition();
  });

  window.addEventListener("resize", () => {
    if (state.active) syncCanvasForPhaseTwo();
    state.x = clamp(state.x || getWorldWidth() / 2, TUNING.playerRadius, getWorldWidth() - TUNING.playerRadius);
    state.y = clamp(state.y || getWorldHeight() / 2, TUNING.playerRadius, getWorldHeight() - TUNING.playerRadius);
    resetJoystick();
    updateJoystickPosition();
    updateButtonPosition();
  });

  updateJoystickPosition();
  updateButtonPosition();
  window.ONREDPhase2Game = {
    start: launch,
    exit,
    getState: () => ({
      ...state,
      inputVector: { x: joystick.x, y: joystick.y, active: joystick.active },
      saws: state.saws.length,
      revivesUsed: state.revivesUsed,
      bossDefeated: state.bossDefeated,
      postBoss: state.postBoss,
      effects: { ...state.effects },
      pingPongs: state.pingPongs.length,
      zones: state.zones.length,
      merges: state.merges.length,
      lasers: state.lasers.length
    })
  };
})();
