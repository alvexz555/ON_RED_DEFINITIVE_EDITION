/*
 * ON RED
 * MAIN GAME
 * Version: 1.3
 *
 * Canvas 2D
 * Joystick virtual
 * Perfect Timing
 * Obstáculos com perseguição e separação
 * Limites físicos da arena
 * Sistema de colisão e dano
 * Feedback visual de impacto
 * Score por sobrevivência + best score
 * Game Over
 * Restart / Main Menu
 */

// ==========================================
// CONFIGURAÇÃO INICIAL
// ==========================================

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// ==========================================
// ONRED WORLD — CAMADA CENTRAL DO MUNDO RESPONSIVO (ETAPA 1)
// ==========================================

function getWorld() {

    if (window.ONREDWorld && typeof window.ONREDWorld.getWorld === "function") {
        return window.ONREDWorld.getWorld();
    }

    return { width: canvas.width, height: canvas.height };
}

function getArena() {

    const world = getWorld();

    return { width: world.width, height: world.height };
}

// ==========================================
// ELEMENTOS DA INTERFACE
// ==========================================

const mainMenu = document.getElementById("mainMenu");
const settingsPanel = document.getElementById("settingsPanel");

const gameOverScreen = document.getElementById("gameOverScreen");
const retryButton = document.getElementById("retryButton");
const reviveButton = document.getElementById("reviveButton");
const reviveUnavailable = document.getElementById("reviveUnavailable");
let revivesUsedThisRun = 0;
let bossVictoryReachedThisRun = false;
const endlessProgression = {
    cycle: 1,
    nextBossTime: 105,
    baseTriggerTime: 105,
    cycleTimeInterval: 100
};
const bossBaseConfig = window.ONREDBossSystem ? window.ONREDBossSystem.getConfig() : { bossHp: 1000, moveSpeed: 45, ray: { interval: 7 }, pong: { white: { interval: 3.4 }, electric: { interval: 6.8 } } };
const gameOverMenuButton = document.getElementById("gameOverMenuButton");
const finalScoreLabel = document.getElementById("finalScore");
const bestScoreGameOverLabel = document.getElementById("bestScoreGameOver");
const victoryFinalScoreLabel = document.getElementById("victoryFinalScore");
const victoryBestScoreLabel = document.getElementById("victoryBestScore");
const menuBestScoreLabel = document.getElementById("bestScore");
const victoryScreen = document.getElementById("victoryScreen");
const victoryRetryButton = document.getElementById("victoryRetryButton");
const victoryMenuButton = document.getElementById("victoryMenuButton");
const pauseButton = document.getElementById("pauseButton");
const pauseScreen = document.getElementById("pauseScreen");
const resumeButton = document.getElementById("resumeButton");
const pauseRestartButton = document.getElementById("pauseRestartButton");
const pauseMenuButton = document.getElementById("pauseMenuButton");

// ==========================================
// SCORE
// ==========================================

const scoreState = {
    value: 0,
    pointsPerSecond: 100,
    storageKey: "onRedBestScore",
    best: 0
};
let elapsedGameTime = 0;

function loadBestScore() {

    try {
        scoreState.best =
            Number(localStorage.getItem(scoreState.storageKey) || 0) || 0;
    } catch (error) {
        scoreState.best = 0;
    }

    return scoreState.best;
}

function saveBestScore(finalScore) {
    // No Modo Clássico, o recorde é único e gerenciado pela campanha.
    if (window.ONREDGameMode?.mode !== "training") return false;
    if (finalScore <= scoreState.best) return false;
    scoreState.best = finalScore;
    // A falha do localStorage não deve impedir a tentativa de espelhar
    // o recorde no armazenamento da Playgama.
    try {
        localStorage.setItem(scoreState.storageKey, String(finalScore));
    } catch (error) {
        console.warn("[ON RED] Não foi possível salvar o recorde local.", error);
    }
    if (window.ONREDPlaygama && typeof window.ONREDPlaygama.saveProgress === "function") {
        window.ONREDPlaygama.saveProgress(scoreState.storageKey, String(finalScore));
    }
    if (typeof window.ONREDRefreshRecords === "function") window.ONREDRefreshRecords();
    return true;
}

function formatScore(value) {
    return String(Math.floor(value)).padStart(6, "0");
}

function refreshBestScoreDisplays() {
    const displayedBest = window.ONREDGameMode?.mode === "original" &&
        window.ONREDModeManager?.getClassicBest
        ? window.ONREDModeManager.getClassicBest()
        : scoreState.best;

    if (bestScoreGameOverLabel) bestScoreGameOverLabel.textContent = formatScore(displayedBest);
    if (victoryBestScoreLabel) victoryBestScoreLabel.textContent = formatScore(displayedBest);
    if (menuBestScoreLabel) menuBestScoreLabel.textContent = formatScore(displayedBest);
}

// ==========================================
// ESTADOS DO JOGO
// ==========================================

const GAME_STATE = {
    MENU: "MENU",
    PLAYING: "PLAYING",
    PAUSED: "PAUSED",
    GAME_OVER: "GAME_OVER",
    VICTORY: "VICTORY"
};

let gameState = GAME_STATE.MENU;
let gameStarted = false;
let loopRunning = false;
let bossPhase = "IDLE";
let scoreFreezeTimer = 0;

// ==========================================
// JOGADOR
// ==========================================

const player = {
    x: 0,
    y: 0,
    radius: 15,
    speed: 3.5
};

// ==========================================
// JOYSTICK
// ==========================================

const joystick = {
    baseX: 115,
    baseY: 0,
    knobX: 115,
    knobY: 0,
    radius: 55,
    knobRadius: 22,
    x: 0,
    y: 0,
    active: false,
    pointerId: null
};

// O joystick é um controle de toque: aparece e responde apenas em
// dispositivos com entrada por toque (celular, tablet, telas híbridas).
// Desktop com teclado/mouse usa o teclado e não vê o joystick.
const hasTouchInput =
    (navigator.maxTouchPoints > 0) ||
    ("ontouchstart" in window);

// ==========================================
// BOTÃO PERFECT TIMING
// ==========================================

const perfectButton = {
    size: 64,
    margin: 28,
    charge: 1,
    cooldown: 5,
    activationFlash: 0,
    x: 0,
    y: 0
};

const perfectWave = { duration: 0.4, timer: 0 };
const perfectTimingConfig = {
    scorePerElimination: 500,
    positiveChance: 0.7,
    playerSpeedBoost: 1.4,
    playerSpeedPenalty: 0.75,
    obstacleSlowdown: 0.75,
    obstacleSpeedBoost: 1.25,
    effectDurations: {
        low_visibility: 10,
        obstacle_slow: 15,
        speed_down: 10,
        obstacle_fast: 5
    }
};
const perfectTimingRuntime = {
    effect: null, effectTimer: 0, feedback: "", feedbackTimer: 0
};

if (window.ONREDHealthSystem &&
    typeof window.ONREDHealthSystem.setDamageListener === "function") {
    window.ONREDHealthSystem.setDamageListener(() => {
        if (window.ONREDAudio) window.ONREDAudio.play("damage", { cooldown: 180 });
        if (perfectTimingRuntime.effect === "speed_up") {
            perfectTimingRuntime.effect = null;
            perfectTimingRuntime.effectTimer = 0;
        }
    });
}

function updatePerfectButtonPosition() {

    // Mantém o botão Perfect Timing no lado oposto ao joystick,
    // evitando sobreposição quando o controle é configurado à direita.
    perfectButton.x = joystick.side === "right"
        ? perfectButton.margin
        : getWorld().width - perfectButton.margin - perfectButton.size;

    perfectButton.y =
        getWorld().height - perfectButton.margin - perfectButton.size;
}

function activatePerfectTiming() {
    if (gameState !== GAME_STATE.PLAYING || perfectButton.charge < 1) return false;

    // Durante a luta do Boss, o Perfect Timing vira rebatida de projétil.
    const boss = window.ONREDBossSystem;
    if (boss && boss.getState().phase === "FIGHT") {
        const parry = boss.tryParry(player);
        if (parry.applied) {
            perfectButton.charge = 0;
            perfectButton.activationFlash = 0.25;
            if (window.ONREDAudio) window.ONREDAudio.play("perfect");
            perfectTimingRuntime.feedback =
                "PERFECT! " + boss.getConfig().damagePerParry + " HITS INBOUND";
            perfectTimingRuntime.feedbackTimer = 1.2;
            return true;
        }
    }

    // O botão só ativa quando um obstáculo está efetivamente encostando no jogador.
    const targetObstacle = findCollidingPerfectObstacle();
    if (!targetObstacle) {
        perfectTimingRuntime.feedback = "WAIT FOR CONTACT";
        perfectTimingRuntime.feedbackTimer = 0.6;
        return false;
    }

    return completePerfectTiming(targetObstacle);
}

function applyPerfectTimingShockwave() {
    // Recupera o impulso radial original do Perfect Timing.
    perfectObstacles.forEach(obstacle => {
        const dx = obstacle.x - player.x;
        const dy = obstacle.y - player.y;
        const distance = Math.hypot(dx, dy) || 1;
        const nx = dx / distance;
        const ny = dy / distance;
        const force = 140 + 340 * (1 - Math.min(distance / 500, 1));

        obstacle.vx = nx * force;
        obstacle.vy = ny * force;
        obstacle.role = "pressure";
    });

    if (ObstacleAI.attacker) {
        ObstacleAI.selectAttacker(perfectObstacles);
    }
}

