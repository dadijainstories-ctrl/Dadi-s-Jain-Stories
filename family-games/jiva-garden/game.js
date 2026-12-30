
{
// Shared game kit: menu, levels, pause, sound, saving, the family goal and the "what this teaches" sheet.
const $=i=>document.getElementById(i),T=Math.PI*2;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const pick=a=>a[Math.floor(Math.random()*a.length)];
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);

function makeKit(G){
  // G: {key,name,levels:[3 strings],learn:html,sub(save),tally(save),begin(li),pause(),resume(),stop(),onMenu()}
  const K={mode:'menu',li:0};
  let save={best:[0,0,0],prog:0,sound:true};
  try{Object.assign(save,JSON.parse(localStorage.getItem(G.key)||'{}'))}catch(e){}
  K.save=save;
  K.store=()=>{try{localStorage.setItem(G.key,JSON.stringify(save))}catch(e){}};
  document.title=G.name;$('gname').textContent=G.name;
  G.levels.forEach((t,i)=>$('l'+i).querySelector('span').textContent=t);
  $('lbody').innerHTML=G.learn;

  /* sound */
  let ac=null,mg=null;
  K.wake=()=>{try{if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();mg=ac.createGain();mg.connect(ac.destination)}mg.gain.value=save.sound?1:0;ac.resume().catch(()=>{})}catch(e){}};
  K.note=(n,at,d,vol,type='triangle')=>{if(!ac)return;const o=ac.createOscillator(),a=ac.createGain();o.type=type;o.frequency.value=523.25*2**(n/12);a.gain.setValueAtTime(vol,at);a.gain.exponentialRampToValueAtTime(.001,at+d);o.connect(a);a.connect(mg);o.start(at);o.stop(at+d)};
  K.fx=(ns,type='triangle',v=.13,gap=.07)=>{if(ac)ns.forEach((n,i)=>K.note(n,ac.currentTime+i*gap,.22,v,type))};
  K.good=()=>K.fx([7,12]);K.great=()=>K.fx([7,12,16,19]);K.bad=()=>K.fx([-5,-9],'sawtooth',.06);K.cheer=()=>K.fx([0,4,7,12,16],'triangle',.12,.09);
  K.now=()=>ac?ac.currentTime:0;
  const sndUI=()=>{$('wave').style.display=save.sound?'':'none';$('snd').setAttribute('aria-pressed',save.sound);$('snd').setAttribute('aria-label',save.sound?'Sound on':'Sound off')};
  $('snd').onclick=()=>{save.sound=!save.sound;K.store();K.wake();sndUI()};sndUI();

  /* screens */
  K.show=m=>{K.mode=m;$('menu').hidden=m!=='menu';$('title').hidden=m!=='menu';$('hud').hidden=m!=='play'&&m!=='rest';$('over').hidden=m!=='over';$('rest').hidden=m!=='rest';$('snd').style.display=m==='play'||m==='rest'?'none':'grid';
    if(m==='menu'){$('sub').textContent=G.sub(save);$('tally').textContent=G.tally(save);[0,1,2].forEach(i=>$('l'+i).querySelector('i').textContent=save.best[i]?'Best '+save.best[i]:'');G.onMenu&&G.onMenu()}
    document.body.dataset.mode=m};
  const heart='<path d="M12 21C-3 11 4 1 12 7c8-6 15 4 0 14z"/>';
  K.hud=(score,frac,lives,max)=>{$('score').textContent=score;$('bar').firstElementChild.style.transform=`scaleX(${clamp(frac,0,1)})`;$('bar').style.visibility=frac==null?'hidden':'visible';
    $('lives').innerHTML=Array.from({length:max||0},(_,i)=>`<svg viewBox="0 0 24 24" class="${i<lives?'':'x'}">${heart}</svg>`).join('')};
  let tt=0;K.toast=(s,ms=1100)=>{const e=$('toast');e.textContent=s;e.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>e.classList.remove('on'),ms)};
  // End of a round: adds to the family goal and records the best score.
  K.end=({score,added=0,title,lines=''})=>{
    if(K.mode!=='play'&&K.mode!=='rest')return;
    const rec=score>save.best[K.li];if(rec)save.best[K.li]=score;save.prog+=added;K.store();
    $('msg').textContent=rec&&score>0?'New best score!':title;$('pts').textContent=score;
    $('det').textContent=lines+(rec?'':` Best is ${save.best[K.li]}.`);K.cheer();K.show('over')};
  K.begin=i=>{K.li=i;K.wake();$('toast').classList.remove('on');K.show('play');G.begin(i)};
  [0,1,2].forEach(i=>$('l'+i).onclick=()=>K.begin(i));
  const pause=()=>{if(K.mode==='play'){K.show('rest');G.pause&&G.pause()}},go=()=>{K.wake();K.show('play');G.resume&&G.resume()};
  $('pause').onclick=pause;$('resume').onclick=go;$('quit').onclick=()=>G.stop();
  $('again').onclick=()=>K.begin(K.li);$('pass').onclick=()=>{K.wake();K.show('menu')};
  const learnOpen=()=>{$('learn').hidden=false;$('lclose').focus()},learnClose=()=>{$('learn').hidden=true;$('learnbtn').focus()};
  $('learnbtn').onclick=learnOpen;$('lclose').onclick=learnClose;$('learn').onclick=e=>{if(e.target.id==='learn')learnClose()};
  addEventListener('keydown',e=>{if(e.key==='Escape'){if(!$('learn').hidden)learnClose();else if(K.mode==='play')pause();else if(K.mode==='rest')go()}});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
  K.boot=fn=>{const start=d=>{if(d&&d.save){Object.assign(save,d.save)}sndUI();fn&&fn();K.show('menu')};
    window.claude?.hot?.snapshot?.(()=>({save}));
    window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{})};
  return K;
}

