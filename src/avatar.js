export const AVATAR_OPTIONS=Object.freeze({
  face:['Oval','Round','Square'],skin:['Porcelain','Peach','Honey','Tan','Brown','Deep'],
  hair:['Short','Long','Curly','Braids','Bald'],hairColor:['Black','Brown','Blonde','Red','Silver','Purple'],
  eyes:['Round','Almond','Wide'],eyeColor:['Brown','Blue','Green','Hazel','Gray'],
  mouth:['Smile','Neutral','Grin'],outfit:['T-shirt','Hoodie','Dress','Overalls','Jacket'],
  outfitColor:['Teal','Rose','Purple','Blue','Gold','Charcoal'],shoes:['Sneakers','Boots','Flats'],
  accessory:['None','Glasses','Bow','Hat','Headband']
});
const KEY='characterAvatar';
export function defaultAvatar(){return {version:1,...Object.fromEntries(Object.entries(AVATAR_OPTIONS).map(([k,v])=>[k,v[0]]))};}
export function avatarOf(seed){return seed?.extensions?.[KEY]??null;}
export function validateAvatar(a){
  if(!a||typeof a!=='object'||Array.isArray(a)||a.version!==1||Object.keys(a).length!==Object.keys(AVATAR_OPTIONS).length+1||Object.entries(AVATAR_OPTIONS).some(([k,v])=>!v.includes(a[k])))throw Error('Invalid character avatar');
  return a;
}
export function validateAvatars(seeds){for(const s of seeds)if(s.extensions&&Object.hasOwn(s.extensions,KEY))validateAvatar(s.extensions[KEY]);}
export function updateAvatar(garden,id,appearance,now=new Date().toISOString()){
  const seed=garden.seeds.find(s=>s.id===id&&s.type==='character');if(!seed)throw Error('Choose an existing character seed');
  validateAvatar(appearance);
  return {...garden,seeds:garden.seeds.map(s=>s.id===id?{...s,updatedAt:now,extensions:{...s.extensions,[KEY]:{...appearance}}}:s)};
}
export function randomAvatar(random=Math.random){return {version:1,...Object.fromEntries(Object.entries(AVATAR_OPTIONS).map(([k,v])=>[k,v[Math.floor(random()*v.length)]]))};}
const colors={Porcelain:'#f6d8c6',Peach:'#edbb99',Honey:'#d7a66e',Tan:'#b77c4f',Brown:'#935a3c',Deep:'#5f382e',Black:'#24232b',Blonde:'#e4bc64',Red:'#9d422c',Silver:'#b7c5d0',Purple:'#9b6bca',Blue:'#5384ce',Green:'#3d866a',Hazel:'#a58242',Gray:'#71818f',Teal:'#358c85',Rose:'#c85a83',Gold:'#dca544',Charcoal:'#424658'};
export function drawAvatar(canvas,a){
  validateAvatar(a);const c=canvas.getContext('2d');if(!c)return;
  const skin=colors[a.skin],hair=a.hairColor==='Brown'?'#50342a':colors[a.hairColor],iris=a.eyeColor==='Brown'?'#613e2b':colors[a.eyeColor],cloth=colors[a.outfitColor],ink='#25303b';
  c.save();c.setTransform(canvas.width/240,0,0,canvas.height/320,0,0);c.clearRect(0,0,240,320);
  const ellipse=(x,y,rx,ry,fill,stroke=null)=>{c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=2;c.stroke();}};
  const path=(fill,commands,stroke=null,width=2)=>{c.beginPath();for(const [fn,...args] of commands)c[fn](...args);if(fill){c.closePath();c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.stroke();}};
  const rect=(x,y,w,h,r,fill)=>{c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();};
  const bg=c.createLinearGradient(0,0,240,320);bg.addColorStop(0,'#d7eddf');bg.addColorStop(1,'#bcb7db');c.fillStyle=bg;c.fillRect(0,0,240,320);
  ellipse(120,117,90,91,'#ffffff45');ellipse(120,302,66,9,'#58607542');
  if(a.hair==='Long'||a.hair==='Braids')rect(63,45,114,135,36,hair);
  // Legs, shoes, arms and torso.
  rect(89,211,29,75,11,a.outfit==='Dress'?skin:'#384858');rect(122,211,29,75,11,a.outfit==='Dress'?skin:'#384858');
  const boot=a.shoes==='Boots';const shoe=a.shoes==='Flats'?'#8b455c':'#303b4b';
  rect(82,boot?258:277,36,boot?38:19,8,shoe);rect(122,boot?258:277,36,boot?38:19,8,shoe);
  if(a.shoes==='Sneakers'){rect(83,289,34,6,3,'#f8f4ed');rect(123,289,34,6,3,'#f8f4ed');}
  if(a.shoes==='Flats'){ellipse(100,280,8,3,skin);ellipse(140,280,8,3,skin);}
  rect(62,167,22,64,11,skin);rect(156,167,22,64,11,skin);
  rect(104,137,32,36,10,skin);
  if(a.outfit==='Dress')path(cloth,[['moveTo',95,153],['lineTo',145,153],['lineTo',159,195],['lineTo',177,245],['quadraticCurveTo',120,258,63,245],['lineTo',81,195]]);
  else {rect(77,153,86,73,17,cloth);rect(62,158,31,a.outfit==='T-shirt'?31:52,10,cloth);rect(147,158,31,a.outfit==='T-shirt'?31:52,10,cloth);}
  if(a.outfit==='Overalls'){rect(92,174,56,54,7,'#395e85');rect(94,153,9,40,3,'#395e85');rect(137,153,9,40,3,'#395e85');ellipse(99,184,3,3,'#ffd98a');ellipse(141,184,3,3,'#ffd98a');rect(109,190,22,18,4,'#607fa1');}
  if(a.outfit==='Jacket'){rect(115,156,10,68,3,'#f3e8d7');path(null,[['moveTo',109,157],['lineTo',98,179],['lineTo',115,191],['moveTo',131,157],['lineTo',142,179],['lineTo',125,191]],'#26313e',2);}
  if(a.outfit==='Hoodie'){path(null,[['moveTo',97,155],['quadraticCurveTo',120,182,143,155],['moveTo',111,169],['lineTo',108,190],['moveTo',129,169],['lineTo',132,190]],'#f0e9db',2);rect(96,197,48,17,7,'#ffffff35');}
  ellipse(67,103,13,17,skin);ellipse(173,103,13,17,skin);
  if(a.face==='Square')rect(71,46,98,102,23,skin);else ellipse(120,98,a.face==='Round'?53:47,a.face==='Round'?51:58,skin);
  // Hairstyle layers.
  if(a.hair!=='Bald'){
    path(hair,[['moveTo',68,91],['quadraticCurveTo',53,38,105,31],['quadraticCurveTo',178,24,173,88],['quadraticCurveTo',150,80,142,54],['quadraticCurveTo',113,82,68,91]]);
    if(a.hair==='Curly')for(let i=0;i<8;i++){const x=68+i*15;ellipse(x,45+Math.abs(i-3.5)*5,14,17,hair);}
    if(a.hair==='Braids')for(const x of [64,176]){for(let i=0;i<7;i++)ellipse(x+(i%2?3:-3),83+i*12,11,10,hair);rect(x-8,160,16,5,2,'#e2b86c');}
    if(a.hair==='Long'){path(hair,[['moveTo',69,57],['quadraticCurveTo',51,95,62,152],['lineTo',83,158],['quadraticCurveTo',72,112,83,75]]);path(hair,[['moveTo',155,56],['quadraticCurveTo',183,97,181,151],['lineTo',158,158],['quadraticCurveTo',169,105,155,56]]);}
  }
  for(const x of [101,139]){
    path(null,[['moveTo',x-10,86],['quadraticCurveTo',x,81,x+10,86]],hair,2.5);
    ellipse(x,99,a.eyes==='Wide'?13:11,a.eyes==='Almond'?5:a.eyes==='Wide'?11:8,'#fff8ee',ink);ellipse(x,99,5,5,iris);ellipse(x,99,2.6,3.5,ink);ellipse(x-1,97,1.7,1.7,'white');
  }
  path(null,[['moveTo',120,103],['lineTo',116,114],['lineTo',121,115]],'#6f463a',1.5);
  if(a.mouth==='Grin')path('#fff8ee',[['moveTo',107,124],['quadraticCurveTo',120,128,133,124],['quadraticCurveTo',120,142,107,124]],'#7e3d42');
  else path(null,[['moveTo',109,126],['quadraticCurveTo',120,a.mouth==='Smile'?138:126,131,126]],'#7e3d42',2.5);
  if(a.accessory==='Glasses'){for(const x of [101,139]){c.strokeStyle=ink;c.lineWidth=3;c.strokeRect(x-15,89,30,20);}path(null,[['moveTo',116,96],['lineTo',124,96]],ink,3);}
  if(a.accessory==='Hat'){rect(76,25,88,40,15,cloth);rect(61,61,118,12,6,ink);}
  if(a.accessory==='Headband')path(null,[['moveTo',71,70],['quadraticCurveTo',120,34,169,70]],'#dd759c',8);
  if(a.accessory==='Bow'){path('#d25b82',[['moveTo',153,52],['lineTo',135,39],['lineTo',136,64],['lineTo',153,52],['lineTo',171,39],['lineTo',171,64]]);ellipse(153,52,6,7,'#f4a4b3');}
  c.restore();
}