function applyPerfectTimingEffect() {
    const health = window.ONREDHealthSystem;
    const positive = Math.random() < perfectTimingConfig.positiveChance;
    const choices = positive
        ? ["speed_up", "extra_life", "obstacle_slow"]
        : ["speed_down", "obstacle_fast", "low_visibility"];
    const type = choices[Math.floor(Math.random() * choices.length)];

    const labels = {
        speed_up: "SPEED BOOST +40%",
        extra_life: "EXTRA LIFE",
        obstacle_slow: "OBSTACLES SLOWED",
        speed_down: "SPEED REDUCED",
        obstacle_fast: "OBSTACLES FASTER",
        low_visibility: "ENEMIES HARDER TO SEE"
    };

    if (type === "extra_life") {
        if (health) health.addExtraLife();
        perfectTimingRuntime.effect = null;
        perfectTimingRuntime.effectTimer = 0;
    } else {
        perfectTimingRuntime.effect = type;
        perfectTimingRuntime.effectTimer = type === "speed_up"
            ? 0
            : perfectTimingConfig.effectDurations[type];
    }

    perfectTimingRuntime.feedback = labels[type];
    perfectTimingRuntime.feedbackTimer = 1.5;
    return labels[type];
}

function completePerfectTiming(obstacle) {
    const system = window.ONREDPerfectTimingSystem;
    const health = window.ONREDHealthSystem;
    const collision = window.ONREDCollisionSystem;
    if (!system || !health || !collision || !obstacle || perfectButton.charge < 1) return false;

    const result = system.eliminate(obstacle, perfectObstacles);
    if (!result.applied) return false;

    // Afasta os obstáculos restantes e inicia a proteção contra dano.
    applyPerfectTimingShockwave();
    collision.registerCollision();

    perfectButton.charge = 0;
    perfectButton.activationFlash = 0.25;
    if (window.ONREDAudio) window.ONREDAudio.play("perfect");
    scoreState.value += perfectTimingConfig.scorePerElimination;
    ObstacleAI.updateRoles(perfectObstacles);
    ObstacleAI.selectAttacker(perfectObstacles);

    if (result.collectiveTriggered) {
        const state = health.getState();
        health.heal(state.maxHP - state.hp);
        health.addExtraLife();
        health.addExtraLife();
        perfectTimingRuntime.effect = null;
        perfectTimingRuntime.effectTimer = 0;
        perfectTimingRuntime.feedback = "5/5 ELIMINATED · +2 EXTRA LIVES";
        perfectTimingRuntime.feedbackTimer = 2.5;
    } else {
        const effectLabel = applyPerfectTimingEffect();
        perfectTimingRuntime.feedback =
            "ELIMINATED +" + perfectTimingConfig.scorePerElimination + " · " + effectLabel;
        perfectTimingRuntime.feedbackTimer = 1.8;
    }
    perfectWave.timer = perfectWave.duration;
    return true;
}

function findCollidingPerfectObstacle() {
    const collision = window.ONREDCollisionSystem;
    if (!collision) return null;
    if (window.ONREDPerfectTimingSystem &&
        typeof ONREDPerfectTimingSystem.findImpactTarget === "function") {
        return ONREDPerfectTimingSystem.findImpactTarget(player, perfectObstacles, obstacleConfig.size);
    }
    for (const obstacle of perfectObstacles) {
        if (obstacle.state === "ACTIVE" &&
            collision.checkCollisions(player, [obstacle], obstacleConfig.size)) return obstacle;
    }
    return null;
}

// ==========================================
// SPAWN INICIAL DO JOGADOR
// ==========================================

function spawnPlayer() {

    player.x = getWorld().width / 2;
    player.y = getWorld().height / 2;
}

// ==========================================
// LIMITES DA ARENA
// ==========================================

function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}

function constrainPlayerToArena() {

    const world = getWorld();

    const minX = player.radius;
    const maxX = world.width - player.radius;

    const minY = player.radius;
    const maxY = world.height - player.radius;

    player.x = clamp(player.x, minX, maxX);
    player.y = clamp(player.y, minY, maxY);
}

function constrainObstaclesToArena() {

    const world = getWorld();

    const half = obstacleConfig.size / 2;

    const minX = Math.min(half, world.width / 2);
    const maxX = Math.max(world.width - half, world.width / 2);

    const minY = Math.min(half, world.height / 2);
    const maxY = Math.max(world.height - half, world.height / 2);

    perfectObstacles.forEach(obstacle => {

        obstacle.x = clamp(obstacle.x, minX, maxX);
        obstacle.y = clamp(obstacle.y, minY, maxY);

    });
}

// ==========================================
// CONTROLES DE TOQUE
// ==========================================

function pointerDown(event) {

    if (gameState !== GAME_STATE.PLAYING) return;

    event.preventDefault();

    if (
        event.pointerType !== "touch" &&
        event.pointerType !== "mouse" &&
        event.pointerType !== "pen"
    ) {
        return;
    }

    const pos = getPosition(event);

    const hitboxPadding = 20;

    const insideButton =
        pos.x >= perfectButton.x - hitboxPadding &&
        pos.x <= perfectButton.x + perfectButton.size + hitboxPadding &&
        pos.y >= perfectButton.y - hitboxPadding &&
        pos.y <= perfectButton.y + perfectButton.size + hitboxPadding;

    if (insideButton) {
        activatePerfectTiming();
        return;
    }

    if (joystick.active) return;

    // Sem toque no dispositivo, o joystick não é um controle disponível.
    if (!hasTouchInput) return;

    // Mesmo com tela de toque, o joystick responde apenas a dedo/caneta;
    // o mouse continua livre para o botão de Perfect Timing.
    if (
        event.pointerType !== "touch" &&
        event.pointerType !== "pen"
    ) {
        return;
    }

    const world = getWorld();
    const split = world.width / 2;
    const side = joystick.side === "right" ? "right" : "left";
    const onSelectedSide = side === "right" ? pos.x >= split : pos.x < split;
    if (!onSelectedSide) return;

    // Analógico flutuante: nasce onde o jogador toca, dentro do lado escolhido.
    joystick.baseX = Math.max(60, Math.min(world.width - 60, pos.x));
    joystick.baseY = Math.max(60, Math.min(world.height - 60, pos.y));

    joystick.active = true;
    joystick.pointerId = event.pointerId;

    canvas.setPointerCapture(event.pointerId);

    updateJoystick(event);
}

function pointerMove(event) {

    if (gameState !== GAME_STATE.PLAYING) return;

    if (!joystick.active) return;
    if (event.pointerId !== joystick.pointerId) return;

    event.preventDefault();
    updateJoystick(event);
}

function pointerUp(event) {

    if (event.pointerId !== joystick.pointerId) return;

    resetJoystick();
}

// ==========================================
// ATUALIZAÇÃO DO BOTÃO
// ==========================================

function updatePerfectButton(deltaTime, timerDeltaTime = deltaTime) {
    // Relógios de habilidade usam tempo real; animações/física continuam limitadas pelo frame.
    perfectTimingRuntime.feedbackTimer = Math.max(0, perfectTimingRuntime.feedbackTimer - timerDeltaTime);
    if (perfectTimingRuntime.effectTimer > 0) {
        perfectTimingRuntime.effectTimer = Math.max(
            0,
            perfectTimingRuntime.effectTimer - timerDeltaTime
        );
        if (perfectTimingRuntime.effectTimer <= 0) {
            perfectTimingRuntime.effect = null;
        }
    }

    if (perfectButton.charge < 1) {

        perfectButton.charge +=
            timerDeltaTime / perfectButton.cooldown;

        perfectButton.charge =
            Math.min(perfectButton.charge, 1);
    }

    if (perfectButton.activationFlash > 0) {

        perfectButton.activationFlash -= timerDeltaTime;

        perfectButton.activationFlash =
            Math.max(0, perfectButton.activationFlash);
    }

    if (perfectWave.timer > 0) {

        perfectWave.timer -= timerDeltaTime;

        perfectWave.timer =
            Math.max(0, perfectWave.timer);
    }
}

// ==========================================
// DIMENSÕES DA TELA
// ==========================================

function resizeCanvas() {

    document.documentElement.style.margin = "0";
    document.documentElement.style.padding = "0";
    document.documentElement.style.overflow = "hidden";

    document.body.style.margin = "0";
    document.body.style.padding = "0";
    document.body.style.overflow = "hidden";

    canvas.style.position = "fixed";
    canvas.style.left = "0";
    canvas.style.top = "0";
    canvas.style.zIndex = "0";
    canvas.style.pointerEvents = "auto";
    canvas.style.display = "block";
    canvas.style.margin = "0";
    canvas.style.padding = "0";

    if (window.ONREDWorld && typeof window.ONREDWorld.resize === "function") {
        window.ONREDWorld.resize();
    }

    const world = getWorld();

    // A densidade de obstaculos acompanha a area logica da arena (ETAPA 4).
    updateObstacleDensity();

    const scale = (
        window.ONREDWorld &&
        typeof window.ONREDWorld.getScale === "function"
    )
        ? window.ONREDWorld.getScale()
        : 1;

    const canvasSize = (
        window.ONREDWorld &&
        typeof window.ONREDWorld.getCanvasSize === "function"
    )
        ? window.ONREDWorld.getCanvasSize()
        : { width: Math.round(world.width * scale), height: Math.round(world.height * scale), dpr: 1 };

    canvas.style.width = `${world.width * scale}px`;
    canvas.style.height = `${world.height * scale}px`;

    canvas.width = canvasSize.width;
    canvas.height = canvasSize.height;

    // DPR + escala central: um único transform — a resolução física é
    // (mundo lógico x escala x DPR); o contexto desenha em unidades lógicas.
    if (ctx) {
        ctx.setTransform(canvasSize.dpr * scale, 0, 0, canvasSize.dpr * scale, 0, 0);
    }

    updateJoystickPosition();

    updatePerfectButtonPosition();

    resetJoystick();

    constrainPlayerToArena();
    constrainObstaclesToArena();
    if (window.ONREDHexagonSystem) ONREDHexagonSystem.constrainToArena(getArena());
}

