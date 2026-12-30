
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

const GOAL=150;
// name, floats?, why, svg body (viewBox 0 0 100 100)
const E=x=>`<text x="50" y="72" font-size="62" text-anchor="middle">${x}</text>`;
const IT={
 lotus:['lotus flower',1,'Its petals and stem hold air, so it sits on top of the pond.',E('🪷')],
 stone:['stone',0,'Stone is much denser than water.',E('🪨')],
 coin:['coin',0,'Metal is much denser than water.',E('🪙')],
 coconut:['whole coconut',1,'The air inside makes it less dense than water. Coconuts can float across oceans.',E('🥥')],
 leaf:['leaf',1,'It is very light and spreads out on the water.',E('🍃')],
 bell:['brass temple bell',0,'Brass is a metal, much denser than water.',E('🔔')],
 flower:['marigold',1,'It is light and full of tiny air gaps.',E('🌼')],
 lamp:['clay lamp',0,'Baked clay is denser than water.',E('🪔')],
 feather:['peacock feather',1,'It is very light for its size.',E('🪶')],
 bowl:['wooden bowl',1,'Wood is less dense than water, and the bowl holds air like a little boat.',E('🥣')],
 rice:['grain of rice',0,'A rice grain is denser than water, so it sinks.',E('🍚')],
 ghee:['lump of ghee',1,'Fats like ghee are less dense than water.',E('🧈')],
 camphor:['piece of camphor',1,'Camphor is just a little less dense than water.','<rect x="26" y="34" width="48" height="34" rx="8" fill="#fbfbff" stroke="#b8bcd0" stroke-width="3"/><path d="M34 44h20" stroke="#fff" stroke-width="5" stroke-linecap="round"/>'],
 sugar:['piece of mishri sugar',0,'Sugar crystals are denser than water. They sink, then slowly dissolve.','<path d="M30 40l20-12 20 12v24l-20 12-20-12z" fill="#fffaf0" stroke="#d8c8a0" stroke-width="3"/><path d="M30 40l20 12 20-12M50 52v24" stroke="#d8c8a0" stroke-width="2" fill="none"/>'],
 ice:['ice cube',1,'Water expands when it freezes, so ice is less dense than water.',E('🧊')],
 orange:['orange',1,'Its peel is full of tiny air pockets.',E('🍊')],
 peeled:['peeled orange',0,'Without its air-filled peel, the orange is denser than water.','<circle cx="50" cy="54" r="26" fill="#ffc27a"/><path d="M50 28v52M24 54h52M32 36l36 36M68 36L32 72" stroke="#fff0d0" stroke-width="3"/>'],
 grape:['grape',0,'A grape is slightly denser than water.',E('🍇')],
 banana:['banana',1,'A banana is a little less dense than water.',E('🍌')]};
const LITTLE=['lotus','stone','leaf','coin','coconut','bell','flower','lamp','feather','bowl'];
const BIG=Object.keys(IT);
const icon=k=>`<svg viewBox="0 0 100 100" aria-hidden="true">${IT[k][3]}</svg>`;
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));

