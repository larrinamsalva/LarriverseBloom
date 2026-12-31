import {removeStoryCast} from './story-weaver.js';
import {plant} from './domain.js';
import {removeCharacterConnection} from './character-grove.js';
export function validateRelationships(seeds) {
  const byId = new Map(seeds.map(seed => [seed.id, seed]));
  const complete = new Set();
  for (const seed of seeds) {
    if (seed.parentId !== null && !byId.has(seed.parentId)) throw Error('Missing parent seed.');
    const chain = new Set();
    let current = seed;
    while (current && !complete.has(current.id)) {
      if (chain.has(current.id)) throw Error('Seed ancestry contains a cycle.');
      chain.add(current.id);
      current = current.parentId === null ? null : byId.get(current.parentId);
    }
    for (const id of chain) complete.add(id);
  }
}
export function branch(garden, parentId, input, options = {}) {
  if (!garden.seeds.some(s => s.id === parentId)) throw Error('Parent seed not found.');
  return plant(garden, input, {...options, parentId});
}
export function childrenOf(garden, id) { return garden.seeds.filter(s => s.parentId === id); }
export function removeSeed(garden, id, now = new Date().toISOString()) {
  if (!garden.seeds.some(s => s.id === id)) throw Error('Seed not found.');
  return {...garden, seeds: garden.seeds.filter(s => s.id !== id).map(s => s.parentId === id ? {...s, parentId: null, updatedAt: now} : s).map(s=>removeStoryCast(removeCharacterConnection(s,id,now),id,now))};
}
export function filterSeeds(garden, query = '', type = 'all') {
  const needle = query.trim().toLocaleLowerCase();
  return garden.seeds.filter(s => (type === 'all' || s.type === type) && [s.title,s.description,s.notes,s.creator,...s.tags].some(v => v.toLocaleLowerCase().includes(needle)));
}
export function lineage(garden, id) {
  const byId = new Map(garden.seeds.map(s => [s.id,s]));
  const chain = [];
  const visited = new Set();
  let current = byId.get(id);
  while (current && !visited.has(current.id)) { visited.add(current.id); chain.unshift(current); current = byId.get(current.parentId); }
  return chain;
}
export function addExampleGarden(garden) {
  const base = {creator:'Bloom Garden — fictional example',notes:'Original demonstration content. Edit or remove these seeds whenever you like.'};
  let next = plant(garden,{...base,type:'character',title:'Pip the Lantern Keeper',description:'A tiny moth who tends the glowing lanterns of a hidden valley.'});
  const root = next.seeds.at(-1).id;
  next = branch(next,root,{...base,type:'world',title:'The Moonpetal Valley',description:'A valley where flowers glow when travelers share a kind story.'});
  next = branch(next,root,{...base,type:'story',title:'The Lost Lantern',description:'Pip follows a trail of petals to find a lantern before dawn.'});
  return next;
}
