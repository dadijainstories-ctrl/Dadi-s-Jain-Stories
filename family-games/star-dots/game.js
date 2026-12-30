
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
const PICS=[{name:'a temple flag on its pole',pts:[[110,260],[110,40],[230,80],[110,120]],close:0},{name:'a temple',pts:[[70,260],[70,175],[112,175],[150,55],[188,175],[230,175],[230,260]],close:0},
 {name:'a fish',pts:[[40,150],[105,95],[185,115],[255,75],[240,150],[255,225],[185,185],[105,205]],close:0},{name:'a kalash, the temple water pot',pts:[[120,40],[180,40],[170,80],[230,140],[200,240],[100,240],[70,140],[130,80]],close:0},
 {name:'a star',pts:[0,1,2,3,4,5,6,7,8,9].map(i=>{const r=i%2?50:120,a=(-90+i*36)*Math.PI/180;return [Math.round(150+r*Math.cos(a)),Math.round(155+r*Math.sin(a))]}),close:0},
 {name:'the Saptarishi, or Big Dipper',pts:[[30,105],[85,95],[132,112],[172,138],[190,205],[268,215],[272,145]],close:3,fact:'In India these seven stars are named after seven wise sages, the Saptarishi.'},
 {name:'a boat',pts:[[40,175],[150,175],[150,45],[230,160],[160,160],[160,175],[262,175],[220,240],[82,240]],close:0},
 {name:'a lotus',pts:[[150,250],[90,215],[50,140],[105,165],[120,90],[150,150],[180,90],[195,165],[250,140],[210,215]],close:0}];
const BKSEQ=[[2,2,'counting in twos'],[5,5,'counting in fives, like the five great vows'],[10,10,'counting in tens, like the ten virtues'],[3,3,'counting in threes, like the three jewels'],[4,4,'counting in fours, like the four gates of the samavasarana']];
const GRSEQ=[['multiples of 8, like the eight karmas',i=>8*(i+1)],['multiples of 12, like the twelve vows of a householder',i=>12*(i+1)],['multiples of 24, like the Tirthankaras',i=>24*(i+1)],['multiples of 7',i=>7*(i+1)],['multiples of 9',i=>9*(i+1)],['square numbers',i=>(i+1)*(i+1)],['prime numbers',i=>[2,3,5,7,11,13,17,19,23,29,31][i]],['powers of two',i=>2**i],['counting down in 6s from 100',i=>100-6*i],['triangle numbers',i=>(i+1)*(i+2)/2]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}

