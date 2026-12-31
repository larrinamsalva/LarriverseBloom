export const PROFILE_KEY='characterGrove';
export const PROFILE_FIELDS=Object.freeze({role:120,species:120,appearance:2000,personality:2000,strengths:1000,weaknesses:1000,abilities:1000,backstory:4000,relationships:2000});
export function profileOf(seed){return seed?.extensions?.[PROFILE_KEY]??null;}
export function validateProfile(profile){
  if(!profile||typeof profile!=='object'||Array.isArray(profile)||profile.version!==1||Object.keys(profile).some(k=>!['version','links',...Object.keys(PROFILE_FIELDS)].includes(k)))throw Error('Unsupported Character Grove profile.');
  for(const [key,max] of Object.entries(PROFILE_FIELDS))if(typeof profile[key]!=='string'||profile[key].length>max)throw Error('Invalid character '+key+'.');
  if(!Array.isArray(profile.links)||profile.links.length>100||profile.links.some(x=>typeof x!=='string'||!x)||new Set(profile.links).size!==profile.links.length)throw Error('Invalid character connections.');
  return profile;
}
export function validateCharacterLinks(seeds){
  const ids=new Set(seeds.map(s=>s.id));
  for(const s of seeds){const profile=profileOf(s);if(profile!==null){validateProfile(profile);if(profile.links.some(id=>id===s.id||!ids.has(id)))throw Error('Character connection refers to a missing seed or itself.');}}
}
export function updateCharacter(garden,id,fields,links,now=new Date().toISOString()){
  const seed=garden.seeds.find(s=>s.id===id);
  if(!seed||seed.type!=='character')throw Error('Choose an existing character seed.');
  const profile={version:1,...Object.fromEntries(Object.keys(PROFILE_FIELDS).map(k=>[k,fields[k]??''])),links:[...links]};
  validateProfile(profile);
  const next={...garden,seeds:garden.seeds.map(s=>s.id===id?{...s,updatedAt:now,extensions:{...s.extensions,[PROFILE_KEY]:profile}}:s)};
  validateCharacterLinks(next.seeds);return next;
}
export function removeCharacterConnection(seed,id,now){
  const p=profileOf(seed);if(!p||!p.links.includes(id))return seed;
  return {...seed,updatedAt:now,extensions:{...seed.extensions,[PROFILE_KEY]:{...p,links:p.links.filter(link=>link!==id)}}};
}
export function remapCharacterConnections(seed,mapping){
  const p=profileOf(seed);if(!p)return seed;
  return {...seed,extensions:{...seed.extensions,[PROFILE_KEY]:{...p,links:p.links.map(id=>mapping.get(id))}}};
}
