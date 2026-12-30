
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
const WORDS=['zero','one','two','three','four','five','six','seven'];
function ladybird(n){const SP=[[100,70],[70,95],[130,95],[75,135],[125,135],[100,112],[100,155]];let h='<svg viewBox="0 0 200 200" aria-label="ladybird"><circle cx="100" cy="40" r="26" fill="#1c1c1c"/><circle cx="90" cy="34" r="5" fill="#fff"/><circle cx="110" cy="34" r="5" fill="#fff"/>';
  for(let i=0;i<3;i++){h+=`<line x1="52" y1="${80+i*35}" x2="24" y2="${70+i*40}" stroke="#1c1c1c" stroke-width="6" stroke-linecap="round"/><line x1="148" y1="${80+i*35}" x2="176" y2="${70+i*40}" stroke="#1c1c1c" stroke-width="6" stroke-linecap="round"/>`}
  h+='<ellipse cx="100" cy="115" rx="60" ry="68" fill="#e53935"/><line x1="100" y1="50" x2="100" y2="182" stroke="#1c1c1c" stroke-width="4"/>';
  const order=n%2?[5,1,2,3,4,0,6]:[1,2,3,4,0,6,5];for(let i=0;i<n;i++){const p=SP[order[i]];h+=`<circle cx="${p[0]+(p[0]===100?(i%2?-22:22):0)}" cy="${p[1]}" r="11" fill="#1c1c1c"/>`}
  return h+'</svg>'}
const INS=['an ant','a bee','a butterfly','a beetle','a grasshopper','a ladybird','a dragonfly','a mosquito'];
const NOT=[['a spider','It has eight legs, not six'],['a snail','It is a mollusc with no legs'],['an earthworm','It is a worm with no legs'],['a centipede','It has far more than six legs'],['a woodlouse','It is a crustacean, a cousin of crabs']];
const BK=[['How many legs does an insect have?','6',['4','8','10']],['How many legs does a spider have?','8',['6','4','10']],['An insect’s body has three main parts. What are they?','Head, thorax and abdomen',['Head, tail and wings','Shell, legs and feelers','Mouth, middle and fins']],
 ['What are the feelers on an insect’s head called?','Antennae',['Whiskers','Horns','Fins']],['Why are bees so important for farmers?','They carry pollen between flowers, so fruit and seeds can grow',['They eat weeds','They scare away birds','They make the rain fall']],
 ['What do caterpillars mostly eat?','Leaves',['Meat','Honey','Rocks']],['What is a baby insect that looks like a worm, such as a caterpillar or a maggot, called?','A larva',['A tadpole','A cub','A pupa']]];
const GR=[['How does a honey bee tell its hive where flowers are?','With a waggle dance',['By singing','By drawing a map','By flashing lights']],['How do fireflies make their light?','A chemical reaction inside their bodies',['They swallow tiny sparks','They reflect moonlight','They carry glowing stones']],
 ['Silk thread comes from the cocoon of which creature?','The silkworm',['The spider','The bee','The ant']],['Why do many Jains avoid wearing silk?','Silkworms are usually killed in their cocoons to make it',['Silk is too expensive','Silk is too warm','Silk is hard to wash']],
 ['Why do many Jains avoid eating honey?','Bees are harmed and their homes destroyed to collect it',['Honey is too sweet','Honey goes bad fast','Honey is only for medicine']],
 ['One reason Jains finish their last meal before sunset is to protect what?','Tiny insects drawn to lights at night',['Their teeth','Birds that sleep early','The cooking fire']],
 ['Dragonflies and their giant ancestors have been around for how long?','Over 300 million years, since before the dinosaurs',['About 100 years','About 1 million years','Only since people built ponds']],
 ['Which mosquitoes bite people?','Only the females',['Only the males','Both equally','Only baby mosquitoes']],
 ['About what share of all known animal species are insects?','More than half',['About one in a hundred','About one in ten','None']],
 ['A leafcutter ant can carry a leaf piece many times its own weight. About how many times?','About 50 times',['About 2 times','About 1,000,000 times','Exactly its own weight']]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}