// ==========================================
// FUNÇÕES DO JOYSTICK
// ==========================================

function updateJoystickPosition() {
    const world = getWorld();
    let side = "left";
    try {
        side = localStorage.getItem("onRedJoystickSide") === "right" ? "right" : "left";
    } catch (error) {}
    joystick.side = side;
    joystick.baseX = side === "right" ? world.width - 115 : 115;
    joystick.baseY = world.height - 115;
    if (!joystick.active) {
        joystick.knobX = joystick.baseX;
        joystick.knobY = joystick.baseY;
    }
}

window.addEventListener("onred:joystick-side-change", () => {
    if (joystick.active) resetJoystick();
    updateJoystickPosition();
});

function resetJoystick() {

    // Libera o dedo capturado pelo canvas antes de zerar o controle.
    // Isso impede que um toque iniciado no joystick continue preso
    // ao jogo quando a pausa é aberta com outro dedo.
    const activePointerId = joystick.pointerId;

    if (
        activePointerId !== null &&
        typeof canvas.hasPointerCapture === "function" &&
        canvas.hasPointerCapture(activePointerId)
    ) {
        try {
            canvas.releasePointerCapture(activePointerId);
        } catch (error) {
            // O navegador pode já ter liberado a captura durante pointercancel.
        }
    }

    joystick.x = 0;
    joystick.y = 0;

    joystick.knobX = joystick.baseX;
    joystick.knobY = joystick.baseY;

    joystick.active = false;
    joystick.pointerId = null;
    updateJoystickPosition();
}

function getPosition(event) {

    const rect = canvas.getBoundingClientRect();

    // A entrada chega em pixels de tela (CSS); a lógica do jogo opera em
    // coordenadas de mundo — a escala central converte uma única vez.
    const scale = (
        window.ONREDWorld &&
        typeof window.ONREDWorld.getScale === "function"
    )
        ? window.ONREDWorld.getScale()
        : 1;

    return {
        x: (event.clientX - rect.left) / scale,
        y: (event.clientY - rect.top) / scale
    };
}

function updateJoystick(event) {

    const pos = getPosition(event);

    const dx = pos.x - joystick.baseX;
    const dy = pos.y - joystick.baseY;

    const distance = Math.hypot(dx, dy);

    const limitedDistance = Math.min(
        distance,
        joystick.radius
    );

    if (distance > 0) {

        const angle = Math.atan2(dy, dx);

        joystick.knobX =
            joystick.baseX +
            Math.cos(angle) * limitedDistance;

        joystick.knobY =
            joystick.baseY +
            Math.sin(angle) * limitedDistance;

        const strength = Math.min(
            distance / joystick.radius,
            1
        );

        joystick.x = (dx / distance) * strength;
        joystick.y = (dy / distance) * strength;

    } else {

        joystick.x = 0;
        joystick.y = 0;

        joystick.knobX = joystick.baseX;
        joystick.knobY = joystick.baseY;
    }
}

// ==========================================
// OBSTÁCULOS
// ==========================================

const perfectObstacles = [];

const obstacleConfig = {
    size: 34,
    speed: 85,
    spawnInterval: 1.8,
    maxObstacles: 5
};

const obstacleBaseConfig = {
    speed: obstacleConfig.speed,
    spawnInterval: obstacleConfig.spawnInterval
};

let spawnTimer = 0;

// Recalcula limite de obstaculos simultaneos e intervalo de spawn com base
// na area logica da arena (ETAPA 4 / CORRECAO 4.1). O limite acompanha a densidade
// da area (min/max); o intervalo e adaptativo, preservando a referencia mobile
// (390x844 = 5 obstaculos / 1.8s).
function updateObstacleDensity() {

    const world = getWorld();

    const density = (
        window.ONREDWorld &&
        typeof window.ONREDWorld.getObstacleDensity === "function"
    )
        ? window.ONREDWorld.getObstacleDensity(world.width, world.height)
        : { maxObstacles: obstacleConfig.maxObstacles, spawnInterval: 1.8 };

    obstacleConfig.maxObstacles = density.maxObstacles;
    obstacleConfig.spawnInterval = density.spawnInterval;

    return density;
}

// ==========================================
// CRIAÇÃO DOS OBSTÁCULOS
// ==========================================

function spawnPerfectObstacle() {

    const lifecycle = window.ONREDPerfectTimingSystem
        ? ONREDPerfectTimingSystem.getState()
        : { eliminatedCount: 0 };
    if (perfectObstacles.length + lifecycle.eliminatedCount >= obstacleConfig.maxObstacles) {
        return;
    }

    const side = Math.floor(Math.random() * 4);

    let x;
    let y;

    switch (side) {

        case 0:
            x = Math.random() * getWorld().width;
            y = -40;
            break;

        case 1:
            x = getWorld().width + 40;
            y = Math.random() * getWorld().height;
            break;

        case 2:
            x = Math.random() * getWorld().width;
            y = getWorld().height + 40;
            break;

        case 3:
            x = -40;
            y = Math.random() * getWorld().height;
            break;
    }

    const obstacle = window.ONREDPerfectTimingSystem
        ? ONREDPerfectTimingSystem.registerObstacle({ x, y, vx: 0, vy: 0, role: "pressure" })
        : { x, y, vx: 0, vy: 0, role: "pressure", state: "ACTIVE" };
    perfectObstacles.push(obstacle);

    ObstacleAI.updateRoles(perfectObstacles);

    if (!ObstacleAI.attacker) {
        ObstacleAI.selectAttacker(perfectObstacles);
    }
}

// ==========================================
// ATUALIZAÇÃO DOS OBSTÁCULOS
// ==========================================

function updatePerfectObstacles(deltaTime, timerDeltaTime = deltaTime) {

    spawnTimer += deltaTime;

    if (spawnTimer >= obstacleConfig.spawnInterval) {

        spawnTimer = 0;

        spawnPerfectObstacle();
    }

    if (window.ONREDPerfectTimingSystem) {
        ONREDPerfectTimingSystem.update(timerDeltaTime, getArena(), player, obstacleConfig.size, perfectObstacles);
        ObstacleAI.updateRoles(perfectObstacles);
        if (!ObstacleAI.attacker && perfectObstacles.length) ObstacleAI.selectAttacker(perfectObstacles);
    }

    const effect = perfectTimingRuntime.effect;
    const obstacleSpeedMultiplier = effect === "obstacle_slow"
        ? perfectTimingConfig.obstacleSlowdown
        : effect === "obstacle_fast" ? perfectTimingConfig.obstacleSpeedBoost : 1;

    const repulsions = ObstaclePhysics.calculateRepulsion(
        perfectObstacles,
        obstacleConfig.size
    );

    perfectObstacles.forEach((obstacle, index) => {

        const desired = ObstacleAI.getDesiredVelocity(
            obstacle,
            index,
            player,
            obstacleConfig.speed * obstacleSpeedMultiplier
        );

        const chaseX = desired.x;
        const chaseY = desired.y;

        const repulsion = repulsions[index];

        const desiredX = chaseX + repulsion.x;
        const desiredY = chaseY + repulsion.y;

        const response = Math.min(
            1,
            deltaTime * 8
        );

        obstacle.vx +=
            (desiredX - obstacle.vx) * response;

        obstacle.vy +=
            (desiredY - obstacle.vy) * response;

        obstacle.x += obstacle.vx * deltaTime;
        obstacle.y += obstacle.vy * deltaTime;

    });

    ObstaclePhysics.separate(
        perfectObstacles,
        obstacleConfig.size,
        deltaTime
    );

    constrainObstaclesToArena();
}

// ==========================================
// PROVOCAÇÃO DINÂMICA DA TELA DE DERROTA
// ==========================================

