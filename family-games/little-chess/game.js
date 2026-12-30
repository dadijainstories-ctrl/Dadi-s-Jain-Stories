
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
const PC={K:['♚','king'],Q:['♛','queen'],R:['♜','rook'],B:['♝','bishop'],N:['♞','knight'],P:['♟','pawn']};
const TD=[['Which one is the king? He has a little cross on his crown.','K'],['Which one is the queen? She has a pointy crown.','Q'],['Which one is the knight? It looks like a horse, Sambhavnath’s sign.','N'],
 ['Which one is the rook? It looks like a castle tower.','R'],['Which one is the pawn? It is the smallest piece.','P'],['Which one is the bishop? It has a pointed hat.','B']];
const BKF=[['♞','The knight looks like a horse. Which Tirthankara has the horse as his sign?','Sambhavnath',['Ajitnath','Mahavira','Rishabhdev']],
 ['🏆','A good Jain player wins the game. What should they do next?','Thank the other player and stay humble',['Laugh at the other player','Show off to everyone','Refuse to play again']],
 ['🙏','You lose a game and feel angry. What would a Jain teacher suggest?','Let the anger go and learn from the game',['Throw the pieces','Blame the other player','Never play again']],
['♟','How does a pawn usually move?','One square straight forward',['Any number of squares sideways','Like an L shape','Backwards only']],
 ['♟','How does a pawn capture another piece?','One square diagonally forward',['Straight forward','By jumping over it','Sideways']],
 ['♞','Which piece can jump over other pieces?','The knight',['The rook','The bishop','The king']],
 ['♚','What does checkmate mean?','The king is attacked and cannot escape',['The queen is captured','Both players shake hands','A pawn reaches the end']],
 ['♛','What can a pawn become when it reaches the far side of the board?','Any piece except a king, usually a queen',['Nothing, it leaves the board','A second king','A double pawn']],
 ['🏰','Which two pieces move together in castling?','The king and a rook',['The queen and a knight','Two pawns','The bishop and the king']]];
const GRF=[['🐘','Chaturanga had elephants. Which Tirthankara has the elephant as his sign?','Ajitnath',['Sambhavnath','Neminath','Parshvanath']],
 ['4️⃣','Chaturanga means four parts. Jains also speak of a fourfold sangha. Who are its four parts?','Monks, nuns, laymen and laywomen',['Kings, queens, knights and pawns','Four temples','Four Tirthankaras']],
 ['🤼','Bharata and his brother Bahubali settled their quarrel without a bloody war. How?','With contests between the two of them, not their armies',['With a game of chess','By a coin toss','Their armies fought for years']],
 ['👑','In Jain stories, Bharata, Rishabhdev’s son, became a chakravarti. What is that?','An emperor who rules the whole known world',['A chess champion','A temple priest','A great sailor']],
['🇮🇳','Chess grew from an ancient Indian game. What was it called?','Chaturanga',['Kabaddi','Pachisi','Carrom']],
 ['🏆','Which Indian became world chess champion five times?','Viswanathan Anand',['Sachin Tendulkar','Milkha Singh','Prakash Padukone']],
 ['👑','In 2024, which 18-year-old from India became the youngest ever world chess champion?','Gukesh Dommaraju',['Viswanathan Anand','Magnus Carlsen','Rameshbabu Praggnanandhaa']],
 ['🇵🇭','Which top chess grandmaster was born in the Philippines?','Wesley So',['Hidilyn Diaz','Manny Pacquiao','Carlos Yulo']],
 ['🐘','In chaturanga, the four parts of the army were infantry, cavalry, chariots and…','Elephants',['Dragons','Tanks','Ships']]];
const SQ=8,inb=(r,c)=>r>=0&&r<SQ&&c>=0&&c<SQ;
function moves(p,r,c){const out=[];const ray=ds=>ds.forEach(([dr,dc])=>{let rr=r+dr,cc=c+dc;while(inb(rr,cc)){out.push([rr,cc]);rr+=dr;cc+=dc}});
  if(p==='N')[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]].forEach(([a,b])=>inb(r+a,c+b)&&out.push([r+a,c+b]));
  else if(p==='K')for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)if((a||b)&&inb(r+a,c+b))out.push([r+a,c+b]);
  if(p==='R'||p==='Q')ray([[1,0],[-1,0],[0,1],[0,-1]]);if(p==='B'||p==='Q')ray([[1,1],[1,-1],[-1,1],[-1,-1]]);return out}
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}

