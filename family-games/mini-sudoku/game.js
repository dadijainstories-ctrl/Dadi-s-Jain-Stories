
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
const PIC=[['🦁','🐂','🐘'],['🔔','🪔','📿'],['🌼','🍚','🍎'],['☀️','🌙','⭐'],['🪷','🐚','🚩']];
function genSol(N,br,bc){const pat=(r,c)=>(bc*(r%br)+Math.floor(r/br)+c)%N;
  const bands=shuffle([...Array(N/br).keys()]),rows=[].concat(...bands.map(b=>shuffle([...Array(br).keys()]).map(x=>b*br+x)));
  const stacks=shuffle([...Array(N/bc).keys()]),cols=[].concat(...stacks.map(s=>shuffle([...Array(bc).keys()]).map(x=>s*bc+x)));
  const lab=shuffle([...Array(N).keys()]).map(x=>x+1);return rows.map(r=>cols.map(c=>lab[pat(r,c)]))}
function ok(g,N,br,bc,r,c,v){for(let i=0;i<N;i++){if(g[r][i]===v||g[i][c]===v)return false}const r0=r-r%br,c0=c-c%bc;for(let i=0;i<br;i++)for(let j=0;j<bc;j++)if(g[r0+i][c0+j]===v)return false;return true}
function count(g,N,br,bc,lim){for(let r=0;r<N;r++)for(let c=0;c<N;c++)if(!g[r][c]){let n=0;for(let v=1;v<=N;v++)if(ok(g,N,br,bc,r,c,v)){g[r][c]=v;n+=count(g,N,br,bc,lim-n);g[r][c]=0;if(n>=lim)return n}return n}return 1}
function makePuzzle(N,br,bc,holes){const sol=genSol(N,br,bc),g=sol.map(r=>r.slice());const cells=shuffle([...Array(N*N).keys()]);let removed=0;
  for(const k of cells){if(removed>=holes)break;const r=Math.floor(k/N),c=k%N,v=g[r][c];g[r][c]=0;if(count(g.map(x=>x.slice()),N,br,bc,2)!==1)g[r][c]=v;else removed++}return {sol,g}}
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}

const G={key:'mini-sudoku-1',name:'Samavasarana sudoku',
  levels:['Picture squares','Sudoku 4 by 4','Sudoku 6 by 6'],
  sub:s=>s.prog>=GOAL?'Your family filled the whole puzzle book':'Every right answer fills a square in the family puzzle book',
  tally:s=>s.prog>=GOAL?`Your family filled ${s.prog} squares`:s.prog?`${s.prog} of ${GOAL} squares filled`:'Who’ll fill the first square?',
  learn:`<ul><li><b>Little one</b> finds the missing picture, from Tirthankara signs to temple things. Every row and every column has one of each picture.</li><li><b>Big kid</b> solves 4 by 4 sudoku: every row, column and 2 by 2 box has the numbers 1 to 4 once each, like the four gates of the samavasarana, facing four directions.</li>
<li><b>Grown-up</b> solves 6 by 6 sudoku, with 2 by 3 boxes and the numbers 1 to 6. Jain teaching names six substances that make up the universe: souls (jiva), matter (pudgala), the medium of motion (dharma), the medium of rest (adharma), space (akasha) and time (kala).</li></ul>
<p>Every few rounds a bonus Jain question pops up: Tirthankara signs for little ones, festivals and the three jewels for big kids, and pilgrim hills, karma and anekantavada for grown-ups.</p>
<p>Every puzzle has exactly one answer, so you never need to guess. A tip: look for a row, column or box with only one gap left, then for a number that can only go in one place.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*16);const sol=[[1,2,3,4],[3,4,1,2],[2,1,4,3],[4,3,2,1]];let h='<svg viewBox="0 0 300 220"><rect x="70" y="10" width="200" height="200" rx="10" fill="#2f5f2a"/>';
  for(let i=0;i<16;i++){const r=Math.floor(i/4),c=i%4,x=76+c*48+(c>1?4:0),y=16+r*48+(r>1?4:0);h+=`<rect x="${x}" y="${y}" width="44" height="44" rx="4" fill="#fff"/>`;if(i<k)h+=`<text x="${x+22}" y="${y+32}" font-size="26" font-weight="800" text-anchor="middle" fill="#2a6fd6" font-family="Nunito,sans-serif">${sol[r][c]}</text>`}
  h+='</svg>';$('art').innerHTML=h;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:300,lives:3,N:4,br:2,bc:2,holes:9},{time:420,lives:3,N:6,br:2,bc:3,holes:20}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,puz:0};$('pad').innerHTML='';$('opts').innerHTML='';next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function next(){S.n++;S.lock=0;S.sel=-1;const L=LV[S.li];
  if(S.li===0){const set=pick(PIC),sh=shuffle([0,1,2]),rowsh=shuffle([0,1,2]);const g=rowsh.map(r=>[0,1,2].map(c=>set[sh[(r+c)%3]]));const blank=ri(0,8),ans=g[Math.floor(blank/3)][blank%3];
    S.q={ans,opts:shuffle(set.slice())};$('ask').innerHTML='Which picture goes in the empty square?<small>Temple pictures and Tirthankara signs</small>';$('grid').className='n3';$('grid').style.gridTemplateColumns='repeat(3,1fr)';
    $('grid').innerHTML=g.flat().map((x,i)=>`<div class="c giv">${i===blank?'❔':x}</div>`).join('');S.blank=blank;$('pad').innerHTML='';$('opts').style.gridTemplateColumns='repeat(3,1fr)';
    $('opts').innerHTML=S.q.opts.map((x,i)=>`<button class="ob" data-i="${i}">${x}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>pickPic(+b.dataset.i));
    if(S.n===1)say('Every row and every column has one of each picture. Which one is missing?');return}
  const {sol,g}=makePuzzle(L.N,L.br,L.bc,L.holes);S.sol=sol;S.g=g;S.puz++;$('ask').innerHTML=`Fill every row, column and box with 1 to ${L.N}`+(L.N===4?'<small>4, like the four gates of the samavasarana</small>':'<small>6, like the six substances of the universe in Jain teaching</small>');$('opts').innerHTML='';draw();
  $('pad').style.gridTemplateColumns=`repeat(${L.N},1fr)`;$('pad').innerHTML=[...Array(L.N).keys()].map(v=>`<button class="ob" data-v="${v+1}">${v+1}</button>`).join('');$('pad').querySelectorAll('.ob').forEach(b=>b.onclick=()=>place(+b.dataset.v))}
