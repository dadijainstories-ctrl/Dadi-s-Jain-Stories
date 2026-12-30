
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
const EM={s:['🐇','🐿️','🐢','🦔','🐁'],h:['🦌','🐗'],v:['🦚']};
const NAME={'🐇':'rabbit','🐿️':'squirrel','🐢':'tortoise','🦔':'hedgehog','🐁':'mouse','🦌':'deer','🐗':'wild boar','🦚':'peacock'};
const WORDS=['one','two','three','four','five','six','seven','eight','nine','ten'];
const QS=[['In the story, why did the elephant keep one foot raised?','A rabbit was sheltering in the spot under it',['His foot hurt','He was dancing','He was waving to friends']],
 ['Who was the kind elephant born as in his next life?','Prince Meghkumar',['King Shrenik','Prince Mahavir','Bahubali']],
 ['Who told Meghkumar the story of his life as an elephant?','Mahavir',['His mother','A parrot','King Shrenik, his father']],
 ['Why did Mahavir tell Meghkumar this story?','Meghkumar was upset at being disturbed at night, and it reminded him of his old patience',['To help him fall asleep','To teach him to ride elephants','To warn him about fire']],
 ['Why had the elephant cleared the space of trees and grass?','So a forest fire couldn’t reach it',['To grow mangoes','To build a palace','To play games']],
 ['Which Jain value does the elephant’s choice show best?','Ahimsa, not harming any living being',['Asteya, not stealing','Aparigraha, owning less','Satya, telling the truth']]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));

