'use strict';
const $=id=>document.getElementById(id),format=x=>x.toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1});
let duration=72,active=null,last=0,raf=0,records=[],lastResult=null,current='welcome',returnFocus=null;
try{const saved=JSON.parse(localStorage.getItem('roots-arcade-v1')||'[]');if(Array.isArray(saved))records=saved.filter(r=>r&&Number.isFinite(r.dilution)&&r.dilution>=1&&r.dilution<=100&&[24,48,72].includes(r.duration)&&Number.isFinite(r.control)&&Number.isFinite(r.test)&&r.control>0&&r.test>=0&&r.test<=r.control).slice(0,30);}catch{}
function model(d,t){const control=.5*t,test=control*Math.exp(-.8*30/(d+1)*t/72);return{control,test,reduction:t?100*(1-test/control):0};}
function roots(length){
 const f=Math.max(0,Math.min(70,length))/70;
 const smooth=x=>{const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t);};
 // All roots retain their identity. Branches lengthen continuously into a lattice.
 let paths='';
 for(let i=0;i<13;i++){
  const x=94+i*2.2,sway=(i-6)*3.2;
  const len=12+f*(76+(i%4)*9);
  const point=t=>({x:x+sway*(1.5*t-1.1*t*t+.4*t*t*t),y:151+len*(.9*t+.15*t*t-.05*t*t*t)});
  paths+=`<path class="primary-root" d="M${x} 151 C${x+sway*.5} ${151+len*.3} ${x+sway} ${151+len*.65} ${x+sway*.8} ${151+len}"/>`;
  for(let j=0;j<2;j++){
   const start=point(.50+j*.18);
   const side=(i+j)%2?1:-1;
   const grow=smooth((length-10-j*3)/15);
   const reach=(8+(i%3)*1.4)*grow;
   const drop=(9+j*3+len*.07)*grow;
   paths+=`<path class="branch" opacity="${grow*.85}" stroke-width=".95" d="M${start.x} ${start.y} C${start.x+side*reach*.35} ${start.y+drop*.2} ${start.x+side*reach*.75} ${start.y+drop*.75} ${start.x+side*reach} ${start.y+drop}"/>`;
  }
 }
 return paths;
}
function onion(id,length,test=false){return `<svg viewBox="0 0 210 285" role="img" aria-label="Cebola ${test?'na mistura':'em água'}"><defs><linearGradient id="bulb-${id}" x1="0" x2="1"><stop stop-color="#985820"/><stop offset=".3" stop-color="#dca24a"/><stop offset=".55" stop-color="#f1cd7c"/><stop offset="1" stop-color="#aa692a"/></linearGradient><linearGradient id="glass-${id}"><stop stop-color="#fff" stop-opacity=".85"/><stop offset=".5" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#c7d9cb" stop-opacity=".6"/></linearGradient></defs><ellipse cx="105" cy="276" rx="79" ry="7" fill="#153f36" opacity=".08"/><path d="M33 138H177V263Q177 275 165 275H45Q33 275 33 263Z" fill="url(#glass-${id})" stroke="#a8bfb1" stroke-width="1.5"/><path d="M37 175Q105 169 173 175V262Q173 270 164 270H46Q37 270 37 262Z" fill="${test?'#d7cdb0':'#c5e1d5'}" opacity=".5"/><g id="root-${id}" fill="none" stroke="#a58d58" stroke-width="1.7" stroke-linecap="round">${roots(length)}</g><path d="M101 30L100 13 107 22 112 7 111 32C124 53 161 60 169 94C182 128 148 150 105 149C62 150 29 131 41 96C49 62 86 52 101 30Z" fill="#e8af51" stroke="#ac7836"/><g fill="none" stroke="#935c2b" opacity=".3"><path d="M104 35Q72 92 85 145M109 36Q134 96 121 146M107 36Q99 99 105 147M98 42Q50 98 67 137M116 43Q157 97 144 136"/></g><ellipse cx="105" cy="147" rx="14" ry="3" fill="#8f7040"/><ellipse cx="105" cy="138" rx="72" ry="4" fill="none" stroke="#a8bfb1" stroke-width="1.8"/><path d="M44 153V260" stroke="#fff" stroke-width="4" opacity=".6"/></svg>`;}
$('hero').innerHTML=onion('hero-a',49)+onion('hero-b',24,true);$('liveOnions').innerHTML=onion('control',10)+onion('test',10,true);
function show(screen){current=screen;document.querySelectorAll('.screen').forEach(el=>el.hidden=el.id!==screen);$('steps').hidden=screen==='welcome'||screen==='intro';const phase=screen==='history'?'result':['time','predict'].includes(screen)?'prepare':screen;const order=['prepare','observe','result'];document.querySelectorAll('[data-step]').forEach(el=>{el.classList.toggle('current',el.dataset.step===phase);el.classList.toggle('done',order.indexOf(el.dataset.step)<order.indexOf(phase));});window.scrollTo({top:0,behavior:'instant'});const heading=$(screen).querySelector('h1');heading.tabIndex=-1;heading.focus({preventScroll:true});if(screen==='intro')animateIntroduction();else cancelIntroduction();}
function labels(){const d=+$('dilution').value;$('dilutionOut').textContent='1:'+d;$('dilutionText').textContent=`1 parte de pasta para ${d} ${d===1?'parte':'partes'} de água, em massa.`;$('miniLiquid').style.background=`linear-gradient(transparent 28%,rgba(168,156,83,${.25+.65*(1-d/100)}) 28%)`;}
$('dilution').addEventListener('input',labels);document.querySelectorAll('[data-hours]').forEach(button=>button.addEventListener('click',()=>{duration=+button.dataset.hours;document.querySelectorAll('[data-hours]').forEach(el=>el.setAttribute('aria-pressed',String(el===button)));}));
function draw(t){const m=model(active.dilution,t);$('root-control').innerHTML=roots(10+m.control);$('root-test').innerHTML=roots(10+m.test);$('controlLength').textContent=format(10+m.control)+' mm';$('testLength').textContent=format(10+m.test)+' mm';$('clock').textContent=Math.floor(t)+' / '+active.duration+' h';$('progress').value=t;}
function tick(now){if(!active||active.paused)return;active.elapsed+=now-last;last=now;const t=Math.min(active.duration,Math.max(0,active.elapsed)/14000*active.duration);draw(t);if(t>=active.duration){finish();return;}raf=requestAnimationFrame(tick);}
function start(){const prediction=document.querySelector('input[name=prediction]:checked');if(!prediction){$('error').textContent='Escolha sua previsão antes de iniciar.';document.querySelector('input[name=prediction]').focus();return;}$('error').textContent='';active={dilution:+$('dilution').value,duration,prediction:prediction.value,elapsed:-500,paused:false};$('conditions').textContent=`Diluição 1:${active.dilution} · ${duration} horas de exposição`;$('endTime').textContent=duration+' horas';$('progress').max=duration;$('status').textContent='Em observação';$('status').classList.add('running');$('pause').textContent='Pausar';show('observe');draw(0);last=performance.now();raf=requestAnimationFrame(tick);}
function finish(){lastResult={dilution:active.dilution,duration:active.duration,prediction:active.prediction,...model(active.dilution,active.duration)};records.unshift(lastResult);records=records.slice(0,30);try{localStorage.setItem('roots-arcade-v1',JSON.stringify(records));}catch{}active=null;$('status').classList.remove('running');renderResult();show('result');}
function renderResult(){const r=lastResult;$('resultOnions').innerHTML=onion('result-control',10+r.control)+onion('result-test',10+r.test,true);$('resultTitle').textContent=format(r.reduction)+'% menos crescimento na mistura.';$('resultConditions').textContent=`Cenário 1:${r.dilution} · ${r.duration} horas · valores fictícios`;$('bars').innerHTML=[['Água · controle',r.control,false],['Mistura · teste',r.test,true]].map(([name,value,test])=>`<div class="bar ${test?'test':''}"><div class="bar-label"><span>${name}</span><b>${format(value)} mm</b></div><div class="track"><div class="fill" style="width:${100*value/r.control}%"></div></div></div>`).join('');$('feedback').textContent=r.prediction==='less'?'Você previu menos crescimento. Sua hipótese coincidiu com este cenário do modelo.':`Você previu ${r.prediction==='same'?'crescimento parecido':'mais crescimento'}. Neste modelo, a mistura reduziu o crescimento. O que você testaria agora?`;}
function prepare(){show('prepare');$('error').textContent='';document.querySelectorAll('input[name=prediction]').forEach(el=>el.checked=false);}
$('enter').addEventListener('click',prepare);$('start').addEventListener('click',start);$('again').addEventListener('click',prepare);$('pause').addEventListener('click',()=>{if(!active)return;active.paused=!active.paused;$('status').classList.toggle('running',!active.paused);$('status').textContent=active.paused?'Pausado':'Em observação';$('pause').textContent=active.paused?'Continuar':'Pausar';if(active.paused)cancelAnimationFrame(raf);else{last=performance.now();raf=requestAnimationFrame(tick);}});$('cancel').addEventListener('click',()=>{cancelAnimationFrame(raf);active=null;prepare();});
let historyPage=0;
function history(){historyPage=0;renderHistory();show('history');}
function renderHistory(){const r=records[historyPage];$('records').innerHTML=r?`<article class="record"><div class="record-head"><span>Rodada ${records.length-historyPage}</span><span>1:${r.dilution} · ${r.duration} h</span></div><div class="record-values"><div><span>Controle</span><strong>${format(r.control)} mm</strong></div><div><span>Mistura</span><strong>${format(r.test)} mm</strong></div><div><span>Redução simulada</span><strong>${format(100*(1-r.test/r.control))}%</strong></div></div></article><div class="history-pages"><button id="previousRecord" ${historyPage===0?'disabled':''}>Anterior</button><span>${historyPage+1} de ${records.length}</span><button id="nextRecord" ${historyPage===records.length-1?'disabled':''}>Próxima</button></div>`:'<p>Você ainda não concluiu uma rodada.</p>';if(r){$('previousRecord').onclick=()=>{historyPage--;renderHistory();};$('nextRecord').onclick=()=>{historyPage++;renderHistory();};}$('export').disabled=!records.length;}
$('compare').addEventListener('click',history);$('historyBack').addEventListener('click',()=>lastResult?show('result'):prepare());
$('export').addEventListener('click',()=>{const rows=[['ROOTS ARCADE — RESULTADOS FICTÍCIOS'],['Diluição','Tempo (h)','Crescimento controle (mm)','Crescimento mistura (mm)','Redução simulada (%)'],...records.map(r=>['1:'+r.dilution,r.duration,format(r.control),format(r.test),format(100*(1-r.test/r.control))])];const csv='\uFEFF'+rows.map(row=>row.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(';')).join('\r\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='roots-arcade-hipoteses.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
function help(){returnFocus=document.activeElement;$('about').showModal();if(active&&!active.paused)$('pause').click();}['help','science'].forEach(id=>$(id).addEventListener('click',help));$('close').addEventListener('click',()=>$('about').close());$('about').addEventListener('close',()=>returnFocus?.focus());document.querySelector('.brand').addEventListener('click',e=>{e.preventDefault();if(active){cancelAnimationFrame(raf);active=null;}show('welcome');});document.addEventListener('visibilitychange',()=>{if(!active||active.paused)return;if(document.hidden)cancelAnimationFrame(raf);else{last=performance.now();raf=requestAnimationFrame(tick);}});labels();$('steps').hidden=true;

// Explicação em páginas, sem uma janela longa com rolagem.
const helpPages=[`<div class="eyebrow">ENTENDA O EXPERIMENTO</div><h2>Um laboratório para fazer perguntas.</h2><p><i>Allium cepa</i> é o nome científico da cebola. Suas raízes podem ser usadas para investigar efeitos de substâncias sobre o crescimento.</p><h3>Por que uma cebola em água?</h3><p>Ela é o controle: a referência para comparar com o grupo exposto à mistura.</p>`,`<div class="eyebrow">MODELO DIDÁTICO</div><h2>Uma hipótese, não uma medição.</h2><p>Os números e o crescimento são fictícios. O modelo supõe que maior concentração e maior exposição reduzem o crescimento em relação ao controle.</p><p>Ele não foi calibrado com os resultados da pesquisa. Não permite avaliar uma marca nem prever efeitos em rios.</p>`,`<div class="eyebrow">REGRA DO MODELO</div><h2>Como os números são calculados?</h2><p>As raízes começam com 10 mm. O controle cresce 0,5 × horas.</p><p>Na mistura, esse crescimento é multiplicado por exp[−0,8 × 30/(d + 1) × horas/72]. A letra d representa as partes de água.</p><p>Não há variação biológica nem validação estatística.</p>`,`<div class="eyebrow">DA SIMULAÇÃO À PESQUISA</div><h2>Continue investigando.</h2><p>O artigo de referência avaliou cremes dentais em indicadores aquático e terrestre.</p><p>No ensaio com cebolas, usou diluição 1:30 por 72 horas. As outras combinações do jogo são explorações hipotéticas.</p><a href="https://doi.org/10.21577/0100-4042.20240078" target="_blank" rel="noopener">Consultar o artigo científico</a>`];
let helpPage=0;
const helpBody=document.createElement('div');helpBody.className='help-page';const helpNav=document.createElement('div');helpNav.className='help-nav';
Array.from($('about').children).filter(el=>el.id!=='close').forEach(el=>el.remove());$('about').append(helpBody,helpNav);
function renderHelp(){helpBody.innerHTML=helpPages[helpPage];helpNav.innerHTML=`<button id="previousHelp" ${helpPage===0?'disabled':''}>Anterior</button><span>${helpPage+1} de ${helpPages.length}</span><button id="nextHelp" ${helpPage===helpPages.length-1?'disabled':''}>Próxima</button>`;$('previousHelp').onclick=()=>{helpPage--;renderHelp();};$('nextHelp').onclick=()=>{helpPage++;renderHelp();};}renderHelp();

$('chooseTime').addEventListener('click',()=>show('time'));
$('backDilution').addEventListener('click',()=>show('prepare'));
$('choosePrediction').addEventListener('click',()=>{$('predictionConditions').textContent=`Diluição 1:${$('dilution').value} · ${duration} horas de exposição`;show('predict');});
$('backTime').addEventListener('click',()=>show('time'));
$('backWelcome').addEventListener('click',()=>show('welcome'));
// Fit a complete game screen into the available viewport without scrolling.
function fitGame(){const viewport=window.visualViewport;const w=viewport?viewport.width:innerWidth,h=viewport?viewport.height:innerHeight;const margin=w>500?24:0;const scale=Math.min((w-margin)/400,(h-margin)/760);document.documentElement.style.setProperty('--game-scale',scale);}
window.addEventListener('resize',fitGame);window.visualViewport?.addEventListener('resize',fitGame);fitGame();
let toastTimer;
function toast(message){$('toast').textContent=message;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,6000);}
const fullscreenIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/></svg>';
const exitFullscreenIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8h5V3m8 0v5h5M8 21v-5H3m18 0h-5v5"/></svg>';
function fullscreenState(){const on=Boolean(document.fullscreenElement||document.webkitFullscreenElement);$('fullscreen').innerHTML=on?exitFullscreenIcon:fullscreenIcon;$('fullscreen').setAttribute('aria-label',on?'Sair da tela cheia':'Entrar em tela cheia');$('fullscreen').title=on?'Sair da tela cheia':'Tela cheia';$('fullscreen').setAttribute('aria-pressed',String(on));fitGame();}
$('fullscreen').addEventListener('click',async()=>{try{if(document.fullscreenElement||document.webkitFullscreenElement){const exit=document.exitFullscreen||document.webkitExitFullscreen;if(exit)await exit.call(document);}else{const target=document.documentElement;const request=target.requestFullscreen||target.webkitRequestFullscreen;if(!request){toast('Este navegador não oferece tela cheia. Abra o jogo no Chrome ou adicione-o à tela inicial.');return;}await request.call(target);}fullscreenState();}catch{toast('Não foi possível ativar a tela cheia neste navegador. Tente abrir o link diretamente no Chrome.');}});
document.addEventListener('fullscreenchange',fullscreenState);document.addEventListener('webkitfullscreenchange',fullscreenState);
// Presentation runs once on each page opening, with a skip control.
let splashTimer;
const mainSurfaces=document.querySelectorAll('header,nav,main,footer');mainSurfaces.forEach(el=>el.inert=true);
function dismissSplash(){clearTimeout(splashTimer);$('splash').hidden=true;mainSurfaces.forEach(el=>el.inert=false);show('intro');}
$('skipSplash').addEventListener('click',dismissSplash);
const splashContent=document.querySelector('.splash-content');
let openingReady=false;
function startOpening(){openingReady=true;if(document.hidden)return;clearTimeout(splashTimer);splashContent.classList.remove('opening');void splashContent.offsetWidth;splashContent.classList.add('opening');splashTimer=setTimeout(dismissSplash,5000);}
async function readyOpening(){try{await $('splashLogo').decode();}catch{}if($('splashLogo').naturalWidth)startOpening();else dismissSplash();}
readyOpening();
document.addEventListener('visibilitychange',()=>{if($('splash').hidden||!openingReady)return;if(document.hidden){clearTimeout(splashTimer);splashContent.classList.remove('opening');}else startOpening();});




// Title, typed explanation, then instructions, without moving the layout.
let introTimers=[];
const introductionText='Neste laboratório virtual, vamos observar como diferentes concentrações de uma mistura de creme dental podem afetar o crescimento de raízes.';
function cancelIntroduction(){introTimers.forEach(clearTimeout);introTimers=[];}
function introAfter(fn,delay){introTimers.push(setTimeout(fn,delay));}
function animateIntroduction(){
 cancelIntroduction();
 const title=$('introGameName'),typed=$('typedIntro');
 const blocks=[...document.querySelectorAll('#intro .intro-guide article')];
 $('intro').classList.remove('intro-leaving');title.classList.add('intro-visible');typed.textContent='';typed.classList.remove('typing');
 blocks.forEach(el=>{el.classList.add('intro-pending');el.classList.remove('intro-visible');});
 introAfter(()=>$('intro').classList.add('intro-leaving'),17600);
 introAfter(()=>{if(current==='intro')prepare();},18000);
 typed.classList.add('typing');
 const started=performance.now();
 function typeFrame(){
  if(current!=='intro')return;
  const elapsed=performance.now()-started;
  const count=Math.min(introductionText.length,Math.floor(elapsed/5000*introductionText.length));
  typed.textContent=introductionText.slice(0,count);
  if(elapsed<5000)introAfter(typeFrame,16);else typed.classList.remove('typing');
 }
 typeFrame();
 introAfter(()=>{typed.textContent=introductionText;typed.classList.remove('typing');},5000);
 blocks.forEach((el,i)=>introAfter(()=>el.classList.add('intro-visible'),[6000,9000,12000][i]));
}
$('beginIntro').addEventListener('click',prepare);