const gameOverTaunts = [
    { title: "JÁ ACABOU?", subtitle: "Você chegou até aqui. Vai parar agora?" },
    { title: "ISSO FOI TUDO?", subtitle: "O ON RED ainda não terminou com você." },
    { title: "QUASE...", subtitle: "Faltou pouco. Mas pouco não conta." },
    { title: "VAI DEIXAR ASSIM?", subtitle: "Tem certeza de que essa foi sua última tentativa?" },
    { title: "AINDA TÁ AÍ?", subtitle: "Respira. A derrota não precisa ser definitiva." },
    { title: "MAIS UMA?", subtitle: "A próxima partida pode mudar tudo." },
    { title: "O CHÃO VENCEU", subtitle: "Ele nem precisou se esforçar tanto." },
    { title: "QUE DECEPÇÃO", subtitle: "Até o inimigo esperava mais resistência." },
    { title: "FOI POR POUCO", subtitle: "E por pouco você continua sendo derrotado." },
    { title: "CADÊ A ESQUIVA?", subtitle: "O perigo avisou. Você que não ouviu." },
    { title: "VOCÊ VIU ISSO?", subtitle: "Porque parece que não viu." },
    { title: "BELO PLANO", subtitle: "Uma pena que sobreviver não fazia parte dele." },
    { title: "O INIMIGO AGRADECE", subtitle: "Sua contribuição para a vitória dele foi essencial." },
    { title: "SEM DESCULPAS", subtitle: "O jogo continua. Sua desculpa pode esperar." },
    { title: "ERA SÓ DESVIAR", subtitle: "Simples na teoria. Vamos tentar de novo na prática?" },
    { title: "DUROU POUCO", subtitle: "O cronômetro mal teve tempo de sentir sua falta." },
    { title: "VOCÊ PISCOU?", subtitle: "O perigo não esperou você abrir os olhos." },
    { title: "NÃO FOI AZAR", subtitle: "Talvez seja hora de mudar sua estratégia." },
    { title: "QUE ENTREGA", subtitle: "Você praticamente abriu a porta para o inimigo." },
    { title: "O ON RED VENCEU", subtitle: "Por enquanto. Não transforme isso em hábito." },
    { title: "TENTATIVA QUESTIONÁVEL", subtitle: "A execução foi corajosa. O resultado, nem tanto." },
    { title: "VOCÊ CONSEGUE MELHOR", subtitle: "Essa partida não é exatamente uma prova disso." },
    { title: "ATÉ QUE TENTOU", subtitle: "Agora tenta sobreviver também." },
    { title: "FOI UM ACIDENTE?", subtitle: "Tudo bem. Você tem outra chance de provar." },
    { title: "O PERIGO ESTAVA NA TELA", subtitle: "Não dá para dizer que ele se escondeu." },
    { title: "MAIS RÁPIDO QUE VOCÊ", subtitle: "Dessa vez, o inimigo pensou primeiro." },
    { title: "NEM DEU TEMPO", subtitle: "Vamos fingir que isso foi aquecimento." },
    { title: "SUA VEZ DE NOVO", subtitle: "O recorde continua fora do seu alcance." },
    { title: "NÃO SE ACOMODE", subtitle: "A derrota já está confortável demais por aqui." },
    { title: "VOCÊ CHAMOU ISSO DE DEFESA?", subtitle: "O inimigo passou direto pela sua estratégia." },
    { title: "FIM DA LINHA?", subtitle: "Ou só mais um motivo para tentar novamente?" },
    { title: "O JOGO NÃO TE DEVE NADA", subtitle: "Mas ainda oferece outra tentativa." },
    { title: "RECOMEÇA E APRENDE", subtitle: "Repetir a mesma jogada não vai mudar o resultado." },
    { title: "AINDA NÃO É SEU DIA", subtitle: "Então faça a próxima tentativa valer." },
    { title: "DERROTA REGISTRADA", subtitle: "Sua revanche continua pendente." },
    { title: "VOCÊ FOI AVISADO", subtitle: "O próximo aviso também não virá com gentileza." }
];

// Saco embaralhado: todas as frases são usadas antes de qualquer repetição.
let gameOverTauntBag = [];
let lastGameOverTauntIndex = -1;

function refillGameOverTauntBag() {
    gameOverTauntBag = gameOverTaunts.map((_, index) => index);
    for (let i = gameOverTauntBag.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [gameOverTauntBag[i], gameOverTauntBag[j]] = [gameOverTauntBag[j], gameOverTauntBag[i]];
    }
    // Evita que a última frase de um ciclo se repita logo no começo do próximo.
    if (gameOverTauntBag.length > 1 && gameOverTauntBag[gameOverTauntBag.length - 1] === lastGameOverTauntIndex) {
        [gameOverTauntBag[0], gameOverTauntBag[gameOverTauntBag.length - 1]] =
            [gameOverTauntBag[gameOverTauntBag.length - 1], gameOverTauntBag[0]];
    }
}

function setGameOverTaunt() {
    const title = document.getElementById("gameOverTitle");
    const subtitle = document.getElementById("gameOverSubtitle");
    if (!title || !subtitle) return;

    if (gameOverTauntBag.length === 0) refillGameOverTauntBag();
    const index = gameOverTauntBag.pop();
    lastGameOverTauntIndex = index;

    const taunt = gameOverTaunts[index];
    title.textContent = taunt.title;
    title.setAttribute("data-text", taunt.title);
    subtitle.textContent = taunt.subtitle;
}
window.ONREDSetGameOverTaunt = setGameOverTaunt;

// ==========================================
// GAME OVER
// ==========================================

function triggerGameOver() {

    if (gameState === GAME_STATE.GAME_OVER) return;

    gameState = GAME_STATE.GAME_OVER;
    if (window.ONREDAudio) {
        window.ONREDAudio.stopMusic();
        window.ONREDAudio.play("gameOver");
    }
    setGameOverTaunt();
    updateReviveOffer();
    if (pauseButton) pauseButton.style.display = "none";

    resetJoystick();

    const finalScore = Math.floor(scoreState.value);
    if (window.ONREDModeManager) window.ONREDModeManager.saveRunScore(finalScore);

    const isRecord = saveBestScore(finalScore);

    // Registro da partida na Playgama (garante um save por partida, mesmo sem novo recorde).
    if (window.ONREDPlaygama && typeof window.ONREDPlaygama.saveLastRun === "function") {
        window.ONREDPlaygama.saveLastRun({
            score: finalScore,
            best: Math.floor(scoreState.best),
            mode: window.ONREDGameMode?.mode || "original",
            phase: 1
        });
    }

    if (finalScoreLabel) {
        finalScoreLabel.textContent = formatScore(
            window.ONREDModeManager
                ? window.ONREDModeManager.getDisplayScore(finalScore)
                : finalScore
        );
    }

    refreshBestScoreDisplays();

    if (gameOverScreen) {
        gameOverScreen.classList.add("active");
        gameOverScreen.setAttribute("aria-hidden", "false");
    }
    // Exibe a oferta depois da tela de Game Over para que ela fique acima dela.
    window.ONREDTutorial?.onGameOver?.();

    // Intersticial somente após o fim da partida, nunca durante gameplay.
    if (window.ONREDPlaygama &&
        typeof window.ONREDPlaygama.showInterstitialAtNaturalBreak === "function") {
        window.ONREDPlaygama.showInterstitialAtNaturalBreak();
    }
}

function triggerVictory() {

    if (window.ONREDAudio) {
        window.ONREDAudio.stopMusic();
        window.ONREDAudio.play("victory");
    }
    const isFirstBossVictory = !bossVictoryReachedThisRun;
    const bonus = window.ONREDBossSystem
        ? window.ONREDBossSystem.getConfig().victoryBonusScore
        : 5000;
    const finalScore = Math.floor(scoreState.value + bonus);

    if (window.ONREDModeManager && window.ONREDModeManager.handlePhaseVictory(1, finalScore)) {
        // Congela a simulação durante a transição: update() só roda com
        // gameState PLAYING, então o jogador não morre atrás da cutscene e
        // o score não infla o recorde. O estado é limpo pelo
        // returnToMainMenu() no fim da transição (aceita VICTORY).
        gameState = GAME_STATE.VICTORY;
        if (pauseButton) pauseButton.style.display = "none";
        return;
    }

    scoreState.value = finalScore;

    saveBestScore(finalScore);
    refreshBestScoreDisplays();

    bossVictoryReachedThisRun = true;
    updateReviveOffer();

    // A tela de vitória é uma apresentação única, após o primeiro Boss.
    // Nos ciclos seguintes, a partida continua automaticamente.
    if (!isFirstBossVictory) {
        prepareNextEndlessCycle();
        if (window.ONREDAudio) window.ONREDAudio.playMusic("gameplay");
        gameState = GAME_STATE.PLAYING;
        gameStarted = true;
        if (pauseButton) pauseButton.style.display = "flex";
        lastFrameTime = 0;
        return;
    }

    // Restaura os textos da Fase 1: a tela de vitória é compartilhada e a
    // Fase 2 reescreve label/título/copy na vitória dela. Sem isso, vencer
    // a Fase 1 depois da Fase 2 mostrava o texto da Fase 2.
    const victoryLabel = victoryScreen?.querySelector(".game-over-label");
    const victoryTitle = victoryScreen?.querySelector(".victory-title");
    const victoryCopy = victoryScreen?.querySelector(".victory-copy strong");
    if (victoryLabel) victoryLabel.textContent = "MODO SOBREVIVÊNCIA INFINITA";
    if (victoryTitle) victoryTitle.innerHTML = "VOCÊ SOBREVIVEU.<br>MAS ISSO NÃO ACABOU.";
    if (victoryCopy) victoryCopy.textContent = "ATÉ ONDE VOCÊ CHEGA?";

    if (victoryFinalScoreLabel) {
        victoryFinalScoreLabel.textContent = formatScore(finalScore);
    }

    gameState = GAME_STATE.VICTORY;
    if (pauseButton) pauseButton.style.display = "none";

    if (victoryScreen) {
        victoryScreen.classList.add("active");
        victoryScreen.setAttribute("aria-hidden", "false");
    }
}

// ==========================================
// SISTEMA DE COLISÃO E DANO
// ==========================================

function handlePlayerCollision() {

    const collision = window.ONREDCollisionSystem;
    const health = window.ONREDHealthSystem;

    if (!collision || !health) return;

    if (gameState !== GAME_STATE.PLAYING) return;

    const healthState = health.getState();

    if (healthState.gameOver) {
        triggerGameOver();
        return;
    }

    // Os obstáculos comuns ficam congelados durante WARNING/FIGHT/DEFEATED.
    // Não podem continuar causando dano fora da arena de combate normal.
    if (window.ONREDBossSystem && window.ONREDBossSystem.getState().phase !== "IDLE") return;

    const targetObstacle = findCollidingPerfectObstacle();
    if (!targetObstacle) return;

    const registered = collision.registerCollision();

    if (!registered) return;

    const result = health.applyDamage(
        collision.getState().damage
    );

    if (!result.applied) return;

    if (result.gameOver) {
        triggerGameOver();
    }
}

// ==========================================
// ATUALIZAÇÃO GERAL
// ==========================================

