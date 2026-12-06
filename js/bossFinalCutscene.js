/* ON RED · CUTSCENE FINAL DO BOSS · PRÉVIA DE TESTE
 * Reconstituição visual da Fase 3. Isolada: não altera a luta nem inicia outro estágio.
 */
(() => {
  "use strict";
  let overlay=null,canvas=null,ctx=null,raf=0,startedAt=0,onComplete=null;
  let width=0,height=0,dpr=1;
  const DURATION=16500;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
  const mix=(a,b,t)=>a+(b-a)*t;
  function resize(){
    if(!canvas)return;
    dpr=Math.min(2,Math.max(1,window.devicePixelRatio||1));
    width=window.innerWidth;height=window.innerHeight;
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    canvas.style.width=width+"px";canvas.style.height=height+"px";
    ctx.setTransform(dpr,0,0,dpr,0,0);
  }
  function polygon(x,y,r,sides,rotation,fill,stroke,lineWidth=2){
    ctx.beginPath();
    for(let i=0;i<sides;i++){
      const a=rotation+i*Math.PI*2/sides,px=x+Math.cos(a)*r,py=y+Math.sin(a)*r;
      if(i)ctx.lineTo(px,py);else ctx.moveTo(px,py);
    }
    ctx.closePath();
    if(fill){ctx.fillStyle=fill;ctx.fill();}
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lineWidth;ctx.stroke();}
  }
  function segment(x1,y1,x2,y2,color,w=2){
    ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke();
  }
  function square(x,y,size,angle,fill,stroke){
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);
    ctx.fillStyle=fill;ctx.fillRect(-size/2,-size/2,size,size);
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.5;ctx.strokeRect(-size/2,-size/2,size,size);}
    ctx.restore();
  }
  function draw(t){
    const cx=width/2,cy=height*.46,scale=Math.min(width,height)/430;
    ctx.clearRect(0,0,width,height);
    const bg=ctx.createRadialGradient(cx,cy,4,cx,cy,Math.max(width,height)*.75);
    bg.addColorStop(0,"#142337");bg.addColorStop(.58,"#080d16");bg.addColorStop(1,"#020307");
    ctx.fillStyle=bg;ctx.fillRect(0,0,width,height);
    ctx.save();ctx.translate(cx,cy);ctx.scale(scale,scale);

    // Grade e arena da batalha.
    ctx.strokeStyle="rgba(88,191,255,.075)";ctx.lineWidth=1;
    for(let r=100;r<=260;r+=40){ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.stroke();}
    for(let i=0;i<12;i++){const a=i*Math.PI/6;segment(Math.cos(a)*95,Math.sin(a)*95,Math.cos(a)*255,Math.sin(a)*255,"rgba(88,191,255,.045)",1);}

    const bossR=82;
    const orbitStart=t*.00145;
    const orbitalAttackStart=2600;
    const orbitalAttackDuration=4700;
    const cracks=smooth((t-1000)/1600);
    // O raio final destrói a última placa e apaga o corpo azul por completo.
    const hexFade=smooth((t-5850)/350);
    const bossFade=smooth((t-10000)/650);
    // Cada impacto avança a metamorfose. As formas se sobrepõem enquanto
    // o hexágono perde placas, em vez de surgirem em blocos separados.
    const morphHits=[4050,4520,4990,5460,5930,8350];
    const hitProgress=morphHits.reduce((n,at)=>n+(t>=at?1:0),0);
    // Após os cinco impactos, os fragmentos azuis se reorganizam:
    // serra -> quadrado. O raio final converte o quadrado no núcleo vermelho.
    const blueMorphIn=smooth((t-6200)/550);
    const morphToSquare=smooth((t-7600)/1050);
    const blueMorphOut=smooth((t-10000)/350);
    const redForm=smooth((t-10400)/650);
    const redCore=smooth((t-9500)/700);
    const newForm=smooth((t-11800)/1300);

    // Boss copiado do renderizador real da Fase 3: mesma chamada polygon(),
    // mesma cor, raio, rotação e contorno. Sem pontas, setas ou facetas extras.
    const brokenCount=Math.min(6,Math.floor(clamp((t-orbitalAttackStart)/orbitalAttackDuration,0,1)*6.2));
    ctx.save();
    // Pequeno tranco físico no corpo a cada colisão dos Minions.
    let bossKickX=0,bossKickY=0;
    for(let i=0;i<5;i++){
      const impactAge=t-(4050+i*470);
      if(impactAge>=0&&impactAge<230){
        const kick=(1-impactAge/230)*Math.sin(impactAge*.075)*7;
        bossKickX+=Math.cos(-Math.PI/2+(i-2)*.24)*kick;
        bossKickY+=Math.sin(-Math.PI/2+(i-2)*.24)*kick;
      }
    }
    ctx.translate(bossKickX,bossKickY);
    ctx.rotate(-.08+Math.sin(t*.0005)*.025);
    ctx.shadowColor="#168BFF";ctx.shadowBlur=24*(1-hexFade);
    // Cada investida de Minion arranca uma das seis placas do hexágono.
    // As placas somem do corpo no impacto e caem como fragmentos físicos.
    // Cinco placas caem com os Minions; a sexta é destruída pelo raio do jogador.
    const minionHitTimes=morphHits;
    for(let i=0;i<6;i++){
      const a1=Math.PI/6+i*Math.PI/3;
      const a2=Math.PI/6+(i+1)*Math.PI/3;
      const hitIndex=i<6?i:-1;
      const hitAt=hitIndex>=0?minionHitTimes[hitIndex]:Infinity;
      const gone=hitIndex>=0&&t>=hitAt+115;
      if(!gone){
        ctx.globalAlpha=1-hexFade;
        ctx.beginPath();ctx.moveTo(0,0);
        ctx.lineTo(Math.cos(a1)*bossR,Math.sin(a1)*bossR);
        ctx.lineTo(Math.cos(a2)*bossR,Math.sin(a2)*bossR);
        ctx.closePath();ctx.fillStyle="#168BFF";ctx.fill();
        // Fissura nasce no ponto do impacto, avança em zigue-zague e abre ramificações.
        if(hitIndex>=0&&t>hitAt-500){
          const crack=clamp((t-(hitAt-500))/500,0,1);
          const mid=(a1+a2)/2;
          const rootX=Math.cos(mid)*bossR*.9,rootY=Math.sin(mid)*bossR*.9;
          const inwardX=Math.cos(mid),inwardY=Math.sin(mid);
          const sideX=-inwardY,sideY=inwardX;
          // Fratura curta e irregular, como uma placa rígida cedendo no impacto.
          const path=[
            [rootX,rootY],
            [rootX-inwardX*13+sideX*3,rootY-inwardY*13+sideY*3],
            [rootX-inwardX*25-sideX*4,rootY-inwardY*25-sideY*4],
            [rootX-inwardX*39+sideX*2,rootY-inwardY*39+sideY*2],
            [rootX-inwardX*53-sideX*3,rootY-inwardY*53-sideY*3],
            [rootX-inwardX*66,rootY-inwardY*66]
          ];
          ctx.save();ctx.globalAlpha=crack;ctx.lineCap="round";ctx.lineJoin="round";
          ctx.strokeStyle="rgba(1,17,39,.88)";ctx.lineWidth=2.8;
          ctx.beginPath();path.forEach((p,j)=>j?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.stroke();
          ctx.strokeStyle="rgba(112,197,255,.48)";ctx.lineWidth=.85;
          ctx.beginPath();path.forEach((p,j)=>j?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.stroke();
          // Fendas laterais finas, de comprimentos diferentes e sem brilho branco.
          const forks=[
            {at:1,dir:-1,len:15},{at:2,dir:1,len:20},{at:3,dir:-1,len:12},{at:4,dir:1,len:9}
          ];
          ctx.strokeStyle="rgba(2,20,43,.9)";ctx.lineWidth=1.8;
          for(const fork of forks){
            const p=path[fork.at],bend=fork.dir;
            ctx.beginPath();ctx.moveTo(p[0],p[1]);
            ctx.lineTo(p[0]+inwardX*3+sideX*bend*fork.len*.55,p[1]+inwardY*3+sideY*bend*fork.len*.55);
            ctx.lineTo(p[0]+inwardX*7+sideX*bend*fork.len,p[1]+inwardY*7+sideY*bend*fork.len);
            ctx.stroke();
          }
          ctx.restore();
        }
      }
      if(hitIndex>=0&&t>=hitAt&&t<hitAt+1050){
        const p=clamp((t-hitAt)/1050,0,1);
        const mid=(a1+a2)/2;
        const startX=Math.cos(mid)*bossR*.48,startY=Math.sin(mid)*bossR*.48;
        const drift= smooth(p);
        ctx.save();ctx.translate(startX+Math.cos(mid)*drift*92,startY+Math.sin(mid)*drift*92+drift*drift*42);
        ctx.rotate(drift*(hitIndex%2?1:-1)*1.8);
        ctx.globalAlpha=(1-hexFade)*(1-p);
        ctx.fillStyle="#168BFF";ctx.strokeStyle="#B8E9FF";ctx.lineWidth=2;
        ctx.beginPath();ctx.moveTo(0,0);
        ctx.lineTo(Math.cos(a1-mid)*27,Math.sin(a1-mid)*27);
        ctx.lineTo(Math.cos(a2-mid)*27,Math.sin(a2-mid)*27);
        ctx.closePath();ctx.fill();ctx.stroke();
        ctx.restore();
      }
    }
    // Contorno externo único: elimina as seis listras radiais internas.
    if(hexFade<.999){
      ctx.save();ctx.globalAlpha=1-hexFade;ctx.shadowColor="#168BFF";ctx.shadowBlur=16;
      ctx.beginPath();
      for(let i=0;i<6;i++){
        const a=Math.PI/6+i*Math.PI/3,x=Math.cos(a)*bossR,y=Math.sin(a)*bossR;
        if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
      }
      ctx.closePath();ctx.strokeStyle="#8CCBFF";ctx.lineWidth=2.5;ctx.stroke();ctx.restore();
    }
    // As bordas das placas quebradas também desaparecem: nada de hexágono fantasma.
    ctx.shadowBlur=0;
    ctx.restore();

    // A transformação é sequencial: os fragmentos do hexágono montam a serra;
    // a serra se desloca pela arena, quebra e reorganiza sua própria estrutura
    // até virar quadrado. O quadrado então se move, racha e perde placas.
    if(blueMorphIn>0.001&&blueMorphOut<0.999){
      const points=[];
      const squareSide=74;
      const sawMove=smooth((t-6000)/900);
      const squareMove=smooth((t-8500)/500);
      const moveX=Math.sin(t*.0021)*34*sawMove*(1-squareMove)+Math.sin(t*.0014)*19*squareMove;
      const moveY=Math.cos(t*.0017)*15*sawMove*(1-squareMove)+Math.sin(t*.0018)*12*squareMove;
      const rotation=(1-morphToSquare)*(t*.00115)+morphToSquare*(Math.sin(t*.0012)*.055);
      for(let i=0;i<24;i++){
        const angle=-Math.PI/2+i*Math.PI*2/24;
        const sawRadius=i%2===0?76:57;
        const sawX=Math.cos(angle)*sawRadius;
        const sawY=Math.sin(angle)*sawRadius;
        const edgePos=(i/24*4+.5)%4;
        const edge=Math.floor(edgePos),u=edgePos-edge;
        let squareX=0,squareY=0;
        if(edge===0){squareX=-squareSide+2*squareSide*u;squareY=-squareSide;}
        else if(edge===1){squareX=squareSide;squareY=-squareSide+2*squareSide*u;}
        else if(edge===2){squareX=squareSide-2*squareSide*u;squareY=squareSide;}
        else{squareX=-squareSide;squareY=squareSide-2*squareSide*u;}
        let px=mix(sawX,squareX,morphToSquare);
        let py=mix(sawY,squareY,morphToSquare);
        // O quadrado perde segmentos progressivamente antes do raio.
        const breakT=smooth((t-9000)/1000);
        if(morphToSquare>.96&&breakT>0){
          const corner=Math.floor(i/6);
          const local=(i%6)/5;
          const outward=(corner%2===0?-1:1);
          px+=outward*breakT*(8+local*13);
          py+=breakT*(Math.sin(i*2.4)*7+local*8);
        }
        points.push({x:px,y:py});
      }
      ctx.save();
      ctx.globalAlpha=blueMorphIn*(1-blueMorphOut);
      ctx.translate(moveX,moveY);
      ctx.rotate(rotation);
      ctx.shadowColor="#168BFF";ctx.shadowBlur=22;
      ctx.beginPath();
      points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));
      ctx.closePath();
      const blueGrad=ctx.createRadialGradient(-15,-18,5,0,0,82);
      blueGrad.addColorStop(0,"#B8E9FF");blueGrad.addColorStop(.35,"#168BFF");blueGrad.addColorStop(1,"#07509B");
      ctx.fillStyle=blueGrad;ctx.fill();
      ctx.strokeStyle="#A8DEFF";ctx.lineWidth=3;ctx.stroke();

      // Rachaduras se espalham pelo quadrado, depois placas se desprendem.
      const squareCrack=smooth((t-8700)/850);
      if(morphToSquare>.85&&squareCrack>.01){
        ctx.save();ctx.globalAlpha=squareCrack;ctx.shadowBlur=0;
        const fissures=[
          {main:[[-5,-72],[-12,-55],[-3,-43],[-17,-29],[-11,-14],[-24,1]],branches:[[-3,-43],[10,-49],[18,-61]]},
          {main:[[72,-7],[54,-14],[41,-2],[26,-11],[12,5],[-3,14]],branches:[[41,-2],[45,14],[59,23]]},
          {main:[[-72,16],[-54,8],[-42,23],[-27,16],[-14,32],[-4,55]],branches:[[-42,23],[-49,39],[-63,46]]},
          {main:[[13,72],[5,54],[18,39],[5,24],[19,9],[9,-8]],branches:[[5,24],[-10,18],[-22,25]]}
        ];
        ctx.lineCap="round";ctx.lineJoin="round";
        for(const fissure of fissures){
          // Sem contorno branco grosso: a rachadura fica escura, fina e irregular.
          ctx.strokeStyle="rgba(1,15,34,.9)";ctx.lineWidth=3;
          ctx.beginPath();fissure.main.forEach((p,j)=>j?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.stroke();
          ctx.strokeStyle="rgba(112,197,255,.48)";ctx.lineWidth=.9;
          ctx.beginPath();fissure.main.forEach((p,j)=>j?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.stroke();
          ctx.strokeStyle="rgba(1,15,34,.92)";ctx.lineWidth=1.8;
          ctx.beginPath();fissure.branches.forEach((p,j)=>j?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.stroke();
        }
        ctx.restore();
      }
      // A serra mantém um eixo central; ele some enquanto os dentes se fecham no quadrado.
      if(morphToSquare<.99){
        ctx.save();ctx.globalAlpha=blueMorphIn*(1-blueMorphOut)*(1-morphToSquare);
        ctx.shadowBlur=0;ctx.beginPath();ctx.arc(0,0,24,0,Math.PI*2);
        ctx.fillStyle="#071321";ctx.fill();ctx.strokeStyle="#8CCBFF";ctx.lineWidth=4;ctx.stroke();
        ctx.restore();
      }
      // Pequenos estilhaços caem do quadrado antes do golpe final.
      if(t>9200&&t<10200){
        const p=clamp((t-9200)/1000,0,1);
        for(let i=0;i<4;i++){
          const a=Math.PI/4+i*Math.PI/2;
          ctx.save();ctx.globalAlpha=(1-p)*.9;ctx.translate(moveX+Math.cos(a)*mix(68,118,p),moveY+Math.sin(a)*mix(68,118,p)+p*25);
          ctx.rotate(p*(i%2?2:-2));ctx.fillStyle="#168BFF";ctx.strokeStyle="#DDF5FF";ctx.lineWidth=1.5;
          ctx.beginPath();ctx.moveTo(-9,-9);ctx.lineTo(10,-4);ctx.lineTo(4,11);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
        }
      }
      ctx.restore();
    }

    // O núcleo final nasce do quadrado: primeiro os quatro cantos se soltam,
    // depois a energia vermelha fecha uma esfera facetada. Sem massa amorfa ou veios aleatórios.
    if(redForm>0.001){
      const f=redForm;
      ctx.save();
      ctx.globalAlpha=f;
      // Mantém o núcleo estável: sem pulsação de escala.

      // Fragmentos dos quatro cantos do quadrado, expulsos pelo núcleo.
      const shardTravel=18+f*42;
      for(let i=0;i<4;i++){
        const a=Math.PI/4+i*Math.PI/2;
        const distance=52+shardTravel;
        const sx=Math.cos(a)*distance,sy=Math.sin(a)*distance;
        ctx.save();
        ctx.globalAlpha=f*(1-f*.55);
        ctx.translate(sx,sy);
        ctx.rotate(a+f*1.1);
        ctx.fillStyle="#B90024";
        ctx.strokeStyle="#FF6678";
        ctx.lineWidth=2;
        ctx.beginPath();
        ctx.moveTo(-9,-12);ctx.lineTo(11,-7);ctx.lineTo(8,13);ctx.lineTo(-10,7);
        ctx.closePath();ctx.fill();ctx.stroke();
        ctx.restore();
      }

      // Contorno de seis lados suavizados: mantém a origem no hexágono,
      // mas a silhueta já se aproxima de um núcleo circular.
      ctx.shadowColor="#FF142E";
      ctx.shadowBlur=24;
      const radii=[57,61,58,62,57,60,58,62,57,60,58,61];
      ctx.beginPath();
      for(let i=0;i<radii.length;i++){
        const a=-Math.PI/2+i*Math.PI*2/radii.length;
        const x=Math.cos(a)*radii[i],y=Math.sin(a)*radii[i];
        if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
      }
      ctx.closePath();
      const core=ctx.createRadialGradient(-17,-22,3,3,5,67);
      core.addColorStop(0,"#FFB0B8");
      core.addColorStop(.18,"#FF5268");
      core.addColorStop(.52,"#E5092D");
      core.addColorStop(.82,"#A90020");
      core.addColorStop(1,"#47000D");
      ctx.fillStyle=core;
      ctx.fill();
      ctx.strokeStyle="#FF7182";
      ctx.lineWidth=2.5;
      ctx.stroke();

      // Fissuras internas discretas: a esfera parece instável, mas sem escorrer.
      ctx.save();
      ctx.lineCap="round";
      ctx.lineJoin="round";
      ctx.globalAlpha=f*.82;
      const fissures=[
        [[-8,-52],[-14,-40],[-7,-31],[-15,-20],[-10,-9]],
        [[-7,-31],[4,-27],[10,-17],[20,-13]],
        [[-10,-9],[-21,1],[-18,14],[-28,23]],
        [[-18,14],[-5,20],[1,32],[13,39]],
        [[10,-17],[23,-23],[30,-34]],
        [[1,32],[13,25],[25,29]]
      ];
      ctx.strokeStyle="rgba(65,0,14,.88)";
      ctx.lineWidth=2.7;
      for(const path of fissures){
        ctx.beginPath();
        path.forEach((p,j)=>j?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));
        ctx.stroke();
      }
      // Um filete vermelho escuro na borda dá profundidade às rachaduras.
      ctx.strokeStyle="rgba(255,105,124,.34)";
      ctx.lineWidth=.85;
      for(const path of fissures){
        ctx.beginPath();
        path.forEach((p,j)=>j?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));
        ctx.stroke();
      }
      // Pequenas ramificações quebradas, sem formar uma teia simétrica.
      ctx.strokeStyle="rgba(65,0,14,.78)";
      ctx.lineWidth=1.6;
      const branches=[
        [[-14,-40],[-26,-43],[-31,-50]],
        [[-21,1],[-33,-3],[-39,-12]],
        [[13,25],[25,15],[31,8]],
        [[23,-23],[35,-19],[40,-10]]
      ];
      for(const path of branches){
        ctx.beginPath();
        path.forEach((p,j)=>j?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));
        ctx.stroke();
      }
      ctx.restore();

      // Brilho concentrado no topo para dar volume, sem transformar em esfera lisa.
      ctx.fillStyle="rgba(255,232,235,.78)";
      ctx.beginPath();
      ctx.ellipse(-18,-29,11,4,-.55,0,Math.PI*2);
      ctx.fill();

      ctx.restore();
    }

    // Quatro quadrados orbitais reais: pequenos, azul-claro, colados à órbita do Boss.
    // Cada um recua, alinha com uma ponta e retorna em uma investida.
    const impacts=[];
    for(let i=0;i<4;i++){
      const a=orbitStart+i*Math.PI/2;
      const baseR=bossR+20;
      let x=Math.cos(a)*baseR,y=Math.sin(a)*baseR,rot=-a;
      const launchAt=orbitalAttackStart+i*1080;
      const phase=clamp((t-launchAt)/850,0,1);
      if(t>=launchAt && t<launchAt+850){
        const retreat=smooth(phase/.42);
        const charge=smooth((phase-.42)/.58);
        const vertexAngle=Math.PI/6+((i*2)%6)*Math.PI/3;
        const farR=mix(baseR,190,retreat);
        const targetX=Math.cos(vertexAngle)*(bossR+9);
        const targetY=Math.sin(vertexAngle)*(bossR+9);
        x=mix(Math.cos(a)*farR,targetX,charge);
        y=mix(Math.sin(a)*farR,targetY,charge);
        rot=mix(-a,vertexAngle,charge);
        if(phase>=.96)impacts.push({x:targetX,y:targetY,a:vertexAngle});
      }else if(t>=launchAt+850 && t<launchAt+1120){
        // O quadrado desaparece no contato. Só o clarão do impacto permanece.
        const vertexAngle=Math.PI/6+((i*2)%6)*Math.PI/3;
        impacts.push({x:Math.cos(vertexAngle)*(bossR+5),y:Math.sin(vertexAngle)*(bossR+5),a:vertexAngle});
        continue;
      }else if(t>=launchAt+1120){
        // Depois de atingir o hexágono, este orbital não volta a aparecer.
        continue;
      }
      // Quando o Boss é destruído, os quatro orbitais são puxados para o centro
      // e desaparecem junto com a energia azul.
      if(t>=10000){
        const collapse=smooth((t-10000)/430);
        x=mix(x,0,collapse);y=mix(y,0,collapse);
      }
      ctx.save();ctx.globalAlpha=1-bossFade;
      ctx.shadowColor="#58BFFF";ctx.shadowBlur=13;
      ctx.save();ctx.translate(x,y);ctx.rotate(rot);ctx.fillStyle="#58BFFF";ctx.fillRect(-8,-8,16,16);ctx.restore();
      ctx.restore();
    }
    for(const hit of impacts){
      ctx.save();ctx.globalAlpha=.7;ctx.strokeStyle="#DDF5FF";ctx.lineWidth=2;
      ctx.beginPath();ctx.arc(hit.x,hit.y,13+(t%180)/12,0,Math.PI*2);ctx.stroke();
      for(let k=0;k<4;k++){const a=hit.a+k*Math.PI/2;segment(hit.x,hit.y,hit.x+Math.cos(a)*20,hit.y+Math.sin(a)*20,"#B8E9FF",2);}
      ctx.restore();
    }

    // Cinco Minions: recuam e desaparecem, reaparecem em formação e então
    // executam investidas longas que atravessam visualmente a borda do hexágono.
    const minionSlots=[-2,-1,0,1,2];
    for(let i=0;i<5;i++){
      const side=minionSlots[i];
      const startA=-Math.PI/2+side*.27;
      const retreatT=smooth((t-1350)/850);
      const formationT=smooth((t-2200)/950);
      const attackStart=3400+i*470;
      const impactAt=4050+i*470;
      const attackT=smooth((t-attackStart)/650);
      const retreatR=mix(154,215,retreatT);
      const formationA=mix(startA,-Math.PI/2+side*.34,formationT);
      const attackA=-Math.PI/2+side*.24;
      // O centro do Minion entra no hexágono: não para alguns pixels antes.
      const attackR=mix(215,bossR-14,attackT);
      const regroupT=smooth((t-6100)/1050);
      const regroupA=-Math.PI/2+side*.31;
      let angle=formationA,dist=retreatR;
      if(t>=attackStart){angle=attackA;dist=attackR;}
      if(t>=6100){
        angle=mix(attackA,regroupA,regroupT);
        dist=mix(bossR-14,148,regroupT);
      }
      // Depois da última investida, os Minions deixam a arena antes do raio.
      // Cada um segue sua própria direção de saída, deslizando até fora do enquadramento.
      const exitT=smooth((t-8750)/700);
      dist=mix(dist,dist+190,exitT);
      const x=Math.cos(angle)*dist,y=Math.sin(angle)*dist;
      // Some durante a retirada inicial e volta a aparecer quando a formação está pronta.
      const vanish=smooth((t-1350)/620);
      const returnIn=smooth((t-2450)/430);
      let alpha=(1-vanish)+returnIn;
      alpha=clamp(alpha,0,1);
      if(t>=attackStart)alpha=1;
      if(t>=6100)alpha=1-bossFade;
      alpha*=1-bossFade;
      alpha*=1-exitT;
      if(alpha>0.01){
        ctx.save();ctx.globalAlpha=alpha;
        ctx.shadowColor="#58BFFF";ctx.shadowBlur=12;
        polygon(x,y,11,4,Math.PI/4,"#58BFFF","#FFFFFF",2);
        ctx.restore();
      }
      // Rastro mais forte durante a investida, indicando velocidade e direção.
      if(t>=attackStart&&t<impactAt){
        const p=clamp((t-attackStart)/650,0,1);
        ctx.save();ctx.globalAlpha=.82*(1-p);
        ctx.strokeStyle="#B8F4FF";ctx.lineWidth=4;ctx.lineCap="round";
        segment(x*1.08,y*1.08,x*1.42,y*1.42,"#B8F4FF",4);
        ctx.restore();
      }
      // Impacto pesado: clarão, anel de choque e estilhaços na superfície.
      if(t>=impactAt&&t<impactAt+430){
        const age=t-impactAt;
        const fade=1-age/430;
        const hitX=Math.cos(attackA)*(bossR-4);
        const hitY=Math.sin(attackA)*(bossR-4);
        ctx.save();ctx.globalAlpha=fade;
        ctx.shadowColor="#B8F4FF";ctx.shadowBlur=20;
        ctx.fillStyle="#E8FAFF";
        ctx.beginPath();ctx.arc(hitX,hitY,7+fade*8,0,Math.PI*2);ctx.fill();
        ctx.strokeStyle="#DDF5FF";ctx.lineWidth=3;
        ctx.beginPath();ctx.arc(hitX,hitY,12+(1-fade)*27,0,Math.PI*2);ctx.stroke();
        for(let k=0;k<5;k++){
          const ray=attackA+(k-2)*.42;
          const len=(18+(k%2)*10)*(1-fade*.35);
          segment(hitX,hitY,hitX+Math.cos(ray)*len,hitY+Math.sin(ray)*len,"#A8E4FF",2.5);
        }
        ctx.restore();
      }
    }

    // O jogador da Fase 3 surge branco, concentra toda a energia e dispara
    // um raio ramificado no estilo do efeito elétrico original.
    const playerAppear=smooth((t-9000)/650);
    const charge=smooth((t-9500)/900);
    const strike=smooth((t-10000)/260);
    const entry=smooth((t-9000)/650);
    const hover=Math.max(0,1-smooth((t-10100)/350));
    const playerBaseX=mix(-205,-150,entry);
    const playerBaseY=mix(178,150,entry);
    const hoverX=Math.sin(t*.0038)*4.5*hover;
    const hoverY=Math.cos(t*.0031)*5.5*hover;
    const dxToBoss=-playerBaseX,dyToBoss=-playerBaseY;
    const playerLen=Math.hypot(dxToBoss,dyToBoss)||1;
    const lunge=smooth((t-9600)/380);
    const recoil=smooth((t-10000)/190);
    const travel=17*lunge-25*recoil;
    const playerX=playerBaseX+hoverX+(dxToBoss/playerLen)*travel;
    const playerY=playerBaseY+hoverY+(dyToBoss/playerLen)*travel;
    if(playerAppear>0){
      ctx.save();ctx.globalAlpha=playerAppear;
      // O jogador entra em cena, paira com leve oscilação e avança
      // na direção do Boss ao concentrar energia. O impacto causa um recuo curto.
      const drained=smooth((t-10450)/520);
      const playerGlow=mix(22,15,drained);
      const playerColor=drained>.02?"#ff2525":"#F4FBFF";
      ctx.save();
      ctx.shadowColor=drained>.02?"#ff2525":"#B8E9FF";
      ctx.shadowBlur=playerGlow;
      ctx.beginPath();
      ctx.arc(playerX,playerY,12,0,Math.PI*2);
      ctx.fillStyle=playerColor;
      ctx.fill();
      ctx.shadowBlur=0;
      ctx.beginPath();
      ctx.arc(playerX-4,playerY-4,3.6,0,Math.PI*2);
      ctx.fillStyle="rgba(255,255,255,0.82)";
      ctx.fill();
      // Pequeno arco de energia gira ao redor durante a preparação do golpe.
      if(t>=9500&&t<10450){
        const arcAngle=t*.012;
        ctx.strokeStyle="rgba(184,233,255,.9)";
        ctx.lineWidth=1.8;
        ctx.beginPath();
        ctx.arc(playerX,playerY,18,arcAngle,arcAngle+Math.PI*.72);
        ctx.stroke();
        const sparkX=playerX+Math.cos(arcAngle+Math.PI*.72)*18;
        const sparkY=playerY+Math.sin(arcAngle+Math.PI*.72)*18;
        ctx.fillStyle="#FFFFFF";
        ctx.beginPath();ctx.arc(sparkX,sparkY,2.2,0,Math.PI*2);ctx.fill();
      }
      ctx.restore();

      // Raio evoluído: conserva o zigue-zague orgânico da Fase 3,
      // mas ganha um tronco mais agressivo, ramificações e descargas de retorno.
      if(t>=9950&&t<10900){
        const boltProgress=smooth((t-9950)/115);
        const fadeOut=1-smooth((t-10680)/220);
        const flicker=.88+.12*Math.sin(t*.061)+.05*Math.sin(t*.137);
        const dx=0-playerX,dy=0-playerY,length=Math.hypot(dx,dy)||1;
        const nx=-dy/length,ny=dx/length;
        const points=[];
        for(let i=0;i<=10;i++){
          const p=i/10;
          const baseX=playerX+dx*p,baseY=playerY+dy*p;
          const envelope=Math.sin(Math.PI*p);
          const jitter=(i===0||i===10)?0:
            (Math.sin(t*.025+i*2.31)*7+Math.sin(t*.047+i*4.7)*3.2)*envelope;
          points.push([
            mix(playerX,baseX,boltProgress)+nx*jitter,
            mix(playerY,baseY,boltProgress)+ny*jitter
          ]);
        }
        const branches=[
          {from:2,side:-1,len:30,angle:-.9},
          {from:4,side:1,len:36,angle:.82},
          {from:6,side:-1,len:28,angle:-.72},
          {from:8,side:1,len:24,angle:.95}
        ];
        const trace=pts=>{
          ctx.beginPath();
          pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));
          ctx.stroke();
        };
        const branchPaths=branches.map((b,index)=>{
          const origin=points[b.from];
          const direction=Math.atan2(dy,dx)+b.angle*b.side;
          const reach=b.len*(.78+.22*Math.sin(t*.04+index*2));
          return [
            origin,
            [origin[0]+Math.cos(direction)*reach*.48+nx*Math.sin(t*.03+index)*4,
             origin[1]+Math.sin(direction)*reach*.48+ny*Math.sin(t*.03+index)*4],
            [origin[0]+Math.cos(direction)*reach,
             origin[1]+Math.sin(direction)*reach]
          ];
        });
        ctx.save();
        ctx.globalAlpha=clamp(flicker,0,1)*fadeOut;
        ctx.lineCap="round";
        ctx.lineJoin="round";
        ctx.globalCompositeOperation="lighter";

        // Aura ampla e difusa, como uma descarga de potência superior.
        ctx.strokeStyle="rgba(22,139,255,.24)";
        ctx.lineWidth=22;
        ctx.shadowColor="#168BFF";
        ctx.shadowBlur=28;
        trace(points);

        // Corpo azul principal, espesso e irregular.
        ctx.strokeStyle="#168BFF";
        ctx.lineWidth=8;
        ctx.shadowBlur=19;
        trace(points);

        // Núcleo quase branco, quebrado em segmentos para manter a textura elétrica.
        ctx.strokeStyle="#C9F7FF";
        ctx.lineWidth=2.7;
        ctx.shadowColor="#8CEBFF";
        ctx.shadowBlur=11;
        trace(points);

        // Descargas laterais em diferentes comprimentos.
        for(let i=0;i<branchPaths.length;i++){
          const branch=branchPaths[i];
          ctx.strokeStyle=i%2?"#58BFFF":"#A8F3FF";
          ctx.lineWidth=i%2?3:2.2;
          ctx.shadowColor="#58BFFF";
          ctx.shadowBlur=13;
          trace(branch);
          if(i===1||i===2){
            const tip=branch[1];
            const forkAngle=Math.atan2(branch[2][1]-branch[1][1],branch[2][0]-branch[1][0])+(i===1?.8:-.8);
            const forkLen=13+4*Math.sin(t*.05+i);
            ctx.lineWidth=1.6;
            trace([tip,[tip[0]+Math.cos(forkAngle)*forkLen,tip[1]+Math.sin(forkAngle)*forkLen]]);
          }
        }

        // O ponto de impacto pulsa em azul-branco e solta pequenas faíscas.
        const impactPulse=.8+.2*Math.sin(t*.09);
        const impact=ctx.createRadialGradient(0,0,1,0,0,30*impactPulse);
        impact.addColorStop(0,"rgba(255,255,255,.98)");
        impact.addColorStop(.24,"rgba(168,243,255,.88)");
        impact.addColorStop(.58,"rgba(22,139,255,.42)");
        impact.addColorStop(1,"rgba(22,139,255,0)");
        ctx.fillStyle=impact;
        ctx.beginPath();
        ctx.arc(0,0,30*impactPulse,0,Math.PI*2);
        ctx.fill();
        for(let k=0;k<8;k++){
          const a=k*Math.PI/4+t*.012;
          const inner=9,outer=18+(k%3)*5;
          ctx.strokeStyle=k%2?"#58BFFF":"#E8FAFF";
          ctx.lineWidth=k%2?2:2.8;
          ctx.shadowBlur=12;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a)*inner,Math.sin(a)*inner);
          ctx.lineTo(Math.cos(a+.08)*outer,Math.sin(a+.08)*outer);
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.restore();
    }

    // A forma vermelha já está presente antes do raio; o golpe a desperta.

    if(t>=10100&&t<11200){
      const e=clamp((t-10100)/1100,0,1);
      const radius=18+e*175;
      ctx.save();ctx.globalCompositeOperation="lighter";ctx.globalAlpha=1-e*.55;
      const flash=ctx.createRadialGradient(0,0,2,0,0,radius);
      flash.addColorStop(0,"rgba(255,255,255,.95)");
      flash.addColorStop(.28,"rgba(88,191,255,.75)");
      flash.addColorStop(1,"rgba(22,139,255,0)");
      ctx.fillStyle=flash;ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle="#FFFFFF";ctx.lineWidth=5*(1-e*.7);
      ctx.beginPath();ctx.arc(0,0,radius*.72,0,Math.PI*2);ctx.stroke();
      ctx.restore();
    }

    // A transformação final é o próprio jogador drenado, em escala normal.
    ctx.restore();

    const vignette=ctx.createRadialGradient(cx,cy,Math.min(width,height)*.18,cx,cy,Math.max(width,height)*.72);
    vignette.addColorStop(0,"rgba(0,0,0,0)");vignette.addColorStop(1,"rgba(0,0,0,.8)");
    ctx.fillStyle=vignette;ctx.fillRect(0,0,width,height);
    ctx.textAlign="center";ctx.textBaseline="middle";
    const labelY=cy+205*scale;
    if(t<2450){ctx.fillStyle="rgba(220,240,255,.82)";ctx.font="800 "+Math.max(11,12*scale)+"px Arial";ctx.fillText("OS MINIONS SE VOLTAM CONTRA O BOSS",cx,labelY);}
    else if(t>=12000){
      ctx.fillStyle="#FF3948";
      ctx.font="900 "+Math.max(17,22*scale)+"px Arial";
      ctx.fillText("VOCÊ ACHA QUE ACABOU?",cx,labelY-10*scale);
      const subtitleFade=smooth((t-12400)/700);
      if(subtitleFade>0){
        ctx.save();
        ctx.globalAlpha=subtitleFade;
        ctx.fillStyle="#FFFFFF";
        ctx.font="700 "+Math.max(11,14*scale)+"px Arial";
        ctx.fillText("ISSO FOI SÓ O COMEÇO.",cx,labelY+15*scale);
        ctx.restore();
      }
    }
  }
  function close(){
    if(!overlay)return;
    cancelAnimationFrame(raf);window.removeEventListener("resize",resize);
    overlay.remove();overlay=null;canvas=null;ctx=null;
    const done=onComplete;onComplete=null;
    if(typeof done==="function"){done();return;}
    if(window.ONREDMenu)window.ONREDMenu.openCutscenesPanel?.();
  }
  function frame(now){
    if(!overlay)return;
    if(!startedAt)startedAt=now;
    const elapsed=now-startedAt;draw(elapsed);
    if(elapsed>=DURATION){close();return;}
    raf=requestAnimationFrame(frame);
  }
  function play(done){
    if(overlay)return false;
    onComplete=typeof done==="function"?done:null;
    startedAt=0;
    overlay=document.createElement("div");overlay.id="onRedFinalBossCutscene";
    overlay.style.cssText="position:fixed;inset:0;z-index:500;background:#020307;overflow:hidden;display:block;";
    canvas=document.createElement("canvas");canvas.style.cssText="display:block;width:100%;height:100%;";
    ctx=canvas.getContext("2d");
    const skip=document.createElement("button");skip.type="button";skip.textContent="PULAR CENA";
    skip.style.cssText="position:absolute;right:max(18px,env(safe-area-inset-right));bottom:max(18px,env(safe-area-inset-bottom));padding:13px 18px;border:1px solid rgba(255,255,255,.35);border-radius:7px;background:rgba(8,11,18,.8);color:#fff;font:800 11px Arial;letter-spacing:1.5px;";
    skip.addEventListener("click",close);
    overlay.append(canvas,skip);document.body.appendChild(overlay);
    resize();window.addEventListener("resize",resize);raf=requestAnimationFrame(frame);
    return true;
  }
  window.ONREDBossCutscenePreview={play,close};
})();