const cv=$('c'),g=cv.getContext('2d'),GOAL=108;
// Living beings by number of senses (Jain classification). s = senses.
const B={
 earth:{n:'Clay',s:1,k:'an earth-bodied being'},water:{n:'Water drop',s:1,k:'a water-bodied being'},fire:{n:'Flame',s:1,k:'a fire-bodied being'},air:{n:'Breeze',s:1,k:'an air-bodied being'},plant:{n:'Sprout',s:1,k:'a plant'},
 worm:{n:'Earthworm',s:2},conch:{n:'Conch',s:2,k:'a shell creature'},cowrie:{n:'Cowrie',s:2,k:'a shell creature'},
 ant:{n:'Ant',s:3},termite:{n:'Termite',s:3,k:'a white ant'},centipede:{n:'Centipede',s:3},
 bee:{n:'Bee',s:4},fly:{n:'Fly',s:4},mosquito:{n:'Mosquito',s:4},butterfly:{n:'Butterfly',s:4},scorpion:{n:'Scorpion',s:4},
 cow:{n:'Cow',s:5},fish:{n:'Fish',s:5},parrot:{n:'Parrot',s:5},frog:{n:'Frog',s:5}};
const SENSE=['touch','taste','smell','sight','hearing'];
const HC=['#8fd16a','#ffd166','#ff9f5a','#f27aa3','#86a8ff'];
const LITTLE=['ant','worm','butterfly','frog','bee','centipede'];

let W=400,H=800,k=1,bg=null,S=null,now=0,last=0,bits=[],pops=[];

/* ---------- scenery ---------- */
function size(){const d=Math.min(devicePixelRatio||1,2),w=innerWidth,h=innerHeight;cv.width=w*d;cv.height=h*d;k=h/800;W=w/k;
  bg=document.createElement('canvas');bg.width=cv.width;bg.height=cv.height;const b=bg.getContext('2d');b.scale(k*d,k*d);scene(b);g.setTransform(k*d,0,0,k*d,0,0)}
function scene(b){
  let q=b.createLinearGradient(0,0,0,520);q.addColorStop(0,'#ffcf8a');q.addColorStop(.55,'#ffe7b8');q.addColorStop(1,'#fff6dc');b.fillStyle=q;b.fillRect(0,0,W,H);
  b.fillStyle='#fff3c4';b.beginPath();b.arc(W*.22,330,70,0,T);b.fill();b.fillStyle='#ffd77a';b.beginPath();b.arc(W*.22,330,52,0,T);b.fill();
  const hill=(c,y,a,f,p)=>{b.fillStyle=c;b.beginPath();b.moveTo(0,H);for(let x=0;x<=W+20;x+=20)b.lineTo(x,y+Math.sin(x*f+p)*a);b.lineTo(W+20,H);b.fill()};
  hill('#b6d98a',400,18,.01,1);
  // small white temple on the hill
  const tx=W*.72,ty=392;b.fillStyle='#fffaf0';b.fillRect(tx-46,ty-46,92,46);b.fillRect(tx-58,ty-6,116,8);
  b.beginPath();b.moveTo(tx-30,ty-46);b.quadraticCurveTo(tx-30,ty-120,tx,ty-138);b.quadraticCurveTo(tx+30,ty-120,tx+30,ty-46);b.fill();
  b.beginPath();b.moveTo(tx-48,ty-46);b.quadraticCurveTo(tx-46,ty-84,tx-34,ty-90);b.lineTo(tx-34,ty-46);b.fill();b.beginPath();b.moveTo(tx+48,ty-46);b.quadraticCurveTo(tx+46,ty-84,tx+34,ty-90);b.lineTo(tx+34,ty-46);b.fill();
  b.strokeStyle='#e8d9bf';b.lineWidth=2;for(let i=1;i<6;i++){b.beginPath();b.moveTo(tx-30+i*2,ty-46-i*14);b.lineTo(tx+30-i*2,ty-46-i*14);b.stroke()}
  b.fillStyle='#e8a33a';b.beginPath();b.arc(tx,ty-140,5,0,T);b.fill();b.strokeStyle='#8a5a2a';b.lineWidth=2;b.beginPath();b.moveTo(tx,ty-140);b.lineTo(tx,ty-176);b.stroke();
  b.fillStyle='#d8323a';b.beginPath();b.moveTo(tx,ty-176);b.lineTo(tx+26,ty-170);b.lineTo(tx,ty-164);b.fill();b.fillStyle='#fffaf0';b.beginPath();b.moveTo(tx,ty-166);b.lineTo(tx+22,ty-161);b.lineTo(tx,ty-156);b.fill();
  b.fillStyle='#c98a4a';b.fillRect(tx-12,ty-30,24,30);b.beginPath();b.arc(tx,ty-30,12,Math.PI,0);b.fill();
  hill('#7cc06a',440,14,.014,2);hill('#4f9e54',480,10,.02,0);
  b.fillStyle='#3d8a4a';b.fillRect(0,500,W,H);
  // path
  b.fillStyle='#d9b27c';b.beginPath();b.moveTo(0,560);b.quadraticCurveTo(W*.5,530,W,565);b.lineTo(W,700);b.quadraticCurveTo(W*.5,730,0,705);b.fill();
  b.fillStyle='#c79e66';for(let i=0;i<30;i++){b.beginPath();b.ellipse((i*97)%W,580+(i*53)%110,5+(i%3)*2,3,0,0,T);b.fill()}
  b.strokeStyle='#2f7a3d';b.lineWidth=3;for(let x=5;x<W;x+=19){b.beginPath();b.moveTo(x,508+(x%7));b.lineTo(x-4,496+(x%7));b.moveTo(x,508+(x%7));b.lineTo(x+4,494+(x%7));b.stroke()}
}
// family garden: one flower per being helped, up to 108
function garden(n){
  for(let i=0;i<Math.min(n,GOAL);i++){const x=((i*73.7)%1)*0+((i*61)%97)/97*W,y=500+((i*37)%29)+ (i%3)*14,c=['#ff6b8a','#ffd36b','#ffffff','#b48cff','#ff9f5a'][i%5],r=5+(i%3);
    g.strokeStyle='#2f7a3d';g.lineWidth=2;g.beginPath();g.moveTo(x,y);g.lineTo(x,y-12);g.stroke();
    g.fillStyle=c;for(let p=0;p<5;p++){g.beginPath();g.arc(x+Math.cos(p*T/5)*r*.8,y-12+Math.sin(p*T/5)*r*.8,r*.6,0,T);g.fill()}g.fillStyle='#ffb000';g.beginPath();g.arc(x,y-12,r*.45,0,T);g.fill()}
}

