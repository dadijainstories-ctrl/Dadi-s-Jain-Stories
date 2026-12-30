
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
const TD=[['I am yellow and I shine in the sky in the daytime. What am I?','☀️',['🌙','🍌'],'the sun'],['I have a long trunk and big ears. What am I?','🐘',['🐒','🐟'],'an elephant'],['I say moo and give milk. What am I?','🐄',['🐓','🐈'],'a cow'],
 ['I have four wheels and go beep beep. What am I?','🚗',['🚲','✈️'],'a car'],['You wear me on your feet. What am I?','👟',['🧢','🧤'],'a shoe'],['I have pages full of stories. What am I?','📖',['🍎','🪁'],'a book'],
 ['I hop and say ribbit. What am I?','🐸',['🐶','🐝'],'a frog'],['I am round and you kick me. What am I?','⚽',['🧸','🥄'],'a ball'],['I have petals and smell sweet. What am I?','🌸',['🪨','🍞'],'a flower'],['I buzz and make honey. What am I?','🐝',['🐞','🦋'],'a bee']];
const BK=[['What has hands but cannot clap?','A clock',['A tree','A chair','A river']],['What has keys but cannot open a single lock?','A piano',['A door','A car','A diary']],['What gets wetter the more it dries?','A towel',['A cloud','A sponge cake','A fish']],
 ['What has a neck but no head?','A bottle',['A snake','A pillow','A spoon']],['What can you catch but never throw?','A cold',['A ball','A frisbee','A fish']],['What has many teeth but cannot bite?','A comb',['A shark','A baby','A crocodile']],
 ['What goes up but never comes down?','Your age',['A ball','Rain','A kite']],['What has an eye but cannot see?','A needle',['A potato','A storm','A bat']],['What is full of holes but still holds water?','A sponge',['A net','A bucket','A cup']],
 ['What has legs but cannot walk?','A table',['A spider','A dog','A runner']],['The more you take, the more you leave behind. What are they?','Footsteps',['Sweets','Photos','Coins']],
 ['Young Abhaykumar got a ring out of a dry well without climbing in. What did he drop onto it first?','Fresh cow dung, which stuck to the ring',['A fishing net','A heavy stone','A burning lamp']]];
const GR=[['A bat and a ball cost ₹110 together. The bat costs ₹100 more than the ball. How much is the ball?','₹5',['₹10','₹100','₹55']],
 ['5 machines take 5 minutes to make 5 toys. How long do 100 machines take to make 100 toys?','5 minutes',['100 minutes','20 minutes','1 minute']],
 ['Lily pads double every day and cover a pond in 48 days. On which day is the pond half covered?','Day 47',['Day 24','Day 12','Day 46']],
 ['A farmer has 17 sheep. All but 9 run away. How many are left?','9',['8','17','0']],['How many months of the year have 28 days?','All 12',['1','2','6']],
 ['In a race you overtake the runner in second place. What place are you in now?','Second',['First','Third','Last']],
 ['You have 9 coins and one is slightly heavier. What is the fewest weighings on a balance scale to find it for sure?','2',['1','3','4']],
 ['Abhaykumar, famous for his clever ideas, was the son of which king?','King Shrenik of Magadha',['King Siddhartha','King Bharat','King Ashoka']],
 ['After the cow dung dried on the ring, what did Abhaykumar do to bring it up?','Filled the well with water so it floated up',['Lowered a magnet','Waited for rain for a year','Asked a bird to fetch it']],
 ['Later in life, what did Abhaykumar choose to become?','A monk, a follower of Mahavira',['A merchant','A soldier','A sailor']]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.92;speechSynthesis.speak(u)}catch(e){}}

