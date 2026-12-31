import test from 'node:test';
import assert from 'node:assert/strict';
import {newGarden,plant,edit} from '../src/domain.js';
import {restore,persist,STORAGE_KEY} from '../src/persistence.js';
const input={title:'Moonflower',type:'idea',creator:'Fictional gardener',description:'A glowing garden',notes:'Try a midnight adventure'};
const opts={id:'seed-1',now:'2026-12-31T00:00:00.000Z'};
function storage(){const map=new Map();return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};}
test('plant creates a stable, attributed seed without changing original',()=>{const old=newGarden();const next=plant(old,input,opts);assert.equal(old.seeds.length,0);assert.equal(next.seeds[0].id,opts.id);assert.equal(next.seeds[0].notes,input.notes);assert.equal(next.seeds[0].rights,'All rights retained by creator');});
test('edit preserves identifier and creation time',()=>{const old=plant(newGarden(),input,opts);const next=edit(old,'seed-1',{...input,title:'Moonflower grove'},'2026-12-31T01:00:00.000Z');assert.equal(next.seeds[0].title,'Moonflower grove');assert.equal(next.seeds[0].createdAt,opts.now);assert.equal(next.seeds[0].id,'seed-1');assert.equal(old.seeds[0].title,input.title);});
test('new and edited seeds survive storage restoration',()=>{const s=storage();let g=restore(s);g=persist(s,plant(g,input,opts));g=restore(s);persist(s,edit(g,'seed-1',{...input,notes:'Updated'}));assert.equal(restore(s).seeds[0].notes,'Updated');});
test('reject invalid seed fields and duplicate IDs',()=>{assert.throws(()=>plant(newGarden(),{...input,title:' '},opts));assert.throws(()=>plant(newGarden(),{...input,type:'unknown'},opts));assert.throws(()=>plant(plant(newGarden(),input,opts),input,opts));});
test('malformed and unsupported data remain intact',()=>{const s=storage();for(const bad of ['{','{"schemaVersion":999,"seeds":[]}']){s.setItem(STORAGE_KEY,bad);assert.throws(()=>restore(s));assert.equal(s.getItem(STORAGE_KEY),bad);}});
test('failed storage write does not modify in-memory garden',()=>{const old=newGarden();const s={setItem(){throw Error('quota')}};assert.throws(()=>persist(s,plant(old,input,opts)),/quota/);assert.equal(old.seeds.length,0);});
test('hostile text is kept as plain data',()=>{const hostile='<img src=x onerror=alert(1)>';const s=storage();persist(s,plant(newGarden(),{...input,title:hostile},opts));assert.equal(restore(s).seeds[0].title,hostile);});
test('missing edit target rejected',()=>assert.throws(()=>edit(newGarden(),'missing',input)));
