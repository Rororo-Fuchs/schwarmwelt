import {World,SYMBOLS,SCENARIOS} from './model.mjs';
const $=id=>document.getElementById(id);
const canvas=$('world'),ctx=canvas.getContext('2d');
const SCENARIO_NOTES={
  baseline:'Grundmodell: Der erste Puls ist zustandsabhängig. Die Folgewahl richtet sich nach der anfänglichen privaten Zustandsschätzung und dem jeweils vorigen Partnersymbol.',
  noSequence:'Was geschieht, wenn das vorherige Zeichen bei der Folgewahl keine Rolle mehr spielt? Die private Zustandsschätzung bleibt ein Auswahlmerkmal.',
  imitation:'Was lässt sich durch sichtbare Nachahmung allein hervorbringen? Die Folgewahl verwendet das vorherige Partnersymbol; der erste Puls ist zustandsunabhängig.',
  mixing:'Was verändert sich, wenn Grenzen bei jedem versuchten Übertritt durchlässig sind? Die übrigen Regeln bleiben wie im Grundmodell.',
  trace:'Welche Folgen hat ein von uns zusätzlich angelegtes Gedächtnis der Zone? Begegnungen können vergängliche Spuren für spätere Zeichenwahlen hinterlassen.'
};
const COLORS=['#8fb4b7','#b2c7a0','#d3ac88','#b1a3cd'];
let world=new World(),running=false,diagnostic=false,selected=0,gal=false,frame=0,lastPaint=0,lastStepAt=0,geometry=[];
const agentName=id=>'A'+String(id).padStart(2,'0');
const glyph=s=>SYMBOLS[s]||'·';
const fmt=n=>n.toLocaleString('de-DE',{maximumFractionDigits:2});
const element=(tag,text,klass)=>{const e=document.createElement(tag);e.textContent=text;if(klass)e.className=klass;return e};
for(let i=0;i<48;i++){const o=element('option',agentName(i));o.value=String(i);$('agent').append(o)}
function status(text){$('status').textContent=text}
function toggle(value=!running){running=value;$('toggle').textContent=running?'Pause':'Start';$('step').disabled=running;status(running?'Läuft':'Pausiert');if(running)lastStepAt=performance.now();draw()}
function restart(){
  const raw=$('seed').value,seed=Number(raw);
  if(raw===''||!Number.isInteger(seed)||seed<0||seed>4294967295){$('seed').reportValidity();$('scenario').value=world.scenario;status('Seed ungültig');return}
  toggle(false);world=new World(seed,$('scenario').value);$('scenario-note').textContent=SCENARIO_NOTES[world.scenario] ?? SCENARIOS[world.scenario].description;status('Bereit');refresh();draw();
}
function select(id){selected=id;$('agent').value=String(id);refresh();draw()}
function resize(){
  const rect=canvas.getBoundingClientRect(),dpr=Math.min(2,window.devicePixelRatio||1);
  canvas.width=Math.max(1,Math.round(rect.width*dpr));canvas.height=Math.max(1,Math.round(rect.height*dpr));ctx.setTransform(dpr,0,0,dpr,0,0);draw();
}
function draw(){
  const dpr=Math.min(2,window.devicePixelRatio||1),w=canvas.width/dpr,h=canvas.height/dpr;
  if(w<20||h<20)return;
  ctx.clearRect(0,0,w,h);ctx.fillStyle='#0b141a';ctx.fillRect(0,0,w,h);
  const gap=10,pad=14,zw=(w-2*pad-gap)/2,zh=(h-2*pad-gap)/2;
  const zone=(z)=>({x:pad+(z%2)*(zw+gap),y:pad+Math.floor(z/2)*(zh+gap),w:zw,h:zh});
  const zoneColors=['#11252c','#12282b','#15242b','#14242f'];
  for(let i=0;i<4;i++){const z=zone(i);ctx.fillStyle=zoneColors[i];ctx.strokeStyle='#385058';ctx.lineWidth=1;ctx.beginPath();ctx.roundRect(z.x,z.y,z.w,z.h,7);ctx.fill();ctx.stroke();ctx.font='10px ui-monospace,monospace';ctx.fillStyle='#73969b';ctx.textBaseline='top';ctx.textAlign='left';ctx.fillText('ZONE '+(i+1),z.x+9,z.y+8)}
  geometry=world.agents.map(a=>{let z=zone(a.zone);return {id:a.id,x:z.x+14+a.x*(z.w-28),y:z.y+26+a.y*(z.h-40)}});
  let elapsed=performance.now()-lastStepAt;
  // Visualisiere nur Pulse der tatsächlich zuletzt berechneten Begegnungen.
  const pulse=running && Number($('speed').value)===1?Math.min(7,Math.floor(elapsed/90)):7;
  for(const p of world.pairs){
    if(world.replaced.includes(p.left)||world.replaced.includes(p.right))continue;
    const l=geometry[p.left],r=geometry[p.right],highlight=p.left===selected||p.right===selected;
    ctx.beginPath();ctx.moveTo(l.x,l.y);ctx.lineTo(r.x,r.y);ctx.lineWidth=highlight?1.8:0.65;ctx.strokeStyle=highlight?'#e4c185b8':'#7b9da650';ctx.stroke();
    if(highlight){const q=p.pulses[pulse];const at=.31,bt=.69;
      ctx.font='15px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#f0d7a4';
      ctx.fillText(glyph(q.a),l.x+(r.x-l.x)*at,l.y+(r.y-l.y)*at-7);ctx.fillText(glyph(q.b),l.x+(r.x-l.x)*bt,l.y+(r.y-l.y)*bt+7);
    }
  }
  for(const a of world.agents){
    const {x,y}=geometry[a.id],isSelected=a.id===selected,paired=world.pairs.find(p=>(p.left===a.id||p.right===a.id)&&!world.replaced.includes(p.left)&&!world.replaced.includes(p.right));
    let symbol=paired?paired.pulses[pulse][paired.left===a.id?'a':'b']:a.age===0?-1:a.last;
    let color=diagnostic?COLORS[(a.va>=0?2:0)+(a.vb>=.5?1:0)]:isSelected?'#e4c185':'#bed9d3';
    if(isSelected||world.replaced.includes(a.id)){ctx.strokeStyle=isSelected?'#e4c185':'#d1dfae';ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(x,y,13,0,Math.PI*2);ctx.stroke()}
    ctx.fillStyle='#0b151a';ctx.beginPath();ctx.arc(x,y,8.5,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle=color;ctx.lineWidth=1;ctx.stroke();ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='13px system-ui';ctx.fillText(glyph(symbol),x,y+.5);
    if(isSelected||diagnostic){ctx.font='9px ui-monospace,monospace';ctx.fillText(agentName(a.id),x,y+18)}
  }
}
function refresh(){
  $('tick').textContent=fmt(world.tick);$('encounters').textContent=fmt(world.encounters);$('turnovers').textContent=fmt(world.turnovers);
  const a=world.agents[selected];$('agent-name').textContent=agentName(a.id);$('agent-meta').textContent='Zone '+(a.zone+1)+' · Alter: '+fmt(a.age)+' Schritte';$('last-symbol').textContent=glyph(a.age===0?-1:a.last);
  // Ein Slot kann beim Turnover neu besetzt werden. Keine Begegnung aus einem früheren Leben als aktuelle Biografie anzeigen.
  const episode=world.history.findLast(p=>p.tick>world.tick-a.age&&(p.left===selected||p.right===selected));
  $('episode-empty').hidden=!!episode;$('episode-details').hidden=!episode;$('episode-tick').textContent=episode?'Schritt '+fmt(episode.tick):'';
  if(episode){
    const left=episode.left===selected,other=left?episode.right:episode.left,swapped=left?['a','b']:['b','a'];const grid=$('pulse-grid');grid.replaceChildren();
    grid.append(element('span','Puls','index'));
    for(let i=1;i<=8;i++)grid.append(element('span',String(i),'index'));
    for(const [row,id] of [[0,selected],[1,other]]){grid.append(element('span',agentName(id),'row-name'));episode.pulses.forEach((p,i)=>{let e=element('span',glyph(p[swapped[row]]),'symbol');e.title='Puls '+(i+1)+' · '+agentName(id);if(i===0)e.style.borderColor='#e4c185';grid.append(e)})}
    $('pulse-caption').textContent='Beide Folgen wurden in Zone '+(episode.zone+1)+' in derselben Begegnung erzeugt. Gold gerahmt: erster Puls.';
  }
  $('diagnostic-details').hidden=!diagnostic;
  if(diagnostic){
    $('valence').textContent='Valenz a '+fmt(a.va)+' · Valenz b '+fmt(a.vb)+' · Zustand '+((a.va>=0?2:0)+(a.vb>=.5?1:0))+' · Decoy '+((a.ca>=0?2:0)+(a.cb>=.5?1:0));
    const b=$('belief');b.replaceChildren();
    if(episode){const other=episode.left===selected?episode.right:episode.left,bar=element('div','','bars');a.beliefs[other].forEach((v,i)=>{const track=element('div','','track'),fill=element('span','');fill.style.width=(100*v)+'%';track.append(fill);bar.append(element('span','Z'+i),track,element('span',Math.round(v*100)+'%'))});b.append(bar)}
    else b.textContent='Noch keine Begegnung im aktuellen Leben.';
  }
}
function step(n=1){for(let i=0;i<n;i++)world.step();lastStepAt=performance.now();refresh();draw()}
function animate(now){
  if(running){
    const speed=Number($('speed').value),period=720;
    if(now-lastStepAt>=period){try{step(speed)}catch(e){toggle(false);status('Modellfehler: '+e.message);console.error(e)}}
    if(now-lastPaint>60){draw();lastPaint=now}
  }
  frame=requestAnimationFrame(animate)
}
$('toggle').addEventListener('click',()=>toggle());
$('step').addEventListener('click',()=>step());
$('restart').addEventListener('click',restart);
$('scenario').addEventListener('change',restart);
$('agent').addEventListener('change',e=>select(Number(e.target.value)));
$('surface').addEventListener('click',()=>setDiagnostic(false));
$('diagnostic').addEventListener('click',()=>setDiagnostic(true));
function setDiagnostic(yes){diagnostic=yes;$('surface').setAttribute('aria-pressed',String(!yes));$('diagnostic').setAttribute('aria-pressed',String(yes));refresh();draw()}
$('gallery').addEventListener('click',()=>{gal=!gal;document.querySelector('.stage').classList.toggle('gallery',gal);$('gallery').textContent=gal?'Detailansicht':'Galerieansicht';$('gallery').setAttribute('aria-pressed',String(gal));resize()});
canvas.addEventListener('pointerdown',e=>{const rect=canvas.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;let nearest=geometry.map(p=>({id:p.id,d:Math.hypot(p.x-x,p.y-y)})).sort((a,b)=>a.d-b.d)[0];if(nearest&&nearest.d<25){if(gal)$('gallery').click();select(nearest.id)}});
document.addEventListener('keydown',e=>{if(e.altKey||e.ctrlKey||e.metaKey||['INPUT','SELECT','TEXTAREA','BUTTON','A'].includes(e.target.tagName)||e.repeat)return;if(e.code==='Space'){e.preventDefault();toggle()}if(e.key.toLowerCase()==='n'&&!running)step();if(e.key.toLowerCase()==='d')setDiagnostic(!diagnostic)});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&running)toggle(false)});
window.addEventListener('pagehide',()=>cancelAnimationFrame(frame));
new ResizeObserver(resize).observe(canvas);
$('scenario-note').textContent=SCENARIO_NOTES[world.scenario] ?? SCENARIOS[world.scenario].description;refresh();resize();frame=requestAnimationFrame(animate);