const G={key:'bug-hotel-1',name:'Bug hotel',
  levels:['Ladybird spots','Insect or not?','Amazing insects'],
  sub:s=>s.prog>=GOAL?'Every room in the family bug hotel is full':'Every right answer welcomes a new guest to the family bug hotel',
  tally:s=>s.prog>=GOAL?`Your family welcomed ${s.prog} guests`:s.prog?`${s.prog} of ${GOAL} guests checked in`:'Who’ll welcome the first guest?',
  learn:`<ul><li><b>Little one</b> counts the spots on a ladybird.</li><li><b>Big kid</b> learns that insects have 6 legs and three body parts, and that spiders, snails and worms are not insects.</li><li><b>Grown-up</b> learns amazing insect facts and how Jain care reaches even the tiniest creatures.</li></ul>
<p>An insect has a head, a thorax and an abdomen, six legs and usually two antennae. More than half of all known animal species are insects.</p>
<p>Many Jains avoid silk and honey, and finish their last meal before sunset, so that tiny creatures are not harmed. A bug hotel, a stack of sticks, leaves and hollow stems in the garden, gives minibeasts a safe home.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*9);let h='<svg viewBox="0 0 300 220"><path d="M60 70L150 20L240 70Z" fill="#8a5a2b"/><rect x="70" y="70" width="160" height="140" fill="#c49a6c"/>';
  const G2=['🐞','🐝','🐜','🦋','🐛','🪲','🦗','🐌','🕷️'];for(let i=0;i<9;i++){const x=95+(i%3)*55,y=100+Math.floor(i/3)*40;h+=`<rect x="${x-22}" y="${y-18}" width="44" height="34" rx="4" fill="#7a5230"/>`;if(i<k)h+=`<text x="${x}" y="${y+8}" font-size="22" text-anchor="middle">${G2[i]}</text>`}
  h+='</svg>';$('art').innerHTML=h;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:100,lives:3},{time:110,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[],last:-1};['big','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,cls,bcls){$('opts').className=cls||'';$('opts').innerHTML=o.map((x,i)=>`<button class="ob ${bcls||''}" data-i="${i}">${esc(String(x))}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function fresh(list,key){const left=list.filter(f=>!S.used.includes(key(f))),f=pick(left.length?left:list);S.used.push(key(f));return f}
function next(){S.n++;S.lock=0;S.t0=S.t;$('big').innerHTML='';let q,a,o;
  if(S.li===0){let n;do n=ri(1,S.n<4?4:7);while(n===S.last);S.last=n;const os=new Set([n]);while(os.size<3){const v=n+ri(-2,2);if(v>=1&&v<=7)os.add(v)}o=shuffle([...os]);S.q={ans:n,opts:o};
    $('ask').innerHTML='How many spots?';$('big').innerHTML=ladybird(n);say('How many spots does the ladybird have?');setOpts(o,'three','big');return}
  const r=Math.random();
  if(S.li===1&&r<.4){if(Math.random()<.5){a=pick(INS);q='Which one is an insect?';o=shuffle([a,...shuffle(NOT).slice(0,3).map(x=>x[0])])}else{const f=pick(NOT);a=f[0];q='Which one is NOT an insect?';o=shuffle([a,...shuffle(INS).slice(0,3)]);S.why=f[1]}}
  else{const f=fresh(S.li===1?BK:GR,f=>f[0]);q=f[0];a=f[1];o=shuffle([f[1],...f[2]])}
  S.q={ans:a,opts:o};$('ask').innerHTML=esc(q);setOpts(o)}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say('Count again. Touch each spot as you count!');return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<8?5:0))*m;S.score+=p;K.great();if(S.li===0)say(`Yes! ${WORDS[q.ans]} ${q.ans===1?'spot':'spots'}!`);else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,2400)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?(S.li===0?1300:1100):2500)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Super counter!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'guest':'guests'} checked in.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
