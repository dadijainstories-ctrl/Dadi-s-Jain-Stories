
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
const ANI=[['🐘','elephant'],['🦁','lion'],['🐢','tortoise'],['🐄','cow'],['🦚','peacock'],['🐟','fish'],['🦒','giraffe'],['🦓','zebra'],['🐒','monkey'],['🐇','rabbit']];
const OBJ=[['🍉','watermelon'],['🍍','pineapple'],['🚲','bicycle'],['🎸','guitar'],['🦓','zebra'],['🐝','bee'],['🌻','sunflower'],['🍓','strawberry'],['🏰','castle'],['🚂','train'],['🐙','octopus'],['🦜','parrot'],['🌈','rainbow'],['🎂','birthday cake'],['🧩','jigsaw piece'],['🪷','lotus'],['🦋','butterfly'],['🍕','pizza']];
const BK=[['🙂','Riya sees a 6 painted on the floor. Aarav, standing opposite her, sees a 9. Who is right?','Both, from where each one stands',['Only Riya','Only Aarav','Neither of them']],
 ['🌳','The tree is on your left. Your friend stands facing you. Where is the tree for your friend?','On their right',['On their left too','Behind them','Above them']],
 ['🥛','A glass has water up to the middle. One person says half full, the other says half empty. Who is right?','Both, they describe the same glass',['Only half full','Only half empty','Neither']],
 ['🐘','Six blind men touch an elephant. The one holding the trunk says an elephant is like a…','Snake',['Wall','Fan','Rope']],
 ['🐘','The blind man who touches the elephant’s ear says an elephant is like a…','Fan',['Pillar','Snake','Spear']],
 ['🐘','The blind man who touches the elephant’s leg says an elephant is like a…','Pillar',['Rope','Fan','Snake']],
 ['🐘','The blind man who holds the elephant’s tail says an elephant is like a…','Rope',['Wall','Pillar','Fan']],
 ['🐘','What was wrong with what the six blind men said?','Each was partly right, but no one knew the whole elephant',['They were all completely wrong','Only one of them was right','Elephants are really snakes']],
 ['🪙','A coin is lying on the table. You see heads. What does someone under the glass table see?','Tails',['Heads too','Nothing','Both sides']],
 ['🌧️','You wanted to play outside, but a farmer wanted rain. It rains. Was the rain good or bad?','It depends on whose side you look from',['Only bad','Only good','Rain is never good']]];
const GR=[['🔭','What does the Jain idea of anekantavada teach?','Truth has many sides, and no single view sees all of it',['There is only one right opinion','Only monks can know the truth','Nothing is ever true']],
 ['🗣️','Syadvada adds the word syat, “in some way”, before a statement. Why?','Each statement is true from one point of view',['To make the statement louder','Because the word is lucky','To turn every statement false']],
 ['7️⃣','Syadvada lists how many ways of stating something, called saptabhangi?','Seven',['Three','Twelve','Twenty-four']],
 ['👁️','In Jain thought, what is a naya?','A partial viewpoint, one way of looking at a thing',['A temple bell','A fast day','A kind of prayer bead']],
 ['🥫','A can seen from the top looks like a circle. What does it look like from the side?','A rectangle',['A triangle','A star','A circle too']],
 ['🍦','An ice-cream cone seen from the side looks like a triangle. What does it look like from straight above?','A circle',['A square','A triangle','A line']],
 ['🕊️','Which Jain thinker deeply influenced Mahatma Gandhi?','Shrimad Rajchandra',['Abhaykumar','King Shrenik','Gautam Swami']],
 ['🤝','Two friends disagree. What would anekantavada suggest first?','Try to see what is true in the other view',['Shout until one gives up','Never speak again','Ask whose family is older']]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}

