/*
 * ON RED · MENU PRINCIPAL
 * Navegação, fases, recordes, instruções e preferências.
 */
(() => {
    "use strict";
    const $ = id => document.getElementById(id);
    const panels = ["phasesPanel", "cutscenesPanel", "finalPanel", "recordsPanel", "instructionsPanel", "settingsPanel"].map($).filter(Boolean);
    const home = $("menuHome");
    let globalBackButton = null;
    const container = $("mainMenu");
    const bestScore = $("bestScore");
    const RECORD_KEYS = {
        trainingPhase1: "onRedTrainingPhase1Best",
        trainingPhase2: "onRedTrainingPhase2Best",
        trainingPhase3: "onRedTrainingPhase3Best"
    };
    const volumeSlider = $("volumeSlider");
    const volumeValue = $("volumeValue");
    const joystickSideSelect = $("joystickSide");
    const VOLUME_KEY = "onRedVolume";
    const JOYSTICK_SIDE_KEY = "onRedJoystickSide";

    function readScore(key) {
        try {
            const value = Number(localStorage.getItem(key) || 0);
            return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
        } catch (error) {
            console.warn("[ON RED] Não foi possível ler o recorde " + key + ".", error);
            return 0;
        }
    }
    function migrateLegacyRecord() {
        // Migra o recorde global legado para o único recorde do Modo Clássico.
        try {
            const legacy = Number(localStorage.getItem("onRedBestScore") || 0);
            const current = Number(localStorage.getItem("onRedClassicBest") || 0);
            if (Number.isFinite(legacy) && legacy > current && legacy > 0) {
                localStorage.setItem("onRedClassicBest", String(Math.floor(legacy)));
            }
        } catch (error) {
            console.warn("[ON RED] Não foi possível migrar o recorde antigo.", error);
        }
    }
    function formatScore(value) { return String(value).padStart(6, "0"); }
    function refreshRecords() {
        migrateLegacyRecord();
        const scores = {
            trainingPhase1: formatScore(readScore(RECORD_KEYS.trainingPhase1)),
            trainingPhase2: formatScore(readScore(RECORD_KEYS.trainingPhase2)),
            trainingPhase3: formatScore(readScore(RECORD_KEYS.trainingPhase3)),
            classicBest: formatScore(readClassicBest())
        };
        if (bestScore) bestScore.textContent = formatScore(readClassicBest());
        const elements = {
            trainingPhase1: $("recordTrainingPhase1"),
            trainingPhase2: $("recordTrainingPhase2"),
            trainingPhase3: $("recordTrainingPhase3"),
            classicBest: $("recordClassicBest")
        };
        Object.keys(elements).forEach(key => {
            if (elements[key]) elements[key].textContent = scores[key];
        });
    }
    function readVolume() {
        try {
            const saved = Number(localStorage.getItem(VOLUME_KEY));
            return Number.isFinite(saved) ? Math.max(0, Math.min(100, saved)) : 70;
        } catch (error) { return 70; }
    }

    let masterVolume = readVolume() / 100;
    let masterGainNode = null;
    function applyVolume() {
        document.querySelectorAll("audio, video").forEach(media => { media.volume = masterVolume; });
        if (masterGainNode && masterGainNode.gain) masterGainNode.gain.value = masterVolume;
        document.dispatchEvent(new Event("onred:volume-change"));
        if (volumeSlider) volumeSlider.value = String(Math.round(masterVolume * 100));
        if (volumeValue) volumeValue.textContent = Math.round(masterVolume * 100) + "%";
    }
    window.ONREDVolume = {
        get: () => masterVolume,
        set: value => {
            const numeric = Number(value);
            if (!Number.isFinite(numeric)) return;
            masterVolume = Math.max(0, Math.min(1, numeric));
            try { localStorage.setItem(VOLUME_KEY, String(Math.round(masterVolume * 100))); } catch (error) {}
            applyVolume();
        },
        connectGainNode: node => {
            if (!node || !node.gain) return false;
            masterGainNode = node;
            applyVolume();
            return true;
        }
    };

    function closePanels() {
        panels.forEach(panel => panel.classList.add("hidden"));
        if (home) home.classList.remove("hidden");
        if (globalBackButton) globalBackButton.classList.add("hidden");
    }
    function openPanel(id) {
        if (home) home.classList.add("hidden");
        panels.forEach(panel => {
            const isSelected = panel.id === id;
            panel.classList.toggle("hidden", !isSelected);
            if (isSelected) panel.scrollTop = 0;
        });
        if (globalBackButton) globalBackButton.classList.remove("hidden");
        refreshRecords();
    }
    function showMenu() {
        if (container) container.classList.remove("hidden");
        closePanels();
        refreshRecords();
        applyVolume();
    }
    function hideMenu() { if (container) container.classList.add("hidden"); }
    function showRuntimeError(message) {
        showMenu();
        let notice = $("runtimeErrorNotice");
        if (!notice && home) {
            notice = document.createElement("p");
            notice.id = "runtimeErrorNotice";
            notice.setAttribute("role", "alert");
            notice.style.cssText = "margin:14px auto 0;padding:12px;border:1px solid #FF3948;border-radius:8px;color:#FFD8DC;background:rgba(255,57,72,.12);font:12px/1.5 Arial,sans-serif;max-width:420px;overflow-wrap:anywhere;";
            home.appendChild(notice);
        }
        if (notice) notice.textContent = "NÃO FOI POSSÍVEL INICIAR A FASE. " + message;
    }
    window.addEventListener("error", event => {
        if (!String(event.filename || "").includes("phase2Game.js") && !String(event.filename || "").includes("phase3Game.js")) return;
        console.error("[ON RED] Erro em runtime isolado:", event.error || event.message);
        try { window.ONREDPhase2Game?.exit(); window.ONREDPhase3Game?.exit(); } catch (exitError) {
            console.error("[ON RED] Falha ao encerrar o runtime:", exitError);
        }
        showRuntimeError(event.message || "Erro ao carregar ou executar a fase.");
    });
    let campaign = null;
    const heldKeys = new Set();
    window.addEventListener("keydown", event => heldKeys.add(event.code), true);
    window.addEventListener("keyup", event => heldKeys.delete(event.code), true);
    window.addEventListener("blur", () => {
        heldKeys.clear();
        if (campaign) campaign.touchVector = null;
    });
    document.addEventListener("pointerup", () => {
        if (campaign) campaign.touchVector = null;
    }, true);
    const CLASSIC_BEST_KEY = "onRedClassicBest";
    function readClassicBest() {
        try { return Math.max(0, Math.floor(Number(localStorage.getItem(CLASSIC_BEST_KEY) || 0) || 0)); }
        catch (_) { return 0; }
    }
    function saveClassicBest(totalScore) {
        if (!campaign || campaign.mode !== "original") return readClassicBest();
        const score = Math.max(0, Math.floor(Number(totalScore) || 0));
        const best = Math.max(readClassicBest(), score);
        campaign.best = best;
        try { localStorage.setItem(CLASSIC_BEST_KEY, String(best)); } catch (_) {}
        return best;
    }
    function getDisplayScore(localScore) {
        const local = Math.max(0, Math.floor(Number(localScore) || 0));
        return campaign && campaign.mode === "original" ? campaign.score + local : local;
    }
    function saveRunScore(localScore) { return saveClassicBest(getDisplayScore(localScore)); }
    // Atualiza o recorde do Clássico durante a partida, persistindo em passos
    // de 100 pontos para evitar gravações excessivas no armazenamento.
    function updateLiveRunScore(localScore) {
        if (!campaign || campaign.mode !== "original") return readClassicBest();
        const total = getDisplayScore(localScore);
        const liveCheckpoint = Math.floor(total / 100) * 100;
        if (liveCheckpoint > campaign.best) return saveClassicBest(liveCheckpoint);
        return campaign.best;
    }
    function getHeldKeys() { return Array.from(heldKeys); }
    function getHeldVector() {
        let x = 0, y = 0;
        heldKeys.forEach(code => {
            if (code === "ArrowRight" || code === "KeyD") x += 1;
            if (code === "ArrowLeft" || code === "KeyA") x -= 1;
            if (code === "ArrowDown" || code === "KeyS") y += 1;
            if (code === "ArrowUp" || code === "KeyW") y -= 1;
        });
        const length = Math.hypot(x, y) || 1;
        return { x: x / length, y: y / length };
    }
    function getTouchVector() { return campaign && campaign.touchVector ? { ...campaign.touchVector } : null; }
    function consumeLaunch() {
        if (!campaign) return false;
        const isTransition = campaign.transitioning === true;
        if (!isTransition) campaign.score = 0;
        campaign.transitioning = false;
        return isTransition;
    }

    function startMode(mode, phase, continueCampaign = false) {
        const runtime = phase === 2 ? window.ONREDPhase2Game : phase === 3 ? window.ONREDPhase3Game : null;
        if ((phase === 2 || phase === 3) && (!runtime || typeof runtime.start !== "function")) {
            showRuntimeError("O código da Fase " + phase + " não foi carregado. Atualize a página e tente novamente.");
            console.error("[ON RED] Runtime da Fase " + phase + " não encontrado.");
            return;
        }
        if (phase === 1 && typeof window.startONREDGame !== "function") {
            showRuntimeError("O código da Fase 1 não foi carregado. Atualize a página e tente novamente.");
            console.error("[ON RED] Runtime da Fase 1 não encontrado.");
            return;
        }
        if (!continueCampaign || !campaign || campaign.mode !== mode) {
            campaign = { mode, score: 0, best: readClassicBest(), transitioning: false };
        }
        window.ONREDGameMode = { mode, phase, campaign };
        hideMenu();
        try {
            if (phase === 1) window.startONREDGame();
            else runtime.start();
        } catch (error) {
            console.error("[ON RED] Falha ao iniciar a fase:", error);
            showRuntimeError(error && error.message ? error.message : "Falha inesperada ao iniciar.");
        }
    }

    let phaseTransitionLocked = false;
    function playPhaseOneToTwoCutscene(nextPhase, mode) {
        const overlay = $("phaseTransition");
        if (!overlay) {
            startMode(mode, nextPhase, true);
            return;
        }
        phaseTransitionLocked = true;
        overlay.classList.remove("is-revealing");
        overlay.classList.add("is-active");
        overlay.setAttribute("aria-hidden", "false");
        // Mantém o último quadro vivo sob a cena. O runtime só é encerrado
        // depois da transformação, evitando limpar o canvas no primeiro frame.
        window.setTimeout(() => {
            if (window.ONREDMainGame) window.ONREDMainGame.exit();
            startMode(mode, nextPhase, true);
            overlay.classList.add("is-revealing");
            window.setTimeout(() => {
                overlay.classList.remove("is-active", "is-revealing");
                overlay.setAttribute("aria-hidden", "true");
                phaseTransitionLocked = false;
            }, 900);
        }, 9000);
    }

    function playPhaseTwoToThreeCutscene(nextPhase, mode) {
        const overlay = $("phaseTwoToThreeTransition");
        if (!overlay) {
            if (window.ONREDPhase2Game) window.ONREDPhase2Game.exit();
            startMode(mode, nextPhase, true);
            return;
        }
        phaseTransitionLocked = true;
        overlay.classList.remove("is-revealing");
        overlay.classList.add("is-active");
        overlay.setAttribute("aria-hidden", "false");
        // A cena é independente da transição da Fase 1. O runtime da Fase 2
        // permanece visível até o teleporte terminar, evitando limpar o canvas.
        window.setTimeout(() => {
            if (window.ONREDPhase2Game) window.ONREDPhase2Game.exit();
            startMode(mode, nextPhase, true);
            overlay.classList.add("is-revealing");
            window.setTimeout(() => {
                overlay.classList.remove("is-active", "is-revealing");
                overlay.setAttribute("aria-hidden", "true");
                phaseTransitionLocked = false;
            }, 900);
        }, 17500);
    }

    function playCutscenePreview(phase) {
        if (phaseTransitionLocked) return;
        const overlay = $(phase === 1 ? "phaseTransition" : "phaseTwoToThreeTransition");
        if (!overlay) {
            showRuntimeError("A cutscene selecionada não foi encontrada.");
            return;
        }
        phaseTransitionLocked = true;
        showMenu();
        closePanels();
        overlay.classList.remove("is-revealing");
        overlay.classList.add("is-active");
        overlay.setAttribute("aria-hidden", "false");
        // Prévia isolada: não inicia fases, não altera campanha nem recordes.
        window.setTimeout(() => {
            overlay.classList.add("is-revealing");
            window.setTimeout(() => {
                overlay.classList.remove("is-active", "is-revealing");
                overlay.setAttribute("aria-hidden", "true");
                phaseTransitionLocked = false;
                openPanel("cutscenesPanel");
            }, 900);
        }, 17500);
    }

    function handlePhaseVictory(phase, phaseScore = 0) {
        const selected = window.ONREDGameMode || { mode: "original", phase: 1 };
        // O Treino continua sendo uma sessão isolada: mantém a tela de vitória
        // própria da fase e nunca entra no ciclo contínuo do Modo Clássico.
        if (selected.mode === "training" || phaseTransitionLocked) return false;
        const nextPhase = phase === 1 ? 2 : phase === 2 ? 3 : 1;
        if (selected.mode === "original" && campaign) {
            const runtime = phase === 1 ? window.ONREDMainGame : phase === 2 ? window.ONREDPhase2Game : window.ONREDPhase3Game;
            const runtimeState = runtime && typeof runtime.getState === "function" ? runtime.getState() : null;
            const input = runtimeState && (runtimeState.inputVector || runtimeState.joystick);
            if (input && (input.active || Math.hypot(Number(input.x) || 0, Number(input.y) || 0) > 0.05)) {
                campaign.touchVector = { x: Number(input.x) || 0, y: Number(input.y) || 0 };
            }
            campaign.score += Math.max(0, Math.floor(Number(phaseScore) || 0));
            saveClassicBest(campaign.score);
            campaign.transitioning = true;
        }
        if (phase === 1) {
            playPhaseOneToTwoCutscene(nextPhase, selected.mode);
            return true;
        }
        if (phase === 2) {
            playPhaseTwoToThreeCutscene(nextPhase, selected.mode);
            return true;
        }
        if (phase === 3) {
            if (window.ONREDPhase3Game) window.ONREDPhase3Game.exit();
            phaseTransitionLocked = true;
            const showEnding = () => {
                phaseTransitionLocked = false;
                if (window.ONREDFinalEnding && typeof window.ONREDFinalEnding.show === "function") {
                    window.ONREDFinalEnding.show();
                } else {
                    showRuntimeError("A tela de encerramento não foi carregada.");
                }
            };
            if (window.ONREDBossCutscenePreview && typeof window.ONREDBossCutscenePreview.play === "function") {
                window.ONREDBossCutscenePreview.play(showEnding);
            } else {
                showEnding();
            }
            return true;
        }
        startMode(selected.mode, nextPhase, true);
        return true;
    }
    function playFinalBossCutscenePreview() {
        phaseTransitionLocked = false;
        if (!window.ONREDBossCutscenePreview || typeof window.ONREDBossCutscenePreview.play !== "function") {
            showRuntimeError("A cutscene final não foi carregada.");
            return;
        }
        closePanels();
        hideMenu();
        const started = window.ONREDBossCutscenePreview.play(() => {
            phaseTransitionLocked = false;
            showMenu();
            openPanel("cutscenesPanel");
        });
        if (started === false) {
            phaseTransitionLocked = false;
            showRuntimeError("A cutscene já está em execução. Feche a cena atual antes de iniciar outra.");
            return;
        }
        phaseTransitionLocked = true;
    }

    function playFinalEndingPreview() {
        phaseTransitionLocked = false;
        if (!window.ONREDFinalEnding || typeof window.ONREDFinalEnding.show !== "function") {
            showRuntimeError("A tela final não foi carregada.");
            return;
        }
        closePanels();
        hideMenu();
        window.ONREDFinalEnding.show();
    }

    function initialize() {
        if (!container || !home) {
            console.error("[ON RED] Estrutura do menu não encontrada.");
            return;
        }
        $("playButton")?.addEventListener("click", () => startMode("original", 1));
        const bindMenuAction = (id, action) => {
            const button = $(id);
            if (!button) {
                console.error("[ON RED] Botão de menu não encontrado:", id);
                return;
            }
            // Usa somente o click nativo. Executar a mesma ação em pointerup
            // e click pode disparar duas navegações em telas touch e fazer o
            // clique sintetizado atingir outro botão após a troca do painel.
            button.addEventListener("click", event => {
                event.preventDefault();
                event.stopPropagation();
                action();
            });
        };
        bindMenuAction("phaseOneTrainingButton", () => startMode("training", 1));
        bindMenuAction("phaseTwoTrainingButton", () => startMode("training", 2));
        bindMenuAction("phaseThreeTrainingButton", () => startMode("training", 3));
        bindMenuAction("phasesButton", () => openPanel("phasesPanel"));
        bindMenuAction("cutscenesButton", () => { phaseTransitionLocked = false; openPanel("cutscenesPanel"); });
        bindMenuAction("previewCutsceneOneButton", () => playCutscenePreview(1));
        bindMenuAction("previewCutsceneTwoButton", () => playCutscenePreview(2));
        bindMenuAction("previewFinalBossCutsceneButton", playFinalBossCutscenePreview);
        bindMenuAction("finalButton", () => openPanel("finalPanel"));
        bindMenuAction("previewFinalEndingButton", playFinalEndingPreview);
        $("recordsButton")?.addEventListener("click", () => openPanel("recordsPanel"));
        $("instructionsButton")?.addEventListener("click", () => openPanel("instructionsPanel"));
        $("settingsButton")?.addEventListener("click", () => openPanel("settingsPanel"));
        // Garante retorno em todo painel de navegação, inclusive nos adicionados futuramente.
        panels.forEach(panel => {
            if (!panel.querySelector("[data-menu-back]")) {
                const back = document.createElement("button");
                back.type = "button";
                back.className = "menu-button menu-back";
                back.dataset.menuBack = "";
                back.textContent = "VOLTAR";
                panel.appendChild(back);
            }
        });
        // Botão global fixo: permanece visível mesmo quando o conteúdo do painel rola.
        globalBackButton = document.createElement("button");
        globalBackButton.type = "button";
        globalBackButton.className = "menu-button menu-back global-menu-back hidden";
        globalBackButton.dataset.menuBack = "";
        globalBackButton.textContent = "VOLTAR";
        globalBackButton.setAttribute("aria-label", "Voltar ao menu anterior");
        container.appendChild(globalBackButton);

        // Delegação única para o botão global e eventuais botões internos.
        let lastBackTouch = 0;
        container.addEventListener("pointerup", event => {
            const button = event.target.closest("[data-menu-back]");
            if (!button || !container.contains(button) || event.pointerType === "mouse") return;
            event.preventDefault();
            event.stopPropagation();
            lastBackTouch = Date.now();
            closePanels();
        }, { passive: false });
        container.addEventListener("click", event => {
            const button = event.target.closest("[data-menu-back]");
            if (!button || !container.contains(button)) return;
            event.preventDefault();
            event.stopPropagation();
            if (Date.now() - lastBackTouch < 800) return;
            closePanels();
        });
        if (volumeSlider) volumeSlider.addEventListener("input", event => window.ONREDVolume.set(Number(event.target.value) / 100));
        if (joystickSideSelect) {
            let savedSide = "left";
            try {
                savedSide = localStorage.getItem(JOYSTICK_SIDE_KEY) === "right" ? "right" : "left";
            } catch (error) {}
            joystickSideSelect.value = savedSide;
            joystickSideSelect.addEventListener("change", event => {
                const side = event.target.value === "right" ? "right" : "left";
                try { localStorage.setItem(JOYSTICK_SIDE_KEY, side); } catch (error) {}
                window.dispatchEvent(new CustomEvent("onred:joystick-side-change", { detail: { side } }));
            });
        }
        showMenu();
    }
    window.ONREDModeManager = { handlePhaseVictory, startMode, getDisplayScore, saveRunScore, getClassicBest: readClassicBest, getCampaign: () => campaign ? { ...campaign } : null, consumeLaunch, getHeldKeys, getHeldVector, getTouchVector, updateLiveRunScore };
    window.ONREDMenu = { initialize, showMenu, hideMenu, refreshRecords };
    initialize();
})();
