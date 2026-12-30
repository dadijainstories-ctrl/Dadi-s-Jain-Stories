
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
const TD=[['🐱','cat'],['🐶','dog'],['☀️','sun'],['🐷','pig'],['🧢','cap'],['🛏️','bed'],['🦊','fox'],['🚌','bus'],['🍳','pan'],['🐛','bug'],['🪣','tub'],['🐔','hen'],['🗺️','map'],['🥅','net'],['🦇','bat']];
const BK=[['🐘','ELEPHANT'],['🦒','GIRAFFE'],['🥭','MANGO'],['🍌','BANANA'],['🐢','TURTLE'],['🦋','BUTTERFLY'],['🌈','RAINBOW'],['🚲','BICYCLE'],['🪁','KITE'],['🍉','WATERMELON'],['🦚','PEACOCK'],['🐒','MONKEY'],['🪔','LAMP'],['🌻','SUNFLOWER'],['🐬','DOLPHIN'],['🥥','COCONUT'],['🦁','LION'],['🎈','BALLOON']];
const GR=[['A Jain idea','FORGIVENESS'],['A Jain idea','NONVIOLENCE'],['A Jain festival','PARYUSHAN'],['A Jain pilgrim hill in Gujarat','PALITANA'],['A Tirthankara','PARSHVANATH'],['A Jain idea','ANEKANTAVADA'],
 ['A part of a cell','NUCLEUS'],['A planet','JUPITER'],['A force','GRAVITY'],['A gas we breathe','OXYGEN'],['A kind of rock','SEDIMENTARY'],['An ocean','PACIFIC'],['A Philippine island group','VISAYAS'],['An Indian river','NARMADA'],['A continent','ANTARCTICA'],['A shape','HEXAGON']];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.92;speechSynthesis.speak(u)}catch(e){}}

const G={key:'lamp-letters-1',name:'Lamp letters',
  levels:['Missing middle letter','Guess the word','Long words, few clues'],
  sub:s=>s.prog>=GOAL?'Your family lit every lamp for Diwali':'Every word you solve lights a Diwali lamp for the family',
  tally:s=>s.prog>=GOAL?`Your family lit ${s.prog} lamps`:s.prog?`${s.prog} of ${GOAL} lamps lit`:'Who’ll light the first lamp?',
  learn:`<ul><li><b>Little one</b> picks the missing middle letter in a short picture word, like c_t for cat.</li><li><b>Big kid</b> guesses a word letter by letter, with a picture clue. Each wrong letter puts out a lamp.</li>
<li><b>Grown-up</b> guesses long Jain, science and geography words with only a category clue.</li></ul>
<p>A good strategy: try the common vowels A, E, I and O first, then common letters like R, S, T and N.</p>
<p>Jains celebrate Diwali as the night Mahavira attained nirvana at Pavapuri, lighting lamps for the light of knowledge.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*7);let h='<svg viewBox="0 0 300 200">';
  for(let i=0;i<7;i++){const x=40+i*37,y=130;if(i<k)h+=`<circle cx="${x}" cy="${y-22}" r="14" fill="#ffb02e" opacity=".35"/><path d="M${x} ${y-34}q8 12 0 18q-8-6 0-18z" fill="#ffd54f"/>`;h+=`<path d="M${x-16} ${y-10}q16 22 32 0z" fill="#c0632a"/><rect x="${x-16}" y="${y-12}" width="32" height="4" rx="2" fill="#8a3d14"/>`}
  h+='</svg>';$('art').innerHTML=h;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:240,lamps:6},{time:300,lamps:5}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:0,n:0,lock:0,used:[],solved:0};next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,0,0)}
function fresh(list){const left=list.filter(f=>!S.used.includes(f[1])),f=pick(left.length?left:list);S.used.push(f[1]);return f}
function next(){S.n++;S.lock=0;const L=LV[S.li];$('keys').innerHTML='';$('opts').innerHTML='';$('lamps').innerHTML='';
  if(S.li===0){const f=fresh(TD),w=f[1],mid=w[1];const opts=shuffle(['a','e','i','o','u'].filter(v=>v!==mid)).slice(0,2).concat(mid);S.q={ans:mid,opts:shuffle(opts),w};$('ask').textContent='Which letter is missing?';$('pic').textContent=f[0];
    $('word').innerHTML=[...w].map((c,i)=>`<span>${i===1?'_':c}</span>`).join('');$('opts').innerHTML=S.q.opts.map((x,i)=>`<button class="ob" data-i="${i}">${x}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>pickV(+b.dataset.i));say(`${w}. Which letter is missing?`);return}
  const f=fresh(S.li===1?BK:GR);S.w=f[1];S.got=new Set();S.miss=0;S.lampsLeft=L.lamps;$('ask').textContent=S.li===1?'Guess the word, one letter at a time':`Clue: ${f[0]}`;$('pic').textContent=S.li===1?f[0]:'';drawWord();drawLamps();
  $('keys').innerHTML=[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(c=>`<button class="k" data-c="${c}">${c}</button>`).join('');$('keys').querySelectorAll('.k').forEach(b=>b.onclick=()=>guess(b.dataset.c,b))}
function drawWord(){$('word').innerHTML=[...S.w].map(c=>`<span>${S.got.has(c)?c:''}</span>`).join('')}
function drawLamps(){$('lamps').innerHTML=Array.from({length:LV[S.li].lamps},(_,i)=>`<span class="${i<S.lampsLeft?'':'out'}">🪔</span>`).join('')}
function pickV(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,bs=[...$('opts').children];if(q.opts[i]!==q.ans){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say(`${q.w[0]}, ${q.opts[i]}, ${q.w[2]}. Hmm, try another!`);return}
  S.lock=1;bs[i].classList.add('ok');$('word').innerHTML=[...q.w].map(c=>`<span>${c}</span>`).join('');S.right++;S.score++;K.great();say(`Yes! ${q.w}!`);hud();setTimeout(()=>{if(!S)return;if(S.n>=LV[0].rounds)finish();else next()},1500)}
function guess(c,b){if(!S||S.lock||K.mode!=='play'||b.disabled)return;b.disabled=true;
  if(S.w.includes(c)){S.got.add(c);b.classList.add('hit');K.good();drawWord();if([...S.w].every(x=>S.got.has(x))){S.lock=1;S.right++;S.solved++;const p=(S.li===1?20:40)+S.lampsLeft*10;S.score+=p;K.cheer();K.toast(`${S.w}! +${p}`,1400);hud();setTimeout(()=>{if(S)next()},1700)}}
  else{S.lampsLeft--;S.miss++;K.bad();drawLamps();if(S.lampsLeft<=0){S.lock=1;S.got=new Set(S.w);drawWord();K.toast(`The word was ${S.w}`,2000);setTimeout(()=>{if(S)next()},2400)}}}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.li===0?s.right:s.right*3,title:s.li===0?'Super speller!':'Time’s up!',lines:s.li===0?`${s.right} words finished.`:`${s.solved} ${s.solved===1?'word':'words'} solved.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
