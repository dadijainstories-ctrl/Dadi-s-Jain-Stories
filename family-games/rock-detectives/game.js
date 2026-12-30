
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

const GOAL=100;
const HARD='🪨 Hard',SOFT='☁️ Soft';
const TD=[['🪨','a temple stone',1],['🔔','a brass temple bell',1],['🐚','a conch shell',1],['🥥','a coconut shell',1],['🧱','a temple brick',1],['💎','a diamond',1],['🌼','marigold petals',0],['🪶','a peacock feather',0],['🧸','a teddy bear',0],['🛏️','a pillow',0],['🧶','a ball of wool',0],['🍌','a ripe banana',0]];
const ROCK={granite:'Igneous',basalt:'Igneous',pumice:'Igneous',sandstone:'Sedimentary',limestone:'Sedimentary',chalk:'Sedimentary',marble:'Metamorphic',slate:'Metamorphic',quartzite:'Metamorphic'};
const HOW={Igneous:'Made when hot melted rock cools and hardens',Sedimentary:'Made from layers of sand, mud and shells pressed together',Metamorphic:'Made when rock is changed by great heat and pressure'};
const LAYERS=['Crust','Mantle','Outer core','Inner core'];
const BK=[['The Jain caves at Ellora are carved into which dark rock, made from cooled lava?','Basalt',['Marble','Chalk','Sandstone']],
 ['Jain teaching counts stones as earth-bodied living beings. How many senses do they have?','One: touch',['Two: touch and taste','Five','None at all']],
['Which part of the Earth do we live on?','The crust',['The mantle','The outer core','The inner core']],['What is melted rock called when it comes out of a volcano?','Lava',['Magma','Sand','Steam']],
 ['What is melted rock called while it is still under the ground?','Magma',['Lava','Clay','Coal']],['In which kind of rock are fossils most often found?','Sedimentary',['Igneous','Metamorphic','Lava']],
 ['What is the hot centre of the Earth called?','The core',['The crust','The ocean','The sky']],['Marble, used to build Jain temples like Dilwara and Ranakpur, is which kind of rock?','Metamorphic',['Igneous','Sedimentary','Lava']]];
const GR=[['The giant Jain statues carved into the hillside at Gwalior Fort are cut from which rock?','Sandstone',['Marble','Granite','Basalt']],
 ['The ancient Jain caves of Udayagiri and Khandagiri in Odisha are cut into which rock?','Sandstone',['Marble','Basalt','Slate']],
['Which is the hardest natural mineral?','Diamond',['Quartz','Gold','Talc']],['Which is the softest mineral on the hardness scale?','Talc',['Diamond','Quartz','Iron']],
 ['How did the Himalayas form?','The Indian plate pushed into the Eurasian plate',['A giant volcano erupted','Glaciers piled up rocks','The sea dried up overnight']],
 ['The Philippines has many volcanoes, such as Mayon and Taal, because it lies on what?','The Pacific Ring of Fire',['The equator','The Himalayan belt','The Sahara plate']],
 ['The Deccan Traps in India are huge layers of what?','Ancient lava that cooled into basalt',['Sand dunes','Coral reef','Frozen ice']],
 ['The Bahubali statue at Shravanabelagola is carved from one block of which rock?','Granite',['Chalk','Sandstone','Pumice']],
 ['Which rock is so full of gas bubbles that it can float on water?','Pumice',['Granite','Marble','Slate']],
 ['What is the Earth’s inner core mostly made of?','Iron and nickel',['Water','Gold and silver','Sand']],
 ['Jain teaching counts earth, stones and minerals as the simplest living beings. What are they called?','Earth-bodied beings (prithvikaya)',['Air-bodied beings (vayukaya)','Five-sensed beings','Heavenly beings']],
 ['Diamonds are made of which element, the same one found in pencil graphite?','Carbon',['Iron','Oxygen','Calcium']],
 ['Icicle-shaped rocks that hang from the roof of limestone caves are called what?','Stalactites',['Stalagmites','Geodes','Pebbles']]];
function earth(){return `<svg viewBox="0 0 220 220" aria-label="layers of the Earth"><circle cx="110" cy="110" r="100" fill="#8d6e63"/><circle cx="110" cy="110" r="92" fill="#e67e22"/><circle cx="110" cy="110" r="54" fill="#f1c40f"/><circle cx="110" cy="110" r="26" fill="#ffffff"/></svg>`}
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}

