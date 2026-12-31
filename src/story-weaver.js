const KEY='storyWeaver';
export const MAX_SCENES=24;
export const MAX_CAST=100;
export function storyOf(seed){return seed?.extensions?.[KEY]??null;}
export function newScene(){return {title:'',setting:'',body:''};}
export function newStory(){return {version:1,cast:[],scenes:[newScene()]};}
const exact=(value,keys)=>value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===keys.length&&keys.every(key=>Object.hasOwn(value,key));
const bounded=(value,max)=>typeof value==='string'&&value.length<=max;
export function validateStory(story){
  if(!exact(story,['version','cast','scenes'])||story.version!==1||!Array.isArray(story.cast)||story.cast.length>MAX_CAST||story.cast.some(id=>!bounded(id,128)||!id.trim())||new Set(story.cast).size!==story.cast.length)throw Error('Invalid Story Weaver cast or version.');
  if(!Array.isArray(story.scenes)||story.scenes.length<1||story.scenes.length>MAX_SCENES)throw Error('A story must have 1–24 scenes.');
  for(const s of story.scenes)if(!exact(s,['title','setting','body'])||!bounded(s.title,120)||!bounded(s.setting,240)||!bounded(s.body,4000))throw Error('Invalid story scene.');
  return story;
}
export function validateStories(seeds){
  const ids=new Set(seeds.map(s=>s.id));
  for(const s of seeds)if(s.extensions&&Object.hasOwn(s.extensions,KEY)){
    const story=validateStory(s.extensions[KEY]);
    if(story.cast.some(id=>id===s.id||!ids.has(id)))throw Error('Story cast refers to a missing seed or itself.');
  }
}
export function updateStory(garden,id,draft,now=new Date().toISOString()){
  const seed=garden.seeds.find(s=>s.id===id&&s.type==='story');
  if(!seed)throw Error('Choose an existing story seed.');
  validateStory(draft);
  const oldCast=storyOf(seed)?.cast??[];
  if(draft.cast.some(cid=>!oldCast.includes(cid)&&!garden.seeds.some(s=>s.id===cid&&s.type==='character')))throw Error('Choose existing character seeds for the cast.');
  const story={version:1,cast:[...draft.cast],scenes:draft.scenes.map(s=>({...s}))};
  const next={...garden,seeds:garden.seeds.map(s=>s.id===id?{...s,updatedAt:now,extensions:{...s.extensions,[KEY]:story}}:s)};
  validateStories(next.seeds);return next;
}
export function removeStoryCast(seed,id,now){
  const story=storyOf(seed);if(!story?.cast.includes(id))return seed;
  return {...seed,updatedAt:now,extensions:{...seed.extensions,[KEY]:{...story,cast:story.cast.filter(cid=>cid!==id)}}};
}
export function remapStoryCast(seed,mapping){
  const story=storyOf(seed);if(!story)return seed;
  return {...seed,extensions:{...seed.extensions,[KEY]:{...story,cast:story.cast.map(id=>mapping.get(id))}}};
}
export function moveScene(scenes,index,direction){
  const target=index+direction;
  if(!Number.isInteger(index)||![-1,1].includes(direction)||index<0||index>=scenes.length||target<0||target>=scenes.length)return {scenes,index};
  const next=[...scenes];[next[index],next[target]]=[next[target],next[index]];return {scenes:next,index:target};
}