function draw(){const L=LV[S.li],N=L.N;$('grid').className='n'+N;$('grid').style.gridTemplateColumns=`repeat(${N},1fr)`;
  $('grid').innerHTML=S.g.flat().map((v,k)=>{const r=Math.floor(k/N),c=k%N;const cls=[(c%L.bc===L.bc-1&&c<N-1)?'br':'',(r%L.br===L.br-1&&r<N-1)?'bb':'',S.giv&&S.giv[k]?'giv':'',k===S.sel?'sel':''].join(' ');return `<button class="c ${cls}" data-k="${k}">${v||''}</button>`}).join('');
  if(!S.giv){S.giv=S.g.flat().map(v=>!!v);return draw()}
  $('grid').querySelectorAll('.c').forEach(b=>b.onclick=()=>{const k=+b.dataset.k;if(S.giv[k]||S.lock||K.mode!=='play')return;S.sel=k;draw()})}
function pickPic(i){if(!S||S.lock||K.mode!=='play')return;const bs=[...$('opts').children],ok=S.q.opts[i]===S.q.ans;
  if(!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say('Look at the row and the column again!');return}
  S.lock=1;bs[i].classList.add('ok');$('grid').children[S.blank].textContent=S.q.ans;$('grid').children[S.blank].classList.add('ok');S.right++;S.score++;K.great();say('Yes! Well done!');hud();
  setTimeout(()=>{if(!S)return;if(S.n>=LV[0].rounds)finish();else bonusEvery(next)},1500)}
function place(v){if(!S||S.lock||K.mode!=='play'||S.sel<0)return;const L=LV[S.li],N=L.N,k=S.sel,r=Math.floor(k/N),c=k%N,cell=$('grid').children[k];
  if(S.sol[r][c]!==v){cell.classList.remove('no');void cell.offsetWidth;cell.classList.add('no');S.lives--;S.streak=0;K.bad();hud();if(S.lives<=0){S.lock=1;setTimeout(()=>finish(),900)}return}
  S.g[r][c]=v;S.giv[k]=false;S.sel=-1;S.right++;S.streak++;const p=5*S.li;S.score+=p;K.good();draw();$('grid').children[k].classList.add('ok');hud();
  if(S.g.flat().every(x=>x)){S.lock=1;const bonus=S.li===1?50:120;S.score+=bonus;K.cheer();K.toast(`Puzzle solved! +${bonus}`,1600);hud();setTimeout(()=>{if(!S)return;S.giv=null;bonusEvery(next)},1800)}}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Puzzle star!':s.lives<=0?'Out of hearts':'Time’s up!',lines:s.li===0?`${s.right} squares filled.`:`${s.right} squares filled in ${s.puz} ${s.puz===1?'puzzle':'puzzles'}.`});art()}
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