const G={key:'star-dots-1',name:'Temple star dots',
  levels:['Count 1, 2, 3','Skip counting','Number patterns'],
  sub:s=>s.prog>=GOAL?'Your family filled the night sky with pictures':'Every star you join lights up the family sky',
  tally:s=>s.prog>=GOAL?`Your family joined ${s.prog} stars`:s.prog?`${s.prog} of ${GOAL} stars joined`:'Who’ll join the first star?',
  learn:`<ul><li><b>Little one</b> joins the stars 1, 2, 3 and on, to draw a picture: a temple, a lotus, a kalash, a temple flag.</li><li><b>Big kid</b> joins stars by skip counting with Jain numbers: threes like the three jewels, fours like the samavasarana’s gates, fives like the great vows, tens like the ten virtues.</li><li><b>Grown-up</b> joins stars numbered by multiples of 8 for the karmas, 12 for the householder’s vows, 24 for the Tirthankaras, and by squares, primes, powers of two and triangle numbers.</li></ul>
<p>Every few rounds a bonus Jain question pops up: Tirthankara signs for little ones, festivals and the three jewels for big kids, and pilgrim hills, karma and anekantavada for grown-ups.</p>
<p>Skip counting is the first step to times tables: counting in fives is the 5 times table.</p>
<p>One picture is real: the seven stars of the Big Dipper, which Indian tradition calls the Saptarishi, after seven wise sages.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*7),P=PICS[5].pts;let h='<svg viewBox="0 0 300 260">';
  for(let i=0;i<40;i++)h+=`<circle cx="${(i*73)%300}" cy="${(i*41)%260}" r="${i%3?1:1.8}" fill="#fff" opacity=".6"/>`;
  for(let i=1;i<k;i++)h+=`<line x1="${P[i-1][0]}" y1="${P[i-1][1]}" x2="${P[i][0]}" y2="${P[i][1]}" stroke="#ffd65c" stroke-width="3"/>`;if(k>=7)h+=`<line x1="${P[6][0]}" y1="${P[6][1]}" x2="${P[3][0]}" y2="${P[3][1]}" stroke="#ffd65c" stroke-width="3"/>`;
  P.forEach((p,i)=>h+=`<circle cx="${p[0]}" cy="${p[1]}" r="6" fill="${i<k?'#ffd65c':'#8892b8'}"/>`);h+='</svg>';$('art').innerHTML=h;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:5},{time:180},{time:210}];
function begin(i){S={li:i,t:0,score:0,right:0,n:0,lock:0,pics:0,skip:0,order:shuffle([...PICS.keys()])};next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,0,0)}
function next(){S.n++;S.lock=0;S.idx=0;let pic;do{pic=PICS[S.order[(S.n-1+S.skip)%S.order.length]];if(S.li===0&&pic.pts.length>8){S.skip=(S.skip||0)+1;continue}break}while(true);S.pic=pic;const n=pic.pts.length;
  if(S.li===0){S.labels=[...Array(n).keys()].map(i=>i+1);S.what='counting 1, 2, 3'}
  else if(S.li===1){const q=pick(BKSEQ);S.labels=[...Array(n).keys()].map(i=>q[0]+q[1]*i);S.what=q[2]}
  else{const q=pick(GRSEQ);S.labels=[...Array(n).keys()].map(q[1]);S.what=q[0]}
  S.extra=Array.from({length:30},()=>[ri(8,292),ri(8,292),Math.random()<.3?1.6:1]);$('note').textContent=S.li===0?'Join the stars: start at 1!':`Join the stars by ${S.what}. Start at ${S.labels[0]}!`;if(S.li===0&&S.n===1)say('Tap the stars in order. Start with number one!');draw()}
function draw(){const P=S.pic.pts;let h='<svg viewBox="0 0 300 300">';S.extra.forEach(e=>h+=`<circle cx="${e[0]}" cy="${e[1]}" r="${e[2]}" fill="#fff" opacity=".5"/>`);
  for(let i=1;i<S.idx;i++)h+=`<line x1="${P[i-1][0]}" y1="${P[i-1][1]}" x2="${P[i][0]}" y2="${P[i][1]}" stroke="#ffd65c" stroke-width="4" stroke-linecap="round"/>`;
  if(S.idx>=P.length){const c=S.pic.close;h+=`<line x1="${P[P.length-1][0]}" y1="${P[P.length-1][1]}" x2="${P[c][0]}" y2="${P[c][1]}" stroke="#ffd65c" stroke-width="4" stroke-linecap="round"/>`}
  const order=shuffle([...P.keys()]);order.forEach(i=>{const p=P[i];const lx=p[0]+(p[0]>150?-16:16),ly=p[1]+(p[1]>150?-14:20);h+=`<g class="dot${i<S.idx?' done':''}" data-i="${i}"><circle cx="${p[0]}" cy="${p[1]}" r="20" fill="transparent"/><circle class="s" cx="${p[0]}" cy="${p[1]}" r="7" fill="#eef3ff"/><text x="${lx}" y="${ly}" text-anchor="middle">${S.labels[i]}</text></g>`});
  $('sky').innerHTML=h+'</svg>';$('sky').querySelectorAll('.dot').forEach(g=>g.onclick=()=>tap(+g.dataset.i))}
function tap(i){if(!S||S.lock||K.mode!=='play')return;if(i<S.idx)return;
  if(i!==S.idx){const g=$('sky').querySelector(`.dot[data-i="${i}"]`);g.classList.add('nope');setTimeout(()=>g.classList.remove('nope'),400);K.fx([0,-3],'sine',.06);$('note').textContent=`Not ${S.labels[i]} yet. Which comes after ${S.idx?S.labels[S.idx-1]:'the start'}?`;return}
  S.idx++;S.right++;S.score+=S.li===0?0:5*S.li;K.note(Math.min(24,S.idx*2),K.now(),.18,.1,'sine');if(S.li===0)say(String(S.labels[i]));draw();hud();
  if(S.idx>=S.pic.pts.length){S.lock=1;S.pics++;const p=S.li===0?1:20*S.li;S.score+=p;K.cheer();const msg=`You drew ${S.pic.name}!`+(S.pic.fact?' '+S.pic.fact:'');$('note').textContent=msg;say(`You drew ${S.pic.name}!`);hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds)finish();else bonusEvery(next)},S.pic.fact?3200:1800)}}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:Math.round(s.right/(s.li===0?2:3)),title:s.li===0?'Star painter!':'Time’s up!',lines:`${s.pics} ${s.pics===1?'picture':'pictures'} drawn in the stars.`});art()}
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
