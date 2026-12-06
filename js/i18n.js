/*
 * ON RED · INTERNATIONALIZATION
 * Português (Brasil) e English.
 * Traduz DOM, mensagens dinâmicas e textos renderizados no Canvas.
 * Não altera regras, estados ou balanceamento da gameplay.
 */
(() => {
    "use strict";

    const STORAGE_KEY = "onRedLanguage";
    const translations = {
        "ARCADE SURVIVAL · TESTE SEUS LIMITES": "ARCADE SURVIVAL · TEST YOUR LIMITS",
        "MODO CLÁSSICO": "CLASSIC MODE",
        "INICIAR JOGO": "START GAME",
        "FASES ÚNICAS": "SINGLE PHASES",
        "CUTSCENES · TESTE": "CUTSCENES · TEST",
        "FINAL · TESTE": "ENDING · TEST",
        "RECORDES": "RECORDS",
        "INSTRUÇÕES E CONTROLES": "INSTRUCTIONS & CONTROLS",
        "CONFIGURAÇÕES": "SETTINGS",
        "SEU MAIOR RECORDE": "YOUR HIGHEST SCORE",
        "PROGRESSÃO": "PROGRESSION",
        "SELECIONE UMA FASE": "SELECT A PHASE",
        "FASE 01": "PHASE 01",
        "FASE 02": "PHASE 02",
        "FASE 03": "PHASE 03",
        "ON RED · SOBRECARGA": "ON RED · OVERLOAD",
        "Sobreviva, domine os sistemas e enfrente o Boss.": "Survive, master the systems, and face the Boss.",
        "Carregue energia, sobreviva às serras e enfrente a Serra Gigante.": "Charge your energy, survive the saws, and face the Giant Saw.",
        "Sobreviva à última ameaça e enfrente o Boss final.": "Survive the final threat and face the Final Boss.",
        "DISPONÍVEL": "AVAILABLE",
        "JOGAR FASE ÚNICA": "PLAY SINGLE PHASE",
        "JOGAR FASE 1": "PLAY PHASE 1",
        "EM DESENVOLVIMENTO": "IN DEVELOPMENT",
        "Novos perigos e mecânicas estão sendo preparados.": "New dangers and mechanics are in the works.",
        "ATUALIZAÇÕES EM BREVE": "COMING SOON",
        "As fases futuras serão liberadas por atualização.": "Future phases will be released in updates.",
        "VOLTAR": "BACK",
        "Voltar ao menu anterior": "Back to previous menu",
        "FERRAMENTA TEMPORÁRIA": "TEMPORARY TOOL",
        "GALERIA DE CUTSCENES": "CUTSCENE GALLERY",
        "TRANSIÇÃO 01": "TRANSITION 01",
        "TRANSIÇÃO 02": "TRANSITION 02",
        "FINAL · FASE 03": "ENDING · PHASE 03",
        "SOBRECARGA": "OVERLOAD",
        "SUCÇÃO": "SUCTION",
        "sucção": "suction",
        "Sucção": "Suction",
        "A QUEDA DO BOSS": "THE BOSS FALLS",
        "Assista à transformação da Fase 1 para a Fase 2.": "Watch the transformation from Phase 1 to Phase 2.",
        "Assista à transição da Fase 2 para a Fase 3.": "Watch the transition from Phase 2 to Phase 3.",
        "Assista à cutscene final da campanha.": "Watch the campaign's final cutscene.",
        "ASSISTIR CUTSCENE": "WATCH CUTSCENE",
        "ASSISTIR CUTSCENE FINAL": "WATCH FINAL CUTSCENE",
        "Prévia de desenvolvimento. Não altera progresso, pontuação ou recordes. Será removida antes do lançamento.": "Development preview. It does not affect progress, score, or records. It will be removed before release.",
        "ENCERRAMENTO": "ENDING",
        "TELA FINAL": "FINAL SCREEN",
        "OBRIGADO POR APOIAR!": "THANK YOU FOR YOUR SUPPORT!",
        "Teste a animação de encerramento e os botões da tela final, sem iniciar nenhuma cutscene.": "Test the ending animation and final screen buttons without starting a cutscene.",
        "TESTAR TELA FINAL": "TEST FINAL SCREEN",
        "DESEMPENHO": "PERFORMANCE",
        "MELHOR PONTUAÇÃO": "HIGH SCORE",
        "Recorde pessoal salvo neste dispositivo": "Personal best saved on this device",
        "RANKING MUNDIAL": "GLOBAL LEADERBOARD",
        "EM BREVE": "COMING SOON",
        "O placar online será adicionado em uma atualização futura.": "Online leaderboards will be added in a future update.",
        "APRENDA A JOGAR": "HOW TO PLAY",
        "CONTROLES": "CONTROLS",
        "COMPUTADOR": "DESKTOP",
        "Movimentar o jogador": "Move the player",
        "Movimentar (alternativa)": "Move (alternative)",
        "ESPAÇO": "SPACE",
        "Ativa a habilidade da fase: Perfect Timing (Fase 1), Dash (Fase 2) ou teletransporte (Fase 3)": "Activates the phase-specific ability: Perfect Timing (Phase 1), Dash (Phase 2), or Teleport (Phase 3)",
        "Ataque elétrico contra o Boss (Fase 3; consome 1 vida; requer mais de 1 vida)": "Electric strike against the Boss (Phase 3; costs 1 life; requires more than 1 life)",
        "Para interagir com mecânicas do jogo.": "Use to interact with game mechanics.",
        "Pausar / continuar": "Pause / resume",
        "CELULAR": "MOBILE",
        "Use o joystick virtual para movimentar.": "Use the virtual joystick to move.",
        "Toque no botão de habilidade disponível para ativá-la.": "Tap the available ability button to activate it.",
        "Na Fase 3, use o botão de teletransporte. Durante a luta contra o Boss, toque no botão de raio para tentar atingi-lo (consome 1 vida).": "In Phase 3, use the teleport button. During the Boss fight, tap the lightning button to try to hit it (costs 1 life).",
        "Use o botão no canto superior para pausar.": "Use the button in the top corner to pause.",
        "Dica: sobreviva, evite os obstáculos e use o Perfect Timing no momento certo.": "Tip: survive, avoid obstacles, and use Perfect Timing at the right moment.",
        "PREFERÊNCIAS": "PREFERENCES",
        "IDIOMA": "LANGUAGE",
        "Escolha o idioma do jogo.": "Choose the game language.",
        "VOLUME GERAL": "MASTER VOLUME",
        "Preferência salva neste dispositivo.": "Preference saved on this device.",
        "MUDO": "MUTE",
        "MÁXIMO": "MAX",
        "POSIÇÃO DO ANALÓGICO": "JOYSTICK POSITION",
        "Escolha o lado do controle na tela.": "Choose which side of the screen the joystick appears on.",
        "ESQUERDO": "LEFT",
        "DIREITO": "RIGHT",
        "O controle já salva seu nível de volume. Os efeitos sonoros do jogo ainda serão integrados.": "Your volume setting is saved on this device. Game sound effects are still being integrated.",
        "PARTIDA PAUSADA": "GAME PAUSED",
        "CONTINUAR": "RESUME",
        "REINICIAR": "RESTART",
        "MENU PRINCIPAL": "MAIN MENU",
        "P / ESC PARA CONTINUAR": "P / ESC TO RESUME",
        "VOLTAR AO MENU": "RETURN TO MENU",
        "SOBREVIVÊNCIA ENCERRADA": "SURVIVAL TERMINATED",
        "SUA PARTIDA TERMINOU": "YOUR RUN HAS ENDED",
        "CONTINUAÇÃO DISPONÍVEL": "REVIVE AVAILABLE",
        "Duas chances por partida. A primeira está disponível desde o início; a segunda é desbloqueada ao derrotar o Boss. Você retorna com 1 vida e 50 HP, mantendo pontos e progresso.": "Two revives per run. The first is available from the start; the second unlocks after defeating the Boss. Return with 1 life and 50 HP while keeping your score and progress.",
        "REVIVER GRATUITAMENTE": "FREE REVIVE",
        "REVIVER · 2ª CHANCE": "REVIVE · 2ND CHANCE",
        "REVIVE FREE": "FREE REVIVE",
        "CONTINUAÇÃO UTILIZADA · FIM DE JOGO": "REVIVE USED · GAME OVER",
        "AS DUAS CONTINUAÇÕES FORAM UTILIZADAS · FIM DE JOGO": "BOTH REVIVES USED · GAME OVER",
        "CONTINUAÇÃO UTILIZADA · VENÇA O BOSS PARA DESBLOQUEAR A SEGUNDA": "REVIVE USED · DEFEAT THE BOSS TO UNLOCK THE SECOND",
        "ENCERRAR PARTIDA": "END RUN",
        "MODO SOBREVIVÊNCIA INFINITA": "ENDLESS SURVIVAL MODE",
        "VOCÊ SOBREVIVEU.": "YOU SURVIVED.",
        "MAS ISSO NÃO ACABOU.": "BUT THIS IS NOT OVER.",
        "ATÉ ONDE VOCÊ CHEGA?": "HOW FAR CAN YOU GO?",
        "Pausar partida": "Pause game",
        "Pausar (P ou Esc)": "Pause (P or Esc)",
        "NÃO FOI POSSÍVEL INICIAR A FASE. ": "COULD NOT START THE PHASE. ",
        "EVOLUÇÃO CONCLUÍDA": "EVOLUTION COMPLETE",
        "A ENERGIA AGORA É SUA.": "THE ENERGY IS YOURS NOW.",
        "Não basta escapar. É preciso sobreviver.": "Escaping is not enough. You must survive.",
        "PULAR CENA": "SKIP CUTSCENE",
        "PORTUGUÊS": "PORTUGUESE",
        "MAIOR SOBREVIVÊNCIA": "LONGEST SURVIVAL",
        "MODO CLÁSSICO": "CLASSIC MODE",
        "PARTIDAS ÚNICAS": "SINGLE RUNS",
        "Maior pontuação acumulada em uma partida do Modo Clássico": "Highest score accumulated in a Classic Mode run",
        "FASE 01 · ON RED": "PHASE 01 · ON RED",
        "FASE 02 · SOBRECARGA": "PHASE 02 · OVERLOAD",
        "FASE 03 · SUCÇÃO": "PHASE 03 · SUCTION",
        "Desvie dos lasers do Hexágono Emissor, escape das zonas de sucção e use o teletransporte para evitar os ataques.": "Dodge the Emitter Hexagon lasers, escape the suction zones, and use teleport to avoid attacks.",
        "AUMENTO · TAMANHO MÁXIMO": "GROWTH · MAXIMUM SIZE",
        "MERGE · +1 VIDA": "MERGE · +1 LIFE",
        "MERGE · HP COMPLETO": "MERGE · FULL HP",
        "FORMAÇÃO ELIMINADA · HP E VIDAS RESTAURADOS": "FORMATION ELIMINATED · HP AND LIVES RESTORED",
        "DUPLICAÇÃO · +2 QUADRADOS": "DUPLICATION · +2 SQUARES",
        "ELIMINAÇÃO": "ELIMINATION",
        "AGUARDE O CONTATO": "WAIT FOR CONTACT",
        "IMPULSO DE VELOCIDADE +40%": "SPEED BOOST +40%",
        "VELOCIDADE REDUZIDA": "SPEED REDUCED",
        "OBSTÁCULOS LENTOS": "OBSTACLES SLOWED",
        "OBSTÁCULOS MAIS RÁPIDOS": "OBSTACLES FASTER",
        "INIMIGOS MAIS DIFÍCEIS DE VER": "ENEMIES HARDER TO SEE",
        "5/5 ELIMINADOS · +2 VIDAS EXTRAS": "5/5 ELIMINATED · +2 EXTRA LIVES",
        "ULTRA KILL · ATÉ 3 QUADRADOS ELIMINADOS": "ULTRA KILL · UP TO 3 SQUARES ELIMINATED",
        "ELETRIFICAÇÃO GLOBAL · TODOS OS QUADRADOS: 2 VIDAS": "GLOBAL ELECTRIFICATION · ALL SQUARES: 2 LIVES",
        "BOSS HEXAGONAL · VIDA DO CHEFE": "HEXAGONAL BOSS · BOSS HEALTH",
        "O INIMIGO SE APROXIMA": "THE ENEMY APPROACHES",
        "O INIMIGO AGRADECE": "THE ENEMY THANKS YOU",
        "ESCUDO DESTRUÍDO": "SHIELD DESTROYED",
        "SERRA · -20 HP": "SAW · -20 HP",
        "LASER · -20 HP": "LASER · -20 HP",
        "BOSS · -25 HP": "BOSS · -25 HP",
        "IMPACTO DO BOSS · -30 HP": "BOSS IMPACT · -30 HP",
        "OS MINIONS SE VOLTAM CONTRA O BOSS": "THE MINIONS TURN AGAINST THE BOSS",
        "VOCÊ ACHA QUE ACABOU?": "THINK IT'S OVER?",
        "ISSO FOI SÓ O COMEÇO.": "THIS WAS ONLY THE BEGINNING.",
        "O INIMIGO SE APROXIMA": "THE ENEMY APPROACHES",
        "CARREGUE ENERGIA. SOBREVIVA.": "CHARGE YOUR ENERGY. SURVIVE.",
        "PING PONG FANTASMA · PERIGO": "GHOST PING PONG · DANGER",
        "GRAVIDADE · SERRAS ATRAÍDAS": "GRAVITY · SAWS PULLED IN",
        "FANTASMA · SERRAS NÃO CAUSAM DANO": "GHOST · SAWS DEAL NO DAMAGE",
        "INVERSÃO · CONTROLES ALTERADOS": "INVERSION · CONTROLS REVERSED",
        "TEMPO CONGELADO": "TIME FROZEN",
        "PING PONG · BLOQUEADO PELA SERRA": "PING PONG · BLOCKED BY THE SAW",
        "IMPACTO": "IMPACT",
        "GAME OVER": "GAME OVER",
        "VIDA PERDIDA": "LIFE LOST",
        "SERRA GIGANTE · DASH COM 100% DE ENERGIA": "GIANT SAW · DASH WITH 100% ENERGY",
        "SERRA DESTRUÍDA": "SAW DESTROYED",
        "ONDA CONCLUÍDA · +1 VIDA · HP RESTAURADO · ESCUDO 3 GOLPES": "WAVE CLEARED · +1 LIFE · HP RESTORED · 3-HIT SHIELD",
        "SEGUNDO CORTE · DESVIE!": "SECOND SLASH · DODGE!",
        "RICOCHETE! A SERRA MUDOU DE DIREÇÃO": "RICOCHET! THE SAW CHANGED DIRECTION",
        "CORTE CRUZADO · SEGUNDO GOLPE!": "CROSS SLASH · SECOND HIT!",
        "CORTE CRUZADO · PREPARE-SE!": "CROSS SLASH · GET READY!",
        "BOSS PREPARANDO DASH · DESVIE!": "BOSS PREPARING DASH · DODGE!",
        "FASE 2 CONCLUÍDA": "PHASE 2 COMPLETE",
        "FASE 3 CONCLUÍDA": "PHASE 3 COMPLETE",
        "VOCÊ DERROTOU A SERRA GIGANTE.": "YOU DEFEATED THE GIANT SAW.",
        "FASE 3 DESBLOQUEADA · CONTINUE A SOBREVIVÊNCIA": "PHASE 3 UNLOCKED · KEEP SURVIVING",
        "SERRA GIGANTE": "GIANT SAW",
        "PAUSADO": "PAUSED",
        "Toque para continuar": "Tap to resume",
        "Toque para reiniciar": "Tap to restart",
        "ESC para voltar ao menu": "ESC to return to menu",
        "VIDA PERDIDA": "LIFE LOST",
        "VIDA EXTRA": "EXTRA LIFE",
        "BLOQUEADO": "LOCKED",
        "TELETRANSPORTE": "TELEPORT",
        "RAIO · 1 VIDA": "LIGHTNING · 1 LIFE",
        "BOSS": "BOSS",
        "BOSS · VIDA DO CHEFE": "BOSS · BOSS HEALTH",
        "HP": "HP",
        "PRONTO": "READY",
        "ENERGY": "ENERGY",
        "DASH": "DASH",
        "SCORE": "SCORE",
        "BEST": "BEST",
        "MERGES": "MERGES",
        "TENTATIVA ENCERRADA": "RUN OVER",
        "JÁ ACABOU?": "IS IT OVER?",
        "Você chegou até aqui. Vai parar agora?": "You made it this far. Are you stopping now?",
        "ISSO FOI TUDO?": "IS THAT ALL?",
        "O ON RED ainda não terminou com você.": "ON RED is not done with you yet.",
        "QUASE...": "SO CLOSE...",
        "Faltou pouco. Mas pouco não conta.": "You were close. But close doesn't count.",
        "VAI DEIXAR ASSIM?": "LEAVING IT LIKE THAT?",
        "Tem certeza de que essa foi sua última tentativa?": "Are you sure that was your last attempt?",
        "AINDA TÁ AÍ?": "STILL HERE?",
        "Respira. A derrota não precisa ser definitiva.": "Take a breath. Defeat doesn't have to be final.",
        "MAIS UMA?": "ONE MORE?",
        "A próxima partida pode mudar tudo.": "The next run could change everything.",
        "O CHÃO VENCEU": "THE FLOOR WON",
        "Ele nem precisou se esforçar tanto.": "It barely had to try.",
        "QUE DECEPÇÃO": "WHAT A LETDOWN",
        "Até o inimigo esperava mais resistência.": "Even the enemy expected more resistance.",
        "FOI POR POUCO": "THAT WAS CLOSE",
        "E por pouco você continua sendo derrotado.": "And by a little, you are still getting defeated.",
        "CADÊ A ESQUIVA?": "WHERE WAS THE DODGE?",
        "O perigo avisou. Você que não ouviu.": "The danger gave you a warning. You didn't listen.",
        "VOCÊ VIU ISSO?": "DID YOU SEE THAT?",
        "Porque parece que não viu.": "Because it looks like you didn't.",
        "BELO PLANO": "NICE PLAN",
        "Uma pena que sobreviver não fazia parte dele.": "Too bad surviving wasn't part of it.",
        "O INIMIGO AGRADECE": "THE ENEMY THANKS YOU",
        "Sua contribuição para a vitória dele foi essencial.": "Your contribution to its victory was essential.",
        "SEM DESCULPAS": "NO EXCUSES",
        "O jogo continua. Sua desculpa pode esperar.": "The game goes on. Your excuse can wait.",
        "ERA SÓ DESVIAR": "ALL YOU HAD TO DO WAS DODGE",
        "Simples na teoria. Vamos tentar de novo na prática?": "Simple in theory. Shall we try again in practice?",
        "DUROU POUCO": "THAT DIDN'T LAST",
        "O cronômetro mal teve tempo de sentir sua falta.": "The timer barely had time to miss you.",
        "VOCÊ PISCOU?": "DID YOU BLINK?",
        "O perigo não esperou você abrir os olhos.": "The danger didn't wait for you to open your eyes.",
        "NÃO FOI AZAR": "THAT WASN'T BAD LUCK",
        "Talvez seja hora de mudar sua estratégia.": "Maybe it's time to change your strategy.",
        "QUE ENTREGA": "WHAT A GIVEAWAY",
        "Você praticamente abriu a porta para o inimigo.": "You practically opened the door for the enemy.",
        "O ON RED VENCEU": "ON RED WON",
        "Por enquanto. Não transforme isso em hábito.": "For now. Don't make a habit of it.",
        "TENTATIVA QUESTIONÁVEL": "QUESTIONABLE ATTEMPT",
        "A execução foi corajosa. O resultado, nem tanto.": "The execution was bold. The result, not so much.",
        "VOCÊ CONSEGUE MELHOR": "YOU CAN DO BETTER",
        "Essa partida não é exatamente uma prova disso.": "This run isn't exactly proof of that.",
        "ATÉ QUE TENTOU": "AT LEAST YOU TRIED",
        "Agora tenta sobreviver também.": "Now try surviving, too.",
        "FOI UM ACIDENTE?": "WAS THAT AN ACCIDENT?",
        "Tudo bem. Você tem outra chance de provar.": "It's fine. You have another chance to prove yourself.",
        "O PERIGO ESTAVA NA TELA": "THE DANGER WAS ON SCREEN",
        "Não dá para dizer que ele se escondeu.": "You can't say it was hiding.",
        "MAIS RÁPIDO QUE VOCÊ": "FASTER THAN YOU",
        "Dessa vez, o inimigo pensou primeiro.": "This time, the enemy thought first.",
        "NEM DEU TEMPO": "THERE WAS NO TIME",
        "Vamos fingir que isso foi aquecimento.": "Let's pretend that was just a warm-up.",
        "SUA VEZ DE NOVO": "YOUR TURN AGAIN",
        "O recorde continua fora do seu alcance.": "The high score is still out of reach.",
        "NÃO SE ACOMODE": "DON'T GET COMFORTABLE",
        "A derrota já está confortável demais por aqui.": "Defeat is already too comfortable around here.",
        "VOCÊ CHAMOU ISSO DE DEFESA?": "YOU CALL THAT DEFENSE?",
        "O inimigo passou direto pela sua estratégia.": "The enemy went straight through your strategy.",
        "FIM DA LINHA?": "END OF THE LINE?",
        "Ou só mais um motivo para tentar novamente?": "Or just another reason to try again?",
        "O JOGO NÃO TE DEVE NADA": "THE GAME OWES YOU NOTHING",
        "Mas ainda oferece outra tentativa.": "But it still offers you another attempt.",
        "RECOMEÇA E APRENDE": "START OVER AND LEARN",
        "Repetir a mesma jogada não vai mudar o resultado.": "Repeating the same move won't change the outcome.",
        "AINDA NÃO É SEU DIA": "NOT YOUR DAY YET",
        "Então faça a próxima tentativa valer.": "Then make the next attempt count.",
        "DERROTA REGISTRADA": "DEFEAT RECORDED",
        "Sua revanche continua pendente.": "Your rematch is still pending.",
        "VOCÊ FOI AVISADO": "YOU WERE WARNED",
        "O próximo aviso também não virá com gentileza.": "The next warning won't be gentle either.",
        "O volume geral controla a música e todos os efeitos sonoros.": "Master volume controls the music and all sound effects.",
        "Maior pontuação em uma partida única": "Highest score in a single run",
        "FASE 03 · SUCÇÃO": "PHASE 03 · SUCTION",
        "NOVA PARTIDA": "NEW RUN",
        "REVIVER": "REVIVE",
        "RAIO": "LIGHTNING",
        "ENERGIA": "ENERGY",
        "VIDAS NO MÁXIMO": "MAX LIVES",
        "ONDA DE CHOQUE · 2s DE RESPIRO": "SHOCKWAVE · 2s BREATHER",
        "FORMAÇÃO ELIMINADA · HP E VIDAS RESTAURADOS": "FORMATION ELIMINATED · HP AND LIVES RESTORED",
        "DUPLICAÇÃO · +2 QUADRADOS": "DUPLICATION · +2 SQUARES",
        "ELIMINAÇÃO": "ELIMINATION",
        "ULTRA KILL · ATÉ 3 QUADRADOS ELIMINADOS": "ULTRA KILL · UP TO 3 SQUARES ELIMINATED",
        "ELETRIFICAÇÃO GLOBAL · TODOS OS QUADRADOS: 2 VIDAS": "GLOBAL ELECTRIFICATION · ALL SQUARES: 2 LIVES",
        "AUMENTO · TAMANHO MÁXIMO": "GROWTH · MAXIMUM SIZE",
        "MERGE · +1 VIDA": "MERGE · +1 LIFE",
        "MERGE · HP COMPLETO": "MERGE · FULL HP",
        "MERGES 3/3": "MERGES 3/3",
        "OS MINIONS DERROTARAM O PRÓPRIO BOSS": "THE MINIONS DEFEATED THEIR OWN BOSS",
        "BOSS HEXAGONAL": "HEXAGONAL BOSS",
        "ESCUDO DESTRUÍDO": "SHIELD DESTROYED",
        "SERRA · -20 HP": "SAW · -20 HP",
        "LASER · -20 HP": "LASER · -20 HP",
        "BOSS · -25 HP": "BOSS · -25 HP",
        "IMPACTO DO BOSS · -30 HP": "BOSS IMPACT · -30 HP",
        "PING PONG FANTASMA · PERIGO": "GHOST PING PONG · DANGER",
        "ENERGIA +25%": "ENERGY +25%",
        "AUMENTO": "GROWTH",
        "INVERSÃO": "INVERSION",
        "GRAVIDADE": "GRAVITY",
        "FANTASMA": "GHOST",
        "TEMPO CONGELADO": "TIME FROZEN",
        "O INIMIGO SE APROXIMA": "THE ENEMY APPROACHES",
        "SERRA DESTRUÍDA": "SAW DESTROYED",
        "SERRA GIGANTE": "GIANT SAW",
        "PULAR CENA": "SKIP CUTSCENE",
    };
    const reverse = Object.fromEntries(Object.entries(translations).map(([pt, en]) => [en, pt]));
    let language = "pt-BR";
    let observer = null;

    function readLanguage() {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            return saved === "en" || saved === "pt-BR" ? saved : "pt-BR";
        } catch (error) {
            return "pt-BR";
        }
    }

    function translateDynamic(value) {
        const patterns = [
            [/^ENERGIA (\d+)%$/, "ENERGY $1%"],
            [/^RECORDE (.+)$/, "BEST $1"],
            [/^BOSS HEXAGONAL · (.+)$/, "HEXAGONAL BOSS · $1"],
            [/^ZONA SEGURA · (.+)$/, "SAFE ZONE · $1"],
            [/^MERGE · \+(.+) HP · \+1000$/, "MERGE · +$1 HP · +1000"],
            [/^MERGE · \+(.+) HP · \+1 VIDA$/, "MERGE · +$1 HP · +1 LIFE"],
            [/^DASH 100% · IMPACTO AMPLIADO · -(.+) BOSS HP$/, "100% DASH · ENHANCED IMPACT · -$1 BOSS HP"],
            [/^DASH · -(.+) BOSS HP$/, "DASH · -$1 BOSS HP"],
            [/^PING PONG FANTASMA · -(.+) HP$/, "GHOST PING PONG · -$1 HP"],
            [/^ESCUDO · (.+)\/(.+) GOLPES$/, "SHIELD · $1/$2 HITS"],
            [/^ESCUDO · (.+)$/, "SHIELD · $1"],
            [/^AUMENTO · JOGADOR \+(.+)%$/, "GROWTH · PLAYER +$1%"],
            [/^DUPLICAÇÃO · (.+)$/, "DUPLICATION · $1"],
            [/^ELETRIFICAÇÃO GLOBAL · (.+)$/, "GLOBAL ELECTRIFICATION · $1"],
            [/^ULTRA KILL · (.+)$/, "ULTRA KILL · $1"],
            [/^MERGE · \+(.+) HP$/, "MERGE · +$1 HP"],
            [/^IMPACTO DO BOSS · -(.+) HP$/, "BOSS IMPACT · -$1 HP"],
            [/^BOSS · -(.+) HP$/, "BOSS · -$1 HP"],
            [/^LASER · -(.+) HP$/, "LASER · -$1 HP"],
            [/^SERRA · -(.+) HP$/, "SAW · -$1 HP"],
            [/^DASH · -(.+) BOSS HP$/, "DASH · -$1 BOSS HP"],
            [/^ENERGIA \+(.+)%$/, "ENERGY +$1%"],
            [/^Toque para (continuar|reiniciar)$/, (_, action) => action === "continuar" ? "Tap to resume" : "Tap to restart"],
            [/^5\/5 RETURN IN (.+)s$/, "5/5 RETURN IN $1s"],
            [/^PERFEITO! (.+) IMPACTOS A CAMINHO$/, "PERFECT! $1 HITS INBOUND"],
            [/^ELIMINADO \+(.+) · (.+)$/, (_, points, effect) => "ELIMINATED +" + points + " · " + (translations[effect] || effect)]
        ];
        for (const [pattern, replacement] of patterns) {
            const match = value.match(pattern);
            if (match) return typeof replacement === "function" ? replacement(...match) : value.replace(pattern, replacement);
        }
        return value;
    }

    function translateDynamicBack(value) {
        const patterns = [
            [/^ENERGY (\d+)%$/, "ENERGIA $1%"],
            [/^BEST (.+)$/, "RECORDE $1"],
            [/^HEXAGONAL BOSS · (.+)$/, "BOSS HEXAGONAL · $1"],
            [/^SAFE ZONE · (.+)$/, "ZONA SEGURA · $1"],
            [/^MERGE · \+(.+) HP · \+1000$/, "MERGE · +$1 HP · +1000"],
            [/^MERGE · \+(.+) HP · \+1 LIFE$/, "MERGE · +$1 HP · +1 VIDA"],
            [/^100% DASH · ENHANCED IMPACT · -(.+) BOSS HP$/, "DASH 100% · IMPACTO AMPLIADO · -$1 BOSS HP"],
            [/^DASH · -(.+) BOSS HP$/, "DASH · -$1 BOSS HP"],
            [/^GHOST PING PONG · -(.+) HP$/, "PING PONG FANTASMA · -$1 HP"],
            [/^SHIELD · (.+)\/(.+) HITS$/, "ESCUDO · $1/$2 GOLPES"],
            [/^SHIELD · (.+)$/, "ESCUDO · $1"],
            [/^GROWTH · PLAYER \+(.+)%$/, "AUMENTO · JOGADOR +$1%"],
            [/^DUPLICATION · (.+)$/, "DUPLICAÇÃO · $1"],
            [/^GLOBAL ELECTRIFICATION · (.+)$/, "ELETRIFICAÇÃO GLOBAL · $1"],
            [/^MERGE · \+(.+) HP$/, "MERGE · +$1 HP"],
            [/^BOSS IMPACT · -(.+) HP$/, "IMPACTO DO BOSS · -$1 HP"],
            [/^BOSS · -(.+) HP$/, "BOSS · -$1 HP"],
            [/^LASER · -(.+) HP$/, "LASER · -$1 HP"],
            [/^SAW · -(.+) HP$/, "SERRA · -$1 HP"],
            [/^ENERGY \+(.+)%$/, "ENERGIA +$1%"],
            [/^Tap to resume$/, "Toque para continuar"],
            [/^Tap to restart$/, "Toque para reiniciar"],
            [/^5\/5 RETURN IN (.+)s$/, "5/5 RETORNO EM $1s"],
            [/^PERFECT! (.+) HITS INBOUND$/, "PERFEITO! $1 IMPACTOS A CAMINHO"],
            [/^ELIMINATED \+(.+) · (.+)$/, (_, points, effect) => "ELIMINADO +" + points + " · " + (reverse[effect] || effect)]
        ];
        for (const [pattern, replacement] of patterns) {
            const match = value.match(pattern);
            if (match) return value.replace(pattern, replacement);
        }
        return value;
    }

    function translateValue(value) {
        const trimmed = String(value).trim();
        if (!trimmed) return value;
        let translated = trimmed;
        if (language === "en") {
            const source = reverse[trimmed] || trimmed;
            translated = translations[source] || translateDynamic(source);
        } else {
            translated = reverse[trimmed] || translateDynamicBack(trimmed);
        }
        // Translate the word even when embedded in a longer title or sentence.
        if (translated === trimmed) {
            if (language === "en") {
                translated = trimmed.replace(/sucção/gi, match =>
                    match === match.toUpperCase() ? "SUCTION" :
                    match[0] === match[0].toUpperCase() ? "Suction" : "suction"
                );
            } else {
                translated = trimmed.replace(/suction/gi, match =>
                    match === match.toUpperCase() ? "SUCÇÃO" :
                    match[0] === match[0].toUpperCase() ? "Sucção" : "sucção"
                );
            }
        }
        if (translated === trimmed) return value;
        const leading = String(value).match(/^\s*/)?.[0] || "";
        const trailing = String(value).match(/\s*$/)?.[0] || "";
        return leading + translated + trailing;
    }

    function translateNode(node) {
        if (node.nodeType === Node.TEXT_NODE) {
            const next = translateValue(node.nodeValue || "");
            if (next !== node.nodeValue) node.nodeValue = next;
            return;
        }
        if (node.nodeType !== Node.ELEMENT_NODE) return;
        if (node.matches("script, style, textarea, input")) return;
        for (const attribute of ["aria-label", "title", "data-text"]) {
            if (node.hasAttribute(attribute)) {
                const current = node.getAttribute(attribute);
                const next = translateValue(current);
                if (next !== current) node.setAttribute(attribute, next);
            }
        }
        for (const child of node.childNodes) translateNode(child);
    }

    function installCanvasTranslation() {
        const prototype = window.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype;
        if (!prototype || prototype.__onRedI18nInstalled) return;
        for (const method of ["fillText", "strokeText"]) {
            const original = prototype[method];
            if (typeof original !== "function") continue;
            prototype[method] = function (text, ...args) {
                return original.call(this, translateValue(String(text)), ...args);
            };
        }
        Object.defineProperty(prototype, "__onRedI18nInstalled", { value: true });
    }

    function apply(nextLanguage) {
        language = nextLanguage === "en" ? "en" : "pt-BR";
        document.documentElement.lang = language;
        document.title = "ON RED";
        translateNode(document.body);
        // Explicitly translate the fixed Phase 3 cutscene title.
        const suctionTitle = document.querySelector(".suction-transition-copy h2");
        if (suctionTitle) suctionTitle.textContent = language === "en" ? "SUCTION" : "SUCÇÃO";
        const selector = document.getElementById("languageSelect");
        if (selector) selector.value = language;
        try {
            localStorage.setItem(STORAGE_KEY, language);
        } catch (error) {
            console.warn("[ON RED] Could not save language preference.", error);
        }
        window.dispatchEvent(new CustomEvent("onred:language-change", { detail: { language } }));
    }

    function initialize() {
        installCanvasTranslation();
        const selector = document.getElementById("languageSelect");
        if (selector) selector.addEventListener("change", event => apply(event.target.value));
        apply(readLanguage());
        if (observer) observer.disconnect();
        observer = new MutationObserver(records => {
            for (const record of records) {
                if (record.type === "characterData") translateNode(record.target);
                else record.addedNodes.forEach(translateNode);
                if (record.type === "attributes") translateNode(record.target);
            }
        });
        observer.observe(document.body, {
            subtree: true,
            childList: true,
            characterData: true,
            attributes: true,
            attributeFilter: ["aria-label", "title", "data-text"]
        });
    }

    window.ONREDLanguage = {
        get: () => language,
        set: apply,
        translate: value => translateValue(String(value))
    };

    initialize();
})();