/* ---------- beings ---------- */
function eyes(x,y,gap,r,happy){g.fillStyle='#1d1420';if(happy){g.strokeStyle='#1d1420';g.lineWidth=r*.7;g.lineCap='round';for(const s of[-1,1]){g.beginPath();g.arc(x+s*gap,y+r*.4,r,Math.PI*1.15,Math.PI*1.85);g.stroke()}return}
  for(const s of[-1,1]){g.beginPath();g.arc(x+s*gap,y,r,0,T);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(x+s*gap+r*.3,y-r*.35,r*.35,0,T);g.fill();g.fillStyle='#1d1420'}}
function smile(x,y,w){g.strokeStyle='#1d1420';g.lineWidth=2.5;g.lineCap='round';g.beginPath();g.arc(x,y-w*.4,w,Math.PI*.2,Math.PI*.8);g.stroke()}
function legs(xs,y,len,c){g.strokeStyle=c;g.lineWidth=3;g.lineCap='round';for(const x of xs)for(const s of[-1,1]){g.beginPath();g.moveTo(x,y);g.lineTo(x+s*4,y+len*.6);g.lineTo(x+s*7,y+len);g.stroke()}}
function wings(x,y,c,sc,t){const f=calm?1:.75+Math.abs(Math.sin(t*18))*.35;g.fillStyle=c;for(const s of[-1,1]){g.save();g.translate(x,y);g.scale(s,f);g.beginPath();g.ellipse(10,-10,12*sc,7*sc,-.6,0,T);g.fill();g.restore()}}
function being(id,x,y,s,t,happy){
  g.save();g.translate(x,y);g.scale(s,s);const bob=calm?0:Math.sin(t*4+x)*2;g.translate(0,bob);g.lineJoin='round';
  g.fillStyle='#0002';g.beginPath();g.ellipse(0,30,30,6,0,0,T);g.fill();
  switch(id){
  case 'earth':g.fillStyle='#a8643a';g.beginPath();[1,.9,1.05,.92,1,.95,1.06,.9].forEach((m,i)=>g.lineTo(Math.cos(i*T/8)*30*m,8+Math.sin(i*T/8)*22*m));g.closePath();g.fill();g.fillStyle='#c98455';g.beginPath();g.ellipse(-8,-2,10,6,-.3,0,T);g.fill();eyes(0,6,9,4,happy);smile(0,18,6);break;
  case 'water':g.fillStyle='#4fb3ff';g.beginPath();g.moveTo(0,-30);g.bezierCurveTo(14,-10,26,4,26,14);g.arc(0,14,26,0,Math.PI);g.bezierCurveTo(-26,4,-14,-10,0,-30);g.fill();g.fillStyle='#bfe6ff';g.beginPath();g.ellipse(-10,4,5,9,.3,0,T);g.fill();eyes(0,12,9,4,happy);smile(0,24,6);break;
  case 'fire':g.fillStyle='#ff6a2b';g.beginPath();g.moveTo(0,-34);g.bezierCurveTo(10,-14,28,-6,24,14);g.arc(0,14,24,0,Math.PI);g.bezierCurveTo(-26,-2,-12,-10,0,-34);g.fill();g.fillStyle='#ffd23f';g.beginPath();g.moveTo(0,-6);g.bezierCurveTo(8,4,14,10,13,18);g.arc(0,18,13,0,Math.PI);g.bezierCurveTo(-13,10,-6,4,0,-6);g.fill();eyes(0,12,8,3.5,happy);smile(0,22,5);break;
  case 'air':g.strokeStyle='#ffffff';g.lineWidth=8;g.lineCap='round';g.beginPath();g.arc(0,4,24,Math.PI*.9,Math.PI*2.4);g.stroke();g.lineWidth=6;g.strokeStyle='#cfefff';g.beginPath();g.arc(4,6,12,Math.PI,Math.PI*2.6);g.stroke();g.beginPath();g.moveTo(-34,22);g.lineTo(10,22);g.stroke();eyes(0,2,8,3.5,happy);break;
  case 'plant':g.strokeStyle='#3f8f3a';g.lineWidth=5;g.beginPath();g.moveTo(0,30);g.lineTo(0,-4);g.stroke();g.fillStyle='#6cc24a';for(const s of[-1,1]){g.beginPath();g.ellipse(s*14,-12,16,9,s*-.5,0,T);g.fill()}g.fillStyle='#8b5a2b';g.beginPath();g.ellipse(0,28,20,7,0,0,T);g.fill();eyes(0,-12,13,3.5,happy);break;
  case 'worm':g.strokeStyle='#e9839a';g.lineWidth=14;g.lineCap='round';g.beginPath();g.moveTo(-30,22);for(let i=0;i<=6;i++)g.lineTo(-30+i*9,18+Math.sin(i*1.3+(calm?0:t*5))*6);g.stroke();g.fillStyle='#e9839a';g.beginPath();g.arc(26,8,12,0,T);g.fill();eyes(26,6,5,2.5,happy);break;
  case 'conch':g.fillStyle='#fbe8d6';g.beginPath();g.moveTo(-26,20);g.quadraticCurveTo(-30,-10,0,-26);g.quadraticCurveTo(10,-30,14,-20);g.quadraticCurveTo(34,6,22,24);g.quadraticCurveTo(0,30,-26,20);g.fill();g.strokeStyle='#e0a986';g.lineWidth=3;for(let i=0;i<3;i++){g.beginPath();g.moveTo(-18+i*8,-12+i*10);g.quadraticCurveTo(4,-18+i*10,18,-4+i*9);g.stroke()}g.fillStyle='#f6b0a0';g.beginPath();g.ellipse(14,14,8,10,.4,0,T);g.fill();eyes(-4,8,7,3,happy);break;
  case 'cowrie':g.fillStyle='#f4dcae';g.beginPath();g.ellipse(0,8,26,20,0,0,T);g.fill();g.fillStyle='#d9a868';[[-10,0],[6,-6],[12,6],[-4,12]].forEach(([a,c])=>{g.beginPath();g.arc(a,c,3,0,T);g.fill()});g.strokeStyle='#8a5a2a';g.lineWidth=3;g.beginPath();g.moveTo(-14,20);g.quadraticCurveTo(0,24,14,20);g.stroke();eyes(0,4,9,3.5,happy);break;
  case 'ant':case 'termite':{const c=id==='ant'?'#3a2318':'#f1e3c6',e=id==='ant'?'#fff':'#1d1420';legs([-12,0,10],14,16,c);g.fillStyle=c;g.beginPath();g.ellipse(-20,10,13,10,0,0,T);g.ellipse(0,10,8,7,0,0,T);g.fill();g.beginPath();g.arc(16,4,12,0,T);g.fill();
    g.strokeStyle=c;g.lineWidth=2.5;g.beginPath();g.moveTo(20,-6);g.quadraticCurveTo(24,-20,32,-20);g.moveTo(14,-7);g.quadraticCurveTo(14,-20,6,-22);g.stroke();
    g.fillStyle=e;g.beginPath();g.arc(13,2,3.2,0,T);g.arc(21,2,3.2,0,T);g.fill();if(id==='termite'){g.fillStyle='#fff';g.beginPath();g.arc(14,1,1,0,T);g.arc(22,1,1,0,T);g.fill()}break}
  case 'centipede':{g.fillStyle='#c2502e';for(let i=0;i<6;i++){const xx=-28+i*10,yy=16+Math.sin(i+(calm?0:t*8))*2;legs([xx],yy+2,10,'#7a2e18');g.fillStyle='#c2502e';g.beginPath();g.arc(xx,yy,7,0,T);g.fill()}g.beginPath();g.arc(32,10,10,0,T);g.fill();g.strokeStyle='#7a2e18';g.lineWidth=2;g.beginPath();g.moveTo(36,2);g.lineTo(44,-8);g.moveTo(30,1);g.lineTo(30,-10);g.stroke();eyes(32,8,4,2.4,happy);break}
  case 'bee':wings(0,-2,'#dff3ffcc',1,t);g.fillStyle='#ffc928';g.beginPath();g.ellipse(0,10,24,16,0,0,T);g.fill();g.fillStyle='#2a1a10';g.fillRect(-6,-5,6,30);g.fillRect(8,-4,5,28);g.beginPath();g.moveTo(-24,10);g.lineTo(-32,12);g.lineTo(-24,15);g.fill();g.fillStyle='#ffc928';g.beginPath();g.arc(22,6,10,0,T);g.fill();eyes(22,5,4,2.4,happy);break;
  case 'fly':wings(0,0,'#dff3ffcc',.9,t);g.fillStyle='#3b4a52';g.beginPath();g.ellipse(-4,12,18,12,0,0,T);g.fill();legs([-6,4],18,10,'#3b4a52');g.fillStyle='#3b4a52';g.beginPath();g.arc(16,8,10,0,T);g.fill();g.fillStyle='#c0392b';g.beginPath();g.arc(13,5,5,0,T);g.arc(21,5,5,0,T);g.fill();break;
  case 'mosquito':wings(0,-4,'#dff3ffaa',.8,t);g.strokeStyle='#5a4a40';g.lineWidth=2;for(const x of[-10,0,10]){g.beginPath();g.moveTo(x,14);g.lineTo(x-8,30);g.moveTo(x,14);g.lineTo(x+8,30);g.stroke()}g.fillStyle='#6a5a4e';g.beginPath();g.ellipse(-8,12,18,6,.15,0,T);g.fill();g.beginPath();g.arc(14,8,7,0,T);g.fill();g.beginPath();g.moveTo(20,10);g.lineTo(34,16);g.stroke();eyes(14,7,3,1.8,happy);break;
  case 'butterfly':{const f=calm?1:.55+Math.abs(Math.sin(t*6))*.45;for(const s of[-1,1]){g.save();g.scale(s*f,1);g.fillStyle='#ff8a3d';g.beginPath();g.ellipse(16,-6,18,14,-.4,0,T);g.fill();g.fillStyle='#ffd36b';g.beginPath();g.ellipse(12,16,11,9,.4,0,T);g.fill();g.fillStyle='#fffaf0';g.beginPath();g.arc(20,-8,4,0,T);g.fill();g.restore()}
    g.fillStyle='#3a2318';g.beginPath();g.ellipse(0,4,4,18,0,0,T);g.fill();g.strokeStyle='#3a2318';g.lineWidth=2;g.beginPath();g.moveTo(-2,-12);g.quadraticCurveTo(-8,-24,-12,-24);g.moveTo(2,-12);g.quadraticCurveTo(8,-24,12,-24);g.stroke();break}
  case 'scorpion':{g.strokeStyle='#8a5a2a';g.lineWidth=7;g.lineCap='round';g.beginPath();g.moveTo(-14,14);g.quadraticCurveTo(-36,10,-34,-12);g.quadraticCurveTo(-30,-28,-16,-20);g.stroke();g.fillStyle='#5a3a1a';g.beginPath();g.moveTo(-16,-20);g.lineTo(-8,-24);g.lineTo(-12,-14);g.fill();legs([-6,4,12],18,12,'#8a5a2a');
    g.fillStyle='#a8703a';g.beginPath();g.ellipse(4,14,20,11,0,0,T);g.fill();for(const s of[-1,1]){g.beginPath();g.ellipse(26,14+s*12,8,5,s*.4,0,T);g.fill()}eyes(14,8,5,2.6,happy);break}
  case 'cow':g.fillStyle='#fffaf0';g.beginPath();g.ellipse(-8,10,30,20,0,0,T);g.fill();g.fillStyle='#5a3a2a';g.beginPath();g.ellipse(-14,4,10,8,.4,0,T);g.fill();g.fillStyle='#fffaf0';for(const x of[-28,-18,2,12])g.fillRect(x,22,7,14);
    g.beginPath();g.ellipse(22,-4,16,15,0,0,T);g.fill();g.fillStyle='#f2b9a6';g.beginPath();g.ellipse(28,6,11,8,0,0,T);g.fill();g.fillStyle='#e8d6b0';g.beginPath();g.moveTo(12,-16);g.lineTo(8,-28);g.lineTo(16,-18);g.moveTo(30,-16);g.lineTo(36,-28);g.lineTo(28,-18);g.fill();eyes(21,-7,6,2.8,happy);break;
  case 'fish':g.fillStyle='#ff8a3d';g.beginPath();g.moveTo(-24,8);g.lineTo(-38,-6);g.lineTo(-38,22);g.closePath();g.fill();g.beginPath();g.ellipse(0,8,26,16,0,0,T);g.fill();g.fillStyle='#ffd36b';g.beginPath();g.ellipse(-2,12,14,7,0,0,T);g.fill();g.fillStyle='#ff8a3d';g.beginPath();g.moveTo(-6,-6);g.lineTo(6,-18);g.lineTo(10,-6);g.fill();eyes(14,4,0,4,happy);break;
  case 'parrot':g.fillStyle='#2fae5a';g.beginPath();g.ellipse(0,8,16,22,0,0,T);g.fill();g.beginPath();g.moveTo(-6,26);g.lineTo(-14,42);g.lineTo(2,28);g.fill();g.fillStyle='#1f8a44';g.beginPath();g.ellipse(-6,10,9,16,.2,0,T);g.fill();g.fillStyle='#2fae5a';g.beginPath();g.arc(4,-14,13,0,T);g.fill();g.fillStyle='#e0453a';g.beginPath();g.moveTo(14,-16);g.quadraticCurveTo(26,-14,18,-4);g.lineTo(13,-8);g.fill();eyes(6,-16,0,3.2,happy);break;
  case 'frog':g.fillStyle='#5cc24a';g.beginPath();g.ellipse(0,14,26,16,0,0,T);g.fill();for(const s of[-1,1]){g.beginPath();g.arc(s*12,-2,10,0,T);g.fill()}g.fillStyle='#3f9a35';for(const s of[-1,1]){g.beginPath();g.ellipse(s*24,26,10,5,0,0,T);g.fill()}eyes(0,-3,12,4.5,happy);smile(0,18,9);break;
  }
  g.restore();
}
function senseIcon(i,x,y,r){g.save();g.translate(x,y);g.strokeStyle=g.fillStyle='#2b1a08';g.lineWidth=r*.18;g.lineCap='round';g.lineJoin='round';
  if(i===0){g.beginPath();g.arc(0,r*.25,r*.5,0,T);g.fill();for(let f=-1.5;f<=1.5;f++){g.beginPath();g.moveTo(f*r*.28,r*.05);g.lineTo(f*r*.34,-r*.8);g.stroke()}}
  if(i===1){g.beginPath();g.ellipse(0,0,r*.85,r*.5,0,0,T);g.stroke();g.fillStyle='#e8546a';g.beginPath();g.ellipse(0,r*.15,r*.35,r*.3,0,0,T);g.fill()}
  if(i===2){g.beginPath();g.moveTo(0,-r*.8);g.quadraticCurveTo(r*.1,r*.2,r*.5,r*.4);g.quadraticCurveTo(r*.1,r*.75,-r*.45,r*.45);g.stroke()}
  if(i===3){g.beginPath();g.moveTo(-r*.9,0);g.quadraticCurveTo(0,-r*.8,r*.9,0);g.quadraticCurveTo(0,r*.8,-r*.9,0);g.stroke();g.beginPath();g.arc(0,0,r*.3,0,T);g.fill()}
  if(i===4){g.beginPath();g.arc(r*.05,-r*.1,r*.55,Math.PI*1.05,Math.PI*.55);g.quadraticCurveTo(-r*.2,r*.8,-r*.45,r*.7);g.stroke();g.beginPath();g.arc(r*.05,-r*.1,r*.22,Math.PI,Math.PI*.3);g.stroke()}
  g.restore()}

