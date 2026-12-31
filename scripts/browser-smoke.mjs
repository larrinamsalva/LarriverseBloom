// Runs against real Chromium/Chrome with Node's built-in CDP WebSocket client.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp, readFile, readdir, writeFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {createServer} from 'node:http';
const dir=await mkdtemp(join(tmpdir(),'bloom-browser-'));
const profile=join(dir,'profile');
const root=resolve('dist');
const server=createServer(async(req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname;
  if(!path.startsWith('/LarriverseBloom/')){res.writeHead(404);res.end();return;}
  const relative=path.slice('/LarriverseBloom/'.length)||'index.html';
  const file=resolve(root,relative);
  try{
    if(!file.startsWith(root+'/'))throw Error('invalid path');
    res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html');
    res.end(await readFile(file));
  }catch{res.writeHead(404);res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port+'/LarriverseBloom/';
const chrome=spawn(process.env.CHROME_BIN||'google-chrome',['--headless','--no-sandbox','--disable-dev-shm-usage','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:'ignore'});
let launchError;
chrome.on('error',e=>{launchError=e;});
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,description){
  for(let i=0;i<150;i++){if(launchError)throw launchError;try{const value=await fn();if(value)return value;}catch{} await pause(100);}
  throw Error('Timed out: '+description);
}
let socket;
try{
  const port=await until(async()=>Number((await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0]),'Chrome startup');
  const target=await until(async()=>{const pages=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();return pages.find(p=>p.type==='page');},'browser tab');
  socket=new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r,j)=>{socket.addEventListener('open',r,{once:true});socket.addEventListener('error',j,{once:true});});
  let seq=0;const pending=new Map();const errors=[];
  function cdp(method,params={}){
    return new Promise((r,j)=>{const id=++seq;const timeout=setTimeout(()=>{pending.delete(id);j(Error('CDP timeout: '+method));},20000);pending.set(id,{r,j,timeout});socket.send(JSON.stringify({id,method,params}));});
  }
  socket.addEventListener('message',e=>{
    const m=JSON.parse(e.data);
    if(m.id&&pending.has(m.id)){const p=pending.get(m.id);pending.delete(m.id);clearTimeout(p.timeout);m.error?p.j(Error(m.error.message)):p.r(m.result);}
    if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text);
    if(m.method==='Page.javascriptDialogOpening')void cdp('Page.handleJavaScriptDialog',{accept:true});
  });
  await cdp('Runtime.enable');await cdp('Page.enable');
  await cdp('Page.setDownloadBehavior',{behavior:'allow',downloadPath:dir});
  async function js(expression){
    const r=await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,userGesture:true});
    if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);
    return r.result.value;
  }
  const wait=expression=>until(()=>js(expression),expression);
  async function click(selector){await js('document.querySelector('+JSON.stringify(selector)+').click()');}
  async function set(selector,value){await js('(()=>{const el=document.querySelector('+JSON.stringify(selector)+');el.value='+JSON.stringify(value)+';el.dispatchEvent(new Event("input",{bubbles:true}));el.dispatchEvent(new Event("change",{bubbles:true}));})()');}
  async function viewport(width,height){await cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});}
  async function navigate(){await cdp('Page.navigate',{url});await wait('document.readyState==="complete" && document.querySelector("#count")?.textContent.length>0');}
  async function fill(title,type='idea'){await set('[name=title]',title);await set('[name=type]',type);await set('[name=creator]','Fictional QA author');await set('[name=notes]','Saved notes');await click('#seed-form button[type=submit]');}
  const count=()=>js('document.querySelectorAll("#seeds article").length');
  async function chooseFile(file){
    const {root}=await cdp('DOM.getDocument');
    const {nodeId}=await cdp('DOM.querySelector',{nodeId:root.nodeId,selector:'#import-file'});
    await cdp('DOM.setFileInputFiles',{nodeId,files:[file]});
  }
  await viewport(390,844);await navigate();
  assert.equal(await count(),0);
  for(let i=0;i<2;i++){await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});await cdp('Input.dispatchKeyEvent',{type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});}
  assert.equal(await js('document.activeElement.id'),'plant');
  await cdp('Input.dispatchKeyEvent',{type:'rawKeyDown',key:' ',code:'Space',windowsVirtualKeyCode:32});await cdp('Input.dispatchKeyEvent',{type:'char',key:' ',code:'Space',text:' ',unmodifiedText:' ',windowsVirtualKeyCode:32});await cdp('Input.dispatchKeyEvent',{type:'keyUp',key:' ',code:'Space',windowsVirtualKeyCode:32});
  console.log('Keyboard result:',await js('JSON.stringify({active:document.activeElement.outerHTML.slice(0,200),editorHidden:document.querySelector("#editor").hidden})'));
  await wait('!document.querySelector("#editor").hidden && document.activeElement===document.querySelector("[name=title]")');await fill('QA root');assert.equal(await count(),1);
  await click('[aria-label="Grow branch from QA root"]');await fill('QA child','story');assert.equal(await count(),2);
  await navigate();assert.equal(await count(),2);
  await click('[aria-label="Explore QA root"]');assert.match(await js('document.querySelector("#relation-content").textContent'),/QA child/);await click('#close-relations');
  await set('#search','child');assert.equal(await count(),1);await set('#filter','idea');assert.equal(await count(),0);await set('#filter','all');await set('#search','');
  await set('#view','list');await click('[aria-label="Edit QA child"]');await fill('<img src=x onerror=alert(1)>','story');
  assert.equal(await js('document.querySelectorAll("#seeds img").length'),0);assert.match(await js('document.querySelector("#seeds").textContent'),/<img src=x/);
  assert.equal(await js('document.documentElement.scrollWidth<=innerWidth'),true);
  console.log('PASS: keyboard activation, create, branch, reload, explore, search, filter, list, edit, hostile text, mobile layout');
  await click('#export');
  const backupName=await until(async()=>{const names=await readdir(dir);return names.find(n=>/^bloom-garden-.*\.json$/.test(n));},'backup download');
  const backup=join(dir,backupName);const original=JSON.parse(await readFile(backup,'utf8'));assert.equal(original.seeds.length,2);
  await chooseFile(backup);await wait('!document.querySelector("#import-preview").hidden');assert.match(await js('document.querySelector("#apply-import").textContent'),/copies/);
  await click('#apply-import');assert.equal(await count(),4);
  const bad=join(dir,'malformed.json');await writeFile(bad,'{');
  await chooseFile(bad);await wait('document.querySelector("#backup-status").textContent.includes("Import rejected")');assert.equal(await count(),4);
  await click('[aria-label="Delete QA root"]');assert.equal(await count(),3);
  // Only the isolated QA browser is reset; verify restoration into a clean garden.
  await js('localStorage.removeItem("larriverse-bloom:garden:v1")');await navigate();assert.equal(await count(),0);
  await chooseFile(backup);await wait('!document.querySelector("#import-preview").hidden');assert.match(await js('document.querySelector("#apply-import").textContent'),/Add imported/);await click('#apply-import');assert.equal(await count(),2);
  await navigate();assert.equal(await count(),2);
  await click('#example');assert.equal(await count(),5);
  await viewport(1280,900);await set('#view','branches');assert.equal(await js('document.documentElement.scrollWidth<=innerWidth'),true);
  await click('#new-character');
  assert.equal(await js('document.querySelector("[name=type]").value'),'character');
  await fill('QA character','character');assert.equal(await count(),6);
  await click('[aria-label="Develop QA character"]');
  await set('#character-form [name=role]','Lantern keeper');
  await set('#character-form [name=appearance]','Blue wings');
  await set('#character-form [name=backstory]','An original fictional moth');
  await click('#add-character-link');
  await click('#character-form button[type=submit]');
  await navigate();
  await click('[aria-label="Develop QA character"]');
  assert.equal(await js('document.querySelector("#character-form [name=role]").value'),'Lantern keeper');
  assert.equal(await js('document.querySelector("#character-form [name=appearance]").value'),'Blue wings');
  assert.equal(await js('document.querySelectorAll("#character-links .connected-row").length'),1);
  await viewport(390,844);
  assert.equal(await js('document.documentElement.scrollWidth<=innerWidth'),true);
  await click('#cancel-character');
  console.log('PASS: character creation, profile fields, independent connection, reload, mobile profile layout');
  await click('[aria-label="Design avatar for QA character"]');
  const before=await js('document.querySelector("#avatar-preview").toDataURL()');
  await set('#avatar-form [name=hair]','Braids');await set('#avatar-form [name=outfit]','Dress');await set('#avatar-form [name=shoes]','Boots');
  const after=await js('document.querySelector("#avatar-preview").toDataURL()');assert.notEqual(after,before);
  assert.equal(await js('document.documentElement.scrollWidth<=innerWidth'),true);
  await click('#download-avatar');
  await until(async()=> (await readdir(dir)).includes('bloom-avatar.png'),'avatar PNG download');
  await click('#avatar-form button[type=submit]');
  await navigate();await click('[aria-label="Design avatar for QA character"]');
  assert.equal(await js('document.querySelector("#avatar-form [name=hair]").value'),'Braids');
  assert.equal(await js('document.querySelector("#avatar-preview").toDataURL()'),after);
  await click('#reset-avatar');await click('#cancel-avatar');
  await click('[aria-label="Design avatar for QA character"]');assert.equal(await js('document.querySelector("#avatar-form [name=outfit]").value'),'Dress');
  await click('#cancel-avatar');
  assert.equal(await js('document.querySelectorAll(".avatar-thumb").length'),1);
  console.log('PASS: avatar customization, rendered preview, PNG download, save, reload, cancel draft and mobile layout');
  await click('#new-story');assert.equal(await js('document.querySelector("#seed-form [name=type]").value'),'story');
  await fill('QA woven story','story');
  await click('[aria-label="Write story QA woven story"]');
  const castId=await js('[...document.querySelector("#story-cast-choice").options].find(o=>o.textContent==="QA character").value');
  await set('#story-cast-choice',castId);await click('#add-story-cast');
  await set('#scene-title','Dawn');await set('#scene-setting','Forest');await set('#scene-body','<img src=x onerror=alert(1)> Lantern lit.');
  await click('#add-scene');await set('#scene-title','Dusk');await set('#scene-body','Lantern found.');
  await click('#move-scene-up');assert.equal(await js('document.querySelector("#scene-heading").textContent'),'Scene 1');
  await click('#preview-story');assert.equal(await js('document.querySelector("#reader-title").textContent'),'Dusk');
  await click('#next-scene');assert.equal(await js('document.querySelector("#reader-title").textContent'),'Dawn');
  assert.match(await js('document.querySelector("#reader-body").textContent'),/<img src=x/);
  assert.equal(await js('document.querySelectorAll("#reader-body img").length'),0);
  assert.match(await js('document.querySelector("#reader-cast").textContent'),/QA character/);
  assert.equal(await js('document.documentElement.scrollWidth<=innerWidth'),true);
  await click('#close-reader');await click('#story-form button[type=submit]');
  await navigate();await click('[aria-label="Write story QA woven story"]');
  assert.equal(await js('document.querySelector("#scene-title").value'),'Dusk');
  assert.match(await js('document.querySelector("#story-cast").textContent'),/QA character/);
  await set('#scene-title','Discard this');await click('#cancel-story');await click('[aria-label="Write story QA woven story"]');
  assert.equal(await js('document.querySelector("#scene-title").value'),'Dusk');await click('#cancel-story');
  await click('[aria-label="Delete QA character"]');await click('[aria-label="Write story QA woven story"]');
  assert.match(await js('document.querySelector("#story-cast").textContent'),/No cast members/);
  assert.equal(await js('document.querySelector("#scene-body").value'),'Lantern found.');
  await click('#cancel-story');
  console.log('PASS: Story Weaver creation, cast, scene writing and reordering, preview, safe text, mobile layout, reload, cancel and cast deletion');
  assert.deepEqual(errors,[]);
  console.log('PASS: real download, conflicting copies, malformed rejection, deletion preserves child, restore into clean garden, reload, example garden, desktop layout, no JS exceptions');
}finally{
  socket?.close();chrome.kill();server.close();await pause(300);await rm(dir,{recursive:true,force:true,maxRetries:3,retryDelay:100});
}
