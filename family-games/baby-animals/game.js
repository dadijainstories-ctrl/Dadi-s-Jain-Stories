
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
// toddler: mother emoji, baby emoji, name, baby word
const MB=[['🐔','🐥','hen','chick'],['🦆','🐥','duck','duckling'],['🐄','🐮','cow','calf'],['🐈','🐱','cat','kitten'],['🐕','🐶','dog','puppy'],['🐖','🐷','pig','piglet'],['🐎','🐴','horse','foal'],['🐒','🐵','monkey','infant'],['🐘','🐘','elephant','calf'],['🐑','🐑','sheep','lamb'],['🐻','🐻','bear','cub'],['🐼','🐼','panda','cub'],['🦁','🦁','lion','cub'],['🐧','🐧','penguin','chick'],['🐸','🐸','frog','tadpole']];
// big kid: animal, accepted baby names (first one is the answer)
const NM=[['kangaroo',['joey']],['koala',['joey']],['horse',['foal']],['sheep',['lamb']],['goat',['kid']],['cat',['kitten']],['dog',['puppy']],['lion',['cub']],['tiger',['cub']],['bear',['cub']],['cow',['calf']],['elephant',['calf']],['whale',['calf']],['giraffe',['calf']],['duck',['duckling']],['goose',['gosling']],['swan',['cygnet']],['owl',['owlet']],['eagle',['eaglet']],['pig',['piglet']],['deer',['fawn']],['frog',['tadpole','froglet']],['butterfly',['caterpillar']],['hen',['chick']]];
const ALL=[...new Set(NM.flatMap(n=>n[1]))];
const CYC=[['butterfly',['egg','caterpillar','chrysalis','butterfly']],['frog',['egg','tadpole','froglet','frog']]];
const BF={horse:'The horse is Sambhavnath’s sign.',elephant:'The elephant is Ajitnath’s sign.',lion:'The lion is Mahavira’s sign.',monkey:'The monkey is Abhinandan Swami’s sign.',cow:'The bull is Rishabhdev’s sign.',frog:'Jains take care not to harm frogs and tadpoles.'};
const JQ=[['Jain texts describe three kinds of birth. How are heavenly beings said to be born?','Instantly, in a special place of birth (upapada)',['From eggs','From seeds','From a mother’s womb']],
 ['In Jain texts, a chick that hatches from an egg has which kind of womb birth?','Andaja, born from an egg',['Jarayuja, born in a birth sac','Potaja, born uncovered','Upapada, born instantly']],
 ['In Jain texts, a calf born wrapped in a thin birth sac is called what?','Jarayuja',['Andaja','Potaja','Sammurchhana']],
 ['In the story of Mahavira’s birth, who carried the baby to Mount Meru for his first bath?','Indra, king of the heavenly beings',['King Siddhartha','Gautam Swami','A white elephant']],
 ['Baby Mahavira was named Vardhamana. What does the name mean?','Ever growing, because the family’s wealth grew after his birth',['Brave lion','Born at sunrise','Little prince']],
 ['Which queen saw 14, or 16, special dreams before the 24th Tirthankara was born?','Queen Trishala',['Queen Marudevi','Queen Vama','Queen Chelna']],
 ['Which queen was the mother of Rishabhdev, the first Tirthankara?','Queen Marudevi',['Queen Trishala','Queen Vama','Queen Shivadevi']],
 ['Jain teaching says every living being, even a tiny insect, has a soul. What is the Jain word for a living soul?','Jiva',['Ajiva','Karma','Moksha']]];
const QS=[['About how long is an elephant pregnant before its calf is born?','About 22 months',['About 9 months','About 4 months','About 5 years']],
 ['In emperor penguins, who keeps the egg warm on their feet through the winter?','The father',['The mother','The grandmother','Nobody, it is buried in snow']],
 ['Which of these mammals lays eggs?','Platypus',['Dolphin','Bat','Kangaroo']],
 ['How does a young tadpole breathe underwater?','With gills',['With lungs','Through its tail','It holds its breath']],
 ['A butterfly’s life has four stages: egg, larva, pupa and adult. What is this big change called?','Complete metamorphosis',['Hibernation','Migration','Photosynthesis']],
 ['Who usually leads an elephant herd?','The oldest female',['The biggest male','The youngest calf','Whoever finds water first']]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}
