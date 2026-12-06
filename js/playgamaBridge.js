/*
 * ON RED · Playgama Bridge integration
 *
 * Sticky banner: main menu only.
 * Interstitial: Game Over, a natural break after the run ends.
 * Rewarded ads are intentionally not configured for revives/lives.
 */
(function initONREDPlaygamaBridge() {
    "use strict";

    const menu = document.getElementById("mainMenu");
    const MENU_BANNER_PLACEMENT = "menu_banner";
    let sdk = null;
    let initialized = false;
    let gameBooted = false;
    let gameReadySent = false;
    let initializationPromise = null;
    let menuObserver = null;
    let interstitialPending = false;

    function isMainMenuVisible() {
        return Boolean(menu && !menu.classList.contains("hidden"));
    }

    function syncMenuBanner() {
        if (!initialized || !sdk || !sdk.advertisement) return;

        const ads = sdk.advertisement;
        if (isMainMenuVisible()) {
            if (ads.isBannerSupported) {
                ads.showBanner("bottom", MENU_BANNER_PLACEMENT);
            }
            return;
        }

        ads.hideBanner();
    }

    function sendGameReadyIfPossible() {
        if (!initialized || !gameBooted || gameReadySent ||
            !sdk || !sdk.platform || typeof sdk.platform.sendMessage !== "function") {
            return;
        }

        // The SDK uses this signal to start the initial interstitial-delay clock.
        // It does not display an ad; ads are requested only from Game Over.
        gameReadySent = true;
        try {
            const result = sdk.platform.sendMessage("game_ready");
            if (result && typeof result.catch === "function") {
                result.catch(function onGameReadyFailed(error) {
                    console.warn("[ON RED] Não foi possível enviar game_ready à Playgama.", error);
                });
            }
        } catch (error) {
            gameReadySent = false;
            console.warn("[ON RED] Não foi possível enviar game_ready à Playgama.", error);
        }
    }

    function markGameReady() {
        gameBooted = true;
        sendGameReadyIfPossible();
    }

    function showInterstitialAtNaturalBreak() {
        if (!initialized || !gameReadySent || !sdk || !sdk.advertisement) return false;

        const ads = sdk.advertisement;
        if (!ads.isInterstitialSupported || interstitialPending) return false;

        interstitialPending = true;
        if (window.ONREDAudio) {
            if (typeof window.ONREDAudio.pauseMusic === "function") window.ONREDAudio.pauseMusic();
            if (typeof window.ONREDAudio.pauseEffects === "function") window.ONREDAudio.pauseEffects();
        }

        try {
            ads.showInterstitial("game_over");
            return true;
        } catch (error) {
            interstitialPending = false;
            if (window.ONREDAudio) {
                if (typeof window.ONREDAudio.resumeEffects === "function") window.ONREDAudio.resumeEffects();
                if (typeof window.ONREDAudio.resumeMusic === "function") window.ONREDAudio.resumeMusic();
            }
            console.warn("[ON RED] Não foi possível exibir o intersticial. A partida continuará normalmente.", error);
            return false;
        }
    }

    async function performInitialization() {
        sdk = window.bridge || (typeof bridge !== "undefined" ? bridge : null);

        if (!sdk || typeof sdk.initialize !== "function") {
            console.warn("[ON RED] Playgama Bridge SDK não encontrado. O jogo continuará normalmente.");
            return false;
        }

        try {
            await sdk.initialize();
            initialized = true;

            const ads = sdk.advertisement;

            if (menu && typeof MutationObserver !== "undefined") {
                menuObserver = new MutationObserver(syncMenuBanner);
                menuObserver.observe(menu, {
                    attributes: true,
                    attributeFilter: ["class"]
                });
            }

            if (sdk.EVENT_NAME && ads && typeof ads.on === "function") {
                if (sdk.EVENT_NAME.BANNER_STATE_CHANGED) {
                    ads.on(sdk.EVENT_NAME.BANNER_STATE_CHANGED, function onBannerStateChanged(state) {
                        if (!isMainMenuVisible() && state === "shown") {
                            ads.hideBanner();
                        }
                    });
                }

                if (sdk.EVENT_NAME.INTERSTITIAL_STATE_CHANGED) {
                    ads.on(sdk.EVENT_NAME.INTERSTITIAL_STATE_CHANGED, function onInterstitialStateChanged(state) {
                        if (state === "closed" || state === "failed") {
                            interstitialPending = false;
                            if (window.ONREDAudio) {
                                if (typeof window.ONREDAudio.resumeEffects === "function") window.ONREDAudio.resumeEffects();
                                if (typeof window.ONREDAudio.resumeMusic === "function") window.ONREDAudio.resumeMusic();
                            }
                        }
                    });
                }
            }

            syncMenuBanner();
            window.ONREDPlaygama = {
                ready: true,
                initialize,
                markGameReady,
                showInterstitialAtNaturalBreak,
                get platformId() {
                    return sdk.platform ? sdk.platform.id : null;
                }
            };
            sendGameReadyIfPossible();
            return true;
        } catch (error) {
            console.warn("[ON RED] Falha ao inicializar Playgama Bridge. O jogo continuará normalmente.", error);
            window.ONREDPlaygama = {
                ready: false,
                initialize,
                markGameReady,
                showInterstitialAtNaturalBreak: () => false
            };
            return false;
        }
    }

    function initialize() {
        if (!initializationPromise) {
            initializationPromise = performInitialization();
        }
        return initializationPromise;
    }

    window.ONREDPlaygama = {
        ready: false,
        initialize,
        markGameReady,
        showInterstitialAtNaturalBreak: () => false
    };

    // Wait until all game scripts and page assets have loaded before reporting readiness.
    if (document.readyState === "complete") {
        markGameReady();
    } else {
        window.addEventListener("load", markGameReady, { once: true });
    }

    initialize();
})();