function update(deltaTime, timerDeltaTime = deltaTime) {

    if (gameState !== GAME_STATE.PLAYING) return;

    if (window.ONREDHealthSystem && typeof window.ONREDHealthSystem.update === "function") {
        window.ONREDHealthSystem.update(deltaTime);
    }

    // SHIFT: solicita Perfect Timing uma única vez por pressionamento.
    if (
        window.ONREDKeyboardController &&
        window.ONREDKeyboardController.consumePerfectTimingRequest(
            gameState === GAME_STATE.PLAYING
        )
    ) {
        activatePerfectTiming();
    }

    // ==========================================
// MOVIMENTO DO JOGADOR
// JOYSTICK + TECLADO
// ==========================================

const keyboard = window.ONREDKeyboardController
    ? window.ONREDKeyboardController.getVector(
        gameState === GAME_STATE.PLAYING
    )
    : { x: 0, y: 0 };

// Combina os dois controles.
const carriedTouch = window.ONREDModeManager && window.ONREDModeManager.getTouchVector
    ? window.ONREDModeManager.getTouchVector()
    : null;
let moveX = (joystick.active ? joystick.x : (carriedTouch ? carriedTouch.x : 0)) + keyboard.x;
let moveY = (joystick.active ? joystick.y : (carriedTouch ? carriedTouch.y : 0)) + keyboard.y;

// Normaliza para impedir velocidade excessiva.
const movementMagnitude = Math.hypot(moveX, moveY);

if (movementMagnitude > 1) {
    moveX /= movementMagnitude;
    moveY /= movementMagnitude;
}

// Aplica o movimento. Após um impacto do Ping Pong, a influência
// do joystick/teclado começa reduzida e retorna gradualmente em 1 segundo.
// O Pong comum fica suspenso durante o Boss. Seu redutor de controle
// também deve ser ignorado, pois o timer desse sistema não avança na luta.
const commonPongControlMultiplier = bossPhase === "IDLE" &&
    window.ONREDPingPong &&
    typeof window.ONREDPingPong.getControlMultiplier === "function"
        ? window.ONREDPingPong.getControlMultiplier()
        : 1;
const bossElectricControlMultiplier = window.ONREDBossSystem && typeof window.ONREDBossSystem.getControlMultiplier === "function" ? window.ONREDBossSystem.getControlMultiplier() : 1;
const controlMultiplier = Math.min(commonPongControlMultiplier, bossElectricControlMultiplier);

const effectSpeedMultiplier = perfectTimingRuntime.effect === "speed_up"
    ? perfectTimingConfig.playerSpeedBoost
    : perfectTimingRuntime.effect === "speed_down" ? perfectTimingConfig.playerSpeedPenalty : 1;
player.x += moveX * player.speed * controlMultiplier * effectSpeedMultiplier * deltaTime * 60;
player.y += moveY * player.speed * controlMultiplier * effectSpeedMultiplier * deltaTime * 60;

    // LIMITES DO JOGADOR

    constrainPlayerToArena();

    // BOSS FINAL DA FASE 1

    let bossPhaseNow = bossPhase;

    if (window.ONREDBossSystem) {

        const previousBossPhase = bossPhase;

        bossPhase = window.ONREDBossSystem.update(
            deltaTime,
            getArena(),
            player,
            window.ONREDHealthSystem,
            window.ONREDCollisionSystem
        ).phase;

        if (window.ONREDHealthSystem && window.ONREDHealthSystem.getState().gameOver) {
            triggerGameOver();
        }

        if (previousBossPhase === "DEFEATED" && bossPhase === "IDLE") {
            triggerVictory();
        }

        if (previousBossPhase !== "FIGHT" && bossPhase === "FIGHT" && window.ONREDAudio) {
            window.ONREDAudio.playMusic("boss");
        }
        bossPhaseNow = bossPhase;
    }

    if (bossPhaseNow === "IDLE") {

    // SISTEMAS DO JOGO (pausados durante a luta do Boss)

    updatePerfectObstacles(deltaTime, timerDeltaTime);

    if (window.ONREDHexagonSystem) {
        ONREDHexagonSystem.update(
            deltaTime, getArena(), player, perfectObstacles, obstacleConfig.size,
            window.ONREDPingPong ? ONREDPingPong.getState() : null
        );
        ONREDHexagonSystem.resolveObstacles(perfectObstacles, obstacleConfig.size);
        ONREDHexagonSystem.resolvePlayer(
            player, window.ONREDHealthSystem, window.ONREDCollisionSystem
        );
        constrainPlayerToArena();
    }
    }

    // BOTÃO DE PERFECT TIMING SEMPRE ATUALIZADO: a rebatida do Boss
    // depende da recarga do cooldown, inclusive durante a luta.

    updatePerfectButton(deltaTime, timerDeltaTime);

    // TEMPO DE SOBREVIVÊNCIA: independente de bônus, MERGE ou Perfect Timing.
    elapsedGameTime += deltaTime;

    // SCORE POR SOBREVIVÊNCIA (freeze só na transição de aviso;
    // a pontuação continua correndo durante a batalha)

    if (scoreFreezeTimer > 0) {
        scoreFreezeTimer -= deltaTime;
    }

    if (scoreFreezeTimer <= 0) {
        scoreState.value += deltaTime * scoreState.pointsPerSecond;
    }

    // DISPARO DO BOSS FINAL (FASE 1) — gatilho exclusivamente por tempo.

    if (
        window.ONREDBossSystem &&
        window.ONREDBossSystem.getState().phase === "IDLE" &&
        elapsedGameTime >= endlessProgression.nextBossTime &&
        window.ONREDBossSystem.shouldStart(elapsedGameTime)
    ) {
        window.ONREDBossSystem.start(getArena(), player);
        scoreFreezeTimer = window.ONREDBossSystem.getConfig().warningDuration;
    }

    // SISTEMA DE COLISÃO SEMPRE ATUALIZADO: a janela de invulnerabilidade
    // precisa expirar também durante a luta do Boss.

    if (window.ONREDCollisionSystem) {

        ONREDCollisionSystem.update(deltaTime);

        handlePlayerCollision();
    }

    if (bossPhaseNow === "IDLE") {

        // Pong comum e sistemas de obstáculos ficam suspensos na Boss Fight.
        if (window.ONREDPingPong) {
            ONREDPingPong.update(
                deltaTime,
                player,
                getArena(),
                window.ONREDHealthSystem,
                window.ONREDCollisionSystem,
                perfectObstacles,
                obstacleConfig.size,
                window.ONREDHexagonSystem
            );
        }
    }

    // MERGE continua ativo durante a Boss Fight: somente o spawn fica mais lento.
    if (window.ONREDMergeSystem) {
        const mergeSpawnIntervalMultiplier = bossPhaseNow === "IDLE" ? 1 : 2;
        const mergeResults = ONREDMergeSystem.update(
            deltaTime,
            player,
            getArena(),
            window.ONREDHealthSystem,
            { spawnIntervalMultiplier: mergeSpawnIntervalMultiplier }
        );

        if (mergeResults.length && window.ONREDAudio) {
            window.ONREDAudio.play("merge", { cooldown: 180 });
        }
        mergeResults.forEach(result => {
            if (result.type === "bonus_score" && result.applied) {
                scoreState.value += result.points;
            }
        });
    }

    // Atualiza o recorde do Treino durante a partida, incluindo bônus de MERGE.
    saveBestScore(Math.floor(scoreState.value));
    if (window.ONREDModeManager?.updateLiveRunScore) window.ONREDModeManager.updateLiveRunScore(scoreState.value);
}

// ==========================================
// DESENHO DA ARENA
// ==========================================

function drawArena() {

    ctx.fillStyle = "#03060d";

    ctx.fillRect(
        0,
        0,
        getWorld().width,
        getWorld().height
    );

    const hexSize = 28;
    const hexWidth = Math.sqrt(3) * hexSize;
    const hexHeight = hexSize * 1.5;

    for (
        let row = -1;
        row < getWorld().height / hexHeight + 2;
        row++
    ) {

        for (
            let col = -1;
            col < getWorld().width / hexWidth + 2;
            col++
        ) {

            const x = col * hexWidth +
                (row % 2) * hexWidth / 2;

            const y = row * hexHeight;

            ctx.beginPath();

            for (let i = 0; i < 6; i++) {

                const angle =
                    (Math.PI / 180) * (60 * i - 30);

                const px = x + hexSize * Math.cos(angle);
                const py = y + hexSize * Math.sin(angle);

                if (i === 0) {
                    ctx.moveTo(px, py);
                } else {
                    ctx.lineTo(px, py);
                }
            }

            ctx.closePath();

            ctx.fillStyle = "#080D16";
            ctx.fill();

            ctx.strokeStyle = "rgba(22, 139, 255, 0.22)";
            ctx.lineWidth = 1;

            ctx.stroke();
        }
    }
}

// ==========================================
// DESENHO DO JOGADOR
// ==========================================

function drawPlayer() {

    ctx.save();

    ctx.shadowColor = "#ff2525";
    ctx.shadowBlur = 22;

    ctx.beginPath();

    ctx.arc(
        player.x,
        player.y,
        player.radius,
        0,
        Math.PI * 2
    );

    ctx.fillStyle = "#ff2525";
    ctx.fill();

    ctx.shadowBlur = 0;

    ctx.beginPath();

    ctx.arc(
        player.x - 4,
        player.y - 4,
        player.radius * 0.3,
        0,
        Math.PI * 2
    );

    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.fill();

    ctx.restore();
}

// ==========================================
// DESENHO DOS OBSTÁCULOS
// ==========================================

