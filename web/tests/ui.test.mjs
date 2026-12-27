import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
// Smoke-test DOM/Canvas contracts without claiming a real browser render.
test('UI wiring: run/step/reset, controls, diagnostics and gallery',async()=>{
  class E{
    constructor(tag='DIV'){this.tagName=tag;this.textContent='';this.value='';this.hidden=false;this.disabled=false;this.children=[];this.events={};this.attributes={};this.style={};this.classList={toggle(){}}}
    append(...e){this.children.push(...e)} replaceChildren(){this.children=[]}
    addEventListener(name,fn){this.events[name]=fn} setAttribute(k,v){this.attributes[k]=v}
    click(){if(!this.disabled)this.events.click?.({target:this})}
    change(value){this.value=value;this.events.change?.({target:this})}
    getBoundingClientRect(){return {width:700,height:600,left:0,top:0}}
    getContext(){return new Proxy({},{get:(t,k)=>t[k]??(()=>{}),set:(t,k,v)=>(t[k]=v,true)})}
    reportValidity(){return false}
  }
  const html=await readFile(new URL('../index.html',import.meta.url),'utf8'),ids={};
  for(const match of html.matchAll(/<([a-z]+)[^>]*\bid="([^"]+)"/g))ids[match[2]]=new E(match[1].toUpperCase());
  ids.scenario.value='baseline';ids.speed.value='1';ids.seed.value='23';
  const stage=new E(),events={};let scheduled;
  globalThis.document={getElementById:id=>ids[id],createElement:tag=>new E(tag.toUpperCase()),querySelector:()=>stage,addEventListener:(n,fn)=>events[n]=fn,hidden:false};
  globalThis.window={devicePixelRatio:1,addEventListener(){}};
  globalThis.ResizeObserver=class{observe(){}};
  globalThis.requestAnimationFrame=fn=>{scheduled=fn;return 1};globalThis.cancelAnimationFrame=()=>{};
  await import('../app.mjs');
  assert.equal(ids.agent.children.length,48);assert.equal(ids.tick.textContent,'0');
  ids.step.click();assert.equal(ids.tick.textContent,'1');assert.equal(ids.episodeDetails?.hidden??ids['episode-details'].hidden,false);assert.equal(ids['pulse-grid'].children.length,27);
  ids.diagnostic.click();assert.equal(ids['diagnostic-details'].hidden,false);
  ids.agent.change('7');assert.equal(ids['agent-name'].textContent,'A07');
  ids.gallery.click();assert.equal(ids.gallery.attributes['aria-pressed'],'true');
  ids.gallery.click();assert.equal(ids.gallery.attributes['aria-pressed'],'false');
  ids.toggle.click();assert.equal(ids.toggle.textContent,'Pause');assert.equal(ids.step.disabled,true);
  scheduled(performance.now()+1000);assert.equal(ids.tick.textContent,'2');
  ids.speed.change('4');scheduled(performance.now()+1000);assert.equal(ids.tick.textContent,'6');
  ids.toggle.click();assert.equal(ids.toggle.textContent,'Start');assert.equal(ids.step.disabled,false);
  ids.scenario.change('trace');assert.equal(ids.tick.textContent,'0');assert.match(ids['scenario-note'].textContent,/Spuren/);
  ids.seed.value='42';ids.restart.click();assert.equal(ids.tick.textContent,'0');
  ids.seed.value='-5';ids.restart.click();assert.equal(ids.status.textContent,'Seed ungültig');
  ids.toggle.click();document.hidden=true;events.visibilitychange();assert.equal(ids.toggle.textContent,'Start');
});
