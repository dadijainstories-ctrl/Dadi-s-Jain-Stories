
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
const WORDS=['zero','one','two','three','four','five','six','seven','eight','nine','ten'];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
// lo..hi number line, frog at f, optional arc from f by d, big pads for toddlers
function line(lo,hi,f,d,big,hide){const n=hi-lo,W=600,pad=big?60:34,step=(W-2*pad/1.2)/n,x=v=>pad/1.2+(v-lo)*step,y=big?90:70;let h=`<svg viewBox="0 0 ${W} ${big?160:130}"><path d="M10 ${y}H${W-10}" stroke="#0e2a1e" stroke-width="3"/>`;
  for(let v=lo;v<=hi;v++){const X=x(v),lab=!hide||v===lo||v===hi||v===0||v===f;h+=big?`<g class="pad" data-v="${v}"><ellipse cx="${X}" cy="${y}" rx="${step*.42}" ry="${step*.24}" fill="#5cb85c" stroke="#2f7a2a" stroke-width="3"/><text x="${X}" y="${y+12}" font-size="34" font-weight="800" text-anchor="middle" fill="#fff">${v}</text></g>`:
    `<path d="M${X} ${y-8}v16" stroke="#0e2a1e" stroke-width="2"/>`+(lab?`<text x="${X}" y="${y+30}" font-size="${n>16?15:18}" font-weight="800" text-anchor="middle" fill="${v<0?'#1e5aa8':'#0e2a1e'}">${v}</text>`:'')}
  if(d){const a=x(f),b=x(f+d),mid=(a+b)/2;h+=`<path d="M${a} ${y-14}Q${mid} ${y-70} ${b} ${y-14}" fill="none" stroke="#e0533a" stroke-width="3" stroke-dasharray="6 6"/><text x="${mid}" y="${y-56}" font-size="20" font-weight="800" text-anchor="middle" fill="#e0533a">${d>0?'+':'−'}${Math.abs(d)}</text><text x="${b}" y="${y-18}" font-size="26" text-anchor="middle">❓</text>`}
  if(f!=null)h+=`<text x="${x(f)}" y="${y-(big?24:14)}" font-size="${big?44:32}" text-anchor="middle">🐸</text>`;return h+'</svg>'}
const QS=[['Picture the middle world, where we live, as 0 on a number line, and the seven Jain hells below it as −1 to −7. Which number stands for the lowest hell?','−7',['−1','7','0']],
 ['On that number line, with the hells at −1 to −7, which is further below the middle world, −2 or −6?','−6',['−2','They are the same','Neither']],
 ['In a story, a soul is born in the 2nd hell, at −2, and in its next life rises 2 levels. Where is it now?','0, the middle world',['−4','2','−2']],
 ['Which is colder, −7°C or −2°C?','−7°C',['−2°C','They are the same','You can’t tell']],['Which number is bigger, −3 or −8?','−3',['−8','They are the same','Neither']],
 ['The Dead Sea shore is about 430 m below sea level. How would you write that height?','−430 m',['430 m','0 m','4.3 m']],['What is −5 + 5?','0',['10','−10','5']]];

