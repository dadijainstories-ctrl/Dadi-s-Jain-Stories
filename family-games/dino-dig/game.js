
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
const DINOS=['🦕','🦖'];const OTHERS=['🐈','🐟','🐄','🐓','🐘','🐒','🐸','🐢','🦜'];
const ERA={'T. rex':67,'Triceratops':67,'Stegosaurus':152,'Brachiosaurus':154,'Velociraptor':73,'Spinosaurus':97};
const JB=[['In Jain teaching, time turns like a wheel. How many spokes, called aras, are in each half of the wheel?','Six',['Two','Twelve','Twenty-four']],
 ['According to Jain texts, which ara of the falling half of time are we living in now?','The fifth',['The first','The third','The sixth']],
 ['In which ara did Mahavira live and teach?','The fourth',['The first','The fifth','The sixth']],
 ['Jain teaching says the universe was never created. What else does it say about it?','It will never end',['It is 6,000 years old','It was made by one god','It will end next year']]];
const JG=[['The two halves of the Jain wheel of time are utsarpini, the rising half, and which other?','Avasarpini, the falling half',['Samsara','Siddhashila','Chaturmas']],
 ['Jain texts say the fifth ara, the one we live in now, lasts how long?','21,000 years',['24 years','2,100 years','21 million years']],
 ['Who was the first Tirthankara of this half of the time cycle, born near the end of the third ara?','Rishabhdev',['Mahavira','Parshvanath','Neminath']],
 ['Both science and Jain teaching talk about huge stretches of time. Science says the giant dinosaurs died out about how long ago?','About 66 million years ago',['About 2,600 years ago','About 21,000 years ago','About 66 thousand years ago']]];
const BK=[['Which dinosaur had three horns on its face?','Triceratops',['T. rex','Stegosaurus','Velociraptor']],['Which dinosaur had big bony plates along its back and spikes on its tail?','Stegosaurus',['Triceratops','T. rex','Brachiosaurus']],
 ['What did T. rex eat?','Meat',['Only leaves','Only fruit','Only fish eggs']],['What did long-necked dinosaurs like Brachiosaurus eat?','Plants',['Other dinosaurs','Rocks','Insects only']],
 ['What is a fossil?','The remains or print of a living thing kept in rock',['A shiny new stone','A kind of dinosaur egg that still hatches','A type of volcano']],
 ['What is a scientist who studies fossils called?','A palaeontologist',['An astronaut','A dentist','A chef']],['Which animals alive today are descended from dinosaurs?','Birds',['Cats','Fish','Frogs']],
 ['Did people and the giant dinosaurs live at the same time?','No, the giant dinosaurs died out millions of years before people',['Yes, people rode them','Yes, but only in India','Only on islands']],
 ['Were flying pterosaurs dinosaurs?','No, they were flying reptiles, cousins of dinosaurs',['Yes, they were the biggest dinosaurs','They were giant birds','They were bats']]];
const GR=[['Put these in order, oldest first.','Triassic, Jurassic, Cretaceous',['Jurassic, Triassic, Cretaceous','Cretaceous, Jurassic, Triassic','Triassic, Cretaceous, Jurassic']],
 ['About how long ago did the giant dinosaurs die out?','About 66 million years ago',['About 6,000 years ago','About 1 million years ago','About 4 billion years ago']],
 ['A huge asteroid crater linked to the dinosaurs’ end is in which country?','Mexico',['India','Australia','Iceland']],
 ['Which giant volcanic eruptions in India happened around the same time the dinosaurs died out?','The Deccan Traps',['Mount Fuji','Krakatoa','Mayon']],
 ['Rajasaurus, a horned meat-eating dinosaur, was discovered in which Indian river valley?','The Narmada valley',['The Ganges delta','The Brahmaputra valley','The Kaveri delta']],
 ['Balasinor in Gujarat is famous for what dinosaur find?','Nests of fossil dinosaur eggs',['A living dinosaur','Dinosaur footprints on the moon','The first T. rex']],
 ['What does the word “dinosaur” mean?','Terrible lizard',['Giant bird','Ancient dragon','Big tooth']],
 ['Which feathered animal, found in Germany, links dinosaurs and birds?','Archaeopteryx',['Diplodocus','Ankylosaurus','Mammoth']],
 ['Real Velociraptors were about the size of what?','A turkey, and they had feathers',['A bus','A house cat','An elephant']],
 ['If Earth’s whole history were squeezed into one day, when would humans appear?','In the last few seconds before midnight',['At breakfast time','At noon','In the first hour']]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}