function drawPerfectObstacles() {

    ctx.save();
    if (perfectTimingRuntime.effect === "low_visibility") {
        ctx.globalAlpha = 0.18;
    }

    perfectObstacles.forEach(obstacle => {
        if (obstacle.state !== "ACTIVE") return;
        const half = obstacleConfig.size / 2;

        ctx.beginPath();
        ctx.rect(
            obstacle.x - half,
            obstacle.y - half,
            obstacleConfig.size,
            obstacleConfig.size
        );
        ctx.strokeStyle = "#168BFF";
        ctx.lineWidth = 3;
        ctx.stroke();
    });

    ctx.restore();
}

// ==========================================
// DESENHO DO JOYSTICK
// ==========================================

function drawJoystick() {

    // Em desktop sem toque o joystick não existe: nada é desenhado.
    if (!hasTouchInput) return;

    ctx.beginPath();

    ctx.arc(
        joystick.baseX,
        joystick.baseY,
        joystick.radius,
        0,
        Math.PI * 2
    );

    ctx.fillStyle = "rgba(180,180,180,0.3)";
    ctx.fill();

    ctx.beginPath();

    ctx.arc(
        joystick.knobX,
        joystick.knobY,
        joystick.knobRadius,
        0,
        Math.PI * 2
    );

    ctx.fillStyle = "#ffffff";
    ctx.fill();
}

// ==========================================
// DESENHO DO BOTÃO PERFECT TIMING
// ==========================================

function drawPerfectButton() {

    const x = perfectButton.x;
    const y = perfectButton.y;
    const size = perfectButton.size;

    const padding = 5;
    const innerSize = size - padding * 2;

    const fillHeight =
        innerSize * perfectButton.charge;

    ctx.fillStyle = "#101820";

    ctx.fillRect(
        x,
        y,
        size,
        size
    );

    ctx.fillStyle = perfectButton.charge >= 1
        ? "#168BFF"
        : "#07539C";

    ctx.fillRect(
        x + padding,
        y + size - padding - fillHeight,
        innerSize,
        fillHeight
    );

    ctx.strokeStyle =
        perfectButton.activationFlash > 0
            ? "#FFFFFF"
            : "#168BFF";

    ctx.lineWidth = 3;

    ctx.strokeRect(
        x,
        y,
        size,
        size
    );

    ctx.fillStyle = "#FFFFFF";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold 12px Arial";

    ctx.fillText(
        perfectButton.charge >= 1
            ? "READY"
            : `${Math.floor(perfectButton.charge * 100)}%`,
        x + size / 2, y + size / 2
    );
}

// ==========================================
// DESENHO GERAL
// ==========================================

function draw() {

    ctx.clearRect(
        0,
        0,
        getWorld().width,
        getWorld().height
    );

    drawArena();

    // Usa o estado real do Boss para evitar um frame residual de obstáculos
    // quando a transição para WARNING/FIGHT começa.
    const currentBossPhase = window.ONREDBossSystem
        ? window.ONREDBossSystem.getState().phase
        : bossPhase;
    const levelSystemsVisible = currentBossPhase === "IDLE";

    if (levelSystemsVisible) {
        drawPerfectObstacles();

        if (window.ONREDHexagonSystem) ONREDHexagonSystem.draw(ctx);

        if (window.ONREDPingPong) {
            ONREDPingPong.draw(ctx, player);
        }
    }

    // MERGE permanece visível e coletável durante a Boss Fight.
    if (window.ONREDMergeSystem) {
        window.ONREDMergeSystem.draw(ctx);
    }

    if (window.ONREDBossSystem && currentBossPhase !== "IDLE") {
        window.ONREDBossSystem.draw(ctx, getArena(), player);
    }

    drawPlayer();

    if (window.ONREDCollisionSystem) {

        ONREDCollisionSystem.drawImpact(
            ctx,
            player
        );
    }

    drawJoystick();
    drawPerfectButton();

    drawScore();

    if (window.ONREDBossSystem && bossPhase === "FIGHT") {
        window.ONREDBossSystem.drawHUD(ctx, getArena());
    }

    if (window.ONREDHealthUI) {
        ONREDHealthUI.draw(ctx, getArena());
    }
}

// ==========================================
// DESENHO DO SCORE E DA ONDA DE CHOQUE
// ==========================================

function drawScore() {

    if (gameState === GAME_STATE.PLAYING) {

        ctx.fillStyle = "#FFFFFF";
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.font = "bold 18px Arial";

        ctx.fillText(
            formatScore(window.ONREDModeManager ? window.ONREDModeManager.getDisplayScore(scoreState.value) : scoreState.value),
            getWorld().width / 2,
            18
        );

        // PREPARAÇÃO PARA O BOSS: indicador sincronizado ao relógio da fase.
        if (window.ONREDBossSystem) {
            const appearanceFromSeconds = 50;
            const blinkAtSeconds = Math.max(0, endlessProgression.nextBossTime - 20);
            const ratio = Math.min(1, elapsedGameTime / endlessProgression.nextBossTime);
            if (elapsedGameTime >= appearanceFromSeconds) {
                const barWidth = getWorld().width;
                const bossPhaseNow = window.ONREDBossSystem.getState().phase;
                ctx.save();
                ctx.fillStyle = "rgba(48, 55, 67, 0.72)";
                ctx.fillRect(0, 6, barWidth, 4);
                ctx.globalAlpha = elapsedGameTime >= blinkAtSeconds
                    ? (Math.sin(Date.now() / 250) > 0 ? 1 : 0.35)
                    : 0.95;
                ctx.fillStyle = "#168BFF";
                ctx.shadowColor = "#168BFF";
                ctx.shadowBlur = 8;
                ctx.fillRect(0, 6, barWidth * ratio, 4);
                ctx.restore();

                // O aviso divide a linha y=44 com o feedback do Perfect Timing:
                // enquanto o feedback estiver visível, o aviso pausa (a barra
                // de aproximação continua animando no topo).
                if (bossPhaseNow === "IDLE" && perfectTimingRuntime.feedbackTimer <= 0) {
                    ctx.save();
                    ctx.fillStyle = "#8CCBFF";
                    ctx.textAlign = "center";
                    ctx.textBaseline = "top";
                    ctx.font = "bold 10px Arial";
                    ctx.shadowColor = "#168BFF";
                    ctx.shadowBlur = 9;
                    ctx.fillText("O INIMIGO SE APROXIMA", getWorld().width / 2, 44);
                    ctx.restore();
                }
            }
        }
    }

    // Na luta contra o boss não nascem obstáculos do Perfect Timing: um
    // feedback restante aqui é resto da fase anterior e cobriria o título
    // da barra do boss no desktop.
    if (perfectTimingRuntime.feedbackTimer > 0 && bossPhase !== "FIGHT") {
        ctx.save();
        ctx.fillStyle = "#FFFFFF";
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.font = "bold 12px Arial";
        ctx.shadowColor = "#168BFF";
        ctx.shadowBlur = 12;
        ctx.fillText(perfectTimingRuntime.feedback, getWorld().width / 2, 44);
        ctx.restore();
    }

    if (window.ONREDPerfectTimingSystem) {
        const state = ONREDPerfectTimingSystem.getState();
        if (state.collectiveActive) {
            ctx.save();
            ctx.fillStyle = "#FFFFFF";
            ctx.textAlign = "center";
            ctx.textBaseline = "top";
            ctx.font = "bold 13px Arial";
            // Linha própria abaixo do RECORDE: em y=62 o texto cobria as vidas.
            ctx.fillText("5/5 RETURN IN " + Math.ceil(state.collectiveRemaining) + "s", getWorld().width / 2, 132);
            ctx.restore();
        }
    }

    if (perfectWave.timer > 0) {

        const progress =
            1 - perfectWave.timer / perfectWave.duration;

        const radius =
            player.radius + progress * 320;

        ctx.save();

        ctx.globalAlpha = 1 - progress;

        ctx.beginPath();

        ctx.arc(
            player.x,
            player.y,
            radius,
            0,
            Math.PI * 2
        );

        ctx.strokeStyle = "#168BFF";
        ctx.lineWidth = 4;
        ctx.shadowColor = "#168BFF";
        ctx.shadowBlur = 20;
        ctx.stroke();

        ctx.restore();
    }
}

// ==========================================
// RESET COMPLETO DA PARTIDA
// ==========================================

function resetEndlessProgression() {
    endlessProgression.cycle = 1;
    endlessProgression.nextBossTime = endlessProgression.baseTriggerTime;
    obstacleConfig.speed = obstacleBaseConfig.speed;
    obstacleConfig.spawnInterval = obstacleBaseConfig.spawnInterval;
    if (window.ONREDBossSystem) {
        window.ONREDBossSystem.configure({
            triggerScore: endlessProgression.baseTriggerTime,
            bossHp: bossBaseConfig.bossHp,
            moveSpeed: bossBaseConfig.moveSpeed,
            ray: { interval: bossBaseConfig.ray.interval },
            pong: { white: { interval: bossBaseConfig.pong.white.interval }, electric: { interval: bossBaseConfig.pong.electric.interval } }
        });
        window.ONREDBossSystem.reset();
    }
}

function updateReviveOffer() {
    const available = revivesUsedThisRun < 1 || (bossVictoryReachedThisRun && revivesUsedThisRun < 2);
    if (reviveButton) {
        reviveButton.hidden = !available;
        reviveButton.textContent = revivesUsedThisRun === 0 ? "REVIVER GRATUITAMENTE" : "REVIVER · 2ª CHANCE";
    }
    if (reviveUnavailable) {
        reviveUnavailable.hidden = available;
        reviveUnavailable.textContent = bossVictoryReachedThisRun
            ? "AS DUAS CONTINUAÇÕES FORAM UTILIZADAS · FIM DE JOGO"
            : "CONTINUAÇÃO UTILIZADA · VENÇA O BOSS PARA DESBLOQUEAR A SEGUNDA";
    }
}

