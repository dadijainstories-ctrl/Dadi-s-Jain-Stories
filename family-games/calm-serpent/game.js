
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

const cv=$('c'),g=cv.getContext('2d'),GOAL=250;
// The four passions (kashayas) and the virtues that overcome them.
const P=[{id:'anger',name:'Anger',cure:'Forgiveness',c:'#e8453a',cc:'#ffd2c8'},{id:'pride',name:'Pride',cure:'Humility',c:'#9b5bd6',cc:'#e6d4ff'},
         {id:'deceit',name:'Trickery',cure:'Honesty',c:'#5a7a8a',cc:'#d4ecf4'},{id:'greed',name:'Greed',cure:'Contentment',c:'#e0a020',cc:'#fff0c0'}];
const CURE_SVG={anger:'<path d="M18 30q-8-6-8-13a6 6 0 0 1 8-6 6 6 0 0 1 8 6q0 7-8 13z" fill="#e8546a"/>',pride:'<path d="M18 30l-10-8h20zM8 20q10-14 20 0" fill="none" stroke="#6a3aa0" stroke-width="3"/><circle cx="18" cy="12" r="4" fill="#6a3aa0"/>',
 deceit:'<circle cx="18" cy="18" r="11" fill="none" stroke="#2a5a6a" stroke-width="3"/><path d="M12 18l4 4 8-9" fill="none" stroke="#2a5a6a" stroke-width="3" stroke-linecap="round"/>',greed:'<path d="M8 20q10 12 20 0" fill="none" stroke="#8a6a10" stroke-width="3" stroke-linecap="round"/><circle cx="12" cy="13" r="2.5" fill="#8a6a10"/><circle cx="24" cy="13" r="2.5" fill="#8a6a10"/>'};
let W=400,H=800,k=1,S=null,now=0,last=0,bits=[],pops=[],floor=680;
function size(){const d=Math.min(devicePixelRatio||1,2);cv.width=innerWidth*d;cv.height=innerHeight*d;k=innerHeight/800;W=innerWidth/k;g.setTransform(k*d,0,0,k*d,0,0);measure()}
function measure(){const c=$('ctl');const h=(S&&S.li&&K.mode!=='menu'&&K.mode!=='over'&&c.offsetHeight)||0;floor=(innerHeight-h)/k-80}
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}
const lerp=(a,b,t)=>a+(b-a)*t;
const mix=(c1,c2,t)=>{const p=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),A=p(c1),B=p(c2);return`rgb(${A.map((v,i)=>Math.round(lerp(v,B[i],t))).join(',')})`};

/* ---------- drawing ---------- */
function forest(){let q=g.createLinearGradient(0,0,0,H);q.addColorStop(0,'#0f2a1a');q.addColorStop(.6,'#1e4a2c');q.addColorStop(1,'#2a5a34');g.fillStyle=q;g.fillRect(0,0,W,H);
  g.fillStyle='#0a1f12';for(let i=0;i<9;i++){const x=(i*113)%W,h=180+(i*37)%120;g.beginPath();g.moveTo(x-40,360);g.lineTo(x,360-h);g.lineTo(x+40,360);g.fill()}
  g.fillStyle='#8a6a3a';g.beginPath();g.ellipse(W/2,360,120,26,0,0,T);g.fill();g.fillStyle='#a07a44';g.beginPath();g.moveTo(W/2-90,360);g.quadraticCurveTo(W/2,280,W/2+90,360);g.fill();
  g.fillStyle='#2a1a0e';[[-30,340],[10,330],[44,346]].forEach(([dx,y])=>{g.beginPath();g.ellipse(W/2+dx,y,8,5,0,0,T);g.fill()})}
