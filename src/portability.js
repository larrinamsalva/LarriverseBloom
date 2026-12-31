import {remapStoryCast} from './story-weaver.js';
import {VERSION, validateFields} from './domain.js';
import {validateGarden} from './persistence.js';
import {remapCharacterConnections} from './character-grove.js';

export const MAX_BYTES = 10 * 1024 * 1024;
export const MAX_SEEDS = 10000;
const keys = new Set(['id','schemaVersion','type','title','description','notes','creator','parentId','tags','createdAt','updatedAt','rights','copyOf','contributors','assetRefs','extensions']);
const plain = x => x !== null && typeof x === 'object' && !Array.isArray(x) && Object.getPrototypeOf(x) === Object.prototype;
const text = (x,max) => typeof x === 'string' && x.length <= max;
const id = x => text(x,128) && x.trim().length > 0;
const stringList = (x,max) => Array.isArray(x) && x.length <= 100 && x.every(v=>text(v,max));
const timestamp = x => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(x) && Number.isFinite(Date.parse(x)) && new Date(x).toISOString()===x;
function validateExtension(value, depth=0){
  if(depth>12)throw Error('Extension nesting exceeds limit.');
  if(value===null||typeof value==='boolean'||typeof value==='string'||(typeof value==='number'&&Number.isFinite(value)))return;
  if(Array.isArray(value)){if(value.length>1000)throw Error('Too many extension items.');for(const v of value)validateExtension(v,depth+1);return;}
  if(!plain(value)||Object.keys(value).length>1000)throw Error('Invalid extension object.');
  for(const [k,v] of Object.entries(value)){if(['__proto__','constructor','prototype'].includes(k))throw Error('Unsafe extension key.');validateExtension(v,depth+1);}
}
export function validatePortable(garden){
  if(!plain(garden)||garden.schemaVersion!==VERSION||!Array.isArray(garden.seeds)||Object.keys(garden).some(k=>!['schemaVersion','seeds'].includes(k)))throw Error('Unsupported or invalid Bloom Protocol garden. No data was changed.');
  if(garden.seeds.length>MAX_SEEDS)throw Error('Garden has too many seeds.');
  for(const seed of garden.seeds){
    if(!plain(seed)||Object.keys(seed).some(k=>!keys.has(k)))throw Error('Unsupported seed fields. Keep your original file for a compatible version.');
    validateFields(seed);
    if(!id(seed.id)||seed.schemaVersion!==VERSION||(seed.parentId!==null&&!id(seed.parentId))||!stringList(seed.tags,120)||!text(seed.rights,2000)||!timestamp(seed.createdAt)||!timestamp(seed.updatedAt))throw Error('Invalid seed metadata.');
    if('copyOf' in seed&&!id(seed.copyOf))throw Error('Invalid copy provenance.');
    if('contributors' in seed&&!stringList(seed.contributors,120))throw Error('Invalid contributors.');
    if('assetRefs' in seed&&!stringList(seed.assetRefs,2048))throw Error('Invalid asset references.');
    if('extensions' in seed){if(!plain(seed.extensions))throw Error('Invalid extensions.');validateExtension(seed.extensions);}
  }
  return validateGarden(garden);
}
export function parseGarden(raw) {
  if(typeof raw!=='string'||new TextEncoder().encode(raw).length>MAX_BYTES)throw Error('Backup exceeds 10 MiB or is not text.');
  let parsed;try{parsed=JSON.parse(raw);}catch{throw Error('File is not valid JSON.');}
  return validatePortable(parsed);
}
export function exportGarden(garden){
  validatePortable(garden);
  const output=JSON.stringify(garden,null,2);
  if(new TextEncoder().encode(output).length>MAX_BYTES)throw Error('Garden exceeds the supported backup limit.');
  return output;
}
export function conflicts(garden,incoming){
  const existing=new Set(garden.seeds.map(s=>s.id));
  return incoming.seeds.filter(s=>existing.has(s.id)).map(s=>s.id);
}
export function mergeGarden(garden,incoming,{copies=false, makeId=()=>crypto.randomUUID()}={}){
  validatePortable(garden);validatePortable(incoming);
  if(conflicts(garden,incoming).length&&!copies)throw Error('Conflicting seed identifiers. Import as copies or cancel; no existing seeds will be overwritten.');
  let additions=incoming.seeds;
  if(copies){
    const occupied=new Set([...garden.seeds,...incoming.seeds].map(s=>s.id));
    const mapping=new Map();
    for(const seed of incoming.seeds){
      const fresh=makeId();
      if(!id(fresh)||occupied.has(fresh))throw Error('Could not allocate a unique copy identifier.');
      occupied.add(fresh);mapping.set(seed.id,fresh);
    }
    additions=incoming.seeds.map(s=>remapStoryCast(remapCharacterConnections({...s,id:mapping.get(s.id),parentId:s.parentId===null?null:mapping.get(s.parentId),copyOf:s.copyOf??s.id},mapping),mapping));
  }
  return validatePortable({...garden,seeds:[...garden.seeds,...additions]});
}
