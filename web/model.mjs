// Schwarmwelt I · Browseradaption von lab/0.1.0, MIT.
// Keine numerische Replik: eigener JS-Zufallsgenerator (Mulberry32 + Box-Muller).
export const SYMBOLS = ['△','○','⬡','◇','✦'];
export const SCENARIOS = {
  baseline: {title:'Zustandsgebundene Rituale', description:'Private Zustandsschätzung und sichtbare Vorgeschichte; kein Gruppengedächtnis.'},
  noSequence: {title:'Zustand ohne Sequenz', description:'Private Zustandsschätzung bleibt, Vorgängersymbole gehen nicht in die Handlungspolitik ein.', previous:false},
  imitation: {title:'Sichtbare Sequenzimitation', description:'Vorgängersymbole bestimmen die Handlungspolitik; keine zustandsabhängige Erstemission.', estimate:false, expression:false},
  mixing: {title:'Durchmischung', description:'Durchlässigkeit an den Zonengrenzen = 1. Keine zusätzliche Gedächtnisregel.', permeability:1},
  trace: {title:'Experimentelles Sozialgedächtnis', description:'Vergängliche zonale Kontext-Folge-Spuren. Diese Struktur ist vorgegeben; kein Nachweis von Kultur.', trace:true}
};
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
const mod=(a,b)=>((a%b)+b)%b;
const reflect=(x,l,h)=>{let n=mod(x-l,2*(h-l));return l+(n>h-l?2*(h-l)-n:n)};
const sum=xs=>xs.reduce((a,b)=>a+b,0);
const arr=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const argmax=xs=>xs.reduce((m,x,i)=>x>xs[m]?i:m,0);
const normalize=xs=>{let s=sum(xs);return s>1e-15?xs.map(x=>x/s):xs.map(()=>1/xs.length)};
const softmax=xs=>normalize(xs.map(x=>Math.exp(x-Math.max(...xs))));
const state=(a,b)=>(a>=0?2:0)+(b>=.5?1:0);
export class RNG {
  constructor(seed){this.n=seed>>>0;this.nextNormal=null}
  next(){let t=this.n=(this.n+0x6D2B79F5)>>>0;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296}
  uniform(l,h){return l+(h-l)*this.next()}
  gauss(sd){if(this.nextNormal!==null){let x=this.nextNormal;this.nextNormal=null;return x*sd}let r=Math.sqrt(-2*Math.log(1-this.next())),a=2*Math.PI*this.next();this.nextNormal=r*Math.sin(a);return r*Math.cos(a)*sd}
  shuffle(xs){for(let i=xs.length-1;i>0;i--){let j=Math.floor(this.next()*(i+1));[xs[i],xs[j]]=[xs[j],xs[i]]}return xs}
  sample(probs){let r=this.next(),s=0;for(let i=0;i<probs.length;i++){s+=probs[i];if(r<=s)return i}return probs.length-1}
}
const freshBelief=()=>[.25,.25,.25,.25];
const boundary=(x,v,l,h)=>{let w=(h-l)*.1;if(x<l+w)return v+.002*(l+w-x)/w;if(x>h-w)return v-.002*(x-h+w)/w;return v};
export class World {
  constructor(seed=23,scenario='baseline'){
    if(!Number.isInteger(seed)||seed<0||seed>0xffffffff) throw new RangeError('Seed: 0 bis 4294967295');
    if(!Object.hasOwn(SCENARIOS,scenario))throw new Error('Unbekanntes Szenario');
    this.seed=seed;this.scenario=scenario;this.spec={previous:true,estimate:true,expression:true,permeability:.005,trace:false,...SCENARIOS[scenario]};this.rng=new RNG(seed);this.tick=0;this.encounters=0;this.turnovers=0;this.pairs=[];this.history=[];this.traces=new Map();this.replaced=[];
    this.agents=arr(48,id=>{let a={id,zone:id%4,last:-1};this.initialize(a);return a});
    this.rng.shuffle(this.agents).sort((a,b)=>a.id-b.id);
    for(const a of this.agents){this.initializeInference(a)}
  }
  initialize(a){
    const r=this.rng;
    Object.assign(a,{va:r.uniform(-.65,.65),vb:r.uniform(.15,.85),da:r.gauss(.008),db:r.gauss(.005),ca:r.uniform(-.65,.65),cb:r.uniform(.15,.85),cda:r.gauss(.008),cdb:r.gauss(.005),baseline:.5,age:0,x:r.next(),y:r.next(),heading:r.next()*2*Math.PI,episodeBase:0});
    a.emission=arr(4,()=>arr(5,()=>r.gauss(.8)));
    a.logits=arr(5,()=>arr(6,()=>arr(5,()=>r.gauss(.05))));
  }
  initializeInference(a){a.counts=arr(4,()=>arr(5,()=>Math.max(.05,1+this.rng.gauss(.12))));a.beliefs=arr(48,freshBelief)}
  move(a){
    const r=this.rng;
    a.da=boundary(a.va,.985*a.da+r.gauss(.003),-1,1);a.db=boundary(a.vb,.985*a.db+r.gauss(.002),0,1);
    a.va=reflect(a.va+a.da,-1,1);a.vb=reflect(a.vb+a.db,0,1);
    a.cda=.985*a.cda+r.gauss(.003);a.cdb=.985*a.cdb+r.gauss(.002);a.ca=reflect(a.ca+a.cda,-1,1);a.cb=reflect(a.cb+a.cdb,0,1);a.age++;
    let persistence=.2+.7*clamp((a.va+1)/2,0,1);
    a.heading+=r.gauss(.35*(1.1-persistence));let speed=.012*(.55+a.vb);
    let nx=a.x+Math.cos(a.heading)*speed,ny=a.y+Math.sin(a.heading)*speed;
    let cx=nx<0||nx>=1,cy=ny<0||ny>=1;
    if(cx||cy){
      if(r.next()<this.spec.permeability){
        let col=a.zone%2,row=Math.floor(a.zone/2);
        if(cx){col=1-col;nx=mod(nx,1)}if(cy){row=1-row;ny=mod(ny,1)}
        a.zone=row*2+col;nx=mod(nx,1);ny=mod(ny,1)
      }else{
        if(cx){a.heading=Math.PI-a.heading;nx=clamp(a.x-Math.cos(a.heading)*speed,.001,.999)}
        if(cy){a.heading=-a.heading;ny=clamp(a.y-Math.sin(a.heading)*speed,.001,.999)}
      }
    }
    a.x=nx;a.y=ny;
  }
  observe(a,b,symbol){
    let prev=a.beliefs[b.id];
    let post=normalize(prev.map((p,i)=>(p*.72+(sum(prev)-p)*.28/3)*a.counts[i][symbol]/sum(a.counts[i])));
    a.beliefs[b.id]=post;
    post.forEach((v,i)=>a.counts[i][symbol]+=.08*v);
    return argmax(post);
  }
  respond(a,s){
    let cx=s>=2?.75:.25,cy=s%2?.75:.25;
    let d=Math.hypot((a.va+1)/2-cx,a.vb-cy)/Math.SQRT2,fit=.9*(1-d)+.1*d,delta=.035*Math.tanh(4*(fit-a.baseline));
    a.baseline=.997*a.baseline+.003*fit;a.va=reflect(a.va+delta,-1,1);a.vb=reflect(a.vb+.002*Math.abs(delta)/.035,0,1);
    return delta;
  }
  logits(a,estimate,previous){return a.logits[this.spec.estimate?estimate:4][this.spec.previous?previous:5]}
  traceKey(a,estimate,previous){return a.zone+':'+estimate+':'+previous}
  choose(a,e,p){
    let row=this.logits(a,e,p),bias=this.spec.trace?this.traces.get(this.traceKey(a,e,p)):null;
    return this.rng.sample(softmax(row.map((v,i)=>v+.65*(bias?.[i]||0))));
  }
  remember(a,e,p,s,delta){
    if(!this.spec.trace||Math.abs(delta)<.004)return;
    const k=this.traceKey(a,e,p),row=this.traces.get(k)||[0,0,0,0,0];row[s]=clamp(row[s]+Math.sign(delta),-6,6);this.traces.set(k,row);
  }
  learn(a,pulses,ret){
    const advantage=clamp(ret-a.episodeBase,-1,1);a.episodeBase=.995*a.episodeBase+.005*ret;
    pulses.forEach((p,i)=>{const row=this.logits(a,p.estimate,p.previous),probs=softmax(row);const rate=.4*advantage*.9**(pulses.length-1-(i+1))*(.25+.75*a.vb);row.forEach((_,s)=>row[s]+=rate*((s===p.partner?1:0)-probs[s]))});
  }
  emit(a){const row=this.spec.expression?a.emission[state(a.va,a.vb)]:arr(5,s=>sum(a.emission.map(x=>x[s]))/4);return this.rng.sample(softmax(row))}
  encounter(a,b){
    let ps=[],retA=0,retB=0,lastA=5,lastB=5,ea=4,eb=4,learnA=[],learnB=[];
    for(let i=0;i<8;i++){
      const stateA=state(a.va,a.vb),stateB=state(b.va,b.vb),decoyA=state(a.ca,a.cb),decoyB=state(b.ca,b.cb);
      const sa=i===0?this.emit(a):this.choose(a,ea,lastB),sb=i===0?this.emit(b):this.choose(b,eb,lastA);
      let estA=this.observe(a,b,sb),estB=this.observe(b,a,sa);if(i===0){ea=estA;eb=estB}
      let deltaA=this.respond(a,estA),deltaB=this.respond(b,estB);retA+=deltaA;retB+=deltaB;a.last=sa;b.last=sb;
      ps.push({a:sa,b:sb,estimateA:ea,estimateB:eb,stateA,stateB,decoyA,decoyB,deltaA,deltaB});
      if(i>0){learnA.push({estimate:ea,previous:lastB,partner:sb});learnB.push({estimate:eb,previous:lastA,partner:sa});this.remember(a,ea,lastB,sa,deltaA);this.remember(b,eb,lastA,sb,deltaB)}
      lastA=sa;lastB=sb;
    }
    this.learn(a,learnA,retA/8);this.learn(b,learnB,retB/8);
    const rec={tick:this.tick,left:a.id,right:b.id,zone:a.zone,pulses:ps};this.history.push(rec);this.encounters++;return rec;
  }
  step(){
    this.tick++;
    for(const [k,row] of this.traces){row.forEach((v,i)=>row[i]=v*.998);if(Math.max(...row.map(Math.abs))<.0001)this.traces.delete(k)}
    for(const a of this.agents)this.move(a);
    this.pairs=[];this.replaced=[];
    for(let z=0;z<4;z++){const members=this.rng.shuffle(this.agents.filter(a=>a.zone===z));for(let i=0;i+1<members.length;i+=2)this.pairs.push(this.encounter(members[i],members[i+1]))}
    if(this.history.length>300)this.history.splice(0,this.history.length-300);
    if(this.tick%1200===0){
      const ids=this.rng.shuffle(this.agents.map(a=>a.id)).slice(0,6);
      for(const id of ids){const a=this.agents[id];this.initialize(a);this.initializeInference(a);for(const b of this.agents){b.beliefs[id]=freshBelief();a.beliefs[b.id]=freshBelief()}}
      this.replaced=ids;this.turnovers++;
    }
    return this.pairs;
  }
  // Nur eine sichtbare Zusammenfassung; keine Mutation und keine Zufallsziehung.
  snapshot(){return {seed:this.seed,scenario:this.scenario,tick:this.tick,encounters:this.encounters,turnovers:this.turnovers,agents:this.agents.map(a=>({id:a.id,zone:a.zone,x:a.x,y:a.y,last:a.last,age:a.age,va:a.va,vb:a.vb,state:state(a.va,a.vb),decoy:state(a.ca,a.cb)})),pairs:structuredClone(this.pairs),traces:this.traces.size}}
}