/* ---------- homes ---------- */
function homes(){const n=S.li===1?4:5,first=S.li===1?2:1,gap=8,m=12,w=(W-m*2-gap*(n-1))/n,hh=Math.min(130,w*1.25),y=790-hh;
  return Array.from({length:n},(_,i)=>({s:first+i,x:m+i*(w+gap),y,w,h:hh}))}
function drawHomes(){for(const h of S.homes){const hot=S.flash&&S.flash.s===h.s;g.fillStyle='#0003';rr(h.x,h.y+6,h.w,h.h,16);g.fill();g.fillStyle=hot?(S.flash.ok?'#fffaf0':'#ffb3b3'):HC[h.s-1];rr(h.x,h.y,h.w,h.h,16);g.fill();
  g.fillStyle='#2b1a08';g.textAlign='center';g.font=`800 ${Math.min(48,h.w*.45)}px Fraunces,Nunito,sans-serif`;g.fillText(h.s,h.x+h.w/2,h.y+h.h*.42);
  const r=Math.min(9,(h.w-10)/(h.s*2.3));for(let i=0;i<h.s;i++){const per=h.s>3?3:h.s,row=Math.floor(i/per),col=i%per,cnt=row?h.s-per:per;senseIcon(i,h.x+h.w/2+(col-(cnt-1)/2)*r*2.4,h.y+h.h*.62+row*r*2.4,r)}
  g.font=`800 ${Math.min(13,h.w*.13)}px Nunito,sans-serif`;g.fillText(h.s===1?'sense':'senses',h.x+h.w/2,h.y+h.h-8)}}
