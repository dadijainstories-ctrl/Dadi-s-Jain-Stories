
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
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const PUSH='👉 Push',PULL='👈 Pull';
const TD=[['🚪','Pushing the temple door open',1],['⚽','Kicking a ball',1],['🦶','Pressing chandan paste gently onto the idol’s toe',1],['🛞','Pushing Dadi’s wheelchair to the temple',1],['🛝','Giving a friend’s swing a shove from behind',1],
 ['🪢','Pulling the chariot rope at the rath yatra',0],['🪣','Pulling a bucket of water up from the well',0],['🗄️','Opening a drawer',0],['🪁','Tugging a kite string',0],['🐕','A dog tugging on its lead',0]];
const SM=['Lever','Pulley','Wheel and axle','Ramp','Wedge','Screw'];
const EX=[['a see-saw in the temple garden','Lever'],['a crowbar lifting a block of marble','Lever'],['the rope and wheel that raise a new flag to the top of the temple spire','Pulley'],['the rope and wheel that lift a bucket from the temple well','Pulley'],['a crane lifting stones for a new temple','Pulley'],
 ['the wheels of the chariot in a Jain rath yatra','Wheel and axle'],['a doorknob on the temple door','Wheel and axle'],['a ramp for rolling heavy stones up to a new temple','Ramp'],['a wheelchair ramp at the temple entrance','Ramp'],['a chisel carving marble at Dilwara','Wedge'],['an axe that splits wood','Wedge'],['a jar lid on a box of rice for the puja','Screw'],['a bottle cap that twists off','Screw']];
const GR=[['A story says the marble for the Dilwara temples was carried up Mount Abu by which animals?','Elephants',['Camels','Horses','Oxen on boats']],
 ['In a rath yatra, many people pull a heavy chariot together. Why is it easier with more people?','Their pulling forces add up',['The chariot gets lighter','Friction disappears','Gravity turns off']],
 ['Carvers at Ranakpur and Dilwara shaped marble with chisels. Why does a sharp chisel cut better than a blunt one?','The force is pressed onto a smaller area',['Sharp chisels are heavier','Blunt chisels are hotter','Marble is softer near sharp tools']],
['Who said “Give me a place to stand and I will move the Earth”, about levers?','Archimedes',['Aryabhata','Newton','Galileo']],
 ['A big gear turns a small gear. How does the small gear turn?','Faster',['Slower','At the same speed','It cannot turn']],
 ['Pushing a heavy box up a long gentle ramp instead of lifting it straight up means what?','Less force, but over a longer distance',['More force and a shorter distance','No work at all','The box gets lighter']],
 ['What is friction?','A force that slows things down when surfaces rub together',['A force that pulls things to the Earth','A kind of magnet','A kind of engine']],
 ['A pulley with two supporting ropes lets you lift a load with about how much effort?','Half the effort',['Double the effort','The same effort','No effort']],
 ['Which force pulls everything towards the ground?','Gravity',['Friction','Magnetism','Wind']],
 ['Why do bicycles have gears?','To make pedalling easier uphill or faster on the flat',['To make the bicycle heavier','To stop the chain falling off','To make a bell sound']]];
function seesaw(){return `<svg viewBox="0 0 420 160" aria-label="see-saw"><polygon points="210,150 186,110 234,110" fill="#3d4a5a"/><rect x="20" y="100" width="380" height="12" rx="6" fill="#c97a3a"/><text x="210" y="140" font-size="14" font-weight="800" fill="#fff" text-anchor="middle" font-family="Nunito,sans-serif">pivot</text></svg>`}
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}

