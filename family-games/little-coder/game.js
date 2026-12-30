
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
const D={u:[0,-1],d:[0,1],l:[-1,0],r:[1,0]},AR={u:'⬆️',d:'⬇️',l:'⬅️',r:'➡️'},TX={u:'↑',d:'↓',l:'←',r:'→'};
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));

const G={key:'little-coder-1',name:'Careful steps coding',
  levels:['One or two moves','Plan the whole route','Fewest blocks'],
  sub:s=>s.prog>=GOAL?'Your family are real programmers':'Every route that works adds a line of code to the family program',
  tally:s=>s.prog>=GOAL?`Your family wrote ${s.prog} lines of code`:s.prog?`${s.prog} of ${GOAL} lines of code`:'Who’ll write the first program?',
  learn:`<p>Jain monks and nuns walk with great care, looking a few steps ahead so they never tread on a living creature. This is called <b>iryā samiti</b>, careful walking. Here you plan a careful walk to the temple that goes round every ant.</p>
<p>A computer program is a list of steps, planned before it runs. Plan the whole route with arrow blocks, then press <b>Go</b> and watch the walker follow your program exactly.</p>
<ul><li><b>Little one</b> plans one or two moves to the temple.</li><li><b>Big kid</b> plans longer routes round the ants. A route that would step on ants costs a heart, so check your program before pressing Go. Finding and fixing mistakes is called <b>debugging</b>.</li>
<li><b>Grown-up</b> must fit the route into a few blocks. Tapping the same arrow twice makes one block that repeats, like → ×3. Using repeats to keep programs short is the idea behind <b>loops</b>.</li></ul>
<p>Every few rounds a bonus Jain question pops up: Tirthankara signs for little ones, festivals and the three jewels for big kids, and pilgrim hills, karma and anekantavada for grown-ups.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*8);let h='<svg viewBox="0 0 300 220"><rect x="30" y="20" width="240" height="180" rx="14" fill="#1a2a3a"/>';
  for(let i=0;i<8;i++){const w=40+((i*37)%120);h+=`<rect x="50" y="${36+i*20}" width="${w}" height="10" rx="5" fill="${i<k?['#ffcf3a','#3fae5a','#4fc3f7','#ff8a5c'][i%4]:'#33455a'}"/>`}
  h+='<text x="230" y="190" font-size="34" text-anchor="middle">🚶</text></svg>';$('art').innerHTML=h;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tm=[];
const later=(f,ms)=>{const id=setTimeout(()=>{tm=tm.filter(x=>x!==id);if(K.mode==='rest'){later(f,300);return}f()},ms);tm.push(id)};
const LV=[{rounds:6},{lives:3,rounds:12},{lives:3,rounds:12}];
function begin(i){tm.forEach(clearTimeout);tm=[];S={li:i,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0};
  $('pad').innerHTML=['u','d','l','r'].map(k=>`<button data-k="${k}" aria-label="${{u:'up',d:'down',l:'left',r:'right'}[k]}">${AR[k]}</button>`).join('')+'<button class="sm" id="undo">Undo</button><button class="go" id="go">Go</button>';
  $('pad').querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>add(b.dataset.k));$('undo').onclick=undo;$('go').onclick=run;next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,1-S.n/L.rounds,S.lives,L.lives||0)}
// BFS on (cell, direction) to find the fewest straight segments; plain BFS for fewest steps.
function solve(M){const N=M.N,ok=(x,y)=>x>=0&&y>=0&&x<N&&y<N&&!M.rock[y*N+x];
  const dist=Array(N*N).fill(-1),q=[M.s];dist[M.s]=0;while(q.length){const c=q.shift();for(const k in D){const x=c%N+D[k][0],y=Math.floor(c/N)+D[k][1];if(!ok(x,y))continue;const j=y*N+x;if(dist[j]<0){dist[j]=dist[c]+1;q.push(j)}}}
  const steps=dist[M.g];if(steps<0)return null;
  const segs=new Map(),Q=[];for(const k in D){segs.set(M.s+k,1);Q.push([M.s,k,1])}let best=99;
  while(Q.length){Q.sort((a,b)=>a[2]-b[2]);const [c,k,s]=Q.shift();if(c===M.g){best=Math.min(best,s);continue}for(const k2 in D){const x=c%N+D[k2][0],y=Math.floor(c/N)+D[k2][1];if(!ok(x,y))continue;const j=y*N+x,s2=s+(k2===k?0:1),key=j+k2;if(segs.has(key)&&segs.get(key)<=s2)continue;segs.set(key,s2);Q.push([j,k2,s2])}}
  return {steps,segs:best}}
function make(N,rocks,minSteps){for(let t=0;t<300;t++){const rock=Array(N*N).fill(0);let r=0;while(r<rocks){const i=ri(0,N*N-1);if(!rock[i]){rock[i]=1;r++}}const free=[...rock.keys()].filter(i=>!rock[i]);const s=pick(free),g=pick(free);if(s===g)continue;
    const M={N,rock,s,g};const sol=solve(M);if(sol&&sol.steps>=minSteps&&sol.steps<=minSteps+5){Object.assign(M,sol);return M}}return make(N,Math.max(0,rocks-1),Math.max(1,minSteps-1))}
function next(){S.n++;S.lock=0;S.prog=[];
  if(S.li===0){const N=3,M={N,rock:Array(9).fill(0),s:4};const k=pick(Object.keys(D)),two=S.n>2&&Math.random()<.6;let g=4+D[k][0]+D[k][1]*3;if(two){const k2=pick(Object.keys(D).filter(x=>x!==k&&D[x][0]!==-D[k][0]&&D[x][1]!==-D[k][1]));const x=g%3+D[k2][0],y=Math.floor(g/3)+D[k2][1];if(x>=0&&y>=0&&x<3&&y<3)g=y*3+x}
    M.g=g;Object.assign(M,solve(M));S.M=M;$('ask').innerHTML='Plan the moves to the temple, then press Go!';say('Tap the arrows to plan the way to the temple, then press Go!')}
  else if(S.li===1){S.M=make(5,S.right<4?4:6,S.right<4?3:5);$('ask').innerHTML=`Plan the whole route to the temple, then press Go<small>Walk round the ants, the careful Jain way. Fewest moves: ${S.M.steps}</small>`}
  else{S.M=make(6,8,6);$('ask').innerHTML=`Program the route in ${S.M.segs} blocks or fewer<small>Walk round the ants. Tap an arrow again to repeat it.</small>`}
  S.pos=S.M.s;S.trail=new Set();draw();showP()}
function draw(){const M=S.M,N=M.N;$('map').innerHTML=`<div id="grid" style="grid-template-columns:repeat(${N},1fr);grid-template-rows:repeat(${N},1fr)">`+[...Array(N*N).keys()].map(i=>`<div class="cl${M.rock[i]?' rock':S.trail.has(i)?' path':''}">${i===S.pos?'🚶':i===M.g?'🛕':M.rock[i]?'🐜':''}</div>`).join('')+'</div>'}
function showP(at=-1){$('prog').innerHTML=S.prog.length?S.prog.map((p,i)=>`<span class="${i===at?'now':''}">${TX[p.d]}${p.n>1?' ×'+p.n:''}</span>`).join('')+(S.li===2?`<em>${S.prog.length}/${S.M.segs} blocks</em>`:''):'<em>Your program will appear here</em>'}
function add(k){if(!S||S.lock||K.mode!=='play')return;const last=S.prog[S.prog.length-1];if(last&&last.d===k&&last.n<9)last.n++;else S.prog.push({d:k,n:1});K.fx([4],'sine',.05);showP()}
function undo(){if(!S||S.lock)return;const last=S.prog[S.prog.length-1];if(!last)return;if(last.n>1)last.n--;else S.prog.pop();showP()}
function run(){if(!S||S.lock||K.mode!=='play'||!S.prog.length)return;if(S.li===2&&S.prog.length>S.M.segs){K.toast(`That’s ${S.prog.length} blocks. Use ${S.M.segs} or fewer`,1500);K.fx([0,-3],'sine',.07);return}
  S.lock=1;S.pos=S.M.s;S.trail=new Set([S.pos]);const steps=[];S.prog.forEach((p,i)=>{for(let j=0;j<p.n;j++)steps.push([p.d,i])});let k=0;const sp=S.li===0?450:300;
  const tick=()=>{if(!S)return;if(k>=steps.length)return done(S.pos===S.M.g,'');const [d,bi]=steps[k++];showP(bi);const N=S.M.N,x=S.pos%N+D[d][0],y=Math.floor(S.pos/N)+D[d][1];
    if(x<0||y<0||x>=N||y>=N)return done(false,'Bump! That’s the edge of the path');const j=y*N+x;if(S.M.rock[j])return done(false,'Stop! You would step on the ants');
    S.pos=j;S.trail.add(j);draw();K.fx([k%8*2],'sine',.06);if(j===S.M.g&&k<steps.length){}later(tick,sp)};later(tick,200)}
function done(ok,why){if(!S)return;const moves=S.prog.reduce((a,p)=>a+p.n,0);
  if(ok){S.right++;S.streak++;const top=S.li===2||moves<=S.M.steps;const p=S.li===0?1:10+S.M.steps*2+(top?10:0)+Math.min(10,S.streak*2);S.score+=p;K.great();
    if(S.li===0)say('You reached the temple without hurting a single ant!');else K.toast(top?`Perfect program! +${p}`:`It worked! +${p}`,1100)}
  else{if(S.li){S.lives--;S.streak=0}K.bad();K.toast(why||'Not at the temple yet. Try again',1500);if(S.li===0)say(why?'Careful! Try again.':'Not quite there. Try again!')}
  hud();later(()=>{if(!S)return;if(!ok&&S.li===0||!ok&&S.lives>0){S.lock=0;S.pos=S.M.s;S.trail=new Set();draw();showP();return}
    if(S.n>=LV[S.li].rounds||S.li&&S.lives<=0)finish();else bonusEvery(next)},ok?1200:1600)}
function finish(){if(!S)return;tm.forEach(clearTimeout);tm=[];const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Little programmer!':s.lives<=0?'Out of hearts':'All programs done!',lines:`${s.right} ${s.right===1?'program':'programs'} ran perfectly.`});art()}
const BQ=[[["Which one is Mahavira’s sign, the lion?", "🦁", ["🐈", "🐕"]], ["Which one is Rishabhdev’s sign, the bull?", "🐂", ["🐖", "🐑"]], ["Which one is Ajitnath’s sign, the elephant?", "🐘", ["🦒", "🐪"]], ["Which one is Parshvanath’s sign, the snake?", "🐍", ["🐛", "🦎"]], ["Which one is Neminath’s sign, the conch?", "🐚", ["🐟", "🦀"]], ["Which one is Sambhavnath’s sign, the horse?", "🐎", ["🐄", "🐐"]], ["Which one is Shantinath’s sign, the deer?", "🦌", ["🐇", "🐿️"]], ["Which one is Munisuvrat’s sign, the tortoise?", "🐢", ["🐸", "🐊"]], ["Which one is Chandraprabha’s sign, the crescent moon?", "🌙", ["☀️", "⭐"]], ["Which one is a lotus?", "🪷", ["🌵", "🍄"]], ["Which one is a Diwali lamp?", "🪔", ["🎈", "🧸"]], ["Which one is the temple?", "🛕", ["🏰", "⛺"]], ["Which one is the temple bell?", "🔔", ["🥁", "🎺"]], ["Which one is the temple flag?", "🚩", ["🎈", "🪁"]], ["Which one is a prayer mala?", "📿", ["🧣", "🎀"]]], [["How many Tirthankaras are there in our time cycle?", "24", ["12", "10", "108"]], ["Who was the first Tirthankara?", "Rishabhdev", ["Mahavira", "Parshvanath", "Neminath"]], ["Who was the 24th Tirthankara?", "Mahavira", ["Rishabhdev", "Shantinath", "Ajitnath"]], ["How do Jains greet each other?", "Jai Jinendra", ["Good night", "Happy Diwali", "Well done"]], ["What does ahimsa mean?", "Not harming any living being", ["Always winning", "Eating lots", "Never speaking"]], ["Which festival is a time of fasting, forgiveness and prayer?", "Paryushan", ["Holi", "Christmas", "Pongal"]], ["What do Jains say to ask forgiveness at Samvatsari?", "Michchhami Dukkadam", ["Jai ho", "Shubh Diwali", "Namaste"]], ["What are the three jewels of Jainism?", "Right faith, right knowledge and right conduct", ["Gold, silver and pearls", "Food, water and sleep", "Sun, moon and stars"]], ["Which prayer bows to the five supreme beings?", "The Navkar Mantra", ["The Gayatri Mantra", "A birthday song", "The national anthem"]], ["Why do many Jains eat before sunset?", "To avoid harming tiny creatures that come out after dark", ["Because food is cheaper", "Because the shops close", "To sleep early"]], ["Where did Mahavira reach nirvana?", "Pavapuri", ["Palitana", "Ranakpur", "Mount Abu"]], ["Which Tirthankara has the snake as his sign?", "Parshvanath", ["Mahavira", "Rishabhdev", "Shantinath"]], ["How long does one samayika of calm meditation last?", "About 48 minutes", ["About 5 minutes", "A whole day", "A whole week"]], ["What is a Jain temple often called in Karnataka?", "A basadi", ["A pagoda", "A church", "A castle"]], ["Who was Mahavira’s mother?", "Trishala", ["Marudevi", "Vama", "Sita"]]], [["What does anekantavada teach?", "Truth has many sides, so look from other points of view", ["Only one view can be right", "Never ask questions", "Always agree with the eldest"]], ["What is aparigraha?", "Not clinging to possessions", ["Collecting as much as possible", "Never sharing", "Fasting every day"]], ["How many kinds of karma do Jains describe?", "8", ["3", "24", "12"]], ["On which hill in Jharkhand did 20 of the 24 Tirthankaras reach nirvana?", "Sammed Shikharji", ["Girnar", "Shatrunjaya", "Mount Abu"]], ["Where did Rishabhdev reach nirvana?", "Mount Ashtapada", ["Pavapuri", "Champapuri", "Girnar"]], ["Where did Neminath reach nirvana?", "Mount Girnar", ["Sammed Shikharji", "Pavapuri", "Ashtapada"]], ["Where did Vasupujya, the 12th Tirthankara, reach nirvana?", "Champapuri", ["Pavapuri", "Girnar", "Hastinapur"]], ["What are the two main Jain traditions?", "Digambara and Shvetambara", ["Theravada and Mahayana", "Shaiva and Vaishnava", "Sunni and Shia"]], ["Who was Mahavira’s chief disciple?", "Gautama Swami (Indrabhuti)", ["Bahubali", "Bharata", "Chandanbala"]], ["What is kevala jnana?", "Perfect, complete knowledge", ["A kind of fast", "A temple festival", "A holy river"]], ["What is the Jain word for a living soul?", "Jiva", ["Ajiva", "Pudgala", "Akasha"]], ["What is pratikraman?", "Looking back at one’s faults and asking forgiveness", ["A temple walk", "A festival meal", "A kind of prayer bead"]], ["Which king had caves carved for Jain monks at Udayagiri in Odisha?", "Kharavela", ["Ashoka", "Akbar", "Shivaji"]], ["What is syadvada?", "Saying “in some way it is”, so each view is partly true", ["A kind of temple", "A fasting rule", "A pilgrimage"]], ["In which language did Mahavira teach?", "Ardhamagadhi, a Prakrit", ["Latin", "Tamil", "Persian"]]]];
function bonusEvery(then){if(!S||!S.n||S.n%2!==0)return then();const L=BQ[S.li]||BQ[1];if(S.bqs===undefined){S.bqs=Math.floor(Math.random()*L.length);S.bq=0}const f=L[(S.bqs+S.bq++)%L.length];S.lock=1;
  const d=document.createElement('div');d.id='bonusq';d.innerHTML='<div class="bq"><b>Bonus Jain question</b><p></p><div class="bo"></div></div>';d.querySelector('p').textContent=f[0];
  const bo=d.querySelector('.bo');if(S.li===0)bo.classList.add('emo');const o=shuffle([f[1],...f[2]]);const iv=setInterval(()=>{if(!S){d.remove();clearInterval(iv)}},300);
  o.forEach(t=>{const b=document.createElement('button');b.textContent=t;b.onclick=()=>{if(d.dataset.done||!S)return;d.dataset.done=1;const ok=t===f[1];
    [...bo.children].forEach(c=>{c.disabled=true;if(c.textContent===f[1])c.classList.add('ok')});
    if(ok){S.score+=S.li===0?1:10;S.right++;K.great();try{if(S.li===0)say('Yes!')}catch(e){}}else K.bad();try{hud()}catch(e){}
    setTimeout(()=>{d.remove();clearInterval(iv);if(S)then()},ok?1100:2600)};bo.appendChild(b)});
  document.body.appendChild(d);try{if(S.li===0)say(f[0])}catch(e){}}
K.boot(()=>{art()});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