function rr(x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
function burst(x,y,n,cs){for(let i=0;i<(calm?4:n);i++)bits.push({x,y,vx:rnd(-170,170),vy:rnd(-300,-60),a:rnd(.5,1),c:cs[i%cs.length],r:rnd(3,7)})}
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;u.pitch=1.1;speechSynthesis.speak(u)}catch(e){}}
const plural=(n,w)=>n===1?w:w+'s';

/* ---------- game ---------- */
const LV=[{time:45},{time:60,lives:3},{time:75,lives:3}];
const NUM=['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve'];
const G={key:'jiva-garden-1',name:'Jiva garden',
  levels:['Tap little friends to carry them to safety','Sort each being by its senses','Faster, with all five groups'],
  sub:s=>s.prog>=GOAL?'All living beings help one another':'A jiva is a living being. Every one you help adds a flower.',
  tally:s=>s.prog>=GOAL?`Your family helped ${s.prog} beings and grew all 108 flowers`:s.prog?`${s.prog} of 108 flowers in your garden`:'Who’s helping first?',
  learn:`<p><b>Ahimsa</b> means not harming any living being. Jainism teaches that every <b>jiva</b> (soul) wants to live, even the tiniest one.</p>
<p>Jain teaching groups living beings by how many senses they have:</p>
<ul><li><b>1 sense</b> (touch): earth, water, fire, air and plant beings</li><li><b>2 senses</b> (touch, taste): worms and shell creatures like conches and cowries</li><li><b>3 senses</b> (+ smell): ants, termites, centipedes</li><li><b>4 senses</b> (+ sight): bees, flies, mosquitoes, butterflies, scorpions</li><li><b>5 senses</b> (+ hearing): animals, birds, fish and people</li></ul>
<p>This is why Jain monks and nuns walk carefully, gently sweep where they sit with a soft woollen broom or a peacock-feather whisk, and use water sparingly.</p>
<p>The family garden has 108 flowers. Jains often count 108 beads on a prayer mala, one for each of the 108 virtues of the five supreme beings honoured in the Navkar Mantra.</p>
<p>An old Jain teaching from the Tattvartha Sutra says that all souls help one another.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish()};
const K=makeKit(G);

function begin(i){S={li:i,t:0,score:0,helped:0,lives:LV[i].lives||0,streak:0,list:[],cur:null,homes:null,flash:null,next:.4,saved:[],qn:0};bits=[];pops=[];
  if(i){S.homes=homes();nextQ()}else pops.push({x:W/2,y:300,s:'Tap a friend on the path!',a:2.5,z:32});hud()}
function hud(){const L=LV[S.li];K.hud(S.score,1-S.t/L.time,S.lives,L.lives||0)}
function pool(){return Object.keys(B).filter(id=>S.li===2||B[id].s>1)}
function nextQ(){let ids=pool(),id;do id=pick(ids);while(S.cur&&id===S.cur.id&&ids.length>1);
  const lim=S.li===2?Math.max(3.2,6-S.qn*.18):0;S.qn++;S.cur={id,t0:S.t,lim,x:W/2,y:330,fx:W/2,fy:330,go:0};say(B[id].n)}
function answer(s){const c=S.cur;if(!c||c.go)return;const ok=B[c.id].s===s,dt=S.t-c.t0,h=S.homes.find(h=>h.s===B[c.id].s);
  c.go=1;c.ok=ok;c.tx=h.x+h.w/2;c.ty=h.y+20;c.tg=0;S.flash={s,ok,a:.5};
  if(ok){S.streak++;S.helped++;const m=S.li===2?Math.min(3,1+Math.floor(S.streak/5)):1,p=(10+(dt<(S.li===2?2:3)?5:0))*m;S.score+=p;K.great();burst(c.tx,c.ty,12,HC);
    pops.push({x:c.tx,y:h.y-20,s:'+'+p,a:.9,z:32});if(S.li===2&&S.streak%5===0&&S.streak<=10)pops.push({x:W/2,y:250,s:`${m}× points!`,a:1.3,z:40})}
  else{S.streak=0;S.lives--;K.bad();const b=B[c.id],sn=SENSE.slice(0,b.s).join(', ').replace(/, ([^,]*)$/,' and $1');
    pops.push({x:W/2,y:230,s:`${b.n}: ${b.s} ${plural(b.s,'sense')}`,a:2.2,z:34});pops.push({x:W/2,y:268,s:sn,a:2.2,z:22});say(`${b.k?'A '+b.n.toLowerCase()+' is '+b.k+' with':'The '+b.n.toLowerCase()+' has'} ${NUM[b.s]} ${plural(b.s,'sense')}`)}
  hud()}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  const before=K.save.prog,full=before<GOAL&&before+s.helped>=GOAL;
  K.end({score:s.score,added:s.helped,title:s.li===0?'What a kind helper!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.helped} ${plural(s.helped,'being')} helped, ${s.helped} new ${plural(s.helped,'flower')}.`+(full?' Your garden has all 108 flowers!':'')})}