const G={key:'rock-detectives-1',name:'Temple stone detectives',
  levels:['Hard or soft?','Rocks and the Earth','Deep Earth and Jain monuments'],
  sub:s=>s.prog>=GOAL?'Your family’s rock collection is complete':'Every right answer adds a rock to the family collection',
  tally:s=>s.prog>=GOAL?`Your family collected ${s.prog} rocks`:s.prog?`${s.prog} of ${GOAL} rocks collected`:'Who’ll find the first rock?',
  learn:`<ul><li><b>Little one</b> sorts hard things, like a temple stone or a conch shell, from soft things, like marigold petals and a peacock feather.</li><li><b>Big kid</b> learns the three kinds of rock, the Earth’s layers and volcanoes, and the rocks of Jain monuments, like the basalt of the Ellora caves and the marble of Dilwara.</li>
<li><b>Grown-up</b> learns how mountains and volcanoes form, and which rocks Jain artists carved: granite for Bahubali at Shravanabelagola, sandstone at Gwalior Fort and at Udayagiri and Khandagiri.</li></ul>
<p><b>Igneous</b> rock, like granite and basalt, forms when melted rock cools. <b>Sedimentary</b> rock, like sandstone, forms from pressed layers. <b>Metamorphic</b> rock, like marble, forms when heat and pressure change other rock.</p>
<p>Jain teaching counts earth and stones as the simplest living beings, called prithvikaya, with only the sense of touch, which is one reason Jains try not to dig or break the earth without need.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*9);let h='<svg viewBox="0 0 300 200"><rect x="40" y="70" width="220" height="110" rx="10" fill="#a57c5b"/><rect x="48" y="78" width="204" height="94" rx="6" fill="#d9c2a7"/>';
  const C=['#8d8d8d','#c0392b','#f5f5f5','#6d4c41','#e0b04a','#7f8c8d','#d35400','#bdc3c7','#34495e'];for(let i=0;i<9;i++){const x=78+(i%3)*72,y=100+Math.floor(i/3)*26;h+=`<ellipse cx="${x}" cy="${y}" rx="22" ry="10" fill="${i<k?C[i]:'#e8dccb'}"/>`}
  h+='<text x="250" y="60" font-size="34" text-anchor="middle">🔍</text></svg>';$('art').innerHTML=h;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:100,lives:3},{time:110,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[]};['big','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,bcls){$('opts').innerHTML=o.map((x,i)=>`<button class="ob ${bcls||''}" data-i="${i}">${esc(String(x))}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function fresh(list,key){const left=list.filter(f=>!S.used.includes(key(f))),f=pick(left.length?left:list);S.used.push(key(f));return f}
function next(){S.n++;S.lock=0;S.t0=S.t;$('big').innerHTML='';let q,a,o;
  if(S.li===0){const f=fresh(TD,f=>f[1]);a=f[2]?HARD:SOFT;S.q={ans:a,opts:[HARD,SOFT],f};$('ask').innerHTML=`Is ${esc(f[1])} hard or soft?`;$('big').textContent=f[0];say(`Is ${f[1]} hard or soft?`);setOpts([HARD,SOFT],'big');return}
  const r=Math.random();
  if(S.li===1&&r<.3){const rk=pick(Object.keys(ROCK));a=ROCK[rk];q=`What kind of rock is ${rk}?`;o=['Igneous','Sedimentary','Metamorphic']}
  else if(S.li===1&&r<.45){const t=pick(Object.keys(HOW));a=t;q=`${HOW[t]}. Which kind of rock is that?`;o=['Igneous','Sedimentary','Metamorphic']}
  else if(S.li===1&&r<.6||S.li===2&&r<.12){const k=Math.floor(Math.random()*4),cols=['brown','orange','yellow','white'];a=LAYERS[k];q=`In this picture of the Earth cut open, which layer is the ${cols[k]} one?`;$('big').innerHTML=earth();o=LAYERS.slice()}
  else{const f=fresh(S.li===1?BK:(Math.random()<.5?[GR[0],GR[1],GR[7],GR[10]]:GR),f=>f[0]);q=f[0];a=f[1];o=shuffle([f[1],...f[2]])}
  S.q={ans:a,opts:o};$('ask').innerHTML=esc(q);setOpts(o)}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say(q.f[2]?'Imagine knocking on it. Knock knock! Try again.':'Imagine squeezing it. Squish! Try again.');return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<8?5:0))*m;S.score+=p;K.great();if(S.li===0)say(q.f[2]?'Yes, it is hard! Knock knock!':'Yes, it is soft! Squish!');else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,2400)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?(S.li===0?1400:1100):2500)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Rock star!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'rock':'rocks'} collected.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