const G={key:'machine-workshop-1',name:'Temple builders’ machines',
  levels:['Push or pull?','Simple machines','Balance, forces and temple building'],
  sub:s=>s.prog>=GOAL?'Your family built the great workshop machine':'Every right answer adds a part to the family’s great machine',
  tally:s=>s.prog>=GOAL?`Your family added ${s.prog} machine parts`:s.prog?`${s.prog} of ${GOAL} parts added`:'Who’ll add the first part?',
  learn:`<ul><li><b>Little one</b> decides whether an action is a push or a pull, like pushing the temple door or pulling the chariot rope at a rath yatra.</li><li><b>Big kid</b> matches things to the six simple machines: the pulley that raises the temple flag, the wheel and axle of the rath, the chisel that carved Dilwara’s marble.</li>
<li><b>Grown-up</b> balances a see-saw, learns about gears and friction, and works out the forces behind temple building and the rath yatra.</li></ul>
<p>A see-saw balances when weight × distance from the middle is the same on both sides. A 60 kg grown-up 1 metre from the middle balances a 30 kg child 2 metres from the middle.</p>
<p>The carvers of Ranakpur and Dilwara used simple tools, chisels and hammers, with great patience to make marble look as fine as lace.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*6);let h='<svg viewBox="0 0 300 200">';
  const P=[[80,80,30],[150,70,22],[210,92,26],[110,140,18],[180,140,24],[240,150,16]];P.forEach((p,i)=>{const on=i<k;h+=`<circle cx="${p[0]}" cy="${p[1]}" r="${p[2]}" fill="${on?'#ffb347':'#e6ddd3'}" stroke="${on?'#3d4a5a':'#d0c6ba'}" stroke-width="6" stroke-dasharray="6 5"/><circle cx="${p[0]}" cy="${p[1]}" r="5" fill="${on?'#3d4a5a':'#d0c6ba'}"/>`});
  h+='</svg>';$('art').innerHTML=h;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:100,lives:3},{time:110,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[]};['big','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,cls,bcls){$('opts').className=cls||'';$('opts').innerHTML=o.map((x,i)=>`<button class="ob ${bcls||''}" data-i="${i}">${esc(String(x))}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function fresh(list,key){const left=list.filter(f=>!S.used.includes(key(f))),f=pick(left.length?left:list);S.used.push(key(f));return f}
function fill(a,more){const s=new Set([a]);for(const x of shuffle(more))if(s.size<4&&x!==a)s.add(x);return shuffle([...s])}
function next(){S.n++;S.lock=0;S.t0=S.t;$('big').innerHTML='';let q,a,o;
  if(S.li===0){const f=fresh(TD,f=>f[1]);a=f[2]?PUSH:PULL;S.q={ans:a,opts:[PUSH,PULL],f};$('ask').innerHTML=esc(f[1])+'. Push or pull?';$('big').textContent=f[0];say(f[1]+'. Is that a push or a pull?');setOpts([PUSH,PULL],'','big');return}
  const r=Math.random();
  if(S.li===1&&r<.75||S.li===2&&r<.15){const f=fresh(EX,f=>f[0]);a=f[1];q=`Which simple machine is ${f[0]}?`;$('big').textContent='⚙️';o=shuffle([a,...shuffle(SM.filter(x=>x!==a)).slice(0,3)])}
  else if(S.li===2&&r<.6){const W=pick([20,30,40,60,80]),D=pick([1,1.5,2]),w=pick([10,15,20,30,40,60].filter(x=>x<W&&(W*D/x)%0.5===0&&W*D/x<=4));
    if(!w)return redo();const d=W*D/w;a=`${d} m`;q=`On the temple garden see-saw, someone weighing ${W} kg sits ${D} m from the middle. How far from the middle must a ${w} kg child sit to balance?`;$('big').innerHTML=seesaw();o=fill(a,[`${D} m`,`${d+1} m`,`${Math.max(0.5,d-0.5)} m`,`${d*2} m`])}
  else if(S.li===1){q='Which of these is NOT one of the six simple machines?';a=pick(['Battery','Engine','Light bulb','Computer']);o=shuffle([a,...shuffle(SM).slice(0,3)]);$('big').textContent='🔧'}
  else{const f=fresh(Math.random()<.5?GR.slice(0,3):GR,f=>f[0]);q=f[0];a=f[1];o=shuffle([f[1],...f[2]])}
  S.q={ans:a,opts:o};$('ask').innerHTML=esc(q);setOpts(o)}
function redo(){S.n--;return next()}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say(q.f[2]?'Is it moving away from you? Try again!':'Is it coming towards you? Try again!');return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<8?5:0))*m;S.score+=p;K.great();if(S.li===0)say(q.f[2]?'Yes! A push moves it away.':'Yes! A pull brings it closer.');else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,2400)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?(S.li===0?1400:1100):2500)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Strong worker!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} machine ${s.right===1?'part':'parts'} added.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