const G={key:'dino-dig-1',name:'Dinosaurs and the wheel of time',
  levels:['Find the dinosaur','Dino facts','Deep time and the Jain time cycle'],
  sub:s=>s.prog>=GOAL?'Your family dug up a whole dinosaur skeleton':'Every right answer digs up another fossil bone',
  tally:s=>s.prog>=GOAL?`Your family dug up ${s.prog} bones`:s.prog?`${s.prog} of ${GOAL} bones dug up`:'Who’ll find the first bone?',
  learn:`<ul><li><b>Little one</b> finds the dinosaur among animals alive today, the animals Jains care for.</li><li><b>Big kid</b> learns about famous dinosaurs and fossils, and about the Jain wheel of time, with six aras in each half, and which ara Mahavira lived in.</li>
<li><b>Grown-up</b> learns the three dinosaur periods and India’s own dinosaurs, and the Jain time cycle of utsarpini and avasarpini, the length of the fifth ara and Rishabhdev’s place at the start of this half-cycle.</li></ul>
<p>Science says dinosaurs lived in the Triassic, Jurassic and Cretaceous periods and the giant ones died out about 66 million years ago. Jain teaching describes time as a never-ending wheel: a rising half and a falling half, each with six aras. We live in the fifth ara of the falling half.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*10);let h='<svg viewBox="0 0 300 200"><rect x="0" y="60" width="300" height="140" fill="#c9a26b"/><rect x="0" y="60" width="300" height="10" fill="#7ea04a"/>';
  const B=[[60,120,30,8,10],[95,110,8,26,0],[120,128,34,8,-8],[160,112,8,30,0],[190,124,30,8,12],[80,150,24,7,20],[140,156,24,7,-15],[205,150,24,7,10],[235,130,14,14,0],[40,100,16,16,0]];
  B.forEach((b,i)=>h+=`<rect x="${b[0]}" y="${b[1]}" width="${b[2]}" height="${b[3]}" rx="4" fill="${i<k?'#fffbe9':'#b08a56'}" transform="rotate(${b[4]} ${b[0]} ${b[1]})"/>`);
  h+='<text x="260" y="50" font-size="34" text-anchor="middle">🦴</text></svg>';$('art').innerHTML=h;fit()}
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
  if(S.li===0){a=pick(DINOS);o=shuffle([a,...shuffle(OTHERS).slice(0,2)]);S.q={ans:a,opts:o};$('ask').innerHTML='Which one is a dinosaur?<small>Dinosaurs lived long, long ago. The others are animals Jains care for today.</small>';say('Can you find the dinosaur?');setOpts(o,'three','em');return}
  const r=Math.random();
  if(S.li===1&&r<.3||S.li===2&&r<.25){const ks=Object.keys(ERA);let x,y;do{[x,y]=shuffle(ks)}while(ERA[x]===ERA[y]);const d=Math.abs(ERA[x]-ERA[y]);a=`About ${d} million years`;q=`${x} lived about ${ERA[x]} million years ago and ${y} about ${ERA[y]} million years ago. How far apart in time did they live?`;
    o=fill(a,[d+10,Math.max(1,d-10),ERA[x]+ERA[y],d*2].map(v=>`About ${v} million years`))}
  else{const f=fresh(Math.random()<.5?(S.li===1?JB:JG):(S.li===1?BK:GR),f=>f[0]);q=f[0];a=f[1];o=shuffle([f[1],...f[2]])}
  S.q={ans:a,opts:o};$('ask').innerHTML=esc(q);setOpts(o)}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say('That animal is alive today. Find the dinosaur!');return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<8?5:0))*m;S.score+=p;K.great();if(S.li===0)say('Roar! You found the dinosaur!');else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,2400)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?(S.li===0?1300:1100):2500)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Dino spotter!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} fossil ${s.right===1?'bone':'bones'} dug up.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
