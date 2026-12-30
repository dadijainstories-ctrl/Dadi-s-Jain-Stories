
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
const SCENES=[
 `<defs><linearGradient id="g1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7e5f"/><stop offset="1" stop-color="#feb47b"/></linearGradient></defs><rect width="300" height="300" fill="url(#g1)"/><circle cx="220" cy="90" r="40" fill="#fff3b0"/><rect y="230" width="300" height="70" fill="#7a4a2a"/><text x="150" y="250" font-size="170" text-anchor="middle">🛕</text>`,
 `<rect width="300" height="300" fill="#bfe3ff"/><rect y="210" width="300" height="90" fill="#5fb3e8"/><text x="120" y="215" font-size="170" text-anchor="middle">🐘</text><text x="240" y="275" font-size="70" text-anchor="middle">🪷</text><circle cx="60" cy="60" r="30" fill="#ffe066"/>`,
 `<rect width="300" height="300" fill="#e6f7d9"/><text x="150" y="240" font-size="220" text-anchor="middle">🦚</text>`,
 `<rect width="300" height="300" fill="#1b1f4a"/><text x="200" y="130" font-size="110" text-anchor="middle">🌙</text><text x="60" y="80" font-size="40">⭐</text><text x="90" y="200" font-size="30">⭐</text><text x="230" y="250" font-size="36">⭐</text><text x="30" y="270" font-size="24">⭐</text><rect y="270" width="300" height="30" fill="#2e3a1a"/>`,
 `<rect width="300" height="300" fill="#fff7e6"/>${[120,95,70,45,22].map((r,i)=>`<circle cx="150" cy="150" r="${r}" fill="${['#e53935','#fb8c00','#fdd835','#43a047','#1e88e5'][i]}"/>`).join('')}${[0,45,90,135,180,225,270,315].map(a=>`<circle cx="${150+132*Math.cos(a*Math.PI/180)}" cy="${150+132*Math.sin(a*Math.PI/180)}" r="14" fill="#8e24aa"/>`).join('')}`,
 `<rect width="300" height="300" fill="#a8e6ff"/><rect y="200" width="300" height="100" fill="#7cc576"/><text x="150" y="230" font-size="190" text-anchor="middle">🌳</text><text x="80" y="150" font-size="40">🥭</text><text x="200" y="120" font-size="40">🥭</text><text x="240" y="280" font-size="50">🐒</text>`];
const SN=['A Jain temple, called a derasar','The elephant, sign of Ajitnath, with a lotus','A peacock: Digambara monks’ soft brushes are made of its naturally fallen feathers','The moon, sign of Chandraprabha','A rangoli for Mahavira’s Diwali','A tree with a monkey, sign of Abhinandan Swami'];
function tile(sc,k,N){const w=300/N,x=(k%N)*w,y=Math.floor(k/N)*w;return `<svg viewBox="${x} ${y} ${w} ${w}" preserveAspectRatio="none">${SCENES[sc]}</svg>`}
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}

