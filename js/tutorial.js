/* ON RED · Tutorial de aprendizado. Independente dos runtimes das fases. */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const root = $("onRedTutorial");
  if (!root) return;
  const prompt = $("tutorialPrompt");
  const lesson = $("tutorialLesson");
  const developmentNotice = $("tutorialDevelopmentNotice");
  const revive = $("reviveButton");
  const storage = { deaths: "onRedTutorialDeaths", refused: "onRedTutorialRefused", prompted: "onRedTutorialPrompted" };
  let index = 0;
  let returnToGameOver = false;
  let lessonReturnsToOffer = false;
  let reviveWasHidden = false;
  const slides = [
    { title:"MOVIMENTAÇÃO E CONTROLES", scene:"move", text:"No computador, mova a bola com W, A, S, D ou as setas. No celular, arraste o joystick virtual. Você pode mudar o lado do joystick nas configurações. P ou ESC pausa e retoma a partida." },
    { title:"VIDAS, HP E SOBREVIVÊNCIA", scene:"hazards", text:"Evite encostar nos inimigos e perigos para preservar seu HP e suas vidas. Continue em movimento, observe os avisos e procure espaço para escapar. Cada fase tem ameaças e ritmo próprios." },
    { title:"FASE 1 · PERFECT TIMING", scene:"perfect", text:"O Perfect Timing carrega com o tempo. Ative pelo botão azul ou SHIFT quando um obstáculo estiver encostando em você para eliminá-lo e gerar uma onda de choque. Na luta contra o Boss, use a habilidade para rebater os projéteis contra ele." },
    { title:"FASE 2 · ENERGIA E DASH", scene:"dash", text:"Atravesse as zonas de energia para carregar a barra. O Dash consome 25% de energia e dá um avanço rápido com proteção breve. Use a direção atual do movimento. Com a barra cheia, o impacto contra o Boss fica mais forte." },
    { title:"FASE 2 · SERRAS E LASERS", scene:"hazards", text:"As serras perseguem e tentam cercar você. Os lasers avisam antes de disparar. Colete energia, evite as zonas perigosas e use o Dash para escapar ou atravessar momentos de risco." },
    { title:"FASE 3 · SUCÇÃO E TELETRANSPORTE", scene:"teleport", text:"Use SHIFT ou o botão azul para se teletransportar. Se uma zona de sucção prender você, o teletransporte é a forma de escapar enquanto a zona estiver ativa. Ele tem tempo de recarga, então escolha o momento." },
    { title:"MERGE E RECURSOS", scene:"merge", text:"Nas fases 2 e 3, os MERGEs aparecem durante a partida. Aproveite-os para recuperar HP e ganhar pontos. Na Fase 3, completar a sequência de MERGEs também traz recompensas extras. Não confunda bônus com segurança: continue desviando." },
    { title:"BOSSES E ATAQUE ELÉTRICO", scene:"boss", text:"Na Fase 2, o Dash carregado causa mais dano à Serra Gigante. Na Fase 3, os Minions também podem atingir o próprio Boss. Durante essa luta, ataque com ESPAÇO ou o botão de raio: custa 1 vida e só funciona se você tiver mais de 1 vida." }
  ];
  function show() { root.hidden = false; root.setAttribute("aria-hidden","false"); }
  function hide() { root.hidden = true; root.setAttribute("aria-hidden","true"); prompt.hidden = true; lesson.hidden = false; developmentNotice.hidden = true; }
  function render() {
    const slide = slides[index];
    $("tutorialStep").textContent = String(index+1).padStart(2,"0")+" / "+String(slides.length).padStart(2,"0");
    $("tutorialTitle").textContent = slide.title;
    $("tutorialText").textContent = slide.text;
    $("tutorialDemo").dataset.scene = slide.scene;
    $("tutorialProgress").style.width = ((index+1)/slides.length*100)+"%";
    $("tutorialBack").disabled = index===0 && !lessonReturnsToOffer;
    $("tutorialBack").style.opacity = index===0 && !lessonReturnsToOffer ? ".35" : "1";
    $("tutorialNext").textContent = index===slides.length-1 ? "CONCLUIR" : "PRÓXIMO";
  }
  function openTutorial(fromGameOver=false, fromOffer=false) {
    returnToGameOver = fromGameOver;
    lessonReturnsToOffer = fromOffer;
    prompt.hidden = true;
    developmentNotice.hidden = true;
    lesson.hidden = false;
    index = 0;
    render();
    show();
  }
  function showDevelopmentNotice() {
    prompt.hidden = true;
    lesson.hidden = true;
    developmentNotice.hidden = false;
    show();
  }
  function returnToOffer() {
    lesson.hidden = true;
    developmentNotice.hidden = true;
    prompt.hidden = false;
    show();
  }
  function closeTutorial() {
    hide();
    if (returnToGameOver) {
      $("gameOverScreen")?.classList.add("active");
      $("gameOverScreen")?.setAttribute("aria-hidden","false");
      if (revive) revive.hidden = reviveWasHidden;
    } else {
      window.ONREDMenu?.showMenu?.();
    }
  }
  function showPrompt() {
    returnToGameOver = true;
    lesson.hidden = true;
    prompt.hidden = false;
    if (revive) { reviveWasHidden = revive.hidden; revive.hidden = true; }
    show();
  }
  $("tutorialPromptYes").addEventListener("click",showDevelopmentNotice);
  $("tutorialPromptRead").addEventListener("click",()=>openTutorial(true,true));
  $("tutorialNoticeBack").addEventListener("click",returnToOffer);
  $("tutorialPromptNo").addEventListener("click",()=>{
    try { localStorage.setItem(storage.refused,"1"); } catch (_) {}
    hide();
    if (revive) revive.hidden = false;
  });
  $("tutorialBack").addEventListener("click",()=>{
    if(index>0){index--;render();}
    else if(lessonReturnsToOffer){lessonReturnsToOffer=false;returnToOffer();}
  });
  $("tutorialNext").addEventListener("click",()=>{if(index<slides.length-1){index++;render();}else closeTutorial();});
  $("tutorialExit").addEventListener("click",closeTutorial);
  $("tutorialMenuButton")?.addEventListener("click",()=>openTutorial(false,false));
  window.ONREDTutorial = {
    onGameOver() {
      let deaths=0, refused=false, prompted=false;
      try {
        deaths=(Number(localStorage.getItem(storage.deaths)||0)||0)+1;
        localStorage.setItem(storage.deaths,String(deaths));
        refused=localStorage.getItem(storage.refused)==="1";
        prompted=localStorage.getItem(storage.prompted)==="1";
        if (deaths>=3 && !refused && !prompted) {
          localStorage.setItem(storage.prompted,"1");
          showPrompt();
        }
      } catch (_) {
        if (deaths>=3 && !refused && !prompted) showPrompt();
      }
    },
    open:()=>openTutorial(false)
  };
  render();
})();