const an=w=>(/^[aeiou]/.test(w)?'an ':'a ')+w;

const G={key:'baby-animals-1',name:'Baby animals and Jain births',
  levels:['Find the baby','Baby names','Life, growing and Jain birth stories'],
  sub:s=>s.prog>=GOAL?'Every baby is home with its family':'Every right answer brings a baby home to its family',
  tally:s=>s.prog>=GOAL?`Your family brought ${s.prog} babies home`:s.prog?`${s.prog} of ${GOAL} babies home`:'Who’ll bring the first baby home?',
  learn:`<ul><li><b>Little one</b> finds the baby that belongs to each mother animal, and hears which animals are signs of the Tirthankaras, like the horse for Sambhavnath and the lion for Mahavira.</li><li><b>Big kid</b> learns baby animal names, like foal, cub and calf, and the steps of a butterfly’s and a frog’s life.</li>
<li><b>Grown-up</b> answers questions on the three kinds of birth in Jain texts, the birth stories of Mahavira and Rishabhdev, and surprising animal parents.</li></ul>
<p>Jain texts describe three kinds of birth: in a womb, instantly in a special place, as heavenly beings are, and spontaneously, as many tiny beings are. Womb births are from an egg (andaja), in a birth sac (jarayuja) or uncovered (potaja).</p>
<p>When Mahavira was born, the story says Indra carried him to Mount Meru for his first bath. His parents named him Vardhamana, ever growing.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*8);let h='<svg viewBox="0 0 300 200"><rect x="0" y="130" width="300" height="70" fill="#9fd88a"/><path d="M0 130Q150 110 300 130" fill="#bde6a6"/><text x="60" y="140" font-size="70" text-anchor="middle">🦆</text>';
  for(let i=0;i<8;i++)h+=`<text x="${112+i*23}" y="${142}" font-size="24" text-anchor="middle" opacity="${i<k?1:.22}">🐥</text>`;
  h+='</svg>';$('art').innerHTML=h;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:90,lives:3},{time:90,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[],last:''};['big','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,cls,bcls){$('opts').className=cls||'';$('opts').innerHTML=o.map((x,i)=>`<button class="ob ${bcls||''}" data-i="${i}">${esc(String(x))}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function next(){S.n++;S.lock=0;S.t0=S.t;$('big').innerHTML='';let q,a,o;
  if(S.li===0){let m;do m=pick(MB);while(m[2]===S.last);S.last=m[2];const others=[];for(const x of shuffle(MB))if(others.length<2&&x[1]!==m[1]&&x[0]!==m[0]&&!others.some(y=>y[1]===x[1]))others.push(x);
    o=shuffle([m[1],...others.map(x=>x[1])]);S.q={ans:m[1],opts:o,m};$('ask').innerHTML=`Where is the ${m[2]}’s baby?`;$('big').textContent=m[0];
    say(`Can you find the ${m[2]}'s baby?`);setOpts(o,'three','em');return}
  if(S.li===1){if(Math.random()<.3){const c=pick(CYC),k=Math.floor(Math.random()*3);a=c[1][k+1];q=`In a ${c[0]}’s life, what comes after the ${c[1][k]}?`;
      o=shuffle([...c[1]])}
    else{const left=NM.filter(f=>!S.used.includes(f[0])),f=pick(left.length?left:NM);S.used.push(f[0]);a=f[1][0];q=`What is a baby ${f[0]} called?`;
      o=shuffle([a,...shuffle(ALL.filter(x=>!f[1].includes(x))).slice(0,3)])}}
  else{const B=Math.random()<.65?JQ:QS,left=B.filter(f=>!S.used.includes(f[0])),f=pick(left.length?left:B);S.used.push(f[0]);q=f[0];a=f[1];o=shuffle([f[1],...f[2]])}
  S.q={ans:a,opts:o};$('ask').innerHTML=esc(q);setOpts(o)}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say('Not that one. Look for the same animal, only smaller!');return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<6?5:0))*m;S.score+=p;K.great();
    if(S.li===0)say(`Yes! A baby ${q.m[2]} is called ${an(q.m[3])}. ${BF[q.m[2]]||''}`);else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,2200)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?(S.li===0?1700:1100):2300)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Every baby found!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'baby':'babies'} brought home.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