function serpent(calm,t){const body=mix('#d8323a','#4fae5a',calm),belly=mix('#ffb09a','#d8f0b0',calm),sw=calm>.95?0:Math.sin(t*2)*6;
  g.save();g.translate(W/2,280);g.lineCap='round';g.strokeStyle=body;g.lineWidth=34;g.beginPath();g.moveTo(-110,70);g.quadraticCurveTo(-60,30,0,60);g.quadraticCurveTo(60,90,90,50);g.stroke();
  g.lineWidth=28;g.beginPath();g.moveTo(0,60);g.quadraticCurveTo(sw,10,0,-40);g.stroke();
  g.fillStyle=body;g.beginPath();g.ellipse(sw*.5,-70,54*(1-calm*.25),46,0,0,T);g.fill();g.fillStyle=belly;g.beginPath();g.ellipse(sw*.5,-62,26,30,0,0,T);g.fill();
  g.fillStyle=body;g.beginPath();g.ellipse(sw*.5,-104,24,18,0,0,T);g.fill();
  const ex=sw*.5;if(calm>.6){g.strokeStyle='#1a1406';g.lineWidth=3.5;for(const s of[-1,1]){g.beginPath();g.arc(ex+s*10,-106,5,Math.PI*1.1,Math.PI*1.9);g.stroke()}g.beginPath();g.arc(ex,-96,7,.3,Math.PI-.3);g.stroke()}
  else{g.fillStyle='#fff';for(const s of[-1,1]){g.beginPath();g.arc(ex+s*10,-106,5.5,0,T);g.fill()}g.fillStyle=calm<.3?'#d8323a':'#1a1406';for(const s of[-1,1]){g.beginPath();g.arc(ex+s*10,-105,3,0,T);g.fill()}
    g.strokeStyle='#1a1406';g.lineWidth=3;for(const s of[-1,1]){g.beginPath();g.moveTo(ex+s*4,-113);g.lineTo(ex+s*16,-109+(calm<.3?-4:0));g.stroke()}
    if(calm<.5){g.strokeStyle='#d8323a';g.lineWidth=2;g.beginPath();g.moveTo(ex,-90);g.lineTo(ex,-80);g.lineTo(ex-4,-74);g.moveTo(ex,-80);g.lineTo(ex+4,-74);g.stroke()}}
  g.restore()}
function light(t){const y=floor,r=46+(calm?0:Math.sin(t*2)*3);const q=g.createRadialGradient(W/2,y,4,W/2,y,r*2.4);q.addColorStop(0,'#fff6c0');q.addColorStop(.35,'#ffd86b99');q.addColorStop(1,'#ffd86b00');g.fillStyle=q;g.beginPath();g.arc(W/2,y,r*2.4,0,T);g.fill();
  g.fillStyle='#f4fbe8';for(let i=0;i<8;i++){const a=i*T/8;g.beginPath();g.ellipse(W/2+Math.cos(a)*22,y+18+Math.sin(a)*6,13,6,a,0,T);g.fill()}g.fillStyle='#ffe9a0';g.beginPath();g.arc(W/2,y,18,0,T);g.fill()}
function icon(id,x,y,r){g.save();g.translate(x,y);g.lineCap='round';g.lineJoin='round';
  if(id==='anger'){g.fillStyle='#ffd86b';g.beginPath();g.moveTo(0,-r*.7);g.quadraticCurveTo(r*.6,-r*.1,r*.4,r*.4);g.quadraticCurveTo(0,r*.7,-r*.4,r*.4);g.quadraticCurveTo(-r*.6,-r*.1,0,-r*.7);g.fill()}
  if(id==='pride'){g.fillStyle='#ffd86b';g.beginPath();g.moveTo(-r*.55,r*.35);g.lineTo(-r*.55,-r*.35);g.lineTo(-r*.25,0);g.lineTo(0,-r*.5);g.lineTo(r*.25,0);g.lineTo(r*.55,-r*.35);g.lineTo(r*.55,r*.35);g.closePath();g.fill()}
  if(id==='deceit'){g.fillStyle='#f4fbe8';g.beginPath();g.ellipse(0,0,r*.6,r*.35,0,0,T);g.fill();g.fillStyle='#1a1406';g.beginPath();g.ellipse(-r*.25,-r*.02,r*.12,r*.08,0,0,T);g.ellipse(r*.25,-r*.02,r*.12,r*.08,0,0,T);g.fill()}
  if(id==='greed'){g.fillStyle='#fff0c0';g.beginPath();g.arc(0,r*.1,r*.45,0,T);g.fill();g.fillStyle='#8a6a10';g.font=`800 ${r*.6}px Nunito,sans-serif`;g.textAlign='center';g.fillText('$',0,r*.32)}
  g.restore()}
