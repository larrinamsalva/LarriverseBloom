import {plant, edit} from './domain.js';
import {restore, persist} from './persistence.js';
import {branch, childrenOf, removeSeed, filterSeeds, lineage, addExampleGarden} from './relationships.js';
const $ = id => document.getElementById(id);
const form = $('seed-form');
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
  garden = persist(storage,next);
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
}
function open(seed=null,parent=null){
  if(!canDiscard())return;
  editing=seed?.id??null;parentId=parent;dirty=false;
  form.reset();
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
  try { save(removeSeed(garden,seed.id),'Seed deleted. Child seeds are preserved.'); if(editing===seed.id||parentId===seed.id)close(); $('plant').focus(); }catch(error){showError(error);}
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
try{storage=window.localStorage;garden=restore(storage);render();}
catch{$('notice').textContent='Your saved garden could not be opened. Existing browser data has not been changed. Try reopening this site in the original browser; do not clear browser data if you need recovery.';for(const id of ['plant','example','search','filter','view'])$(id).disabled=true;}
