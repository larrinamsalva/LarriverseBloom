import {plant, edit} from './domain.js';
import {restore, persist, STORAGE_KEY} from './persistence.js';
import {parseGarden, exportGarden, conflicts, mergeGarden, MAX_BYTES} from './portability.js';
import {branch, childrenOf, removeSeed, filterSeeds, lineage, addExampleGarden} from './relationships.js';
import {PROFILE_FIELDS,profileOf,updateCharacter} from './character-grove.js';
import {AVATAR_OPTIONS,avatarOf,defaultAvatar,updateAvatar,randomAvatar,drawAvatar} from './avatar.js';
let avatarId=null,avatarDraft=null,avatarDirty=false;
import {storyOf,newStory,newScene,updateStory,moveScene,MAX_SCENES,MAX_CAST} from './story-weaver.js';
let storyId=null,storyDraft=null,storyDirty=false,sceneIndex=0,readerIndex=0;
const $ = id => document.getElementById(id);
const form = $('seed-form');
const profileForm=$('character-form');
let profileId=null,profileLinks=[],profileDirty=false;
let snapshot, pendingImport = null, importSequence = 0;
let garden, storage, editing = null, parentId = null, selected = null, dirty = false;
const icons = {idea:'✦',character:'☘',story:'✎',world:'◉',experiment:'✧'};
function node(tag, content, cls) {
  const el = document.createElement(tag);
  if (content != null) el.textContent = content;
  if (cls) el.className = cls;
  return el;
}
function button(label, action, cls = 'secondary', accessibleName = label) {
  const b = node('button',label,cls); b.type = 'button';
  b.setAttribute('aria-label',accessibleName); b.addEventListener('click',action); return b;
}
function save(next, message) {
  garden = persist(storage,next,snapshot);
  snapshot = JSON.stringify(garden);
  $('notice').textContent = message;
  render();
}
function showError(error) { $('notice').textContent = 'Unable to change the garden: ' + error.message + '. Previously saved seeds are unchanged.'; }
function canDiscard() { return !dirty || window.confirm('Discard the unsaved seed changes?'); }
function showRelations(id, focus=true) {
  const seed = garden.seeds.find(s => s.id === id);
  if (!seed) { selected = null; $('relations').hidden = true; return; }
  selected = id;
  $('relations').hidden = false;
  $('relations-heading').textContent = 'Branches of ' + seed.title;
  const area = $('relation-content'); area.replaceChildren();
  const route = node('div',null,'branch-route'); route.append(node('p','Ancestry'));
  for (const ancestor of lineage(garden,id)) {
    const b=button(ancestor.title,()=>showRelations(ancestor.id), 'secondary', 'Explore '+ancestor.title);
    if (ancestor.id===id) b.setAttribute('aria-current','true');
    route.append(b);
  }
  area.append(route,node('p',seed.description || 'No description yet.'),node('h4','Child seeds'));
  const kids=childrenOf(garden,id);
  if (!kids.length) area.append(node('p','No child seeds yet.'));
  for (const child of kids) area.append(button(child.title,()=>showRelations(child.id),'secondary','Explore '+child.title));
  area.append(node('div',null,'relation-actions'));
  area.lastChild.append(button('Grow a branch',()=>open(null,seed.id)),button('Edit seed',()=>open(seed)));
  if (focus) $('relations-heading').focus();
}
function render() {
  const area=$('seeds'); area.replaceChildren();
  const view=$('view').value;
  area.className=view==='cards'?'seed-grid':'seed-list';
  const results=filterSeeds(garden,$('search').value,$('filter').value);
  $('count').textContent=results.length+' of '+garden.seeds.length+' seeds';
  if (!results.length) area.append(node('p',garden.seeds.length?'No seeds match. Try a different search or type.':'Your garden is waiting for its first seed. What would you love to create?','empty'));
  for(const seed of results){
    const card=node('article',null,'seed');
    const parent=garden.seeds.find(s=>s.id===seed.parentId);
    const kids=childrenOf(garden,seed.id);
    card.append(node('span',icons[seed.type]+'  '+seed.type,'type'),node('h3',seed.title),node('p',seed.description||'No description yet.'),node('small','Created by '+seed.creator));
    card.append(node('small',(parent?'Grown from '+parent.title:'Root seed')+' · '+kids.length+' child '+(kids.length===1?'seed':'seeds')));
    if(view==='branches') card.append(node('p',lineage(garden,seed.id).map(s=>s.title).join(' → '),'lineage'));
    const controls=node('div',null,'seed-actions');
    controls.append(button('Edit',()=>open(seed),'secondary','Edit '+seed.title),button('Grow branch',()=>open(null,seed.id),'secondary','Grow branch from '+seed.title),button('Explore',()=>showRelations(seed.id),'secondary','Explore '+seed.title),button('Delete',()=>deleteSeed(seed),'danger','Delete '+seed.title));card.append(controls);area.append(card);
  }
  if(selected) showRelations(selected,false);
  renderGrove();
  renderStories();
}
function open(seed=null,parent=null,preset=null){
  if(!canDiscard())return;
  editing=seed?.id??null;parentId=parent;dirty=false;
  form.reset();
  if(preset)form.elements.type.value=preset;
  for(const k of ['title','type','creator','description','notes'])if(seed)form.elements[k].value=seed[k];
  const root=garden.seeds.find(s=>s.id===parent);
  if(root)form.elements.creator.value=root.creator;
  $('editor-heading').textContent=seed?'Develop your seed':root?'Grow a branch':'Plant a seed';
  $('parent-label').hidden=!root;$('parent-label').textContent=root?'Growing from '+root.title:'';
  $('form-error').textContent='';$('editor').hidden=false;form.elements.title.focus();
}
function close(){dirty=false;editing=null;parentId=null;$('editor').hidden=true;$('plant').focus();}
function deleteSeed(seed){
  const kids=childrenOf(garden,seed.id);
  if(!window.confirm('Delete "'+seed.title+'"? '+(kids.length?kids.length+' direct child seed(s) will become root seeds. Their own branches remain intact. ':'')+'This cannot be undone.'))return;
  if((editing===seed.id||parentId===seed.id)&&!canDiscard())return;
  if(storyId===seed.id&&storyDirty&&!confirm('Discard unsaved story changes?'))return;
  if(avatarId===seed.id&&avatarDirty&&!confirm('Discard unsaved avatar changes?'))return;
  if(profileId===seed.id&&profileDirty&&!window.confirm('Discard unsaved character profile changes?'))return;
  try { save(removeSeed(garden,seed.id),'Seed deleted. Child seeds are preserved; connections to deleted seed are removed.'); if(profileId===seed.id)closeProfile(); if(avatarId===seed.id)closeAvatar(); if(storyId===seed.id)closeStory(); else if(storyDraft?.cast.includes(seed.id)){storyDraft.cast=storyDraft.cast.filter(id=>id!==seed.id);renderStoryCast();} if(editing===seed.id||parentId===seed.id)close(); $('plant').focus(); }catch(error){showError(error);}
}
$('plant').addEventListener('click',()=>open());
$('cancel').addEventListener('click',()=>{if(canDiscard())close();});
form.addEventListener('input',()=>{dirty=true;});
$('search').addEventListener('input',render);
$('filter').addEventListener('change',render);
$('view').addEventListener('change',render);
$('close-relations').addEventListener('click',()=>{selected=null;$('relations').hidden=true;$('plant').focus();});
$('example').addEventListener('click',()=>{
  if(!window.confirm('Add three fictional example seeds? Your current seeds will stay in place.'))return;
  try{save(addExampleGarden(garden),'Three example seeds were planted. You may edit or delete them.');}catch(error){showError(error);}
});
form.addEventListener('submit',event=>{
  event.preventDefault();
  try{
    const fields=Object.fromEntries(new FormData(form));
    const next=editing?edit(garden,editing,fields):parentId?branch(garden,parentId,fields):plant(garden,fields);
    save(next,'Your seed is saved in this browser.');close();
  }catch(error){$('form-error').textContent='Unable to save: '+error.message+'. Your previously saved garden is unchanged; keep a separate copy of these notes.';}
});
function renderGrove(){
  const area=$('character-list');area.replaceChildren();
  const characters=garden.seeds.filter(s=>s.type==='character');
  if(!characters.length)area.append(node('p','Create a character seed to begin your cast.','empty'));
  for(const seed of characters){
    const p=profileOf(seed);const card=node('article',null,'seed character-card');
    card.append(node('span','✧  Character','type'),node('h3',seed.title),node('p',p?.role||seed.description||'No profile yet.'),node('small',p?(p.links.length+' connected seeds'):'Ready to develop'));
    const a=avatarOf(seed);if(a){const canvas=node('canvas',null,'avatar-thumb');canvas.width=240;canvas.height=320;canvas.setAttribute('role','img');canvas.setAttribute('aria-label',seed.title+' avatar');drawAvatar(canvas,a);card.append(canvas);}
    card.append(button('Design avatar',()=>openAvatar(seed.id),'secondary','Design avatar for '+seed.title));
    card.append(button('Develop character',()=>openProfile(seed.id),'secondary','Develop '+seed.title));
    if(p)for(const id of p.links){const linked=garden.seeds.find(s=>s.id===id);if(linked)card.append(button('Explore '+linked.title,()=>showRelations(id),'secondary','Explore connected '+linked.title));}
    area.append(card);
  }
}
const avatarForm=$('avatar-form');
const avatarLabels={face:'Face shape',skin:'Skin tone',hair:'Hair style',hairColor:'Hair color',eyes:'Eye shape',eyeColor:'Eye color',mouth:'Expression',outfit:'Outfit',outfitColor:'Outfit color',shoes:'Shoes',accessory:'Accessory'};
for(const [key,values] of Object.entries(AVATAR_OPTIONS)){
  const label=node('label',avatarLabels[key]);const select=node('select');select.name=key;
  for(const value of values){const option=node('option',value);option.value=value;select.append(option);}
  label.append(select);$('avatar-options').append(label);
}
function refreshAvatar(){
  for(const key of Object.keys(AVATAR_OPTIONS))avatarForm.elements[key].value=avatarDraft[key];
  drawAvatar($('avatar-preview'),avatarDraft);
  const summary=Object.keys(AVATAR_OPTIONS).map(k=>avatarLabels[k]+': '+avatarDraft[k]).join(' · ');
  $('avatar-description').textContent=summary;$('avatar-preview').setAttribute('aria-label',summary);
}
function openAvatar(id){
  if(avatarDirty&&!confirm('Discard unsaved avatar changes?'))return;
  const seed=garden.seeds.find(s=>s.id===id&&s.type==='character');if(!seed)return;
  avatarId=id;avatarDraft={...(avatarOf(seed)??defaultAvatar())};avatarDirty=false;
  $('avatar-heading').textContent='Design '+seed.title;$('avatar-error').textContent='';$('avatar-editor').hidden=false;refreshAvatar();$('avatar-heading').focus();
}
function closeAvatar(){const id=avatarId;avatarId=null;avatarDraft=null;avatarDirty=false;$('avatar-editor').hidden=true;const seed=garden.seeds.find(s=>s.id===id);const target=[...$('character-list').querySelectorAll('button')].find(b=>b.getAttribute('aria-label')==='Design avatar for '+seed?.title);(target??$('new-character')).focus();}
avatarForm.addEventListener('change',e=>{if(Object.hasOwn(AVATAR_OPTIONS,e.target.name)){avatarDraft={...avatarDraft,[e.target.name]:e.target.value};avatarDirty=true;refreshAvatar();}});
$('random-avatar').addEventListener('click',()=>{avatarDraft=randomAvatar();avatarDirty=true;refreshAvatar();});
$('reset-avatar').addEventListener('click',()=>{avatarDraft=defaultAvatar();avatarDirty=true;refreshAvatar();});
$('cancel-avatar').addEventListener('click',()=>{if(!avatarDirty||confirm('Discard unsaved avatar changes?'))closeAvatar();});
$('download-avatar').addEventListener('click',()=>{const a=node('a');a.href=$('avatar-preview').toDataURL('image/png');a.download='bloom-avatar.png';document.body.append(a);a.click();a.remove();});
avatarForm.addEventListener('submit',e=>{e.preventDefault();try{save(updateAvatar(garden,avatarId,avatarDraft),'Avatar saved in this browser.');closeAvatar();}catch(error){$('avatar-error').textContent='Unable to save: '+error.message+'. Your saved avatar is unchanged.';}});
function renderProfileLinks(){
  const list=$('character-links');list.replaceChildren();
  const select=$('character-link');select.replaceChildren();
  const choices=garden.seeds.filter(s=>s.id!==profileId&&!profileLinks.includes(s.id));
  for(const s of choices){const opt=node('option',s.title);opt.value=s.id;select.append(opt);}
  select.disabled=!choices.length;$('add-character-link').disabled=!choices.length||profileLinks.length>=100;
  for(const id of profileLinks){const target=garden.seeds.find(s=>s.id===id);const line=node('div',null,'connected-row');line.append(node('span',target?.title||'Missing seed — remove before saving'),button('Remove',()=>{profileLinks=profileLinks.filter(x=>x!==id);profileDirty=true;renderProfileLinks();},'secondary','Remove connection to '+(target?.title||id)));list.append(line);}
}
function openProfile(id){
  if(profileDirty&&!window.confirm('Discard unsaved character profile changes?'))return;
  const seed=garden.seeds.find(s=>s.id===id&&s.type==='character');if(!seed)return;
  profileId=id;profileDirty=false;profileForm.reset();const p=profileOf(seed);
  for(const key of Object.keys(PROFILE_FIELDS))profileForm.elements[key].value=p?.[key]??'';
  profileLinks=[...(p?.links??[])];$('profile-heading').textContent='Develop '+seed.title;$('character-error').textContent='';$('character-editor').hidden=false;renderProfileLinks();$('profile-heading').focus();
}
function closeProfile(){profileId=null;profileDirty=false;profileLinks=[];$('character-editor').hidden=true;$('new-character').focus();}
$('new-character').addEventListener('click',()=>open(null,null,'character'));
profileForm.addEventListener('input',()=>{profileDirty=true;});
$('add-character-link').addEventListener('click',()=>{const id=$('character-link').value;if(id&&!profileLinks.includes(id)){profileLinks.push(id);profileDirty=true;renderProfileLinks();}});
$('cancel-character').addEventListener('click',()=>{if(!profileDirty||window.confirm('Discard unsaved character profile changes?'))closeProfile();});
profileForm.addEventListener('submit',event=>{
  event.preventDefault();
  try{const fields=Object.fromEntries(new FormData(profileForm));save(updateCharacter(garden,profileId,fields,profileLinks),'Character profile saved in this browser.');closeProfile();}
  catch(error){$('character-error').textContent='Unable to save: '+error.message+'. Your existing garden remains unchanged.';}
});
const storyForm=$('story-form');
function renderStories(){
  const area=$('story-list');area.replaceChildren();
  const stories=garden.seeds.filter(s=>s.type==='story');
  if(!stories.length)area.append(node('p','Create your first story seed.','empty'));
  for(const seed of stories){
    const data=storyOf(seed),card=node('article',null,'seed story-card');
    card.append(node('span','✎ Story','type'),node('h3',seed.title),node('p',seed.description||'Ready for a new adventure.'),node('small',data?data.scenes.length+' scene(s) · '+data.cast.length+' character(s)':'Not written yet'));
    card.append(button('Write story',()=>openStory(seed.id),'secondary','Write story '+seed.title));area.append(card);
  }
  if(storyDraft)renderStoryCast();
}
function openStory(id){
  if(storyDirty&&!confirm('Discard unsaved story changes?'))return;
  const seed=garden.seeds.find(s=>s.id===id&&s.type==='story');if(!seed)return;
  storyId=id;storyDraft=structuredClone(storyOf(seed)??newStory());storyDirty=false;sceneIndex=0;
  $('story-editor').hidden=false;$('story-form').hidden=false;$('story-reader').hidden=true;
  $('story-heading').textContent='Write '+seed.title;$('story-error').textContent='';
  renderStoryCast();renderScene();$('story-heading').focus();
}
function closeStory(){storyId=null;storyDraft=null;storyDirty=false;$('story-editor').hidden=true;$('new-story').focus();}
function renderStoryCast(){
  const list=$('story-cast'),select=$('story-cast-choice');list.replaceChildren();select.replaceChildren();
  for(const seed of garden.seeds.filter(s=>s.type==='character'&&!storyDraft.cast.includes(s.id))){const opt=node('option',seed.title);opt.value=seed.id;select.append(opt);}
  select.disabled=!select.options.length;$('add-story-cast').disabled=select.disabled||storyDraft.cast.length>=MAX_CAST;
  for(const id of storyDraft.cast){
    const seed=garden.seeds.find(s=>s.id===id),line=node('div',null,'connected-row');line.append(node('span',seed?.title??'Missing character'),button('Remove',()=>{storyDraft.cast=storyDraft.cast.filter(cid=>cid!==id);storyDirty=true;renderStoryCast();},'secondary','Remove cast member '+(seed?.title??id)));list.append(line);
  }
  if(!storyDraft.cast.length)list.append(node('p','No cast members yet.'));
}
function renderSceneList(){
  const list=$('story-scenes');list.replaceChildren();
  storyDraft.scenes.forEach((s,i)=>{const b=button((i+1)+'. '+(s.title||'Untitled scene'),()=>{sceneIndex=i;renderScene();$('scene-title').focus();});if(i===sceneIndex)b.setAttribute('aria-current','true');list.append(b);});
}
function renderScene(){
  const s=storyDraft.scenes[sceneIndex];$('scene-heading').textContent='Scene '+(sceneIndex+1);
  for(const key of ['title','setting','body'])$('scene-'+key).value=s[key];
  renderSceneList();$('add-scene').disabled=storyDraft.scenes.length>=MAX_SCENES;$('remove-scene').disabled=storyDraft.scenes.length<=1;
  $('move-scene-up').disabled=sceneIndex===0;$('move-scene-down').disabled=sceneIndex===storyDraft.scenes.length-1;
}
for(const key of ['title','setting','body'])$('scene-'+key).addEventListener('input',e=>{storyDraft.scenes[sceneIndex][key]=e.target.value;storyDirty=true;if(key==='title')renderSceneList();});
$('new-story').addEventListener('click',()=>open(null,null,'story'));
$('add-story-cast').addEventListener('click',()=>{const id=$('story-cast-choice').value;if(id&&!storyDraft.cast.includes(id)&&storyDraft.cast.length<MAX_CAST){storyDraft.cast.push(id);storyDirty=true;renderStoryCast();}});
$('add-scene').addEventListener('click',()=>{if(storyDraft.scenes.length>=MAX_SCENES)return;storyDraft.scenes.push(newScene());sceneIndex=storyDraft.scenes.length-1;storyDirty=true;renderScene();$('scene-title').focus();});
$('remove-scene').addEventListener('click',()=>{if(storyDraft.scenes.length<=1||!confirm('Delete this scene from the draft?'))return;storyDraft.scenes.splice(sceneIndex,1);sceneIndex=Math.min(sceneIndex,storyDraft.scenes.length-1);storyDirty=true;renderScene();$('scene-title').focus();});
for(const [id,direction] of [['move-scene-up',-1],['move-scene-down',1]])$(id).addEventListener('click',()=>{const result=moveScene(storyDraft.scenes,sceneIndex,direction);storyDraft.scenes=result.scenes;sceneIndex=result.index;storyDirty=true;renderScene();$('scene-title').focus();});
function renderReader(){
  const s=storyDraft.scenes[readerIndex];$('reader-position').textContent='Scene '+(readerIndex+1)+' of '+storyDraft.scenes.length;
  $('reader-title').textContent=s.title||'Untitled scene';$('reader-setting').textContent=s.setting;$('reader-body').textContent=s.body||'No story text yet.';
  const cast=storyDraft.cast.map(id=>garden.seeds.find(s=>s.id===id)?.title).filter(Boolean);
  $('reader-cast').textContent=cast.length?'Cast: '+cast.join(', '):'';
  $('previous-scene').disabled=readerIndex===0;$('next-scene').disabled=readerIndex===storyDraft.scenes.length-1;
}
$('preview-story').addEventListener('click',()=>{readerIndex=0;renderReader();storyForm.hidden=true;$('story-reader').hidden=false;$('reader-heading').focus();});
$('previous-scene').addEventListener('click',()=>{if(readerIndex>0){readerIndex--;renderReader();$('reader-heading').focus();}});
$('next-scene').addEventListener('click',()=>{if(readerIndex<storyDraft.scenes.length-1){readerIndex++;renderReader();$('reader-heading').focus();}});
$('close-reader').addEventListener('click',()=>{$('story-reader').hidden=true;storyForm.hidden=false;$('preview-story').focus();});
$('cancel-story').addEventListener('click',()=>{if(!storyDirty||confirm('Discard unsaved story changes?'))closeStory();});
storyForm.addEventListener('submit',e=>{e.preventDefault();try{save(updateStory(garden,storyId,storyDraft),'Story saved in this browser.');closeStory();}catch(error){$('story-error').textContent='Unable to save: '+error.message+' Your saved story is unchanged.';}});
function status(message){$('backup-status').textContent=message;}
function download(raw,name){
  const url=URL.createObjectURL(new Blob([raw],{type:'application/json'}));
  const a=node('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function clearImport(){pendingImport=null;importSequence++;$('import-preview').hidden=true;$('import-file').value='';}
$('export').addEventListener('click',()=>{
  try{const current=restore(storage);download(exportGarden(current),'bloom-garden-'+new Date().toISOString().slice(0,10)+'.json');status('Backup download requested. Keep the file somewhere safe. Unsaved drafts are not included.');}
  catch(error){status('Export unavailable: '+error.message+'.');}
});
$('import').addEventListener('click',()=>{$('import-file').click();});
$('import-file').addEventListener('change',async()=>{
  const file=$('import-file').files[0];clearImport();if(!file)return;
  const sequence=importSequence;
  try{
    if(file.size>MAX_BYTES)throw Error('File exceeds the 10 MiB limit.');
    const incoming=parseGarden(await file.text());
    if(sequence!==importSequence)return;
    const count=conflicts(garden,incoming).length;
    pendingImport={incoming,copies:count>0};
    $('import-summary').textContent=incoming.seeds.length+' seed(s) in this file. '+(count?count+' identifier(s) already exist. Import as copies assigns new identifiers to every imported seed and preserves their internal parent links and creator attribution. Existing seeds will not change.':'No identifier conflicts. Imported seeds will be added to your current garden.');
    $('apply-import').textContent=count?'Import as copies':'Add imported seeds';
    $('import-preview').hidden=false;$('import-heading').focus();status('Review the import before applying.');
  }catch(error){if(sequence===importSequence)status('Import rejected: '+error.message+' Your saved garden is unchanged.');}
});
$('cancel-import').addEventListener('click',()=>{clearImport();status('Import cancelled. Nothing changed.');$('import').focus();});
$('apply-import').addEventListener('click',()=>{
  if(!pendingImport)return;
  try{
    const {incoming,copies}=pendingImport;
    const next=mergeGarden(garden,incoming,{copies});
    save(next,'Imported '+incoming.seeds.length+' seed(s). Existing seeds preserved.');
    clearImport();status('Import complete.');$('import').focus();
  }catch(error){status('Import failed: '+error.message+' Your saved garden is unchanged.');}
});
$('recover-raw').addEventListener('click',()=>{
  try{const raw=storage.getItem(STORAGE_KEY);if(raw===null)throw Error('No saved recovery data found.');download(raw,'bloom-recovery.json');status('Recovery download requested. Keep the original file; do not clear browser data.');}
  catch(error){status('Recovery unavailable: '+error.message);}
});
window.addEventListener('storage',event=>{if(event.key===STORAGE_KEY||event.key===null){$('notice').textContent='Your garden may have changed in another tab. Reload before saving; copy any unsaved notes first.';clearImport();}});
try{storage=window.localStorage;snapshot=storage.getItem(STORAGE_KEY);garden=restore(storage);render();}
catch{$('notice').textContent='Your saved garden could not be opened. Existing browser data has not been changed. Try reopening this site in the original browser; do not clear browser data if you need recovery.';for(const id of ['plant','example','search','filter','view','export','import','new-character','new-story'])$(id).disabled=true;$('recover-raw').hidden=false;}