function step(d){
  S.t+=d;const L=LV[S.li];
  if(S.li===0){S.next-=d;if(S.next<=0&&S.list.length<4&&S.t<L.time-2){const dir=Math.random()<.5?1:-1;S.list.push({id:pick(LITTLE),x:dir>0?-40:W+40,y:rnd(590,680),dir,v:rnd(26,46),lift:0});S.next=rnd(1.2,2)}
    for(const o of S.list){if(o.lift){o.lift+=d*1.4;o.x+=(o.tx-o.x)*Math.min(1,d*3);o.y+=(o.ty-o.y)*Math.min(1,d*3)}else o.x+=o.dir*o.v*d}
    S.list=S.list.filter(o=>{if(o.lift>=1){S.saved.push(o);return false}return o.lift||(o.x>-60&&o.x<W+60)})}
  else{const c=S.cur;if(c){if(c.go){c.tg+=d*2.2;const q=Math.min(1,c.tg);c.x=c.fx+(c.tx-c.fx)*q;c.y=c.fy+(c.ty-c.fy)*q-Math.sin(q*Math.PI)*120;if(c.tg>=(c.ok?1:1.9)){S.cur=null;if(S.lives<=0)return finish();nextQ()}}
      else if(c.lim&&S.t-c.t0>c.lim){K.toast('Too slow!');answerTimeout()}}
    if(S.flash){S.flash.a-=d;if(S.flash.a<=0)S.flash=null}}
  hud();if(S.t>=L.time&&(!S.cur||!S.cur.go))finish()}