const G={key:'many-sides-1',name:'Many sides',
  levels:['Who is hiding?','Close-ups and points of view','Anekantavada'],
  sub:s=>s.prog>=GOAL?'Your family has seen the whole elephant':'Every right answer shows the family one more side of the elephant',
  tally:s=>s.prog>=GOAL?`Your family saw ${s.prog} sides`:s.prog?`${s.prog} of ${GOAL} sides seen`:'Who’ll spot the first side?',
  learn:`<ul><li><b>Little one</b> guesses an animal from a close-up through the magnifying glass.</li><li><b>Big kid</b> guesses things from a tiny piece, works out how one thing looks from two places, and meets the six blind men and the elephant.</li>
<li><b>Grown-up</b> learns anekantavada, syadvada and nayas, the Jain ways of seeing that truth has many sides.</li></ul>
<p>In the old story, six blind men touch one elephant. One feels the trunk and says “snake”, one feels the leg and says “pillar”, one feels the ear and says “fan”. Each is partly right, and none sees the whole. Jains call this anekantavada: listen for what is true in someone else’s view before you argue.</p>
<p>Next time two of you disagree, try to say what is right about the other person’s side first.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*6),p=['trunk','ear','leg','tail','side','tusk'];let h='<svg viewBox="0 0 300 200"><text x="150" y="130" font-size="110" text-anchor="middle">🐘</text>';
  p.forEach((w,i)=>h+=`<text x="${35+i*46}" y="190" font-size="14" font-weight="800" text-anchor="middle" fill="${i<k?'#5b30b8':'#5b30b855'}" font-family="Nunito,sans-serif">${w}</text>`);$('art').innerHTML=h+'</svg>';fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:100,lives:3},{time:120,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[],last:''};['big','opts'].forEach(k=>$(k).innerHTML='');$('lens').hidden=true;next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,cls,bcls){$('opts').className=cls||'';$('opts').innerHTML=o.map((x,i)=>`<button class="ob ${bcls||''}" data-i="${i}">${esc(String(x))}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function fresh(list,key){const left=list.filter(f=>!S.used.includes(key(f))),f=pick(left.length?left:list);S.used.push(key(f));return f}
function lens(e,z){const sp=$('lens').querySelector('span');$('lens').hidden=false;sp.style.transition='none';sp.textContent=e;
  const ox=35+Math.random()*30,oy=35+Math.random()*30;sp.style.transformOrigin=`${ox}% ${oy}%`;sp.style.transform=`scale(${z})`;void sp.offsetWidth;sp.style.transition=''}
function reveal(){if(!$('lens').hidden)$('lens').querySelector('span').style.transform='scale(1)'}
function next(){S.n++;S.lock=0;S.t0=S.t;$('big').textContent='';$('lens').hidden=true;let q,a,o;
  if(S.li===0){const f=fresh(ANI,f=>f[0]);o=shuffle([f[0],...shuffle(ANI.filter(x=>x!==f)).slice(0,2).map(x=>x[0])]);lens(f[0],2.6);
    S.q={ans:f[0],opts:o,nm:f[1]};$('ask').textContent='Who is hiding under the magnifying glass?';say('Who is hiding under the magnifying glass?');setOpts(o,'three','em');return}
  let type;do type=pick(S.li===1?['crop','crop','pv']:['crop','gr','gr']);while(type===S.last&&Math.random()<.6);S.last=type;
  if(type==='crop'){const f=fresh(OBJ,f=>f[0]);lens(f[0],S.li===1?3.6:5);q='Only a tiny piece shows. What is it?';a=f[1];o=shuffle([a,...shuffle(OBJ.filter(x=>x!==f)).slice(0,3).map(x=>x[1])])}
  else{const f=fresh(S.li===1?BK:GR,f=>f[1]);$('big').textContent=f[0];q=f[1];a=f[2];o=shuffle([f[2],...f[3]])}
  S.q={ans:a,opts:o};$('ask').textContent=q;setOpts(o)}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say('Not that one. Look closely!');return}
  S.lock=1;reveal();bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<8?5:0))*m;S.score+=p;K.great();if(S.li===0)say(`Yes! It's the ${q.nm}!`);else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,2600)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?(S.li===0?1600:1300):2700)}
function finish(){if(!S)return;const s=S;S=null;$('lens').hidden=true;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Sharp eyes!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'side':'sides'} seen.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