const G={key:'frog-hops-1',name:'Temple pond frog hops',
  levels:['Hop to the number','Hop forward and back','Below zero and the Jain worlds'],
  sub:s=>s.prog>=GOAL?'Your family frog has hopped all the way across the pond':'Every right answer is one hop across the family pond',
  tally:s=>s.prog>=GOAL?`Your family frog made ${s.prog} hops`:s.prog?`${s.prog} of ${GOAL} hops`:'Who’s hopping first?',
  learn:`<p>Jains take great care of frogs and other small creatures, especially in the rainy season. Here a frog hops safely across the lily pads of a temple pond.</p>
<ul><li><b>Little one</b> taps the lily pad with the number asked for.</li><li><b>Big kid</b> adds and takes away by hopping along a number line. Adding hops right, taking away hops left.</li>
<li><b>Grown-up</b> works with negative numbers: a winter night at the Jain temple in Toronto, and a number line of the Jain universe with the middle world at 0 and the seven hells below it at −1 to −7.</li></ul>
<p>Every few rounds a bonus Jain question pops up: Tirthankara signs for little ones, festivals and the three jewels for big kids, and pilgrim hills, karma and anekantavada for grown-ups.</p>
<p>On a number line, numbers get bigger to the right and smaller to the left. That’s why −3 is bigger than −8: it is further right.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),p=Math.round(n/GOAL*8);let h='<svg viewBox="0 0 300 160"><rect x="0" y="40" width="300" height="120" rx="20" fill="#4aa8b0"/>';
  for(let i=0;i<9;i++){const x=22+i*32,y=110-(i%2)*14;h+=`<ellipse cx="${x}" cy="${y}" rx="14" ry="7" fill="#5cb85c"/>`}const fx=22+p*32,fy=110-(p%2)*14;h+=`<text x="${fx}" y="${fy-4}" font-size="26" text-anchor="middle">🐸</text></svg>`;
  $('art').innerHTML=h;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:90,lives:3},{time:90,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[],last:-1};['line','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o){$('opts').innerHTML=o.map((x,i)=>`<button class="ob" data-i="${i}">${esc(x)}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
const neg=v=>String(v).replace('-','−');
function next(){S.n++;S.lock=0;S.t0=S.t;$('opts').innerHTML='';let q,a,o;
  if(S.li===0){const hi=S.n<4?5:8;let k;do k=ri(1,hi);while(k===S.last);S.last=k;S.q={ans:k};$('ask').innerHTML=`Hop to number ${k}!<small>Help the frog cross the temple pond safely</small>`;say(`Can you hop to number ${WORDS[k]}?`);
    $('line').innerHTML=line(0,hi,0,0,true);$('line').querySelectorAll('.pad').forEach(g=>g.onclick=()=>pad(+g.dataset.v));return}
  if(S.li===1){const r=Math.random();
    if(r<.7){const add=Math.random()<.55,f=add?ri(0,14):ri(6,20),d=add?ri(2,Math.min(9,20-f)):-ri(2,Math.min(9,f));a=String(f+d);q=`The frog is on lily pad ${f} in the temple pond and hops ${add?'forward':'back'} ${Math.abs(d)}. Where does it land?`;$('line').innerHTML=line(0,20,f,d,false,true);
      o=[a,String(f-d),String(f+d+1),String(f+d-1)].filter(v=>+v>=0&&+v<=20)}
    else{const f=ri(0,10),to=f+ri(3,10);a=String(to-f);q=`How many hops forward from ${f} to ${to}?`;$('line').innerHTML=line(0,20,f,0,false,false);o=[a,String(to+f),String(to-f+1),String(to-f-1)]}}
  else{const r=Math.random();$('line').innerHTML='';
    if(r<.3){const t=ri(-3,8),dr=ri(4,Math.min(12,t+10));a=neg(t-dr)+'°C';q=`At the Jain temple in Toronto it is ${neg(t)}°C in the evening, and the temperature drops ${dr} degrees overnight. How cold is it by morning?`;$('line').innerHTML=line(-10,10,t,-dr,false,true);o=[a,neg(t+dr)+'°C',neg(dr-t)+'°C',neg(t-dr+1)+'°C']}
    else if(r<.55){const x=ri(-9,-1),y=ri(-6,9),plus=Math.random()<.5,res=plus?x+y:x-y;if(res<-15||res>15)return next();a=neg(res);q=`What is ${neg(x)} ${plus?'+':'−'} ${neg(y<0?`(${y})`:y)}?`;o=[a,neg(-res),neg(plus?x-y:x+y),neg(res+1)]}
    else if(r<.75){const a1=ri(-8,-1),b1=ri(-8,8);if(a1===b1)return next();a=neg(Math.max(a1,b1));q=`Which number is greater, ${neg(a1)} or ${neg(b1)}?`;o=[neg(a1),neg(b1)]}
    else{const left=QS.filter(f=>!S.used.includes(f[0])),f=pick(left.length?left:QS);S.used.push(f[0]);q=f[0];a=f[1];o=[f[1],...f[2]]}}
  o=shuffle([...new Set(o)]);S.q={ans:a,opts:o};$('ask').innerHTML=q;setOpts(o)}
function pad(v){if(!S||S.lock||K.mode!=='play'||S.li!==0)return;if(v!==S.q.ans){K.fx([0,-3],'sine',.07);say(`That’s ${WORDS[v]}. Find ${WORDS[S.q.ans]}!`);K.toast(`That’s ${v}`,800);return}
  S.lock=1;S.right++;S.score++;$('line').innerHTML=line(0,S.n<4?5:8,v,0,true);K.great();say(`Hop! ${WORDS[v]}!`);hud();setTimeout(()=>{if(!S)return;if(S.n>=LV[0].rounds)finish();else bonusEvery(next)},1300)}
function answer(i){if(!S||S.lock||K.mode!=='play'||S.li===0)return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=Math.min(3,1+Math.floor(S.streak/4)),p=(10+(S.t-S.t0<6?5:0))*m;S.score+=p;K.great();K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,2000)}
  hud();setTimeout(()=>{if(!S)return;if(S.lives<=0)finish();else bonusEvery(next)},ok?1000:2200)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Super hopper!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'hop':'hops'} across the family pond.`});art()}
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
