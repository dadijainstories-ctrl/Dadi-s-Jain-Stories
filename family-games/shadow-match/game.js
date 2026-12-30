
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
const OBJ=[['🐘','elephant'],['🐎','horse'],['🐒','monkey'],['🐢','tortoise'],['🦁','lion'],['🦌','deer'],['🐐','goat'],['🐍','snake'],['🐚','conch shell'],['🐂','bull'],['🔔','bell'],['🪔','lamp'],['🪷','lotus'],['🐟','fish']];
const OF={elephant:'The elephant is the sign of Ajitnath.',horse:'The horse is the sign of Sambhavnath.',monkey:'The monkey is the sign of Abhinandan Swami.',tortoise:'The tortoise is the sign of Munisuvrata.',lion:'The lion is the sign of Mahavira.',
 deer:'The deer is the sign of Shantinath.',goat:'The goat is the sign of Kunthunath.',snake:'The snake is the sign of Parshvanath.','conch shell':'The conch shell is the sign of Neminath.',bull:'The bull is the sign of Rishabhdev.',
 bell:'We ring the bell at the temple.',lamp:'We wave the lamp in the aarti.',lotus:'The red lotus is the sign of Padmaprabha.',fish:'In the Digambara tradition the fish is the sign of Aranath.'};
const JQ=[['🍚','The rice swastika made in the temple has rotational symmetry. What is its order of rotational symmetry?','4',['2','1','8']],
 ['🛕','In the samavasarana, the hall where a Tirthankara teaches, which way does the Tirthankara appear to face?','All four directions at once',['Only east','Only north','Towards the gate he came in by']],
 ['🗿','The main image at Ranakpur shows Rishabhdev four times, facing four directions. What is this kind of image called?','Chaumukha, four-faced',['Ekmukha, one-faced','Panchmukha, five-faced','Sahasramukha, thousand-faced']],
 ['🏯','A samavasarana is drawn with how many rings of walls around it?','Three',['One','Seven','Twelve']],
 ['🧍','A Tirthankara standing in meditation, arms straight down, is very balanced. How many lines of symmetry does the outline have?','1',['0','2','4']],
 ['🌌','The Jain universe is pictured as a person standing with feet apart and hands on hips. How many lines of symmetry does that outline have?','1',['0','2','4']]];
// chiral polyominoes, so a mirror image is never the same as a turn
const P4={L:[[0,0],[0,1],[0,2],[1,2]],S:[[1,0],[2,0],[0,1],[1,1]]};
const P5={F:[[1,0],[2,0],[0,1],[1,1],[1,2]],N:[[0,0],[0,1],[1,1],[1,2],[1,3]],P:[[0,0],[1,0],[0,1],[1,1],[0,2]],Y:[[1,0],[0,1],[1,1],[1,2],[1,3]],L5:[[0,0],[0,1],[0,2],[0,3],[1,3]],R:[[1,0],[2,0],[0,1],[1,1],[2,2]]};
const norm=c=>{const mx=Math.min(...c.map(p=>p[0])),my=Math.min(...c.map(p=>p[1]));return c.map(p=>[p[0]-mx,p[1]-my]).sort((a,b)=>a[0]-b[0]||a[1]-b[1])};
const key=c=>JSON.stringify(norm(c));
const rot=c=>c.map(p=>[-p[1],p[0]]),mir=c=>c.map(p=>[-p[0],p[1]]);
const rots=c=>{const r=[c];for(let i=1;i<4;i++)r.push(rot(r[i-1]));return r.map(norm)};
function poly(c,col){c=norm(c);const W=Math.max(...c.map(p=>p[0]))+1,H=Math.max(...c.map(p=>p[1]))+1,s=24,M=Math.max(W,H);
  const ox=(M-W)*s/2,oy=(M-H)*s/2;return `<svg viewBox="-4 -4 ${M*s+8} ${M*s+8}">`+c.map(p=>`<rect x="${ox+p[0]*s}" y="${oy+p[1]*s}" width="${s-2}" height="${s-2}" rx="4" fill="${col}" stroke="#0004" stroke-width="1.5"/>`).join('')+'</svg>'}
