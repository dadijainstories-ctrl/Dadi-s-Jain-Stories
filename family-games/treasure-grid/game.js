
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
const POOL=[['🔔','bell'],['🪔','lamp'],['🪷','lotus'],['🦁','lion'],['🐘','elephant'],['🐢','tortoise'],['🐚','conch shell'],['🌙','moon'],['🌼','marigold'],['📿','mala'],['🥥','coconut'],['🚩','flag'],['🛕','temple'],['🍚','rice']];
const COLS='ABCDE';const TREAS=['🪔','🔔','📿','🏺','🪷'];
function plane(x,y,em){const s=22,o=150;let h=`<svg viewBox="0 0 300 300" aria-label="coordinate grid">`;
  for(let i=-6;i<=6;i++){h+=`<line x1="${o+i*s}" y1="${o-6*s}" x2="${o+i*s}" y2="${o+6*s}" stroke="#cfe0e8"/><line x1="${o-6*s}" y1="${o+i*s}" x2="${o+6*s}" y2="${o+i*s}" stroke="#cfe0e8"/>`}
  h+=`<line x1="${o-6*s}" y1="${o}" x2="${o+6*s}" y2="${o}" stroke="#1f5068" stroke-width="3"/><line x1="${o}" y1="${o-6*s}" x2="${o}" y2="${o+6*s}" stroke="#1f5068" stroke-width="3"/>`;
  for(let i=-5;i<=5;i+=1){if(!i)continue;h+=`<text x="${o+i*s}" y="${o+16}" font-size="10" text-anchor="middle" fill="#1f5068" font-family="Nunito,sans-serif">${i}</text><text x="${o-8}" y="${o-i*s+4}" font-size="10" text-anchor="end" fill="#1f5068" font-family="Nunito,sans-serif">${i}</text>`}
  h+=`<text x="${o+6*s-4}" y="${o-6}" font-size="13" font-weight="800" fill="#1f5068" font-family="Nunito,sans-serif">x</text><text x="${o+8}" y="${o-6*s+12}" font-size="13" font-weight="800" fill="#1f5068" font-family="Nunito,sans-serif">y</text>`;
  return h+`<text x="${o+x*s}" y="${o-y*s+8}" font-size="22" text-anchor="middle">${em}</text></svg>`}
function map5(c,r,em){const s=48,x0=36,y0=10;let h=`<svg viewBox="0 0 290 290" aria-label="temple courtyard map"><rect x="${x0}" y="${y0}" width="${5*s}" height="${5*s}" fill="#f3e2b3" stroke="#8a6a2a" stroke-width="3"/>`;
  for(let i=1;i<5;i++)h+=`<line x1="${x0+i*s}" y1="${y0}" x2="${x0+i*s}" y2="${y0+5*s}" stroke="#c8ac70"/><line x1="${x0}" y1="${y0+i*s}" x2="${x0+5*s}" y2="${y0+i*s}" stroke="#c8ac70"/>`;
  for(let i=0;i<5;i++){h+=`<text x="${x0+i*s+s/2}" y="${y0+5*s+22}" font-size="18" font-weight="800" text-anchor="middle" fill="#1f5068" font-family="Nunito,sans-serif">${COLS[i]}</text><text x="${x0-12}" y="${y0+(4-i)*s+s/2+6}" font-size="18" font-weight="800" text-anchor="middle" fill="#1f5068" font-family="Nunito,sans-serif">${i+1}</text>`}
  return h+`<text x="${x0+c*s+s/2}" y="${y0+(4-r)*s+s/2+10}" font-size="30" text-anchor="middle">${em}</text></svg>`}
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}

