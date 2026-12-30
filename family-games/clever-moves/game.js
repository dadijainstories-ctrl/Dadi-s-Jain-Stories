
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
const ME='🪷',DA='🦚';
const LINES=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
function winner(b){for(const l of LINES){const [a,c,d]=l;if(b[a]&&b[a]===b[c]&&b[a]===b[d])return {p:b[a],l}}return b.every(x=>x)?{p:'draw'}:null}
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}

const G={key:'clever-moves-1',name:'Lotus and lamps: clever moves',
  levels:['Lotus noughts and crosses','Beat the clever peacock','The 21 lamps game'],
  sub:s=>s.prog>=GOAL?'Your family out-thought the peacock':'Every game you play earns a feather from Dadi’s peacock',
  tally:s=>s.prog>=GOAL?`Your family earned ${s.prog} feathers`:s.prog?`${s.prog} of ${GOAL} feathers`:'Who’ll make the first clever move?',
  learn:`<ul><li><b>Little one</b> plays noughts and crosses with lotuses against Dadi’s easy-going peacock. Get three in a row! The lotus is a Jain picture of a pure soul: it grows in muddy water but stays clean.</li><li><b>Big kid</b> plays against a clever peacock that blocks and attacks. Can you set a trap with two ways to win?</li>
<li><b>Grown-up</b> plays the 21 lamps game with the Diwali lamps of Pavapuri, where Jains remember Mahavira’s nirvana: take 1, 2 or 3 lamps each turn, and whoever takes the last lamp wins.</li></ul>
<p>After every game comes a bonus Jain question: about the lotus and lamps for little ones, Pavapuri and Padmaprabhu for big kids, and the Kalpa Sutra’s 18 kings and anekantavada for grown-ups.</p>
<p>The secret of the lamps game: try to leave your opponent a multiple of 4 (4, 8, 12, 16 or 20). Whatever they take, you can bring it back to the next multiple of 4, until you take the last lamp. This kind of game is called Nim. Thinking ahead calmly, without anger at losing, is good practice for a steady Jain mind.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*7);let h='<svg viewBox="0 0 300 200"><text x="150" y="150" font-size="110" text-anchor="middle">🦚</text>';
  for(let i=0;i<7;i++){const a=(-160+i*23)*Math.PI/180;h+=`<text x="${150+105*Math.cos(a)}" y="${110+90*Math.sin(a)}" font-size="22" text-anchor="middle" opacity="${i<k?1:.18}">🪶</text>`}
  h+='</svg>';$('art').innerHTML=h;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null;const GAMES=5;
const JQ=[[['Which one is a lotus?','🪷',['🌵','🍄']],['Which one is a Diwali lamp?','🪔',['🎈','🧸']],['Which one is a peacock?','🦚',['🐔','🦆']],['Which one is the temple?','🛕',['🏰','⛺']],['Which one is Mahavira’s sign, the lion?','🦁',['🐈','🐕']],['Which one is the temple bell?','🔔',['🥁','🎺']]],
 [['Why is the lotus a Jain symbol?','It stays clean while it grows out of muddy water',['It is the biggest flower','It grows only in temples','It never closes']],['Jains light lamps at Diwali to remember what?','Mahavira’s nirvana',['Mahavira’s birthday','The first Tirthankara’s wedding','The monsoon']],['Where did Mahavira reach nirvana?','Pavapuri',['Palitana','Ranakpur','Mount Abu']],['Why do some Jain monks carry a soft brush of fallen peacock feathers?','To move tiny creatures gently out of the way',['To fan themselves','To decorate the temple','To write letters']],['Which Tirthankara has the red lotus as his sign?','Padmaprabhu',['Mahavira','Parshvanath','Rishabhdev']]],
 [['In the Kalpa Sutra, how many kings lit lamps on the night of Mahavira’s nirvana?','18',['3','24','108']],['Why did those kings light lamps?','The light of his knowledge had gone, so they made light with lamps',['To scare away animals','To start a festival of kites','To read the scriptures']],['Gautama Swami, Mahavira’s chief disciple, reached perfect knowledge when?','On the night Mahavira reached nirvana',['On Mahavir Jayanti','During Paryushan','On Akshaya Tritiya']],['What does anekantavada teach a clever player in an argument?','Truth has many sides, so look from the other person’s point of view',['Always argue until you win','Only your view can be right','Never talk to others']],['Padmaprabhu, whose sign is the red lotus, is which Tirthankara?','The 6th',['The 1st','The 16th','The 24th']]]];
function quiz(then){if(!S)return;const L=JQ[S.li];S.qi=(S.qi||0);const f=L[S.qi++%L.length];S.lock=1;S.quiz={ans:f[1],then};
  $('ttt').innerHTML='';$('nim').innerHTML='';$('note').textContent='Bonus question: '+f[0];if(S.li===0)say(f[0]);
  const o=shuffle([f[1],...f[2]]);$('take').style.gridTemplateColumns=S.li===0?'repeat(3,1fr)':'1fr';
  $('take').innerHTML=o.map((t,i)=>`<button class="ob${S.li===0?' em':''}" data-i="${i}">${esc(t)}</button>`).join('');
  $('take').querySelectorAll('.ob').forEach(b=>b.onclick=()=>{if(!S||!S.quiz||K.mode!=='play')return;const ok=o[+b.dataset.i]===S.quiz.ans,q=S.quiz;S.quiz=null;
    $('take').querySelectorAll('.ob').forEach(c=>{c.disabled=true;if(o[+c.dataset.i]===q.ans)c.classList.add('ok')});
    if(ok){S.right++;S.score+=S.li===0?1:10;K.great();$('note').textContent=S.li===0?'Yes!':'Right! +10';if(S.li===0)say('Yes!')}else{K.bad();$('note').textContent='The answer is: '+q.ans}
    hud();later(()=>{$('take').innerHTML='';$('take').style.gridTemplateColumns='';q.then()},ok?1300:2600)})}
function begin(i){S={li:i,score:0,right:0,game:0,w:0,d:0,l:0,lock:0};$('ttt').innerHTML='';$('nim').innerHTML='';$('take').innerHTML='';newGame();hud()}
function hud(){K.hud(S.score,1-S.game/GAMES,0,0);$('score2').textContent=`You ${S.w} · Peacock ${S.l} · Draws ${S.d}`}
function later(fn,ms){setTimeout(function w(){if(!S)return;if(K.mode!=='play')return setTimeout(w,300);fn()},ms)}
function newGame(){S.game++;S.lock=0;const youFirst=S.game%2===1;
  if(S.li<2){S.b=Array(9).fill('');drawT();$('note').textContent=youFirst?'Your turn: tap a square':'The peacock goes first…';if(S.game===1&&S.li===0)say('Get three lotuses in a row!');if(!youFirst){S.lock=1;later(daMove,700)}}
  else{S.left=21;drawN();if(youFirst){$('note').textContent='21 lamps. Take 1, 2 or 3. Take the last lamp to win!'}else{S.lock=1;$('note').textContent='The peacock goes first this time…';later(daNim,900)}}}
function drawT(win){$('ttt').innerHTML=S.b.map((v,i)=>`<button class="cell${win&&win.includes(i)?' win':''}" data-i="${i}" aria-label="square ${i+1}">${v}</button>`).join('');$('ttt').querySelectorAll('.cell').forEach(c=>c.onclick=()=>tapT(+c.dataset.i))}
function tapT(i){if(!S||S.lock||K.mode!=='play'||S.b[i])return;S.b[i]=ME;K.note(7,K.now(),.15,.1,'sine');drawT();if(check())return;S.lock=1;$('note').textContent='The peacock is thinking…';later(daMove,650)}
function best(b){const empty=b.map((v,i)=>v?-1:i).filter(i=>i>=0);
  if(S.li===0&&Math.random()<.75)return pick(empty);
  for(const p of [DA,ME])for(const i of empty){const t=b.slice();t[i]=p;const w=winner(t);if(w&&w.p===p)return i}
  if(S.li===1&&Math.random()<.2)return pick(empty);
  if(S.li===1){for(const i of empty){const t=b.slice();t[i]=DA;let threats=0;for(const j of empty)if(j!==i){const u=t.slice();u[j]=DA;const w=winner(u);if(w&&w.p===DA)threats++}if(threats>=2&&Math.random()<.7)return i}}
  if(!b[4])return 4;const corners=[0,2,6,8].filter(i=>!b[i]);if(corners.length&&Math.random()<.8)return pick(corners);return pick(empty)}
function daMove(){if(!S)return;const i=best(S.b);S.b[i]=DA;K.note(2,K.now(),.15,.08,'triangle');drawT();if(check())return;S.lock=0;$('note').textContent='Your turn!'}
function check(){const w=winner(S.b);if(!w)return false;S.lock=1;
  if(w.p===ME){S.w++;S.right+=2;const p=S.li===0?3:30;S.score+=p;drawT(w.l);K.cheer();$('note').textContent='Three in a row! You win!';if(S.li===0)say('Hooray! Three in a row!')}
  else if(w.p===DA){S.l++;drawT(w.l);K.bad();$('note').textContent='The peacock got three in a row!';if(S.li===0)say('The peacock won this time. Try again!')}
  else{S.d++;S.right+=1;S.score+=S.li===0?1:12;K.good();$('note').textContent='A draw! Nobody can win this one.'}
  hud();later(()=>quiz(()=>{if(S.game>=GAMES)finish();else newGame()}),1800);return true}
function drawN(){$('nim').innerHTML=Array.from({length:21},(_,i)=>`<span class="${i<S.left?'':'gone'}">🪔</span>`).join('');
  $('take').style.gridTemplateColumns='';$('take').innerHTML=[1,2,3].map(n=>`<button class="ob" data-n="${n}" ${n>S.left?'disabled':''}>Take ${n}</button>`).join('');$('take').querySelectorAll('.ob').forEach(b=>b.onclick=()=>takeN(+b.dataset.n))}
function takeN(n){if(!S||S.lock||K.mode!=='play'||n>S.left)return;S.left-=n;K.note(5,K.now(),.12,.1,'sine');drawN();if(S.left===0)return endNim(true);S.lock=1;$('note').textContent=`You took ${n}. ${S.left} left. The peacock is thinking…`;later(daNim,900)}
function daNim(){if(!S)return;let n=S.left%4;if(Math.random()<.25&&S.left>4)n=0;if(n===0)n=1+Math.floor(Math.random()*Math.min(3,S.left));S.left-=n;drawN();if(S.left===0)return endNim(false);S.lock=0;$('note').textContent=`The peacock took ${n}. ${S.left} left. Your turn!`}
function endNim(won){S.lock=1;if(won){S.w++;S.right+=2;S.score+=40;K.cheer();$('note').textContent='You took the last lamp. You win!'}else{S.l++;K.bad();$('note').textContent='The peacock took the last lamp!'+(S.l===2&&S.w===0?' Hint: leave it a multiple of 4.':'')}
  hud();later(()=>quiz(()=>{if(S.game>=GAMES)finish();else newGame()}),2200)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:Math.max(s.right,s.game),title:s.w>s.l?'You out-thought the peacock!':s.w===s.l?'An even match!':'The peacock wins this time',lines:`You won ${s.w}, the peacock won ${s.l}${s.li<2?`, and ${s.d} ${s.d===1?'was a draw':'were draws'}`:''}.`});art()}
K.boot(()=>{art()});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
