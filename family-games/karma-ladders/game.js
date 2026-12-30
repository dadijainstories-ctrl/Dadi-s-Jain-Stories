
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
const DF=['','⚀','⚁','⚂','⚃','⚄','⚅'];const WORDS=['zero','one','two','three','four','five','six'];
const VIRTUE=['You forgave a friend','You shared your lunch','You told the truth','You helped Dadi','You saved water','You were patient','You moved an ant out of the way','You said sorry','You gave away a toy','You stayed calm'];
const FAULT=['You got angry','You were greedy','You told a lie','You showed off','You wasted food','You were unkind to a pet','You grabbed a toy','You shouted'];
const BOARDS=[{n:30,cols:5,lad:{3:11,8:16,14:23},snk:{19:7,27:15,25:12}},{n:50,cols:10,lad:{4:14,9:27,20:38,28:41,36:44},snk:{17:6,31:19,47:26,40:22}},
 {n:100,cols:10,lad:{1:38,4:14,9:31,21:42,28:84,36:44,51:67,71:91,80:99},snk:{16:6,47:26,49:11,56:53,62:19,64:60,87:24,93:73,95:75,98:78}}];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}

const G={key:'karma-ladders-1',name:'Karma ladders',
  levels:['Little board, one dice','Count and jump','Two dice, 100 squares'],
  sub:s=>s.prog>=GOAL?'Your family has climbed every ladder':'Every square you move climbs the family towards moksha',
  tally:s=>s.prog>=GOAL?`Your family moved ${s.prog} squares`:s.prog?`${s.prog} of ${GOAL} steps`:'Who’ll roll first?',
  learn:`<ul><li><b>Little one</b> rolls one dice and counts the hops along a 30-square board.</li><li><b>Big kid</b> rolls, works out where they will land, and taps that square on a 50-square board.</li><li><b>Grown-up</b> adds two dice on the full 100-square board.</li></ul>
<p>Snakes and ladders began in India as a game about actions and their results. Ladders were good deeds and snakes were faults, and Jains made their own versions, where the top of the board was moksha, freedom of the soul.</p>
<p>Ask each other after a game: which ladder deed did you do this week?</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*10);let h='<svg viewBox="0 0 300 220"><rect x="50" y="10" width="200" height="200" rx="10" fill="#2f6b3a"/>';
  for(let i=0;i<25;i++){const x=54+(i%5)*39,y=14+Math.floor(i/5)*39;h+=`<rect x="${x}" y="${y}" width="36" height="36" rx="3" fill="${(i%2)?'#ffe9b8':'#fff8e1'}"/>`}
  h+=`<path d="M80 190L130 60" stroke="#8a5a2b" stroke-width="5"/><path d="M95 190L145 60" stroke="#8a5a2b" stroke-width="5"/>${[0,1,2,3,4].map(i=>`<line x1="${84+i*10}" y1="${178-i*26}" x2="${99+i*10}" y2="${178-i*26}" stroke="#8a5a2b" stroke-width="4"/>`).join('')}`;
  h+='<path d="M220 50q-30 30 0 60t-10 70" stroke="#43a047" stroke-width="9" fill="none" stroke-linecap="round"/><circle cx="220" cy="48" r="9" fill="#43a047"/>';
  h+=`<text x="150" y="40" font-size="24" text-anchor="middle" opacity="${k>=10?1:.35}">🪷</text></svg>`;$('art').innerHTML=h;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null;
function cellOf(num,B){const cols=B.cols,rows=B.n/cols,r=Math.floor((num-1)/cols),c0=(num-1)%cols,c=r%2?cols-1-c0:c0;return (rows-1-r)*cols+c}
function begin(i){const B=BOARDS[i];S={li:i,B,pos:0,rolls:0,score:0,right:0,lock:0,phase:'roll',roll:0,wrong:0};$('dice').textContent='🎲';
  $('note').textContent=i===0?'Tap Roll to start!':'Tap Roll, then tap the square you will land on.';$('roll').disabled=false;draw();if(i===0)say('Tap roll to start!');hud()}
function hud(){K.hud(S.score,S.pos/S.B.n,0,0)}
function draw(){const B=S.B,cells=Array(B.n);for(let k=1;k<=B.n;k++)cells[cellOf(k,B)]=k;$('board').className=B.n===30?'big':'';$('board').style.gridTemplateColumns=`repeat(${B.cols},1fr)`;
  $('board').innerHTML=cells.map(k=>{const L=B.lad[k],Sn=B.snk[k];return `<button class="sq${L?' lad':''}${Sn?' snk':''}" data-k="${k}" aria-label="square ${k}"><span class="n">${k}</span>${L?'<span class="m">🪜</span><span class="to">↑'+L+'</span>':Sn?'<span class="m">🐍</span><span class="to">↓'+Sn+'</span>':k===B.n?'<span class="m">🪷</span>':''}${k===S.pos?'<span class="me">🧒</span>':''}</button>`}).join('');
  $('board').querySelectorAll('.sq').forEach(b=>b.onclick=()=>tapSq(+b.dataset.k))}
$('roll').onclick=()=>{if(!S||S.lock||K.mode!=='play'||S.phase!=='roll')return;K.wake();const two=S.li===2,a=ri(1,6),b=two?ri(1,6):0;S.roll=a+b;S.rolls++;$('dice').textContent=two?DF[a]+DF[b]:DF[a];K.fx([0,4],'square',.06,.05);
  if(S.li===0){S.lock=1;$('roll').disabled=true;hop(S.roll,1)}else{S.phase='tap';$('roll').disabled=true;$('note').textContent=two?`You rolled ${a} + ${b}. Tap the square you land on!`:`You rolled ${a}. Tap the square you land on!`}};
function hop(left,i){if(!S)return;if(K.mode!=='play'){setTimeout(()=>hop(left,i),300);return}if(left===0||S.pos>=S.B.n)return land();S.pos++;draw();K.note(i*2,K.now(),.12,.1,'triangle');if(S.li===0)say(WORDS[i]);hud();setTimeout(()=>hop(left-1,i+1),S.li===0?650:220)}
function tapSq(k){if(!S||S.lock||K.mode!=='play'||S.phase!=='tap')return;const dest=Math.min(S.B.n,S.pos+S.roll);
  if(k!==dest){S.wrong++;const b=[...$('board').children].find(x=>+x.dataset.k===k);b.classList.remove('no');void b.offsetWidth;b.classList.add('no');K.bad();$('note').textContent=`Not quite: ${S.pos} + ${S.roll} = ?`;return}
  S.right++;S.score+=10;K.good();S.phase='move';S.lock=1;hop(S.roll,1)}
function land(){const B=S.B;let msg='';S.score+=S.li?0:0;
  const go=()=>{if(S.pos>=B.n){S.pos=B.n;draw();hud();return setTimeout(()=>finish(true),900)}S.phase='roll';S.lock=0;$('roll').disabled=false;draw();hud()};
  if(B.lad[S.pos]){const v=pick(VIRTUE),to=B.lad[S.pos];msg=`${v}! Climb the ladder to ${to}.`;$('note').textContent=msg;say(msg);K.great();setTimeout(()=>{if(!S)return;S.pos=to;S.score+=20;go()},1400);return}
  if(B.snk[S.pos]){const f=pick(FAULT),to=B.snk[S.pos];msg=`${f}. Slide down the snake to ${to}.`;$('note').textContent=msg;say(msg);K.bad();setTimeout(()=>{if(!S)return;S.pos=to;go()},1600);return}
  $('note').textContent=S.pos>=B.n?'You reached the lotus at the top!':S.li===0?`You are on square ${S.pos}. Roll again!`:`Square ${S.pos}. Roll again!`;go()}
function finish(won){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}if(won)K.cheer();
  const bonus=won?Math.max(20,(s.li===0?60:s.li===1?150:300)-s.rolls*5):0;s.score+=bonus;
  K.end({score:s.score,added:s.li===0?Math.min(10,s.rolls):Math.min(20,s.right),title:won?'You reached the top!':'Game over',lines:`${s.rolls} ${s.rolls===1?'roll':'rolls'} to reach square ${s.B.n}.${s.li?` ${s.wrong} counting ${s.wrong===1?'slip':'slips'}.`:''}`});art()}
K.boot(()=>{art()});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