const G={key:'treasure-grid-1',name:'Temple courtyard map',
  levels:['Find it!','Grid references','Coordinates'],
  sub:s=>s.prog>=GOAL?'Your family set out every puja item':'Every right answer finds a puja item for the temple',
  tally:s=>s.prog>=GOAL?`Your family found ${s.prog} puja items`:s.prog?`${s.prog} of ${GOAL} puja items found`:'Who’ll find the first puja item?',
  learn:`<ul><li><b>Little one</b> hears the name of a temple thing, like the bell, the lamp or Mahavira’s lion, and finds it on a small grid.</li><li><b>Big kid</b> finds lost puja items on a temple courtyard map with grid references: the letter tells you the column across, the number tells you the row up. C4 is column C, row 4.</li>
<li><b>Grown-up</b> reads coordinates on a samavasarana plan with negative numbers, reflects points and counts grid steps.</li></ul>
<p>Every few rounds a bonus Jain question pops up: Tirthankara signs for little ones, festivals and the three jewels for big kids, and pilgrim hills, karma and anekantavada for grown-ups.</p>
<p>Coordinates are written (x, y): go along the x axis first, then up or down the y axis. A handy rhyme: “along the corridor, then up the stairs”.</p>
<p>A samavasarana, the hall where a Tirthankara teaches, is drawn with the Tirthankara at the centre and gates facing all four directions, a perfect picture for a grid with (0, 0) in the middle.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*5);let h='<svg viewBox="0 0 300 220"><rect x="30" y="20" width="240" height="180" rx="10" fill="#f3e2b3" stroke="#8a6a2a" stroke-width="4"/><path d="M60 170q40-60 80-20t70-70" stroke="#c0392b" stroke-width="4" stroke-dasharray="8 7" fill="none"/>';
  const P=[[60,170],[105,128],[150,150],[190,110],[215,80]];P.forEach((p,i)=>h+=`<text x="${p[0]}" y="${p[1]+8}" font-size="${i<k?22:16}" text-anchor="middle" opacity="${i<k?1:.35}">${i<k?TREAS[i]:'✖️'}</text>`);
  h+='</svg>';$('art').innerHTML=h;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:100,lives:3},{time:110,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0};['big','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o){$('opts').className='';$('opts').innerHTML=o.map((x,i)=>`<button class="ob" data-i="${i}">${esc(String(x))}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function fill(a,more){const s=new Set([a]);for(const x of shuffle(more))if(s.size<4&&x!==a)s.add(x);return shuffle([...s])}
const P=(x,y)=>`(${x}, ${y})`;
function next(){S.n++;S.lock=0;S.t0=S.t;$('big').innerHTML='';let q,a,o;
  if(S.li===0){const items=shuffle(POOL).slice(0,9),t=ri(0,8);o=items.map((_,i)=>i);S.q={ans:t,opts:o,name:items[t][1]};
    $('ask').innerHTML=`Where is the ${items[t][1]}?`;say(`Can you find the ${items[t][1]}?`);
    $('opts').className='grid g3';$('opts').innerHTML=items.map((x,i)=>`<button class="ob cell" data-i="${i}" aria-label="${x[1]}">${x[0]}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i));return}
  if(S.li===1&&Math.random()<.5){const c=ri(0,4),r=ri(0,4),em=pick(TREAS);const idx=(4-r)*5+c;S.q={ans:idx,opts:[...Array(25).keys()],ref:COLS[c]+(r+1)};
    $('ask').innerHTML=`Find the puja item hidden in square ${COLS[c]}${r+1}!`;let h='';for(let row=0;row<5;row++){h+=`<div class="lab">${5-row}</div>`;for(let col=0;col<5;col++){const i=row*5+col;h+=`<button class="ob cell" data-i="${i}" aria-label="${COLS[col]}${5-row}"></button>`}}
    h+='<div></div>'+[...COLS].map(x=>`<div class="lab">${x}</div>`).join('');$('opts').className='grid g6';$('opts').innerHTML=h;$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i));return}
  if(S.li===1){const c=ri(0,4),r=ri(0,4),em=pick(TREAS);a=COLS[c]+(r+1);q=`On the temple courtyard map, which square is the ${em} in?`;$('big').innerHTML=map5(c,r,em);
    const near=[];if(r<4&&c<4)near.push(COLS[r]+(c+1));near.push(COLS[(c+1)%5]+(r+1),COLS[c]+((r+1)%5+1),COLS[(c+4)%5]+(r+1),COLS[c]+((r+3)%5+1));o=fill(a,near)}
  else{const x=ri(-5,5)||2,y=ri(-5,5)||-3,kind=Math.random(),em=pick(TREAS);
    if(kind<.45){a=P(x,y);q=`On the samavasarana plan, what are the coordinates of the ${em}?`;$('big').innerHTML=plane(x,y,em);o=fill(a,[P(y,x),P(-x,y),P(x,-y),P(-y,-x),P(x+1,y)])}
    else if(kind<.7){const ax=Math.random()<.5;a=ax?P(-x,y):P(x,-y);q=`The ${em} is at ${P(x,y)}. Where does it land if you reflect it in the ${ax?'y':'x'} axis?`;$('big').innerHTML=plane(x,y,em);o=fill(a,[P(-x,y),P(x,-y),P(-x,-y),P(y,x)])}
    else{const x2=ri(-5,5),y2=ri(-5,5);const d=Math.abs(x-x2)+Math.abs(y-y2)||1;a=String(d);q=`Walking carefully only along the paths of the grid, how many steps is it from ${P(x,y)} to ${P(x2,y2)}?`;$('big').innerHTML=plane(x,y,em);
      o=fill(a,[d+1,d-1,d+2,Math.abs(x-x2),Math.abs(y-y2),Math.abs(x+x2)+Math.abs(y+y2)].filter(v=>v>0).map(String))}}
  S.q={ans:a,opts:o};$('ask').innerHTML=esc(q);setOpts(o)}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').querySelectorAll('.ob')];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say(`Keep looking for the ${q.name}!`);return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans){b.classList.add('ok');if(q.ref)b.textContent='💎'}else if(j===i)b.classList.add('no')});
  const show=q.ref||(S.li===0?q.name:q.ans);
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<8?5:0))*m;S.score+=p;K.great();if(S.li===0)say(`Yes! You found the ${q.name}!`);else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${show}`,2400)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else bonusEvery(next)},ok?(S.li===0?1300:1100):2500)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Super finder!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} puja ${s.right===1?'item':'items'} found.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
const BQ=[[["Which one is Mahavira’s sign, the lion?", "🦁", ["🐈", "🐕"]], ["Which one is Rishabhdev’s sign, the bull?", "🐂", ["🐖", "🐑"]], ["Which one is Ajitnath’s sign, the elephant?", "🐘", ["🦒", "🐪"]], ["Which one is Parshvanath’s sign, the snake?", "🐍", ["🐛", "🦎"]], ["Which one is Neminath’s sign, the conch?", "🐚", ["🐟", "🦀"]], ["Which one is Sambhavnath’s sign, the horse?", "🐎", ["🐄", "🐐"]], ["Which one is Shantinath’s sign, the deer?", "🦌", ["🐇", "🐿️"]], ["Which one is Munisuvrat’s sign, the tortoise?", "🐢", ["🐸", "🐊"]], ["Which one is Chandraprabha’s sign, the crescent moon?", "🌙", ["☀️", "⭐"]], ["Which one is a lotus?", "🪷", ["🌵", "🍄"]], ["Which one is a Diwali lamp?", "🪔", ["🎈", "🧸"]], ["Which one is the temple?", "🛕", ["🏰", "⛺"]], ["Which one is the temple bell?", "🔔", ["🥁", "🎺"]], ["Which one is the temple flag?", "🚩", ["🎈", "🪁"]], ["Which one is a prayer mala?", "📿", ["🧣", "🎀"]]], [["How many Tirthankaras are there in our time cycle?", "24", ["12", "10", "108"]], ["Who was the first Tirthankara?", "Rishabhdev", ["Mahavira", "Parshvanath", "Neminath"]], ["Who was the 24th Tirthankara?", "Mahavira", ["Rishabhdev", "Shantinath", "Ajitnath"]], ["How do Jains greet each other?", "Jai Jinendra", ["Good night", "Happy Diwali", "Well done"]], ["What does ahimsa mean?", "Not harming any living being", ["Always winning", "Eating lots", "Never speaking"]], ["Which festival is a time of fasting, forgiveness and prayer?", "Paryushan", ["Holi", "Christmas", "Pongal"]], ["What do Jains say to ask forgiveness at Samvatsari?", "Michchhami Dukkadam", ["Jai ho", "Shubh Diwali", "Namaste"]], ["What are the three jewels of Jainism?", "Right faith, right knowledge and right conduct", ["Gold, silver and pearls", "Food, water and sleep", "Sun, moon and stars"]], ["Which prayer bows to the five supreme beings?", "The Navkar Mantra", ["The Gayatri Mantra", "A birthday song", "The national anthem"]], ["Why do many Jains eat before sunset?", "To avoid harming tiny creatures that come out after dark", ["Because food is cheaper", "Because the shops close", "To sleep early"]], ["Where did Mahavira reach nirvana?", "Pavapuri", ["Palitana", "Ranakpur", "Mount Abu"]], ["Which Tirthankara has the snake as his sign?", "Parshvanath", ["Mahavira", "Rishabhdev", "Shantinath"]], ["How long does one samayika of calm meditation last?", "About 48 minutes", ["About 5 minutes", "A whole day", "A whole week"]], ["What is a Jain temple often called in Karnataka?", "A basadi", ["A pagoda", "A church", "A castle"]], ["Who was Mahavira’s mother?", "Trishala", ["Marudevi", "Vama", "Sita"]]], [["What does anekantavada teach?", "Truth has many sides, so look from other points of view", ["Only one view can be right", "Never ask questions", "Always agree with the eldest"]], ["What is aparigraha?", "Not clinging to possessions", ["Collecting as much as possible", "Never sharing", "Fasting every day"]], ["How many kinds of karma do Jains describe?", "8", ["3", "24", "12"]], ["On which hill in Jharkhand did 20 of the 24 Tirthankaras reach nirvana?", "Sammed Shikharji", ["Girnar", "Shatrunjaya", "Mount Abu"]], ["Where did Rishabhdev reach nirvana?", "Mount Ashtapada", ["Pavapuri", "Champapuri", "Girnar"]], ["Where did Neminath reach nirvana?", "Mount Girnar", ["Sammed Shikharji", "Pavapuri", "Ashtapada"]], ["Where did Vasupujya, the 12th Tirthankara, reach nirvana?", "Champapuri", ["Pavapuri", "Girnar", "Hastinapur"]], ["What are the two main Jain traditions?", "Digambara and Shvetambara", ["Theravada and Mahayana", "Shaiva and Vaishnava", "Sunni and Shia"]], ["Who was Mahavira’s chief disciple?", "Gautama Swami (Indrabhuti)", ["Bahubali", "Bharata", "Chandanbala"]], ["What is kevala jnana?", "Perfect, complete knowledge", ["A kind of fast", "A temple festival", "A holy river"]], ["What is the Jain word for a living soul?", "Jiva", ["Ajiva", "Pudgala", "Akasha"]], ["What is pratikraman?", "Looking back at one’s faults and asking forgiveness", ["A temple walk", "A festival meal", "A kind of prayer bead"]], ["Which king had caves carved for Jain monks at Udayagiri in Odisha?", "Kharavela", ["Ashoka", "Akbar", "Shivaji"]], ["What is syadvada?", "Saying “in some way it is”, so each view is partly true", ["A kind of temple", "A fasting rule", "A pilgrimage"]], ["In which language did Mahavira teach?", "Ardhamagadhi, a Prakrit", ["Latin", "Tamil", "Persian"]]]];
function bonusEvery(then){if(!S||!S.n||S.n%4!==0)return then();const L=BQ[S.li]||BQ[1];if(S.bqs===undefined){S.bqs=Math.floor(Math.random()*L.length);S.bq=0}const f=L[(S.bqs+S.bq++)%L.length];S.lock=1;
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