const G={key:'room-for-everyone-1',name:'Room for everyone',
  levels:['Count them in','Fit everyone in','Area and the story'],
  sub:s=>s.prog>=GOAL?'Every animal in the forest is safe':'Every animal you keep safe joins the family forest',
  tally:s=>s.prog>=GOAL?`Your family kept ${s.prog} animals safe`:s.prog?`${s.prog} of ${GOAL} animals safe`:'Who’ll help the elephant first?',
  learn:`<p>A Jain story tells of a great elephant who cleared a big space in the forest, so that a fire couldn’t reach it. When a forest fire came, the animals crowded in. The elephant lifted a foot to scratch, and a little rabbit slipped into the spot beneath it. Rather than step on the rabbit, the elephant held his foot up until the fire was over, for about two and a half days, the story says.</p>
<p>The elephant was born again as <b>Prince Meghkumar</b>, who became a monk. When he felt upset on his first night as a monk, <b>Mahavir</b> told him this story to remind him how patient and kind he had once been.</p>
<ul><li><b>Little one</b> taps the clearing to bring each animal to safety, counting as they go.</li><li><b>Big kid</b> fits rabbits, deer and peacocks into the clearing with no gaps. Deer take two squares side by side, and peacocks take two squares one above the other. Trees can’t be used.</li>
<li><b>Grown-up</b> works out area and perimeter, and answers questions on the story.</li></ul>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*12),A=['🐇','🦌','🐿️','🦚','🐢','🐗','🦔','🐁','🐇','🦌','🐿️','🦚'];
  let h=`<svg viewBox="0 0 300 240"><path d="M0 240V150q30-40 60-10t60-20 60 10 60-20 60 10v120z" fill="#ff8a3c" opacity=".35"/><ellipse cx="150" cy="170" rx="130" ry="56" fill="#b8d880" stroke="#8a6a3a" stroke-width="4"/><text x="150" y="128" font-size="64" text-anchor="middle">🐘</text>`;
  for(let i=0;i<k;i++){const a=i/12*Math.PI*2,x=150+Math.cos(a)*100,y=176+Math.sin(a)*36;h+=`<text x="${x}" y="${y}" font-size="24" text-anchor="middle">${A[i]}</text>`}
  $('art').innerHTML=h+'</svg>';fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:5},{time:150},{time:90,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[],saved:0};['queue','board','ctl','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
// Make a puzzle: a W x H clearing with some trees, cut into pieces that tile it exactly.
function make(W,H,trees){const g=Array(W*H).fill(-1);let t=0;while(t<trees){const i=ri(0,W*H-1);if(g[i]===-1){g[i]=-2;t++}}
  const pcs=[];for(const i of shuffle([...g.keys()])){if(g[i]!==-1)continue;const x=i%W,y=Math.floor(i/W),c=[];
    if(x+1<W&&g[i+1]===-1)c.push('h');if(y+1<H&&g[i+W]===-1)c.push('v');const singles=pcs.filter(p=>p.t==='s').length;
    let t='s';if(c.length&&(Math.random()<.75||singles>=3))t=pick(c);
    const id=pcs.length,cells=t==='s'?[i]:t==='h'?[i,i+1]:[i,i+W];cells.forEach(j=>g[j]=id);pcs.push({t,em:pick(EM[t]),cells})}
  return {W,H,trees:g.map((v,i)=>v===-2?i:-1).filter(i=>i>=0),pcs:shuffle(pcs)}}
function next(){S.n++;S.lock=0;S.t0=S.t;
  if(S.li===2)return quiz();
  let P;if(S.li===0){const N=Math.min(6,2+S.n);P={W:3,H:2,trees:[],pcs:[...Array(N)].map(()=>({t:'s',em:pick(EM.s)}))};}
  else{const lv=S.right;P=lv<2?make(3,3,1):lv<5?make(4,4,ri(1,2)):make(5,4,ri(2,3))}
  S.P=P;reset()}
function reset(){const P=S.P;S.at=0;S.occ=Array(P.W*P.H).fill(null);P.trees.forEach(i=>S.occ[i]='tree');
  $('ask').innerHTML=S.li===0?'Tap the clearing to bring each animal to safety!':'Fit every animal into the safe clearing<small>No gaps, and not on the trees</small>';
  document.body.style.setProperty('--ar',P.W/P.H);
  $('board').innerHTML=`<div id="grid" style="grid-template-columns:repeat(${P.W},1fr);grid-template-rows:repeat(${P.H},1fr)">`+S.occ.map((v,i)=>`<button class="cell${v==='tree'?' tree':''}" data-i="${i}" aria-label="Square ${i+1}">${v==='tree'?'🌳':''}</button>`).join('')+'</div>';
  $('board').querySelectorAll('.cell').forEach(b=>b.onclick=()=>put(+b.dataset.i));
  $('ctl').innerHTML=S.li===1?'<button id="redo">Start this clearing again</button>':'';if(S.li===1)$('redo').onclick=()=>{if(S&&!S.lock)reset()};
  showQ();if(S.li===0)say(`Help the ${NAME[P.pcs[0].em]} to safety!`)}
function showQ(){const P=S.P;$('queue').innerHTML=P.pcs.map((p,k)=>{if(k<S.at)return '';const w=p.t==='h'?2:1,h=p.t==='v'?2:1;
  return `<span class="pc${k===S.at?' now':''}" style="grid-template-columns:repeat(${w},22px)">${'<i></i>'.repeat(w*h).replace('<i></i>',`<i>${p.em}</i>`)}</span>`}).join('')}
function put(i){if(!S||S.lock||K.mode!=='play'||S.li===2)return;const P=S.P,p=P.pcs[S.at];if(!p)return;const x=i%P.W,y=Math.floor(i/P.W);
  let cells=[i];if(p.t==='h'){if(x+1>=P.W)cells=null;else cells.push(i+1)}if(p.t==='v'){if(y+1>=P.H)cells=null;else cells.push(i+P.W)}
  const cl=$('board').querySelectorAll('.cell');
  if(!cells||cells.some(j=>S.occ[j])){const b=cl[i];b.classList.remove('no');void b.offsetWidth;b.classList.add('no');K.fx([0,-3],'sine',.07);K.toast(cells&&cells.some(j=>S.occ[j]==='tree')?'Trees can’t be moved. Try another square':p.t==='h'?'A deer needs two squares side by side':p.t==='v'?'A peacock needs two squares, one above the other':'That square is taken',1100);return}
  cells.forEach((j,k)=>{S.occ[j]=S.at;cl[j].classList.add('p'+(S.at%6));if(k===0)cl[j].textContent=p.em});
  S.at++;K.fx([S.at*2%12],'sine',.08);showQ();
  if(S.li===0){S.saved++;S.right++;S.score++;say(WORDS[S.at-1]||String(S.at));hud()}
  if(S.at===P.pcs.length){S.lock=1;
    if(S.li===1){S.right++;S.streak++;const p2=10+P.pcs.length*3+(S.t-S.t0<20?10:0);S.score+=p2;K.toast(`Everyone is safe! +${p2}`,1200);hud()}
    K.great();setTimeout(()=>say('Everyone is safe!'),S.li===0?700:0);
    setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds)finish();else next()},1800)}
  else if(S.li===0)setTimeout(()=>{if(S&&S.li===0&&S.P.pcs[S.at])say(`Now the ${NAME[S.P.pcs[S.at].em]}!`)},700)}
function quiz(){let q,a,o;const r=Math.random();$('queue').innerHTML='';$('board').innerHTML='';$('ctl').innerHTML='';
  if(r<.2){const w=ri(4,12),h=ri(3,9);a=`${w*h} square metres`;q=`A clearing is ${w} m long and ${h} m wide. What is its area?`;o=[a,`${2*(w+h)} square metres`,`${w+h} square metres`,`${w*h+w} square metres`]}
  else if(r<.35){const s=ri(5,15);a=`${4*s} m`;q=`A square clearing has sides of ${s} m. How long is the fence all the way round?`;o=[a,`${s*s} m`,`${2*s} m`,`${4*s+4} m`]}
  else if(r<.5){const d=ri(2,6),rb=ri(2,8),pk=ri(1,4);a=String(2*d+rb+2*pk);q=`Deer and peacocks each need 2 squares, and rabbits need 1. How many squares for ${d} deer, ${rb} rabbits and ${pk} peacocks?`;o=[a,String(d+rb+pk),String(2*(d+rb+pk)),String(2*d+rb+pk)]}
  else if(r<.6){const w=ri(4,8),h=ri(4,8),t=ri(2,6),free=w*h-t;if(free%2)return quiz();a=String(free);q=`A ${w} m by ${h} m clearing is cut into 1 m squares. ${t} squares have trees. How many squares are free for animals?`;o=[a,String(w*h),String(w*h+t),String(free/2)]}
  else{const left=QS.filter(f=>!S.used.includes(f[0])),f=pick(left.length?left:QS);S.used.push(f[0]);q=f[0];a=f[1];o=[f[1],...f[2]]}
  o=shuffle([...new Set(o)]);S.q={ans:a,opts:o};$('ask').innerHTML=q;
  $('opts').innerHTML=o.map((x,i)=>`<button class="ob" data-i="${i}">${esc(x)}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function answer(i){if(!S||S.lock||K.mode!=='play'||S.li!==2)return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=Math.min(3,1+Math.floor(S.streak/4)),p=(10+(S.t-S.t0<10?5:0))*m;S.score+=p;K.great();K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,2000)}
  hud();setTimeout(()=>{if(!S)return;if(S.lives<=0)finish();else next()},ok?1000:2200)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Everyone is safe!':s.lives<=0?'Out of hearts':'Time’s up!',lines:s.li===1?`${s.right} ${s.right===1?'clearing':'clearings'} filled.`:`${s.right} ${s.right===1?'animal':'animals'} kept safe.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