function spark(o,t){const p=P[o.p],r=o.r;g.save();g.translate(o.x,o.y);
  if(o.flower){g.globalAlpha=Math.max(0,o.fa);for(let i=0;i<5;i++){const a=i*T/5+t;g.fillStyle=p.cc;g.beginPath();g.arc(Math.cos(a)*r*.5,Math.sin(a)*r*.5,r*.42,0,T);g.fill()}g.fillStyle='#ffd86b';g.beginPath();g.arc(0,0,r*.3,0,T);g.fill();g.restore();return}
  g.fillStyle=p.c+'55';g.beginPath();g.arc(0,0,r*1.35+(calm?0:Math.sin(t*10+o.x)*3),0,T);g.fill();g.fillStyle=p.c;g.beginPath();g.arc(0,0,r,0,T);g.fill();g.restore();icon(p.id,o.x,o.y,r);
  if(S&&S.li){g.fillStyle='#f4fbe8';g.font='800 14px Nunito,sans-serif';g.textAlign='center';g.fillText(p.name,o.x,o.y+r+16)}}

/* ---------- game ---------- */
const LV=[{time:45,v:[70,95],gap:[1.6,1.2],kinds:1},{time:60,v:[60,110],gap:[2,1.2],kinds:4,lives:3},{time:75,v:[85,160],gap:[1.5,.75],kinds:4,lives:3}];
const G={key:'calm-serpent-1',name:'Calm the serpent',
  levels:['Tap the angry sparks into flowers','Answer each spark with its cure','Faster, with all four'],
  sub:s=>s.prog>=GOAL?'The serpent is calm. Your family chose peace':'Turn anger into flowers and help the serpent find peace',
  tally:s=>s.prog>=GOAL?`Your family made ${s.prog} flowers of peace`:s.prog?`${s.prog} of ${GOAL} flowers of peace`:'Who’s first to be calm?',
  learn:`<p>This game is inspired by the Jain story of <b>Chandkaushik</b>, a serpent so angry that travellers were afraid to use the forest path where he lived. Mahavir walked that path anyway and stood quietly in meditation. The serpent bit him, but Mahavir stayed calm and gently told him to understand and wake up. The serpent remembered his past lives, saw where his anger had led him, and chose peace.</p>
<p>Jain teaching names four passions that cloud the soul, and a cure for each:</p>
<ul><li><b>Anger</b> is overcome by <b>forgiveness</b> and calm</li><li><b>Pride</b> is overcome by <b>humility</b></li><li><b>Trickery</b> is overcome by <b>honesty</b></li><li><b>Greed</b> is overcome by <b>contentment</b>, being happy with what you have</li></ul>
<p>This pairing comes from the Dashavaikalika Sutra. At the end of Paryushan, Jains ask each other for forgiveness for any hurt they caused during the year.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish()};
const K=makeKit(G);
$('ctl').innerHTML=P.map((p,i)=>`<button data-i="${i}" style="background:${p.cc}"><svg viewBox="0 0 36 36" aria-hidden="true">${CURE_SVG[p.id]}</svg>${p.cure}</button>`).join('');
$('ctl').querySelectorAll('button').forEach(b=>b.onclick=()=>cure(+b.dataset.i));
function begin(i){document.body.classList.toggle('little',i===0);S={li:i,t:0,score:0,calmed:0,lives:LV[i].lives||0,streak:0,list:[],next:.8};bits=[];pops=[];measure();hud();
  [...$('ctl').children].forEach((b,j)=>b.classList.toggle('dim',false));if(i===0)pops.push({x:W/2,y:430,s:'Tap the sparks!',a:2.4,z:34})}
function hud(){const L=LV[S.li];K.hud(S.score,1-S.t/L.time,S.lives,L.lives||0)}
const calmLevel=()=>S?clamp(S.calmed/(S.li===0?14:20),0,1):clamp(K.save.prog/GOAL,0,1);
function burst(x,y,n,cs){for(let i=0;i<(calm?4:n);i++)bits.push({x,y,vx:rnd(-160,160),vy:rnd(-260,-60),a:rnd(.5,1),c:cs[i%cs.length],r:rnd(3,6)})}
function kinds(){if(S.li===0)return[0];if(S.li===1)return S.t<15?[0,1]:[0,1,2,3];return[0,1,2,3]}
function spawn(p){const L=LV[S.li],ks=kinds(),x=W/2+rnd(-Math.min(W*.35,150),Math.min(W*.35,150));
  S.list.push({p:pick(ks),x,y:230,x0:x,r:S.li===0?34:28,v:L.v[0]+(L.v[1]-L.v[0])*p,ph:rnd(0,T)})}
function calmOne(o){o.flower=1;o.fa=1;S.calmed++;S.streak++;const m=S.li===2?Math.min(3,1+Math.floor(S.streak/6)):1,pts=S.li===0?1:10*m;S.score+=pts;K.great();burst(o.x,o.y,10,[P[o.p].cc,'#ffd86b','#f4fbe8']);
  pops.push({x:o.x,y:o.y-40,s:S.li===0?'Calm!':`+${pts}`,a:.8,z:30});if(S.li===2&&S.streak%6===0&&m>1)pops.push({x:W/2,y:420,s:`${m}× points!`,a:1.2,z:38});hud()}
function cure(i){if(!S||K.mode!=='play'||!S.li)return;const live=S.list.filter(o=>!o.flower);if(!live.length)return;const o=live.reduce((a,b)=>b.y>a.y?b:a);
  if(o.p===i){calmOne(o);if(S.li)say(P[i].cure)}else{S.streak=0;K.bad();pops.push({x:o.x,y:o.y-44,s:`${P[o.p].name} needs ${P[o.p].cure.toLowerCase()}`,a:1.6,z:24});o.y-=40}}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}document.body.classList.remove('little');measure();
  K.end({score:s.score,added:s.calmed,title:s.li===0?'So calm and kind!':s.lives<=0?'Take a deep breath':'Peace at last!',lines:`${s.calmed} ${s.calmed===1?'spark':'sparks'} turned into flowers.`})}
function step(d){const L=LV[S.li];S.t+=d;const p=clamp(S.t/L.time,0,1);S.next-=d;
  if(S.next<=0&&S.t<L.time-2){spawn(p);S.next=L.gap[0]+(L.gap[1]-L.gap[0])*p}
  for(const o of S.list){if(o.flower){o.fa-=d*1.2;o.y-=40*d;continue}o.y+=o.v*d;o.x=o.x0+Math.sin(o.y*.02+o.ph)*20;
    if(o.y>=floor-20){o.gone=1;if(S.li){S.lives--;S.streak=0;K.bad();pops.push({x:W/2,y:floor-70,s:`${P[o.p].name} reached the light`,a:1.4,z:24});hud();if(S.lives<=0)return finish()}else{burst(o.x,floor-20,6,['#ffd86b'])}}}
  S.list=S.list.filter(o=>!o.gone&&!(o.flower&&o.fa<=0));if(S.t>=L.time&&!S.list.some(o=>!o.flower))finish();else if(S.t>=L.time+4)finish();else hud()}
function frame(ts){const d=Math.min(.04,(ts-last)/1000||0);last=ts;if(K.mode!=='rest')now+=d;
  if(S&&K.mode==='play')step(d);
  if(K.mode!=='rest'){for(const b of bits){b.x+=b.vx*d;b.y+=b.vy*d;b.vy+=600*d;b.a-=d}bits=bits.filter(b=>b.a>0);for(const q of pops){q.a-=d;q.y-=24*d}pops=pops.filter(q=>q.a>0)}
  forest();serpent(calmLevel(),now);
  if(S&&(K.mode==='play'||K.mode==='rest')){light(now);for(const o of S.list)spark(o,now)}
  else{const top=($('menu').hidden?$('over'):$('menu')).getBoundingClientRect().top/k;floor=Math.max(420,(top||700)-60);light(now)}
  for(const b of bits){g.globalAlpha=Math.min(1,b.a*2);g.fillStyle=b.c;g.fillRect(b.x-b.r/2,b.y-b.r/2,b.r,b.r*1.3)}g.globalAlpha=1;
  g.textAlign='center';g.lineJoin='round';for(const q of pops){g.globalAlpha=Math.min(1,q.a*3);g.font=`800 ${q.z}px Fraunces,Nunito,sans-serif`;g.lineWidth=7;g.strokeStyle='#0a1a10';const tw=q.s.length*q.z*.26,x=clamp(q.x,tw,W-tw);g.strokeText(q.s,x,q.y);g.fillStyle='#f4fbe8';g.fillText(q.s,x,q.y)}g.globalAlpha=1;
  requestAnimationFrame(frame)}
cv.addEventListener('pointerdown',e=>{if(!S||K.mode!=='play')return;const x=e.clientX/k,y=e.clientY/k;let best=null,bd=70;
  for(const o of S.list){if(o.flower)continue;const dd=Math.hypot(o.x-x,o.y-y);if(dd<bd){bd=dd;best=o}}
  if(!best)return;if(S.li===0){calmOne(best);say(String(S.calmed))}});
addEventListener('keydown',e=>{if(S&&S.li&&K.mode==='play'&&/^[1-4]$/.test(e.key))cure(+e.key-1)});
addEventListener('resize',size);
K.boot(()=>{size();requestAnimationFrame(frame)});
}
