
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

const GOAL=144;
const FC=[['#ff4fa0','pink'],['#ffb02e','orange'],['#5ad8c8','turquoise'],['#fff4f8','white'],['#9a6aff','purple']];
const flower=(c,k=0)=>`<svg viewBox="0 0 40 40" aria-hidden="true">${[0,1,2,3,4,5].slice(0,k?4:6).map(i=>{const a=i*T/(k?4:6);return`<ellipse cx="${(20+Math.cos(a)*9).toFixed(1)}" cy="${(20+Math.sin(a)*9).toFixed(1)}" rx="7" ry="5" transform="rotate(${(a*180/Math.PI).toFixed(0)} ${(20+Math.cos(a)*9).toFixed(1)} ${(20+Math.sin(a)*9).toFixed(1)})" fill="${c}"/>`}).join('')}<circle cx="20" cy="20" r="5" fill="#ffd34d"/></svg>`;
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));

const JQ=[['🪔','What do Jains celebrate at Diwali?','Mahavira reaching nirvana, freedom from rebirth',['Mahavira’s birth','The start of the monsoon','The first harvest']],
 ['📍','Where did Mahavira reach nirvana?','Pavapuri',['Palitana','Mount Abu','Ayodhya']],
 ['🙏','Which disciple of Mahavira gained perfect knowledge just after Mahavira’s nirvana?','Gautam Swami',['Jambu Swami','Chandanbala','Bahubali']],
 ['🍚','In the rice swastika made at the temple, what do the four arms stand for?','The four kinds of life a soul can be born into',['The four seasons','Four roads to the temple','Four family members']],
 ['⚪','What do the three small heaps of rice above the swastika stand for?','The three jewels: right faith, knowledge and conduct',['Breakfast, lunch and dinner','Three temples','Three Tirthankaras']],
 ['🌙','What does the crescent with a dot at the top of the rice swastika stand for?','Siddhashila, where liberated souls live',['The moon on Diwali night','A drop of ghee','The temple bell']],
 ['🪞','Which of these is one of the eight auspicious symbols, the ashtamangala?','A mirror',['A sword','A crown','A drum']],
 ['📅','Which calendar counts its years from Mahavira’s nirvana?','Vira Nirvana Samvat',['Vikram Samvat','Shaka Samvat','The Gregorian calendar']],
 ['✨','Why did people first light lamps on the night Mahavira reached nirvana?','To keep light in the world when the light of his knowledge had gone',['To scare away animals','To cook a feast','To mark the new moon for farmers']]];
const JS1=[['Three rice heaps above each swastika:',[3,6,9,12],15,'add 3 each time'],['Diwali lamps, doubling each night:',[1,2,4,8],16,'double each time'],['Beads left on a 108-bead mala:',[108,96,84,72],60,'take away 12 each time'],
 ['Counting down the 24 Tirthankaras:',[24,20,16,12],8,'take away 4 each time'],['Five vows for every row of children:',[5,10,15,20],25,'add 5 each time'],['Eight auspicious symbols on every border:',[8,16,24,32],40,'add 8 each time']];
const JS2=[['Rice heaps stacked in a triangle:',[1,3,6,10],15,'add one more each time (triangle numbers)'],['24 Tirthankaras in each half of the time cycle:',[24,48,72,96],120,'add 24 each time'],
 ['Square rangoli grids of lamps:',[1,4,9,16],25,'square numbers'],['12 vows for each householder:',[12,24,36,48],60,'add 12 each time']];