function answerTimeout(){const c=S.cur;answer(B[c.id].s===1?2:1)}
function frame(ts){const d=Math.min(.04,(ts-last)/1000||0);last=ts;if(K.mode!=='rest')now+=d;
  if(S&&K.mode==='play')step(d);
  if(K.mode!=='rest'){for(const b of bits){b.x+=b.vx*d;b.y+=b.vy*d;b.vy+=650*d;b.a-=d}bits=bits.filter(b=>b.a>0);for(const q of pops){q.a-=d;q.y-=24*d}pops=pops.filter(q=>q.a>0)}
  g.drawImage(bg,0,0,W,H);garden(K.save.prog+(S?S.helped:0));
  if(S&&(K.mode==='play'||K.mode==='rest')){
    if(S.li===0){for(const o of S.saved)being(o.id,o.tx,o.ty,.42,now,1);for(const o of S.list)being(o.id,o.x,o.y,o.lift?.8-o.lift*.3:.8,now,!!o.lift);
      g.fillStyle='#fffaf0';g.font='800 34px Fraunces,Nunito,sans-serif';g.textAlign='center';g.fillText(`${S.helped} ${plural(S.helped,'friend')} safe`,W/2,770)}
    else{drawHomes();const c=S.cur;if(c){
      if(!c.go){g.fillStyle='#fffaf0cc';g.beginPath();g.ellipse(c.x,c.y+34,70,16,0,0,T);g.fill();
        g.fillStyle='#2b1a08';g.textAlign='center';g.font='800 34px Fraunces,Nunito,sans-serif';g.fillText(B[c.id].n,W/2,c.y-80);
        if(c.lim){const f=1-(S.t-c.t0)/c.lim;g.strokeStyle='#2b1a0833';g.lineWidth=8;g.beginPath();g.arc(c.x,c.y,64,0,T);g.stroke();g.strokeStyle=f<.35?'#d8323a':'#ff9933';g.beginPath();g.arc(c.x,c.y,64,-Math.PI/2,-Math.PI/2+T*f);g.stroke()}}
      being(c.id,c.x,c.y,c.go?1.3-c.tg*.5:1.6,now,c.go&&c.ok);
      if(!c.go){g.fillStyle='#2b1a08';g.font='800 17px Nunito,sans-serif';g.fillText('How many senses?',W/2,S.homes[0].y-14)}}}}
  else{const t=now;['ant','butterfly','water','cow','plant'].forEach((id,i)=>being(id,W*(.14+i*.18),($('menu').getBoundingClientRect().top/k||600)-40-(i%2)*30,.85,t,1))}
  for(const b of bits){g.globalAlpha=Math.min(1,b.a*2);g.fillStyle=b.c;g.fillRect(b.x-b.r/2,b.y-b.r/2,b.r,b.r*1.3)}g.globalAlpha=1;
  g.textAlign='center';g.lineJoin='round';for(const q of pops){g.globalAlpha=Math.min(1,q.a*3);g.font=`800 ${q.z}px Fraunces,Nunito,sans-serif`;g.lineWidth=7;g.strokeStyle='#1d5b3a';const tw=q.s.length*q.z*.26,x=clamp(q.x,tw,W-tw);g.strokeText(q.s,x,q.y);g.fillStyle='#fffaf0';g.fillText(q.s,x,q.y)}g.globalAlpha=1;
  requestAnimationFrame(frame)}