const G={key:'float-sink-1',name:'Lotus pond: float or sink?',
  levels:['Temple things in the pond','Puja surprises','Density and Jain water wisdom'],
  sub:s=>s.prog>=GOAL?'Your family’s kalash is full!':'Every right guess adds a drop to the kalash, the temple water pot',
  tally:s=>s.prog>=GOAL?`Your family made ${s.prog} right guesses`:s.prog?`${s.prog} of ${GOAL} drops in the kalash`:'Who’s guessing first?',
  learn:`<p>Whether something floats depends on its <b>density</b>: how much stuff is packed into its size. Things less dense than water float; things more dense sink. Fresh water has a density of 1 gram for every cubic centimetre.</p>
<ul><li><b>Little one</b> guesses with things from the temple and the pond: a lotus floats, a brass bell sinks.</li><li><b>Big kid</b> tries puja surprises: a grain of rice sinks, but camphor and a lump of ghee float.</li><li><b>Grown-up</b> works out density from mass and volume, and answers questions about Jain care for water, like why many Jains filter water and why the lotus is a picture of living without attachment.</li></ul>
<p>Jain teaching counts water itself as home to one-sensed living beings, called apkaya, so Jains try to use it gently and never waste it. Try the experiments with a small bowl of water you were going to use anyway.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:jar};
const K=makeKit(G);
function jar(){const n=Math.min(K.save.prog,GOAL),f=n/GOAL;$('jar').innerHTML=`<svg viewBox="0 0 300 260"><path d="M100 30h100v20q30 10 30 50v120q0 20-20 20H90q-20 0-20-20V100q0-40 30-50z" fill="#ffffffaa" stroke="#12304a" stroke-width="4"/>
  <clipPath id="jc"><path d="M104 54q-30 10-30 46v120q0 16 16 16h120q16 0 16-16V100q0-36-30-46z"/></clipPath><rect clip-path="url(#jc)" x="70" y="${236-190*f}" width="160" height="${190*f}" fill="#5ab8f0"/>
  <path d="M110 30h80" stroke="#12304a" stroke-width="8"/><text x="150" y="160" text-anchor="middle" class="jn">${n}</text><text x="150" y="186" text-anchor="middle" font-size="15" font-weight="800" fill="#12304a">drops</text></svg>`;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:75,lives:3},{time:90,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0};next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function drop(cls){const o=$('obj');o.classList.remove('float','sink');void o.offsetWidth;o.classList.add(cls)}
function next(){S.n++;S.lock=0;S.t0=S.t;const o=$('obj');o.classList.remove('float','sink');$('tub').hidden=false;
  if(S.li<2||Math.random()<.35){const k=pick((S.li===0?LITTLE:BIG).filter(x=>x!==S.k));S.k=k;const it=IT[k];S.q={ans:it[1]?'Float':'Sink',opts:['Float','Sink'],why:it[2],obj:k};
    o.innerHTML=icon(k);$('ask').innerHTML=`Will the ${it[0]} float or sink?`;if(S.li===0)say(`Will the ${it[0]} float or sink?`)}
  else{const r=Math.random();let q;
    if(r<.45){const v=ri(2,12)*10,dens=pick([.4,.5,.6,.75,.8,.9,1.2,1.5,2,2.5,7.8]),m=Math.round(v*dens);q={text:`A block has a mass of ${m} g and a volume of ${v} cm³. Will it float in fresh water?`,ans:m/v<1?'Float':'Sink',opts:['Float','Sink'],why:`Density = ${m} ÷ ${v} ≈ ${(m/v).toFixed(2)} g/cm³, ${m/v<1?'less':'more'} than water’s 1.`,obj:m/v<1?'bowl':'stone'}}
    else if(r<.7){const v=ri(2,9)*10,dens=pick([.5,.6,.8,2,3,4]),m=Math.round(v*dens*10)/10;const ans=String(dens);q={text:`An object has a mass of ${m} g and a volume of ${v} cm³. What is its density?`,ans:`${ans} g/cm³`,opts:shuffle([`${ans} g/cm³`,`${(dens*2)} g/cm³`,`${Math.round(v/m*100)/100} g/cm³`,`${m*v} g/cm³`]),why:`${m} ÷ ${v} = ${ans} g/cm³`,obj:'coin'}}
    else{const QS=[['Why do many Jains filter water through a cloth before using it?','To protect tiny living beings and keep the water clean',['To make it colder','To add flavour','To make things float']],
      ['In Jain teaching, what kind of living beings is water itself made of?','One-sensed beings, called apkaya',['Five-sensed beings','No living beings at all','Only fish and frogs']],
      ['A lotus grows in muddy water but its petals stay clean. What do Jain teachers say it shows?','Living in the world without getting attached to it',['Mud is good for you','Flowers do not need water','Always stay away from ponds']],
      ['Which Tirthankara has the red lotus as his sign?','Padmaprabha',['Parshvanatha','Rishabhanatha','Mahavira']],
      ['Which Tirthankara has the blue lotus as his sign?','Naminatha',['Neminatha','Shantinatha','Chandraprabha']],
      ['Why do Jains try not to waste water?','Wasting it harms the tiny beings that live in it',['Water is bad luck','It makes the floor slippery','Only monks may use it']],
      ['A piece of camphor floats. What does that tell you about its density?','It is a little less than 1 g/cm³',['It is more than 2 g/cm³','It is exactly zero','Camphor has no density']],
      ['What is the density of fresh water?','1 g/cm³',['10 g/cm³','0.1 g/cm³','100 g/cm³']]];
      const [t,a,w]=pick(QS);q={text:t,ans:a,opts:shuffle([a,...w]),why:a,obj:pick(['lotus','coconut','camphor'])}}
    S.q=q;o.innerHTML=icon(q.obj);$('ask').innerHTML=q.text;$('tub').hidden=q.opts.length>2}
  $('opts').innerHTML=S.q.opts.map((x,i)=>`<button class="ob" data-i="${i}">${x==='Float'?'Float<small>stays on top</small>':x==='Sink'?'Sink<small>goes to the bottom</small>':esc(x)}</button>`).join('');
  $('opts').style.gridTemplateColumns=S.q.opts.length>2?'1fr':'1fr 1fr';$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i,b))}
function answer(i){if(!S||S.lock||K.mode!=='play')return;S.lock=1;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(q.ans==='Float'||q.ans==='Sink')drop(q.ans==='Float'?'float':'sink');
  if(ok){S.right++;S.streak++;const m=S.li===2?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<4?5:0))*m;S.score+=p;K.great();
    if(S.li===0)say(`${q.ans==='Float'?'It floats!':'It sinks!'} ${q.why}`);else K.toast(q.why,1800)}
  else{S.streak=0;K.bad();if(S.li){S.lives--;}say(`${q.ans==='Float'?'It floats':'It sinks'}. ${q.why}`);K.toast(q.why,2000)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},2400)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'What a scientist!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} right ${s.right===1?'guess':'guesses'}.`});jar()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time&&!S.lock)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{jar();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