const G={key:'little-chess-1',name:'Little chess and Jain kings',
  levels:['Meet the pieces','Moves and Tirthankara signs','Count the moves and Jain kings'],
  sub:s=>s.prog>=GOAL?'Your family has won the chess tournament':'Every right answer moves the family pawn one square nearer to becoming a queen',
  tally:s=>s.prog>=GOAL?`Your family made ${s.prog} good moves`:s.prog?`${s.prog} of ${GOAL} good moves`:'Who’ll make the first move?',
  learn:`<ul><li><b>Little one</b> finds the king, the queen, the horse-shaped knight, the castle-shaped rook, the bishop and the pawn.</li><li><b>Big kid</b> picks the square a piece can move to, learns the horse and elephant signs of Sambhavnath and Ajitnath, and how a Jain player wins and loses kindly.</li>
<li><b>Grown-up</b> counts every square a piece can reach, and learns about chaturanga, the fourfold Jain sangha, the chakravarti Bharata and how he and Bahubali settled their quarrel without a war.</li></ul>
<p>Chess began as chaturanga in ancient India, with infantry, cavalry, chariots and elephants. In the Jain story, the brothers Bharata and Bahubali chose to settle their quarrel with contests between just the two of them, so that no soldiers would die, and then Bahubali gave up his kingdom altogether.</p>
<p>Set up a real board and let the children teach you how each piece moves. Shake hands at the end, win or lose.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),r=7-Math.min(7,Math.floor(n/GOAL*7));let h='<svg viewBox="0 0 300 200">';
  for(let i=0;i<8;i++)h+=`<rect x="130" y="${12+i*22}" width="22" height="22" fill="${i%2?'#b58863':'#f0d9b5'}"/>`;h+=`<text x="141" y="${12+r*22+19}" font-size="20" text-anchor="middle">${n>=GOAL?'♛':'♟'}</text>`;
  h+=`<text x="70" y="120" font-size="54" text-anchor="middle" fill="#6b4220">♞</text><text x="230" y="120" font-size="54" text-anchor="middle" fill="#6b4220">♜</text></svg>`;$('art').innerHTML=h;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:6},{time:110,lives:3},{time:130,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[],last:''};$('board').hidden=true;next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,cls,bcls,lab){$('opts').className=cls||'';$('opts').innerHTML=o.map((x,i)=>`<button class="ob ${bcls||''}" data-i="${i}">${esc(String(lab?lab(x):x))}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function fresh(list,key){const left=list.filter(f=>!S.used.includes(key(f))),f=pick(left.length?left:list);S.used.push(key(f));return f}
function board(p,r,c,marks,show){let h='';for(let i=0;i<SQ;i++)for(let j=0;j<SQ;j++){const m=marks&&marks.findIndex(x=>x[0]===i&&x[1]===j);let inner=i===r&&j===c?PC[p][0]:'';
    if(marks&&m>=0)inner+=`<b data-m="${m}">${'ABCD'[m]}</b>`;else if(show&&show.some(x=>x[0]===i&&x[1]===j))inner+='<em></em>';h+=`<i class="${(i+j)%2?'d':'l'}">${inner}</i>`}
  $('board').innerHTML=h;$('board').hidden=false;$('board').querySelectorAll('b').forEach(b=>b.onclick=()=>answer(+b.dataset.m))}
function next(){S.n++;S.lock=0;S.t0=S.t;$('big').textContent='';$('board').hidden=true;let q,a,o;
  if(S.li===0){const f=fresh(TD,f=>f[1]);o=shuffle([f[1],...shuffle(Object.keys(PC).filter(k=>k!==f[1])).slice(0,2)]);S.q={ans:f[1],opts:o,nm:PC[f[1]][1]};$('ask').textContent=f[0];say(f[0]);setOpts(o,'three','em',k=>PC[k][0]);return}
  let type;do type=pick(S.li===1?['move','move','fact','fact']:['count','count','move','fact','fact']);while(type===S.last&&type==='fact');S.last=type;
  if(type==='fact'){const f=fresh(Math.random()<.6?(S.li===1?BKF.slice(0,3):GRF.slice(0,4)):(S.li===1?BKF:GRF),f=>f[1]);$('big').textContent=f[0];q=f[1];a=f[2];o=shuffle([f[2],...f[3]]);S.q={ans:a,opts:o};$('ask').textContent=q;setOpts(o);return}
  const p=pick(S.li===1?['R','B','N','K','N','B']:['N','B','R','Q','K']),r=ri(0,7),c=ri(0,7),mv=moves(p,r,c);
  if(type==='move'){const good=pick(mv),bad=[];let g=0;while(bad.length<3&&g++<500){const x=[ri(0,7),ri(0,7)];if((x[0]!==r||x[1]!==c)&&!mv.some(m=>m[0]===x[0]&&m[1]===x[1])&&!bad.some(m=>m[0]===x[0]&&m[1]===x[1])&&Math.abs(x[0]-r)+Math.abs(x[1]-c)<=6)bad.push(x)}
    const marks=shuffle([good,...bad]),ai=marks.indexOf(good);board(p,r,c,marks);q=`Which square can the ${PC[p][1]} move to in one move?`;a='ABCD'[ai];o=['A','B','C','D'];S.q={ans:a,opts:o,p,r,c,mv,marks};$('ask').textContent=q;setOpts(o,'four');return}
  board(p,r,c);const n=mv.length;q=`How many squares can the ${PC[p][1]} move to from here?`;a=String(n);const bad=new Set();while(bad.size<3){const d=n+pick([-3,-2,-1,1,2,3,4]);if(d>0&&d!==n)bad.add(String(d))}o=shuffle([a,...bad]);S.q={ans:a,opts:o,p,r,c,mv};$('ask').textContent=q;setOpts(o,'four')}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say('Not that one. Look again!');return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(q.mv){if(q.marks){$('board').querySelectorAll('b').forEach(b=>{const m=+b.dataset.m;b.classList.add('ABCD'[m]===q.ans?'ok':'no')})}else board(q.p,q.r,q.c,null,q.mv)}
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<10?5:0))*m;S.score+=p;K.great();if(S.li===0)say(`Yes! That's the ${q.nm}!`);else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,2600)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?(S.li===0?1400:1500):2800)}
function finish(){if(!S)return;const s=S;S=null;$('board').hidden=true;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Chess friend!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} good ${s.right===1?'move':'moves'}.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
