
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
const PICS=['🍎','🍌','🍇','⭐','🌙','❤️','🐘','🦚','🌸','🔵','🟡','🟢','🔺','🟥'];
const ARROWS=['⬆️','➡️','⬇️','⬅️'];
const FACTS=[['📜','Which Jain scholar described the numbers 1, 2, 3, 5, 8, 13 around 1150, before Fibonacci?','Acharya Hemachandra',['Aryabhata','Ramanujan','Euclid']],
 ['🧮','Mahaviracharya, a Jain mathematician, wrote which famous maths book in the 9th century?','Ganita Sara Sangraha',['The Kalpasutra','The Panchatantra','The Ramayana']],
 ['🎵','Indian scholars found the Fibonacci numbers by counting patterns of what?','Short and long beats in poetry',['Stars in the sky','Coins in a box','Steps in a temple']],
 ['🌻','Where can you see Fibonacci numbers in nature?','The spirals of seeds in a sunflower',['The colours of a rainbow','The number of legs on a spider','The stripes on a zebra']]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}

const G={key:'pattern-train-1',name:'Pattern train',
  levels:['Picture patterns','Tricky patterns and number rules','Growing sequences and Fibonacci'],
  sub:s=>s.prog>=GOAL?'Your family’s pattern train is the longest in India':'Every right answer adds one more carriage to the family pattern train',
  tally:s=>s.prog>=GOAL?`Your family added ${s.prog} carriages`:s.prog?`${s.prog} of ${GOAL} carriages`:'Who’ll add the first carriage?',
  learn:`<ul><li><b>Little one</b> finishes picture patterns like apple, banana, apple, banana.</li><li><b>Big kid</b> solves trickier patterns like ABB and ABC, turning arrows, and number patterns that go up or down by the same amount.</li>
<li><b>Grown-up</b> finds the rule in growing sequences, Fibonacci numbers and triangular numbers, and learns about Jain mathematicians.</li></ul>
<p>Around 1150, the Jain scholar Acharya Hemachandra described the sequence 1, 2, 3, 5, 8, 13, where each number is the sum of the two before it, about fifty years before Fibonacci did in Italy. The Jain mathematician Mahaviracharya wrote the Ganita Sara Sangraha in the 9th century.</p>
<p>Make a pattern with spoons and cups at the table and ask the next person to continue it.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*7);let h='<svg viewBox="0 0 300 200"><line x1="0" y1="150" x2="300" y2="150" stroke="#555" stroke-width="4"/><text x="40" y="140" font-size="44" text-anchor="middle">🚂</text>';
  for(let i=0;i<7;i++){const x=70+i*32;h+=`<rect x="${x}" y="112" width="28" height="30" rx="4" fill="${i<k?['#e03131','#1971c2','#f59f00'][i%3]:'#fff'}" stroke="#a51d1d" stroke-width="2"/>`}$('art').innerHTML=h+'</svg>';fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:100,lives:3},{time:120,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,last:'',fi:0};next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,cls,bcls){$('opts').className=cls||'';$('opts').innerHTML=o.map((x,i)=>`<button class="ob ${bcls||''}" data-i="${i}">${esc(String(x))}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function train(items){$('train').innerHTML='<span class="eng">🚂</span>'+items.map(x=>`<span class="car${x==='?'?' q':''}">${esc(String(x))}</span>`).join('')}
function picPattern(unit,len){const seq=[];for(let i=0;i<len;i++)seq.push(unit[i%unit.length]);return seq}
function nums(a,ds){const s=new Set();let g=0;while(s.size<3&&g++<200){const d=a+pick(ds);if(d!==a&&d>=0)s.add(d)}return shuffle([a,...s])}
function next(){S.n++;S.lock=0;S.t0=S.t;let q,a,o,bc='';
  if(S.li===0){const p=shuffle(PICS).slice(0,2),seq=picPattern(p,5),ans=p[5%2];train([...seq,'?']);a=ans;o=shuffle([p[0],p[1],pick(PICS.filter(x=>!p.includes(x)))]);
    S.q={ans:a,opts:o};$('ask').textContent='What comes next?';say('What comes next on the pattern train?');setOpts(o,'three','em');return}
  let type;do type=pick(S.li===1?['pic','pic','arrow','add','sub']:['grow','fib','tri','dbl','letters','fact']);while(type===S.last);S.last=type;
  if(type==='pic'){const k=pick(['ABB','ABC','AABB','ABBC']),p=shuffle(PICS).slice(0,3),unit=[...k].map(ch=>p['ABC'.indexOf(ch)]);const len=unit.length*2+ri(0,unit.length-1),seq=picPattern(unit,len+1),ans=seq.pop();
    train([...seq,'?']);q='What comes next?';a=ans;o=shuffle([...new Set([...p,pick(PICS.filter(x=>!p.includes(x)))])]).slice(0,4);if(!o.includes(a))o[0]=a;o=shuffle(o);bc='em'}
  else if(type==='arrow'){const dir=pick([1,-1]),st=ri(0,3),seq=[];for(let i=0;i<6;i++)seq.push(ARROWS[(st+dir*i+40)%4]);const ans=seq.pop();train([...seq,'?']);q='The arrow keeps turning the same way. What comes next?';a=ans;o=[...ARROWS];bc='em'}
  else if(type==='add'){const st=ri(1,20),d=ri(2,9),seq=[0,1,2,3,4].map(i=>st+d*i);train([...seq,'?']);q=`What comes next? Look for the rule.`;a=st+d*5;o=nums(a,[-d,d,-1,1,2])}
  else if(type==='sub'){const d=ri(2,8),st=d*ri(8,12)+ri(0,5),seq=[0,1,2,3,4].map(i=>st-d*i);train([...seq,'?']);q='This pattern goes down. What comes next?';a=st-d*5;o=nums(a,[-d,d,-1,1,-2])}
  else if(type==='grow'){const st=ri(1,10),d0=ri(1,3),seq=[st];for(let i=1;i<6;i++)seq.push(seq[i-1]+d0+i-1);const ans=seq.pop();train([...seq,'?']);q='The gap grows by 1 each time. What comes next?';a=ans;o=nums(a,[-2,-1,1,2,3])}
  else if(type==='fib'){const a0=pick([1,2,3]),b0=a0+ri(0,3),seq=[a0,b0];for(let i=2;i<7;i++)seq.push(seq[i-1]+seq[i-2]);const ans=seq.pop();train([...seq,'?']);q='Each number is the two before it added together. What comes next?';a=ans;o=nums(a,[-3,-2,-1,1,2,5])}
  else if(type==='tri'){const seq=[1,3,6,10,15,21,28,36],k=ri(4,6),sh=seq.slice(0,k);train([...sh,'?']);q='These are triangular numbers, like dots stacked in a triangle. What comes next?';a=seq[k];o=nums(a,[-2,-1,1,2,3])}
  else if(type==='dbl'){const st=ri(1,5),seq=[0,1,2,3,4].map(i=>st*2**i);train([...seq,'?']);q='What comes next? Look for the rule.';a=st*32;o=nums(a,[-st*16,st*16,-2,2,st*2])}
  else if(type==='letters'){const st=ri(0,8),d=pick([2,3]),seq=[0,1,2,3].map(i=>String.fromCharCode(65+st+d*i));train([...seq,'?']);q='Which letter comes next?';const ai=st+d*4;a=String.fromCharCode(65+ai);o=shuffle([a,String.fromCharCode(65+ai-1),String.fromCharCode(65+ai+1),String.fromCharCode(65+ai-d+1)].filter((v,i,ar)=>ar.indexOf(v)===i))}
  else{const f=FACTS[S.fi++%FACTS.length];train([f[0]]);q=f[1];a=f[2];o=shuffle([f[2],...f[3]])}
  S.q={ans:a,opts:o};$('ask').textContent=q;setOpts(o,o.length===3?'three':'',bc)}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say('Not that one. Say the pattern out loud!');return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  const qc=$('train').querySelector('.q');if(qc){qc.textContent=q.ans;qc.classList.remove('q')}
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<8?5:0))*m;S.score+=p;K.great();if(S.li===0)say('Yes! Choo choo!');else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,2600)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?1300:2700)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Pattern spotter!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'carriage':'carriages'} added.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