function prepareNextEndlessCycle() {
    endlessProgression.cycle += 1;
    // Cada novo ciclo exige mais 100 segundos de sobrevivência.
    endlessProgression.nextBossTime = elapsedGameTime + endlessProgression.cycleTimeInterval;
    const cycleScale = endlessProgression.cycle - 1;
    obstacleConfig.speed = obstacleBaseConfig.speed * (1 + cycleScale * 0.07);
    obstacleConfig.spawnInterval = Math.max(0.65, obstacleBaseConfig.spawnInterval * (1 - cycleScale * 0.035));
    if (window.ONREDBossSystem) {
        const n = endlessProgression.cycle - 1;
        const intervalScale = Math.max(0.62, 1 - n * 0.045);
        window.ONREDBossSystem.configure({
            triggerScore: endlessProgression.nextBossTime,
            bossHp: Math.round(bossBaseConfig.bossHp * (1 + n * 0.22)),
            moveSpeed: bossBaseConfig.moveSpeed * (1 + n * 0.08),
            ray: { interval: Math.max(3.5, bossBaseConfig.ray.interval * intervalScale) },
            pong: { white: { interval: Math.max(1.6, bossBaseConfig.pong.white.interval * intervalScale) }, electric: { interval: Math.max(2.8, bossBaseConfig.pong.electric.interval * intervalScale) } }
        });
        window.ONREDBossSystem.reset();
    }
    perfectObstacles.length = 0;
    spawnTimer = 0;
    if (window.ONREDPerfectTimingSystem) ONREDPerfectTimingSystem.reset();
    if (window.ONREDHexagonSystem) ONREDHexagonSystem.reset();
    if (window.ONREDPingPong) ONREDPingPong.reset(canvas, player);
    if (window.ONREDMergeSystem) ONREDMergeSystem.reset(getArena(), player);
    if (window.ONREDCollisionSystem) ONREDCollisionSystem.reset();
    bossPhase = "IDLE";
    scoreFreezeTimer = 0;
    perfectButton.charge = 1;
    perfectButton.activationFlash = 0;
    perfectTimingRuntime.effect = null;
    perfectTimingRuntime.effectTimer = 0;
    resetJoystick();
    spawnPlayer();
}

function resetGame() {

    perfectObstacles.length = 0;
    ObstacleAI.initialize(perfectObstacles);
    if (window.ONREDHexagonSystem) ONREDHexagonSystem.reset();

    spawnTimer = 0;

    resetJoystick();

    perfectButton.charge = 1;
    perfectButton.activationFlash = 0;

    perfectWave.timer = 0;
    perfectTimingRuntime.effect = null;
    perfectTimingRuntime.effectTimer = 0;
    perfectTimingRuntime.feedback = "";
    perfectTimingRuntime.feedbackTimer = 0;
    if (window.ONREDPerfectTimingSystem) ONREDPerfectTimingSystem.reset();

    scoreState.value = 0;
    elapsedGameTime = 0;
    revivesUsedThisRun = 0;
    bossVictoryReachedThisRun = false;
    updateReviveOffer();

    resizeCanvas();
    spawnPlayer();

    if (window.ONREDHealthSystem) {
        ONREDHealthSystem.reset();
    }

    if (window.ONREDCollisionSystem) {
        ONREDCollisionSystem.reset();
    }

    if (window.ONREDMergeSystem) {
        ONREDMergeSystem.reset(getArena(), player);
    }

    if (window.ONREDPingPong) {
        ONREDPingPong.reset(canvas, player);
    }

    if (window.ONREDBossSystem) {
        window.ONREDBossSystem.reset();
    }
    resetEndlessProgression();

    bossPhase = "IDLE";
    scoreFreezeTimer = 0;

    lastFrameTime = 0;
}

// ==========================================
// INICIAR PARTIDA
// ==========================================

window.startONREDGame = function () {

    if (gameStarted) return;
    if (window.ONREDModeManager) window.ONREDModeManager.consumeLaunch();
    const mode = window.ONREDGameMode && window.ONREDGameMode.mode === "training" ? "training" : "original";
    scoreState.storageKey = mode === "training" ? "onRedTrainingPhase1Best" : "onRedClassicBest";
    scoreState.best = mode === "training"
        ? loadBestScore()
        : (window.ONREDModeManager?.getClassicBest?.() || 0);

    gameStarted = true;
    gameState = GAME_STATE.PLAYING;
    if (window.ONREDAudio) window.ONREDAudio.playMusic("gameplay");
    if (pauseButton) pauseButton.style.display = "flex";

    resetGame();

    if (mainMenu) {
        mainMenu.classList.add("hidden");
    }

    if (gameOverScreen) {
        gameOverScreen.classList.remove("active");
        gameOverScreen.setAttribute("aria-hidden", "true");
    }

    if (!loopRunning) {
        loopRunning = true;
        requestAnimationFrame(gameLoop);
    }
};

window.ONREDMainGame = { exit: returnToMainMenu, getState: () => ({ score: scoreState.value, x: player.x, y: player.y, joystick: { x: joystick.x, y: joystick.y, active: joystick.active } }) };

// Compatibilidade com menu.js que dispara o evento onred:start.
document.addEventListener("onred:start", function () {
    window.startONREDGame();
});

// ==========================================
// REVIVER · UMA CONTINUAÇÃO POR PARTIDA
// ==========================================

function reviveONREDGame() {
    const available = revivesUsedThisRun < 1 || (bossVictoryReachedThisRun && revivesUsedThisRun < 2);
    if (gameState !== GAME_STATE.GAME_OVER || !available) return false;

    const health = window.ONREDHealthSystem;
    if (!health || typeof health.revive !== "function") return false;

    const result = health.revive();
    if (!result.applied) return false;

    if (window.ONREDAudio) {
        window.ONREDAudio.play("revive");
        window.ONREDAudio.playMusic(bossPhase === "FIGHT" ? "boss" : "gameplay");
    }
    revivesUsedThisRun += 1;
    updateReviveOffer();
    gameState = GAME_STATE.PLAYING;
    if (pauseButton) pauseButton.style.display = "flex";
    if (gameOverScreen) {
        gameOverScreen.classList.remove("active");
        gameOverScreen.setAttribute("aria-hidden", "true");
    }

    // O game over interrompe a simulação. Efeitos de controle baseados em
    // timers podem ficar congelados e manter o multiplicador de movimento em 0.
    window.ONREDKeyboardController?.reset?.();
    window.ONREDModeManager?.clearHeldInput?.();
    window.ONREDPingPong?.clearControlEffects?.();
    window.ONREDBossSystem?.clearControlEffects?.();

    // Reposiciona o jogador, mas não reinicia obstáculos, Boss, fase ou pontuação.
    resetJoystick();
    spawnPlayer();
    lastFrameTime = 0;
    return true;
}

// ==========================================
// REINICIAR PARTIDA
// ==========================================

function restartONREDGame() {

    if (window.ONREDModeManager) window.ONREDModeManager.consumeLaunch();
    if (!gameStarted && gameState !== GAME_STATE.GAME_OVER && gameState !== GAME_STATE.VICTORY && gameState !== GAME_STATE.PAUSED) return;

    gameStarted = true;
    gameState = GAME_STATE.PLAYING;
    if (window.ONREDAudio) window.ONREDAudio.playMusic("gameplay");
    if (pauseButton) pauseButton.style.display = "flex";

    if (pauseScreen) {
        pauseScreen.classList.remove("active");
        pauseScreen.setAttribute("aria-hidden", "true");
    }

    if (gameOverScreen) {
        gameOverScreen.classList.remove("active");
        gameOverScreen.setAttribute("aria-hidden", "true");
    }

    if (victoryScreen) {
        victoryScreen.classList.remove("active");
        victoryScreen.setAttribute("aria-hidden", "true");
    }

    if (mainMenu) {
        mainMenu.classList.add("hidden");
    }

    resetGame();

    if (!loopRunning) {
        loopRunning = true;
        requestAnimationFrame(gameLoop);
    }
}

// ==========================================
// RETORNAR AO MENU PRINCIPAL
// ==========================================

function returnToMainMenu() {

    const isClassicPhaseTransition = Boolean(
        window.ONREDModeManager &&
        typeof window.ONREDModeManager.getCampaign === "function" &&
        window.ONREDModeManager.getCampaign()?.transitioning === true
    );
    if (
        gameState !== GAME_STATE.GAME_OVER &&
        gameState !== GAME_STATE.VICTORY &&
        gameState !== GAME_STATE.PAUSED &&
        !isClassicPhaseTransition
    ) return;

    gameState = GAME_STATE.MENU;
    gameStarted = false;
    if (window.ONREDAudio) window.ONREDAudio.stopMusic();
    if (pauseButton) pauseButton.style.display = "none";

    if (gameOverScreen) {
        gameOverScreen.classList.remove("active");
        gameOverScreen.setAttribute("aria-hidden", "true");
    }

    if (victoryScreen) {
        victoryScreen.classList.remove("active");
        victoryScreen.setAttribute("aria-hidden", "true");
    }

    if (pauseScreen) {
        pauseScreen.classList.remove("active");
        pauseScreen.setAttribute("aria-hidden", "true");
    }

    resetJoystick();

    perfectObstacles.length = 0;
    spawnTimer = 0;
    if (window.ONREDHexagonSystem) ONREDHexagonSystem.reset();

    if (window.ONREDPingPong) {
        ONREDPingPong.reset(canvas, player);
    }

    if (window.ONREDBossSystem) {
        window.ONREDBossSystem.reset();
    }

    bossPhase = "IDLE";
    scoreFreezeTimer = 0;

    if (gameOverScreen) {
        gameOverScreen.classList.remove("active");
        gameOverScreen.setAttribute("aria-hidden", "true");
    }

    if (settingsPanel) {
        settingsPanel.classList.add("hidden");
    }

    if (mainMenu) {
        mainMenu.classList.remove("hidden");
    }
}

