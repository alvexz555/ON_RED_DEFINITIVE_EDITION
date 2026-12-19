/* ON RED · Tutorial de aprendizado. Independente dos runtimes das fases. */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const root = $("onRedTutorial");
  if (!root) return;
  const prompt = $("tutorialPrompt");
  const lesson = $("tutorialLesson");
  const revive = $("reviveButton");
  const storage = { deaths: "onRedTutorialDeaths", refused: "onRedTutorialRefused" };
  let index = 0;
  let returnToGameOver = false;
  const slides = [
    { title:"MOVIMENTAÇÃO", scene:"move", text:"No computador, mova a bola com W, A, S, D ou as setas. No celular, arraste o joystick virtual. O joystick pode ser colocado à esquerda ou à direita nas configurações." },
    { title:"SOBREVIVA AOS OBSTÁCULOS", scene:"hazards", text:"Evite os quadrados, serras, lasers, projéteis e zonas perigosas. Observe os avisos visuais e não fique parado: cada fase apresenta ameaças diferentes." },
    { title:"FASE 1 · PERFECT TIMING", scene:"perfect", text:"O botão Perfect Timing carrega com o tempo. Use-o quando um obstáculo estiver encostando em você para eliminá-lo e criar uma onda de choque. Durante o Boss, use a habilidade para rebater os projéteis de volta contra ele." },
    { title:"FASE 2 · ENERGIA E DASH", scene:"dash", text:"Atravesse as zonas de energia para carregar sua barra. O Dash consome 25% de energia e dá um avanço rápido com proteção breve. Com a barra cheia, o impacto contra o Boss fica mais forte." },
    { title:"FASE 3 · TELETRANSPORTE", scene:"teleport", text:"Use SHIFT ou o botão azul para se teletransportar e escapar de situações perigosas, especialmente quando uma zona de sucção prender você. O teletransporte tem tempo de recarga." },
    { title:"OS BOSSES E O ATAQUE ELÉTRICO", scene:"boss", text:"Na Fase 2, um Dash carregado causa mais dano ao Boss. Na Fase 3, os Minions também podem atingir o próprio Boss. Durante essa luta, o ataque elétrico usa ESPAÇO ou o botão de raio, consome 1 vida e só funciona se você tiver mais de 1 vida." }
  ];
  function show() { root.hidden = false; root.setAttribute("aria-hidden","false"); }
  function hide() { root.hidden = true; root.setAttribute("aria-hidden","true"); prompt.hidden = true; lesson.hidden = false; }
  function render() {
    const slide = slides[index];
    $("tutorialStep").textContent = String(index+1).padStart(2,"0")+" / "+String(slides.length).padStart(2,"0");
    $("tutorialTitle").textContent = slide.title;
    $("tutorialText").textContent = slide.text;
    $("tutorialDemo").dataset.scene = slide.scene;
    $("tutorialProgress").style.width = ((index+1)/slides.length*100)+"%";
    $("tutorialBack").disabled = index===0;
    $("tutorialBack").style.opacity = index===0 ? ".35" : "1";
    $("tutorialNext").textContent = index===slides.length-1 ? "CONCLUIR" : "PRÓXIMO";
  }
  function openTutorial(fromGameOver=false) {
    returnToGameOver = fromGameOver;
    prompt.hidden = true;
    lesson.hidden = false;
    index = 0;
    render();
    show();
  }
  function closeTutorial() {
    hide();
    if (returnToGameOver) {
      $("gameOverScreen")?.classList.add("active");
      $("gameOverScreen")?.setAttribute("aria-hidden","false");
      if (revive) revive.hidden = false;
    } else {
      window.ONREDMenu?.showMenu?.();
    }
  }
  function showPrompt() {
    returnToGameOver = true;
    lesson.hidden = true;
    prompt.hidden = false;
    if (revive) revive.hidden = true;
    show();
  }
  $("tutorialPromptYes").addEventListener("click",()=>openTutorial(true));
  $("tutorialPromptNo").addEventListener("click",()=>{
    try { sessionStorage.setItem(storage.refused,"1"); } catch (_) {}
    hide();
    if (revive) revive.hidden = false;
  });
  $("tutorialBack").addEventListener("click",()=>{if(index>0){index--;render();}});
  $("tutorialNext").addEventListener("click",()=>{if(index<slides.length-1){index++;render();}else closeTutorial();});
  $("tutorialExit").addEventListener("click",closeTutorial);
  $("tutorialMenuButton")?.addEventListener("click",()=>openTutorial(false));
  window.ONREDTutorial = {
    onGameOver() {
      let deaths=0, refused=false;
      try {
        deaths=(Number(sessionStorage.getItem(storage.deaths)||0)||0)+1;
        sessionStorage.setItem(storage.deaths,String(deaths));
        refused=sessionStorage.getItem(storage.refused)==="1";
      } catch (_) {}
      if (deaths===3 && !refused) showPrompt();
    },
    open:()=>openTutorial(false)
  };
  render();
})();