// Cube nets: all "1-4-1" nets fold into a cube, as do the staircase and the 3-3. The others don't.
const NETS_OK=[];for(let a=0;a<4;a++)for(let b=0;b<4;b++)NETS_OK.push([[0,1],[1,1],[2,1],[3,1],[a,0],[b,2]]);
NETS_OK.push([[0,0],[1,0],[1,1],[2,1],[2,2],[3,2]],[[0,0],[1,0],[2,0],[2,1],[3,1],[4,1]],[[0,0],[1,0],[1,1],[2,1],[3,1],[3,2]]);
const NETS_BAD=[[[0,0],[1,0],[2,0],[0,1],[1,1],[2,1]],[[0,0],[1,0],[2,0],[3,0],[4,0],[5,0]],[[0,1],[1,1],[2,1],[3,1],[4,1],[2,0]],[[0,1],[1,1],[2,1],[3,1],[0,0],[1,0]],[[0,1],[1,1],[2,1],[3,1],[1,0],[3,0]],
 [[0,0],[1,0],[2,0],[3,0],[0,1],[3,1]],[[0,0],[0,1],[1,1],[2,1],[2,0],[1,2]]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const COLS=['#ff8a5c','#4fc3f7','#81c784','#ffd34a','#ba68c8','#f06292'];

const G={key:'shadow-match-1',name:'Temple shadows and shapes',
  levels:['Find the shadow','Turn the shape','Hard turns, nets and temple symmetry'],
  sub:s=>s.prog>=GOAL?'Your family sees shapes like an architect':'Every right answer lights a lantern in the shadow theatre',
  tally:s=>s.prog>=GOAL?`Your family lit ${s.prog} lanterns`:s.prog?`${s.prog} of ${GOAL} lanterns lit`:'Who’s first on stage?',
  learn:`<ul><li><b>Little one</b> matches a Tirthankara’s animal sign, or a temple bell or lamp, to its shadow, and hears whose sign it is.</li><li><b>Big kid</b> finds the same temple tile after it has been turned. Watch out for mirror images: a flipped shape can look the same but isn’t, unless you lift it off the table and turn it over.</li>
<li><b>Grown-up</b> spots harder turned shapes, picks the net that folds into a cube, and answers questions on symmetry in Jain art: the rice swastika, the four-faced Chaumukha image at Ranakpur and the samavasarana.</li></ul>
<p>Turning shapes in your head is called <b>mental rotation</b>. It helps with maps, building, drawing and geometry, and gets better with practice at any age. There are exactly 11 different nets of a cube.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),f=Math.round(n/GOAL*8);let h=`<svg viewBox="0 0 300 220"><rect x="30" y="20" width="240" height="150" rx="10" fill="#fff6d8"/><rect x="20" y="14" width="260" height="14" rx="6" fill="#c0392b"/>
<path d="M30 20q30 50 0 150M270 20q-30 50 0 150" fill="#c0392b"/><path d="M110 150q20-60 40-50l14-30 10 8-8 26q30 10 24 46z" fill="#2a2450"/>`;
  for(let i=0;i<8;i++){const x=46+i*30,on=i<f;h+=`<path d="M${x} 190v-8" stroke="#888" stroke-width="2"/><circle cx="${x}" cy="196" r="7" fill="${on?'#ffd34a':'#4a3f8a'}"/>`+(on?`<circle cx="${x}" cy="196" r="12" fill="#ffd34a" opacity=".25"/>`:'')}
  $('art').innerHTML=h+'</svg>';fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:90,lives:3},{time:90,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,last:''};['big','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,lab,cls){$('opts').className=cls||'';$('opts').innerHTML=o.map((x,i)=>`<button class="ob" data-i="${i}" aria-label="Choice ${i+1}">${lab(x,i)}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function turnQ(pool){const names=Object.keys(pool),nm=pick(names),base=pool[nm],col=pick(COLS);
  const bad=new Set(rots(base).map(key));const right=rots(base)[ri(1,3)];
  const ds=[];const mrs=rots(mir(base));for(const m of shuffle(mrs)){if(ds.length<2&&!bad.has(key(m))&&!ds.some(d=>key(d)===key(m)))ds.push(m)}
  for(const other of shuffle(names.filter(x=>x!==nm))){if(ds.length>=3)break;const r=pick(rots(pool[other]));if(r.length===base.length&&!bad.has(key(r))&&!ds.some(d=>key(d)===key(r)))ds.push(r)}
  const o=shuffle([right,...ds].map(c=>({c,ok:c===right})));S.q={ans:o.findIndex(x=>x.ok),opts:o.map((_,i)=>i)};
  $('big').innerHTML=poly(base,col);setOpts(o,x=>poly(x.c,col))}
function next(){S.n++;S.lock=0;S.t0=S.t;
  if(S.li===0){let ob;do ob=pick(OBJ);while(ob[1]===S.last);S.last=ob[1];const os=new Set([ob[1]]);while(os.size<3)os.add(pick(OBJ)[1]);const o=shuffle([...os]);
    S.q={ans:ob[1],opts:o};$('ask').innerHTML=`Which shadow belongs to the ${ob[1]}?`;$('big').innerHTML=ob[0];say(`Which shadow belongs to the ${ob[1]}?`);
    setOpts(o,x=>`<span class="sh">${OBJ.find(y=>y[1]===x)[0]}</span>`,'three');return}
  if(S.li===1){$('ask').innerHTML='Which temple tile is the same shape, just turned?<small>Like the marble inlay at Ranakpur. Mirror images don’t count.</small>';turnQ(P4);return}
  const rr=Math.random();if(rr<.5){$('ask').innerHTML='Which temple tile is the same shape, just turned?<small>Mirror images don’t count</small>';turnQ(P5)}
  else if(rr<.72&&S.lastJ!==S.n-1){S.lastJ=S.n;const f=pick(JQ.filter(x=>x[1]!==S.lastQ));S.lastQ=f[1];const o=shuffle([f[2],...f[3]]);S.q={ans:f[2],opts:o};$('ask').innerHTML=esc(f[1]);$('big').innerHTML=f[0];setOpts(o,x=>esc(x),'')}
  else{const good=pick(NETS_OK),bads=shuffle(NETS_BAD).slice(0,3);const o=shuffle([{c:good,ok:1},...bads.map(c=>({c,ok:0}))]);S.q={ans:o.findIndex(x=>x.ok),opts:o.map((_,i)=>i)};
    $('ask').innerHTML='Which flat net folds up into a cube-shaped box for the rice offering?';$('big').innerHTML='';setOpts(o,x=>poly(x.c,'#4fc3f7'))}}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say(`That’s the ${q.opts[i]}’s shadow. Try again!`);return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<6?5:0))*m;S.score+=p;K.great();if(S.li===0){say(`Yes! The ${q.ans}! ${OF[q.ans]||''}`);K.toast(OF[q.ans]||'',1800)}else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(typeof q.ans==='string'&&q.ans.length>2?`Answer: ${q.ans}`:'The green one was right',2000)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?(S.li===0?2000:1100):2200)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Shadow detective!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'lantern':'lanterns'} lit in the shadow theatre.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