cv.addEventListener('pointerdown',e=>{if(!S||K.mode!=='play')return;const x=e.clientX/k,y=e.clientY/k;
  if(S.li===0){let best=null,bd=60;for(const o of S.list){if(o.lift)continue;const dd=Math.hypot(o.x-x,o.y-y);if(dd<bd){bd=dd;best=o}}
    if(best){best.lift=.01;best.tx=rnd(30,W-30);best.ty=rnd(505,540);S.helped++;S.score++;K.fx([S.helped%12]);say(NUM[S.helped]||String(S.helped));burst(best.x,best.y,10,['#ff6b8a','#ffd36b','#fffaf0']);pops.push({x:best.x,y:best.y-40,s:String(S.helped),a:.9,z:38});hud()}}
  else{const h=S.homes.find(h=>x>=h.x&&x<=h.x+h.w&&y>=h.y-10&&y<=h.y+h.h);if(h)answer(h.s)}});
addEventListener('keydown',e=>{if(S&&K.mode==='play'&&S.li&&/^[1-5]$/.test(e.key)&&S.homes.some(h=>h.s===+e.key))answer(+e.key)});
addEventListener('resize',()=>{size();if(S&&S.homes)S.homes=homes()});
K.boot(()=>{size();requestAnimationFrame(frame)});
}