const G={key:'sliding-puzzle-1',name:'Jain picture slide puzzle',
  levels:['Swap the pieces','Slide 3 by 3','Slide 4 by 4'],
  sub:s=>s.prog>=GOAL?'Your family finished the great picture wall':'Every puzzle you finish adds a picture to the family wall',
  tally:s=>s.prog>=GOAL?`Your family earned ${s.prog} puzzle points`:s.prog?`${s.prog} of ${GOAL} puzzle points`:'Who’ll finish the first puzzle?',
  learn:`<ul><li><b>Little one</b> taps two pieces to swap them, until the Jain picture is whole again: a derasar, Ajitnath’s elephant, Chandraprabha’s moon.</li><li><b>Big kid</b> slides tiles into the empty space on a 3 by 3 board. Fewer moves means more points.</li><li><b>Grown-up</b> solves the classic 4 by 4 puzzle, the “15 puzzle”, which became a craze in the 1880s.</li></ul>
<p>Every few rounds a bonus Jain question pops up: Tirthankara signs for little ones, festivals and the three jewels for big kids, and pilgrim hills, karma and anekantavada for grown-ups.</p>
<p>Each picture has a Jain meaning, shown under the puzzle: the signs of the Tirthankaras, the temple, a Diwali rangoli. Sliding puzzles build planning and patience. A tip for the big boards: finish the top row first, then the left column.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*6);let h='<svg viewBox="0 0 300 200">';
  for(let i=0;i<6;i++){const x=30+(i%3)*85,y=20+Math.floor(i/3)*85;h+=i<k?`<svg x="${x}" y="${y}" width="70" height="70" viewBox="0 0 300 300">${SCENES[i]}</svg>`:`<rect x="${x}" y="${y}" width="70" height="70" rx="6" fill="#dbe3f5"/>`}
  h+='</svg>';$('art').innerHTML=h;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:5,N:2},{time:240,N:3,shuf:24},{time:300,N:4,shuf:48}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:0,n:0,lock:0,order:shuffle([...Array(SCENES.length).keys()])};next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,0,0)}
function next(){S.n++;S.lock=0;S.moves=0;S.sel=-1;const L=LV[S.li];let N=L.N;if(S.li===0&&S.n>3)N=3;S.N=N;S.sc=S.order[(S.n-1)%S.order.length];const cnt=N*N;S.b=[...Array(cnt).keys()];S.hist=[];
  if(S.li===0){do{S.b=shuffle(S.b)}while(S.b.every((v,i)=>v===i));S.blank=-1}
  else{S.blank=cnt-1;let prev=-1;for(let k=0;k<L.shuf;k++){const nb=nbrs(S.blank,N).filter(p=>p!==prev);const p=pick(nb);prev=S.blank;swap(p,S.blank);S.hist.push(prev);S.blank=p}if(S.b.every((v,i)=>v===i))return next()}
  $('ask').innerHTML=(S.li===0?'Tap two pieces to swap them':'Slide the tiles to rebuild the picture')+`<small>${SN[S.sc]}</small>`;$('thumb').innerHTML=`<svg viewBox="0 0 300 300">${SCENES[S.sc]}</svg>`;if(S.li===0&&S.n===1)say('Tap two pieces to swap them, and make the picture whole!');draw()}
function nbrs(p,N){const r=Math.floor(p/N),c=p%N,o=[];if(r>0)o.push(p-N);if(r<N-1)o.push(p+N);if(c>0)o.push(p-1);if(c<N-1)o.push(p+1);return o}
function swap(a,b){const t=S.b[a];S.b[a]=S.b[b];S.b[b]=t}
function draw(){const N=S.N,cnt=N*N;$('board').className='';$('board').style.gridTemplateColumns=`repeat(${N},1fr)`;
  $('board').innerHTML=S.b.map((v,p)=>{const bl=S.li>0&&v===cnt-1&&!S.solved;return `<button class="t${bl?' blank':''}${p===S.sel?' sel':''}" data-p="${p}" aria-label="piece ${v+1}">${bl?'':tile(S.sc,v,N)}${S.li===1&&!bl?`<span class="num">${v+1}</span>`:''}</button>`}).join('');
  $('board').querySelectorAll('.t').forEach(b=>b.onclick=()=>tap(+b.dataset.p));$('moves').textContent=S.li?`Moves: ${S.moves}`:''}
function tap(p){if(!S||S.lock||K.mode!=='play')return;const N=S.N;
  if(S.li===0){if(S.sel<0){S.sel=p;K.note(7,K.now(),.12,.08,'sine');draw();return}if(S.sel===p){S.sel=-1;draw();return}swap(S.sel,p);S.sel=-1;S.moves++;K.fx([4,9],'triangle',.08)}
  else{const bp=S.b.indexOf(N*N-1);if(!nbrs(bp,N).includes(p)){K.fx([0,-3],'sine',.05);return}swap(p,bp);S.moves++;K.note(5,K.now(),.08,.06,'triangle')}
  if(S.b.every((v,i)=>v===i))return solved();draw()}
function solved(){S.lock=1;S.solved=1;draw();S.solved=0;$('board').className='done';S.right++;const N=S.N;let p;
  if(S.li===0){p=1;say(`You did it! ${SN[S.sc]}.`)}else{const par=S.li===1?30:80;p=Math.max(20,(S.li===1?100:250)-Math.max(0,S.moves-par)*2);K.toast(`Solved in ${S.moves} moves! +${p} · ${SN[S.sc]}`,2200)}
  S.score+=p;K.cheer();hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds)finish();else bonusEvery(next)},S.li===0?1800:2000)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.li===0?s.right:s.right*5,title:s.li===0?'Puzzle star!':'Time’s up!',lines:`${s.right} ${s.right===1?'puzzle':'puzzles'} finished.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
const BQ=[[["Which one is Mahavira’s sign, the lion?", "🦁", ["🐈", "🐕"]], ["Which one is Rishabhdev’s sign, the bull?", "🐂", ["🐖", "🐑"]], ["Which one is Ajitnath’s sign, the elephant?", "🐘", ["🦒", "🐪"]], ["Which one is Parshvanath’s sign, the snake?", "🐍", ["🐛", "🦎"]], ["Which one is Neminath’s sign, the conch?", "🐚", ["🐟", "🦀"]], ["Which one is Sambhavnath’s sign, the horse?", "🐎", ["🐄", "🐐"]], ["Which one is Shantinath’s sign, the deer?", "🦌", ["🐇", "🐿️"]], ["Which one is Munisuvrat’s sign, the tortoise?", "🐢", ["🐸", "🐊"]], ["Which one is Chandraprabha’s sign, the crescent moon?", "🌙", ["☀️", "⭐"]], ["Which one is a lotus?", "🪷", ["🌵", "🍄"]], ["Which one is a Diwali lamp?", "🪔", ["🎈", "🧸"]], ["Which one is the temple?", "🛕", ["🏰", "⛺"]], ["Which one is the temple bell?", "🔔", ["🥁", "🎺"]], ["Which one is the temple flag?", "🚩", ["🎈", "🪁"]], ["Which one is a prayer mala?", "📿", ["🧣", "🎀"]]], [["How many Tirthankaras are there in our time cycle?", "24", ["12", "10", "108"]], ["Who was the first Tirthankara?", "Rishabhdev", ["Mahavira", "Parshvanath", "Neminath"]], ["Who was the 24th Tirthankara?", "Mahavira", ["Rishabhdev", "Shantinath", "Ajitnath"]], ["How do Jains greet each other?", "Jai Jinendra", ["Good night", "Happy Diwali", "Well done"]], ["What does ahimsa mean?", "Not harming any living being", ["Always winning", "Eating lots", "Never speaking"]], ["Which festival is a time of fasting, forgiveness and prayer?", "Paryushan", ["Holi", "Christmas", "Pongal"]], ["What do Jains say to ask forgiveness at Samvatsari?", "Michchhami Dukkadam", ["Jai ho", "Shubh Diwali", "Namaste"]], ["What are the three jewels of Jainism?", "Right faith, right knowledge and right conduct", ["Gold, silver and pearls", "Food, water and sleep", "Sun, moon and stars"]], ["Which prayer bows to the five supreme beings?", "The Navkar Mantra", ["The Gayatri Mantra", "A birthday song", "The national anthem"]], ["Why do many Jains eat before sunset?", "To avoid harming tiny creatures that come out after dark", ["Because food is cheaper", "Because the shops close", "To sleep early"]], ["Where did Mahavira reach nirvana?", "Pavapuri", ["Palitana", "Ranakpur", "Mount Abu"]], ["Which Tirthankara has the snake as his sign?", "Parshvanath", ["Mahavira", "Rishabhdev", "Shantinath"]], ["How long does one samayika of calm meditation last?", "About 48 minutes", ["About 5 minutes", "A whole day", "A whole week"]], ["What is a Jain temple often called in Karnataka?", "A basadi", ["A pagoda", "A church", "A castle"]], ["Who was Mahavira’s mother?", "Trishala", ["Marudevi", "Vama", "Sita"]]], [["What does anekantavada teach?", "Truth has many sides, so look from other points of view", ["Only one view can be right", "Never ask questions", "Always agree with the eldest"]], ["What is aparigraha?", "Not clinging to possessions", ["Collecting as much as possible", "Never sharing", "Fasting every day"]], ["How many kinds of karma do Jains describe?", "8", ["3", "24", "12"]], ["On which hill in Jharkhand did 20 of the 24 Tirthankaras reach nirvana?", "Sammed Shikharji", ["Girnar", "Shatrunjaya", "Mount Abu"]], ["Where did Rishabhdev reach nirvana?", "Mount Ashtapada", ["Pavapuri", "Champapuri", "Girnar"]], ["Where did Neminath reach nirvana?", "Mount Girnar", ["Sammed Shikharji", "Pavapuri", "Ashtapada"]], ["Where did Vasupujya, the 12th Tirthankara, reach nirvana?", "Champapuri", ["Pavapuri", "Girnar", "Hastinapur"]], ["What are the two main Jain traditions?", "Digambara and Shvetambara", ["Theravada and Mahayana", "Shaiva and Vaishnava", "Sunni and Shia"]], ["Who was Mahavira’s chief disciple?", "Gautama Swami (Indrabhuti)", ["Bahubali", "Bharata", "Chandanbala"]], ["What is kevala jnana?", "Perfect, complete knowledge", ["A kind of fast", "A temple festival", "A holy river"]], ["What is the Jain word for a living soul?", "Jiva", ["Ajiva", "Pudgala", "Akasha"]], ["What is pratikraman?", "Looking back at one’s faults and asking forgiveness", ["A temple walk", "A festival meal", "A kind of prayer bead"]], ["Which king had caves carved for Jain monks at Udayagiri in Odisha?", "Kharavela", ["Ashoka", "Akbar", "Shivaji"]], ["What is syadvada?", "Saying “in some way it is”, so each view is partly true", ["A kind of temple", "A fasting rule", "A pilgrimage"]], ["In which language did Mahavira teach?", "Ardhamagadhi, a Prakrit", ["Latin", "Tamil", "Persian"]]]];
function bonusEvery(then){if(!S||!S.n||S.n%2!==0)return then();const L=BQ[S.li]||BQ[1];if(S.bqs===undefined){S.bqs=Math.floor(Math.random()*L.length);S.bq=0}const f=L[(S.bqs+S.bq++)%L.length];S.lock=1;
  const d=document.createElement('div');d.id='bonusq';d.innerHTML='<div class="bq"><b>Bonus Jain question</b><p></p><div class="bo"></div></div>';d.querySelector('p').textContent=f[0];
  const bo=d.querySelector('.bo');if(S.li===0)bo.classList.add('emo');const o=shuffle([f[1],...f[2]]);const iv=setInterval(()=>{if(!S){d.remove();clearInterval(iv)}},300);
  o.forEach(t=>{const b=document.createElement('button');b.textContent=t;b.onclick=()=>{if(d.dataset.done||!S)return;d.dataset.done=1;const ok=t===f[1];
    [...bo.children].forEach(c=>{c.disabled=true;if(c.textContent===f[1])c.classList.add('ok')});
    if(ok){S.score+=S.li===0?1:10;S.right++;K.great();try{if(S.li===0)say('Yes!')}catch(e){}}else K.bad();try{hud()}catch(e){}
    setTimeout(()=>{d.remove();clearInterval(iv);if(S)then()},ok?1100:2600)};bo.appendChild(b)});
  document.body.appendChild(d);try{if(S.li===0)say(f[0])}catch(e){}}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