const G={key:'abhay-riddles-1',name:'Abhaykumar’s riddles',
  levels:['What am I?','Riddles and number puzzles','Trick logic'],
  sub:s=>s.prog>=GOAL?'Your family is as clever as Abhaykumar':'Every right answer earns a gold coin from King Shrenik’s treasury',
  tally:s=>s.prog>=GOAL?`Your family earned ${s.prog} gold coins`:s.prog?`${s.prog} of ${GOAL} gold coins earned`:'Who’ll solve the first riddle?',
  learn:`<ul><li><b>Little one</b> listens to a “what am I?” riddle and taps the right picture.</li><li><b>Big kid</b> solves classic riddles, where words have a second meaning, and number riddles.</li><li><b>Grown-up</b> cracks trick logic puzzles, where the first answer that pops into your head is usually wrong. Slow down and check!</li></ul>
<p>In Jain stories, Abhaykumar, son of King Shrenik of Magadha, was famous for clever ideas. As a boy, he got a ring out of a dry well by dropping fresh cow dung onto it, letting it dry, then filling the well with water until it floated up. He later became a monk and followed Mahavira.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*10);let h='<svg viewBox="0 0 300 200"><ellipse cx="150" cy="170" rx="110" ry="18" fill="#c9b6e8"/><rect x="90" y="110" width="120" height="60" rx="6" fill="#8a5a2b"/><path d="M90 110q60-50 120 0" fill="#a0692f"/>';
  for(let i=0;i<10;i++){const x=110+(i%5)*20,y=100-Math.floor(i/5)*14;h+=`<circle cx="${x}" cy="${y}" r="9" fill="${i<k?'#ffc83a':'#e3d7f2'}" stroke="${i<k?'#c9921a':'#d0c2e6'}" stroke-width="2"/>`}
  h+='<text x="250" y="60" font-size="34" text-anchor="middle">❓</text></svg>';$('art').innerHTML=h;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:110,lives:3},{time:130,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[]};['big','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,cls,bcls){$('opts').className=cls||'';$('opts').innerHTML=o.map((x,i)=>`<button class="ob ${bcls||''}" data-i="${i}">${esc(String(x))}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function fresh(list,key){const left=list.filter(f=>!S.used.includes(key(f))),f=pick(left.length?left:list);S.used.push(key(f));return f}
function fill(a,more){const s=new Set([a]);for(const x of shuffle(more))if(s.size<4&&x!==a)s.add(x);return shuffle([...s])}
function next(){S.n++;S.lock=0;S.t0=S.t;$('big').innerHTML='';let q,a,o;
  if(S.li===0){const f=fresh(TD,f=>f[0]);o=shuffle([f[1],...f[2]]);S.q={ans:f[1],opts:o,f};$('ask').innerHTML=esc(f[0]);$('big').textContent='🤔';say(f[0]);setOpts(o,'three','em');return}
  const r=Math.random();
  if(S.li===1&&r<.3){const x=ri(2,15),k=pick(['add','double','take']);let clue;
    if(k==='add'){const p=ri(3,9);clue=`If you add ${p} to me, you get ${x+p}.`}else if(k==='double'){clue=`If you double me, you get ${x*2}.`}else{const p=ri(1,x-1);clue=`If you take ${p} away from me, you get ${x-p}.`}
    a=String(x);q=`I am a number. ${clue} What number am I?`;$('big').textContent='🔢';o=fill(a,[x+1,x-1,x+2,x*2,x+5].filter(v=>v>0).map(String))}
  else if(S.li===2&&r<.35){const x=ri(6,15),who=pick([['mother','son'],['father','daughter'],['grandmother','grandson']]);a=String(x);q=`A ${who[0]} is three times as old as her ${who[1]}. In ${x} years she will be twice as old as the ${who[1]}. How old is the ${who[1]} now?`.replace('father is three times as old as her','father is three times as old as his').replace('In '+x+' years she','In '+x+' years '+(who[0]==='father'?'he':'she'));$('big').textContent='🎂';o=fill(a,[x*2,x*3,x+5,x-2].map(String))}
  else{const f=fresh(S.li===1?BK:GR,f=>f[0]);q=f[0];a=f[1];o=shuffle([f[1],...f[2]]);$('big').textContent=S.li===1?'🧩':'🧠'}
  S.q={ans:a,opts:o};$('ask').innerHTML=esc(q);setOpts(o)}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say('Not quite. Listen again: '+q.f[0]);return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<10?5:0))*m;S.score+=p;K.great();if(S.li===0)say(`Yes! I am ${q.f[3]}!`);else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,2600)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?(S.li===0?1500:1200):2700)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Riddle solver!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} gold ${s.right===1?'coin':'coins'} earned.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