function jainQ(){const f=pick(JQ.filter(x=>x[1]!==S.lastQ)),o=shuffle([f[2],...f[3]]);S.lastQ=f[1];S.quiz=1;S.ans=f[2];S.opts=o;S.rule='';
  $('ask').innerHTML=esc(f[1]);$('area').innerHTML=`<div class="jq">${f[0]}</div>`;$('opts').className='one';
  $('opts').innerHTML=o.map((v,i)=>`<button class="ob w" data-i="${i}">${esc(v)}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
const G={key:'rangoli-patterns-1',name:'Diwali rangoli',
  levels:['What comes next?','Mirror the rangoli','Tricky number patterns'],
  sub:s=>s.prog>=GOAL?'Your family’s rangoli is complete!':'Every pattern you solve adds a petal to the rangoli',
  tally:s=>s.prog>=GOAL?`Your family solved ${s.prog} patterns`:s.prog?`${s.prog} of ${GOAL} petals placed`:'Who’s starting the rangoli?',
  learn:`<p>A <b>rangoli</b> is a colourful pattern made on the floor with coloured powder, rice or flower petals. Jains celebrate Diwali as the night Mahavira reached nirvana at Pavapuri, and many make rangolis and light lamps to remember him.</p>
<ul><li><b>Little one</b> spots repeating colour patterns, like pink, orange, pink, orange.</li><li><b>Big kid</b> mirrors a design across the middle line, continues number patterns like the three rice heaps above each swastika (3, 6, 9, 12), and answers questions about Jain Diwali and the rice swastika.</li>
<li><b>Grown-up</b> finds the rule in trickier sequences, like square and triangle numbers, primes and Fibonacci, and answers questions on the meaning of the rice swastika, the eight auspicious symbols and the Vira Nirvana Samvat calendar.</li></ul>
<p>Every few rounds a bonus Jain question pops up: Tirthankara signs for little ones, festivals and the three jewels for big kids, and pilgrim hills, karma and anekantavada for grown-ups.</p>
<p>In the rice swastika made at the temple, the four arms stand for the four kinds of life a soul can be born into, the three heaps above for the three jewels, and the crescent and dot for Siddhashila. Try making one together with a handful of rice.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:rg};
const K=makeKit(G);
function rg(){const n=Math.min(K.save.prog,GOAL);let h='<svg viewBox="-160 -160 320 320">';const rings=[[12,40],[24,80],[36,118],[72,146]];let k=0;
  rings.forEach(([cnt,r],ri)=>{for(let i=0;i<cnt;i++){const a=i*T/cnt+ri*.13,x=Math.cos(a)*r,y=Math.sin(a)*r,on=k++<n,c=FC[(ri+i)%5][0];h+=`<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${ri===3?6:9}" ry="${ri===3?4:6}" transform="rotate(${(a*180/Math.PI).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${on?c:'#ffffff1a'}"/>`}});
  h+=`<circle r="20" fill="#ffd34d"/><text class="rn" y="8" text-anchor="middle">${n}</text></svg>`;$('rg').innerHTML=h;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:120,lives:3},{time:90,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0};next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function next(){S.n++;S.lock=0;S.t0=S.t;S.quiz=0;S.lab='';$('opts').innerHTML='';$('opts').className='';
  if(S.li===0)return colourSeq();if(S.li===1)return S.n%3===0?jainQ():S.n%2?mirror(4):numSeq(1);return S.n%3===0?mirror(6):S.n%3===1?jainQ():numSeq(2)}
function colourSeq(){const pats=[[0,1],[0,1,1],[0,0,1],[0,1,2]],p=pick(pats),cols=shuffle([0,1,2,3,4]).slice(0,3),len=p.length*2+(Math.random()<.5?1:0),seq=Array.from({length:len},(_,i)=>cols[p[i%p.length]]),ans=cols[p[len%p.length]];
  S.ans=ans;const opts=shuffle([...new Set([ans,...cols,4])]).slice(0,3);if(!opts.includes(ans))opts[0]=ans;S.opts=shuffle(opts);
  $('ask').innerHTML='Which flower comes next?<small>for the Diwali rangoli at the temple</small>';say('Which flower comes next?');
  $('area').innerHTML=`<div class="seq">${seq.map(c=>`<span>${flower(FC[c][0])}</span>`).join('')}<span class="q">?</span></div>`;
  $('opts').innerHTML=S.opts.map((c,i)=>`<button class="ob" data-i="${i}" aria-label="${FC[c][1]} flower">${flower(FC[c][0])}</button>`).join('');
  $('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function numSeq(lv){let seq,ans,rule;const r=Math.random();
  if(Math.random()<.4){const J=pick(lv===1?JS1:JS2);S.lab=J[0];seq=J[1];ans=J[2];rule=J[3]}else

  if(lv===1){if(r<.5){const a=ri(1,10),d=ri(2,10);seq=[0,1,2,3].map(i=>a+d*i);ans=a+4*d;rule=`add ${d} each time`}else if(r<.75){const d=ri(2,5),a=d*ri(6,10);seq=[0,1,2,3].map(i=>a-d*i);ans=a-4*d;rule=`take away ${d} each time`}else{const a=ri(1,3);seq=[a,a*2,a*4,a*8];ans=a*16;rule='double each time'}}
  else{if(r<.18){const s=ri(1,4);seq=[0,1,2,3].map(i=>(s+i)**2);ans=(s+4)**2;rule='square numbers'}else if(r<.34){const tri=n=>n*(n+1)/2,st=ri(1,4);seq=[0,1,2,3].map(i=>tri(st+i));ans=tri(st+4);rule='add one more each time (triangle numbers)'}
    else if(r<.52){let a=ri(1,3),b=a+ri(0,2);seq=[a,b];while(seq.length<5)seq.push(seq[seq.length-1]+seq[seq.length-2]);ans=seq[3]+seq[4];rule='add the two numbers before';}
    else if(r<.66){const P=[2,3,5,7,11,13,17,19,23,29,31],s=ri(0,5);seq=P.slice(s,s+4);ans=P[s+4];rule='prime numbers'}
    else if(r<.82){const a=ri(1,3);seq=[a,a*3,a*9,a*27];ans=a*81;rule='multiply by 3'}
    else{const a=ri(1,5);seq=[a,a+1,a+3,a+6,a+10];ans=a+15;rule='add 1, then 2, then 3, and so on'}}
  S.ans=ans;S.rule=rule;const o=new Set([ans]);let g=0;while(o.size<4&&g++<50){const v=ans+pick([-2,-1,1,2,3,-3,5,ans>20?10:4]);if(v>0)o.add(v)}S.opts=shuffle([...o]);
  $('ask').innerHTML=S.lab?`${S.lab} what comes next?`:'What number comes next?';$('area').innerHTML=`<div class="seq">${seq.map(v=>`<span>${v}</span>`).join('')}<span class="q">?</span></div>`;
  $('opts').className='four';$('opts').innerHTML=S.opts.map((v,i)=>`<button class="ob" data-i="${i}">${v}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function mirror(N){const half=N/2,col=FC[ri(0,2)][0];S.N=N;S.left=Array.from({length:N},()=>Array.from({length:half},()=>Math.random()<.45));
  if(!S.left.flat().some(Boolean))S.left[0][0]=true;S.rgt=Array.from({length:N},()=>Array(half).fill(false));
  $('ask').innerHTML=`Mirror the rangoli<small>Tap squares on the right so both halves match. The mirror is one of the eight lucky Jain symbols.</small>`;
  const sz=Math.min((Math.min(innerWidth-40,420)-4*(N-1))/N,((innerHeight-330)-4*(N-1))/N,64);
  let h=`<div id="grid" style="grid-template-columns:repeat(${N},${Math.floor(sz)}px);--c:${col}">`;
  for(let r=0;r<N;r++)for(let c=0;c<N;c++){h+=c<half?`<button class="given${S.left[r][c]?' on':''}" disabled aria-label="Given square"></button>`:`<button data-r="${r}" data-c="${c-half}" aria-label="Square row ${r+1}, column ${c+1}"></button>`}
  $('area').innerHTML=h+`<div class="mid"></div></div>`;$('grid').querySelectorAll('button[data-r]').forEach(b=>b.onclick=()=>{if(!S||S.lock||K.mode!=='play')return;const r=+b.dataset.r,c=+b.dataset.c;S.rgt[r][c]=!S.rgt[r][c];b.classList.toggle('on');K.fx([c*3],'sine',.06)});
  $('opts').innerHTML=`<button class="ob" id="chk" style="grid-column:1/-1">Check</button>`;$('chk').onclick=check}
function check(){if(!S||S.lock||K.mode!=='play')return;const N=S.N,half=N/2;let bad=0;const bs=$('grid').querySelectorAll('button[data-r]');
  bs.forEach(b=>{const r=+b.dataset.r,c=+b.dataset.c,want=S.left[r][half-1-c];if(want!==S.rgt[r][c]){bad++;b.classList.add('bad')}});
  S.lock=1;if(!bad){ok(N===6?25:15)}else{S.lives--;S.streak=0;K.bad();K.toast(`${bad} ${bad===1?'square doesn’t':'squares don’t'} match`,1500);
    setTimeout(()=>{bs.forEach(b=>{const r=+b.dataset.r,c=+b.dataset.c,want=S.left[r][half-1-c];b.classList.remove('bad');b.classList.toggle('on',want)})},900);hud();setTimeout(()=>{if(!S)return;if(S.lives<=0)finish();else bonusEvery(next)},2400)}}
function ok(base){S.right++;S.streak++;const m=S.li===2?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(base+(S.t-S.t0<5?5:0))*m;S.score+=p;K.great();K.toast(S.li?`+${p}`:'Yes!',900);hud();
  setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds)finish();else bonusEvery(next)},1100)}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const okk=S.opts[i]===S.ans,bs=[...$('opts').children];
  if(okk){S.lock=1;bs[i].classList.add('ok');{const qq=$('area').querySelector('.q');if(qq)qq.innerHTML=S.li===0?flower(FC[S.ans][0]):S.ans}if(S.li===0)say('Yes!');ok(10)}
  else{bs[i].classList.add('no');K.bad();if(S.li===0){say('Look at the pattern again.');return}S.lock=1;S.lives--;S.streak=0;bs.forEach((b,j)=>{if(S.opts[j]===S.ans)b.classList.add('ok')});K.toast(S.quiz?`Answer: ${S.ans}`:`The rule: ${S.rule}`,2600);hud();setTimeout(()=>{if(!S)return;if(S.lives<=0)finish();else bonusEvery(next)},2300)}}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Pretty patterns!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'pattern':'patterns'} solved.`});rg()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time&&!S.lock)finish();else if(++tick%6===0)hud()}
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
K.boot(()=>{rg();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