// ==========================================
 // PAUSE SYSTEM
 // ==========================================

function pauseONREDGame() {
    if (gameState !== GAME_STATE.PLAYING) return false;

    // Trava o estado primeiro: nenhuma atualização de movimento pode
    // acontecer depois que a pausa for solicitada.
    gameState = GAME_STATE.PAUSED;
    if (window.ONREDAudio) window.ONREDAudio.pauseMusic();

    // Zera e solta todas as entradas que poderiam manter o personagem andando.
    resetJoystick();
    if (window.ONREDKeyboardController) {
        window.ONREDKeyboardController.reset();
    }

    if (pauseButton) pauseButton.style.display = "none";

    if (pauseScreen) {
        pauseScreen.classList.add("active");
        pauseScreen.setAttribute("aria-hidden", "false");
    }

    return true;
}

function resumeONREDGame() {
    if (gameState !== GAME_STATE.PAUSED) return false;

    // Retoma sem reaproveitar o toque que estava pressionado antes da pausa.
    resetJoystick();
    if (window.ONREDKeyboardController) {
        window.ONREDKeyboardController.reset();
    }

    if (pauseScreen) {
        pauseScreen.classList.remove("active");
        pauseScreen.setAttribute("aria-hidden", "true");
    }

    gameState = GAME_STATE.PLAYING;
    if (window.ONREDAudio) window.ONREDAudio.resumeMusic();
    if (pauseButton) pauseButton.style.display = "flex";
    lastFrameTime = 0;
    return true;
}

// ==========================================
// EVENTOS DOS BOTÕES
// ==========================================

if (pauseButton) {
    const activatePauseFromTouch = event => {
        if (gameState !== GAME_STATE.PLAYING) return;

        // Não confiar em event.target: com pointer capture ativo no canvas,
        // um segundo toque pode ser retargeted para o canvas mesmo ocorrendo
        // fisicamente sobre o botão de pausa.
        let clientX;
        let clientY;

        if (event.changedTouches && event.changedTouches.length) {
            clientX = event.changedTouches[0].clientX;
            clientY = event.changedTouches[0].clientY;
        } else if (typeof event.clientX === "number") {
            clientX = event.clientX;
            clientY = event.clientY;
        } else {
            return;
        }

        const rect = pauseButton.getBoundingClientRect();
        const hitPauseButton =
            clientX >= rect.left &&
            clientX <= rect.right &&
            clientY >= rect.top &&
            clientY <= rect.bottom;

        if (!hitPauseButton) return;

        event.preventDefault();
        event.stopPropagation();
        pauseONREDGame();
    };

    // Captura ambos os modelos de evento no documento e decide pela
    // coordenada física do toque, não pelo elemento que recebeu o evento.
    document.addEventListener("touchstart", activatePauseFromTouch, {
        capture: true,
        passive: false
    });
    document.addEventListener("pointerdown", activatePauseFromTouch, true);

    // Fallback para ativação por teclado e tecnologias assistivas.
    pauseButton.addEventListener("click", event => {
        event.preventDefault();
        pauseONREDGame();
    });
}
if (resumeButton) resumeButton.addEventListener("click", resumeONREDGame);
if (pauseRestartButton) pauseRestartButton.addEventListener("click", restartONREDGame);
if (pauseMenuButton) pauseMenuButton.addEventListener("click", returnToMainMenu);

document.addEventListener("keydown", event => {
    if ((event.code === "Escape" || event.code === "KeyP") && !event.repeat) {
        if (gameState === GAME_STATE.PLAYING) {
            event.preventDefault();
            pauseONREDGame();
        } else if (gameState === GAME_STATE.PAUSED) {
            event.preventDefault();
            resumeONREDGame();
        }
    }
});

document.addEventListener("visibilitychange", () => {
    if (document.hidden && gameState === GAME_STATE.PLAYING) {
        pauseONREDGame();
    }
});

if (reviveButton) {
    reviveButton.addEventListener("click", async function onReviveButtonClick() {
        // O revive da Fase 1 é este aqui: nas Fases 2 e 3 o próprio módulo
        // da fase trata o botão (com o mesmo anúncio recompensado).
        const available = revivesUsedThisRun < 1 || (bossVictoryReachedThisRun && revivesUsedThisRun < 2);
        if (gameState !== GAME_STATE.GAME_OVER || !available) return;
        if (reviveButton.disabled) return;
        reviveButton.disabled = true;
        try {
            const granted = window.ONREDPlaygama && typeof window.ONREDPlaygama.showRewardedAd === "function"
                ? await window.ONREDPlaygama.showRewardedAd("revive")
                : true;
            if (granted) reviveONREDGame();
        } finally {
            reviveButton.disabled = false;
        }
    });
}

if (retryButton) {
    retryButton.addEventListener("click", restartONREDGame);
}

if (gameOverMenuButton) {
    gameOverMenuButton.addEventListener("click", returnToMainMenu);
}

function continueEndlessRun() {
    if (gameState !== GAME_STATE.VICTORY) return false;
    if (victoryScreen) {
        victoryScreen.classList.remove("active");
        victoryScreen.setAttribute("aria-hidden", "true");
    }
    if (mainMenu) mainMenu.classList.add("hidden");
    prepareNextEndlessCycle();
    if (window.ONREDAudio) window.ONREDAudio.playMusic("gameplay");
    gameState = GAME_STATE.PLAYING;
    gameStarted = true;
    if (pauseButton) pauseButton.style.display = "flex";
    lastFrameTime = 0;
    return true;
}

if (victoryRetryButton) {
    victoryRetryButton.addEventListener("click", continueEndlessRun);
}

if (victoryMenuButton) {
    victoryMenuButton.addEventListener("click", returnToMainMenu);
}

// ==========================================
// LOOP PRINCIPAL
// ==========================================

let lastFrameTime = 0;

function gameLoop(timestamp) {

    const elapsedTime = lastFrameTime
        ? Math.max(0, (timestamp - lastFrameTime) / 1000)
        : 0;

    // Física e movimento mantêm o limite de 50 ms para evitar saltos.
    // Cooldown e respawn recebem o tempo decorrido real, sem perder segundos.
    const deltaTime = Math.min(elapsedTime, 0.05);

    lastFrameTime = timestamp;

    if (gameState === GAME_STATE.PLAYING) {
        update(deltaTime, elapsedTime);
        draw();
    } else if (gameState === GAME_STATE.PAUSED) {
        // O loop visual continua agendado, mas nenhum sistema é atualizado.
    } else if (gameState === GAME_STATE.VICTORY) {
        // Mantém o último frame desenhado até o overlay de vitória.
        draw();
    }

    requestAnimationFrame(gameLoop);
}

// ==========================================
// EVENTOS
// ==========================================

canvas.addEventListener("pointerdown", pointerDown);
canvas.addEventListener("pointermove", pointerMove);
canvas.addEventListener("pointerup", pointerUp);
canvas.addEventListener("pointercancel", pointerUp);
canvas.addEventListener("lostpointercapture", pointerUp);

window.addEventListener("resize", resizeCanvas);

document.addEventListener(
    "touchmove",
    event => {
        event.preventDefault();
    },
    { passive: false }
);

// ==========================================
// INICIALIZAÇÃO
// ==========================================

resizeCanvas();

loadBestScore();

// Restaura o progresso salvo na Playgama (recordes) ao abrir o jogo:
// sem isso, o recorde salvo na plataforma não voltava após recarregar.
// O maior valor entre plataforma e local vence, e os dois lados ficam
// sincronizados. Fora do Playgama, não faz nada.
(function restoreProgressFromPlatform() {
    const bridge = window.ONREDPlaygama;
    if (!bridge || typeof bridge.initialize !== "function" || typeof bridge.loadProgress !== "function") return;
    const keys = [
        "onRedClassicBest",
        "onRedTrainingPhase1Best",
        "onRedTrainingPhase2Best",
        "onRedTrainingPhase3Best"
    ];
    bridge.initialize().then(function (ready) {
        if (!ready) return null;
        // O objeto window.ONREDPlaygama é trocado após a inicialização:
        // reler aqui, senão o loadProgress usado seria o do stub inicial
        // (que sempre resolve null) e nada seria restaurado.
        const live = window.ONREDPlaygama;
        if (!live || typeof live.loadProgress !== "function") return null;
        return live.loadProgress(keys);
    }).then(function (data) {
        if (!data) return;
        const live = window.ONREDPlaygama;
        let changed = false;
        keys.forEach(function (key, index) {
            const platformValue = Math.floor(Number(data[index]) || 0);
            let localValue = 0;
            try { localValue = Math.floor(Number(localStorage.getItem(key)) || 0); } catch (_) {}
            const merged = Math.max(platformValue, localValue);
            if (merged <= 0) return;
            if (merged !== localValue) {
                try { localStorage.setItem(key, String(merged)); } catch (_) {}
                changed = true;
            }
            if (merged > platformValue && live && typeof live.saveProgress === "function") {
                live.saveProgress(key, String(merged));
            }
        });
        if (changed) {
            loadBestScore();
            refreshBestScoreDisplays();
            if (typeof window.ONREDRefreshRecords === "function") window.ONREDRefreshRecords();
        }
    }).catch(function (error) {
        console.warn("[ON RED] Não foi possível restaurar o progresso da Playgama.", error);
    });
})();
