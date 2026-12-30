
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
const WORDS=['one','two','three','four','five','six','seven','eight','nine','ten'];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const U=(n,w)=>`${n} ${n===1?w:w+'s'}`;
const IN=n=>n.toLocaleString('en-IN'),US=n=>n.toLocaleString('en-US');
const PV=['ones','tens','hundreds','thousands','ten thousands','lakhs','ten lakhs'];
const QS=[['In the Jain story, Rishabhdev taught numbers and maths to which daughter?','Sundari',['Brahmi','Trishala','Chandanbala']],
 ['Rishabhdev taught his daughter Brahmi something too. What was it?','Writing, with the Brahmi script',['Cooking','Music','Swimming']],
 ['How many zeros are in one lakh (1,00,000)?','5',['3','6','7']],
 ['One crore is the same as how many million?','10 million',['1 million','100 million','1 billion']],
 ['One lakh is the same as how many thousand?','100 thousand',['10 thousand','1,000 thousand','1 thousand']],
 ['Jain texts measure enormous spans of time in units too big to count. Which is one?','Sagaropam',['Kilometre','Litre','Lakh']],
 ['Which number has 7 in the tens place?','472',['742','247','407']]];

const G={key:'sundari-numbers-1',name:'Sundari’s numbers',
  levels:['Numbers in order','Build the number','Place value, lakhs and crores'],
  sub:s=>s.prog>=GOAL?'Sundari would be proud of your family':'Every right answer lights a star in Sundari’s sky',
  tally:s=>s.prog>=GOAL?`Your family lit ${s.prog} stars`:s.prog?`${s.prog} of ${GOAL} stars lit`:'Who’s counting first?',
  learn:`<p>In the Jain story, <b>Rishabhdev</b>, the first Tirthankara, taught people the skills of everyday life. He taught his daughter <b>Brahmi</b> to write, and the old Brahmi script is named after her. He taught his daughter <b>Sundari</b> numbers and mathematics.</p>
<ul><li><b>Little one</b> taps numbers in order, 1, 2, 3 and on.</li><li><b>Big kid</b> builds numbers from hundreds, tens and ones. In 347 there are 3 hundreds, 4 tens and 7 ones.</li>
<li><b>Grown-up</b> answers questions on place value, rounding and the Indian number system.</li></ul>
<p>In India, big numbers are grouped differently: 1,00,000 is one <b>lakh</b> (a hundred thousand) and 1,00,00,000 is one <b>crore</b> (ten million). After the first three digits, commas come every two digits.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),lit=Math.round(n/GOAL*20);let h='<svg viewBox="0 0 300 240"><rect x="0" y="0" width="300" height="240" rx="20" fill="#2a1d55"/>';
  for(let i=0;i<20;i++){const x=24+((i*67)%252),y=22+((i*41)%130),on=i<lit;h+=`<path d="M${x} ${y-8}l2.4 5.6 6 .6-4.6 4 1.4 6-5.2-3.2-5.2 3.2 1.4-6-4.6-4 6-.6z" fill="${on?'#ffc94a':'#4a3d7a'}"/>`}
  h+=`<g font-family="Lilita One,Nunito,sans-serif" font-size="26" fill="#f6f0ff" text-anchor="middle"><text x="60" y="210">1</text><text x="105" y="210">2</text><text x="150" y="210">3</text><text x="195" y="210">4</text><text x="240" y="210">5</text></g></svg>`;
  $('art').innerHTML=h;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:6},{time:120},{time:90,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[]};['field','build','made','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function next(){S.n++;S.lock=0;S.t0=S.t;
  if(S.li===0){const N=Math.min(10,2+S.n);S.q={N,at:1};$('ask').innerHTML=`Tap the numbers in order!<small>Start with 1</small>`;say('Tap one, then two, then three!');
    const spots=[];while(spots.length<N){const x=ri(12,88),y=ri(10,90);if(spots.every(p=>Math.hypot(p[0]-x,(p[1]-y)*.7)>20))spots.push([x,y]);if(spots.length<N&&Math.random()<.002)spots.length=0}
    $('field').innerHTML=spots.map((p,i)=>`<button class="dot" data-n="${i+1}" style="left:${p[0]}%;top:${p[1]}%">${i+1}</button>`).join('');
    $('field').querySelectorAll('.dot').forEach(b=>b.onclick=()=>tapN(+b.dataset.n,b))}
  else if(S.li===1){const big=S.right>=3,t=big?ri(101,999):ri(11,99);S.q={ans:t,v:[0,0,0]};S.cols=big?3:2;
    $('ask').innerHTML=`Build ${t}<small>${big?'Hundreds, tens and ones':'Tens and ones'}</small>`;document.body.style.setProperty('--c',S.cols);
    const names=['ones','tens','hundreds'];$('build').innerHTML=[...Array(S.cols)].map((_,k)=>{const p=S.cols-1-k;return `<div class="col" data-p="${p}"><h3>${names[p]}</h3><div class="n">0</div><div class="bl"></div><div class="pm"><button data-d="-1" aria-label="One fewer ${names[p]}">−</button><button data-d="1" aria-label="One more ${names[p]}">+</button></div></div>`}).join('');
    $('build').querySelectorAll('.col').forEach(c=>c.querySelectorAll('button').forEach(b=>b.onclick=()=>bump(+c.dataset.p,+b.dataset.d)));showB()}
  else quiz()}
function tapN(n,b){if(!S||S.lock||K.mode!=='play'||S.li!==0||b.classList.contains('done'))return;
  if(n!==S.q.at){b.classList.remove('no');void b.offsetWidth;b.classList.add('no');K.fx([0,-3],'sine',.07);say(`Find ${WORDS[S.q.at-1]}!`);return}
  b.classList.add('done');K.fx([(n-1)*2]);say(WORDS[n-1]);S.q.at++;
  if(S.q.at>S.q.N){S.lock=1;S.right++;S.score++;K.great();hud();setTimeout(()=>say(`You counted to ${WORDS[S.q.N-1]}!`),500);setTimeout(()=>{if(!S)return;if(S.n>=LV[0].rounds)finish();else next()},1700)}}
function showB(){const v=S.q.v,tot=v[0]+v[1]*10+v[2]*100;
  $('build').querySelectorAll('.col').forEach(c=>{const p=+c.dataset.p;c.querySelector('.n').textContent=v[p];c.querySelector('.bl').innerHTML=`<i class="${['bo','bt','bh'][p]}"></i>`.repeat(v[p])});
  $('made').textContent=`You made ${tot}`+(S.cols===3?` = ${U(v[2],'hundred')} + ${U(v[1],'ten')} + ${U(v[0],'one')}`:` = ${U(v[1],'ten')} + ${U(v[0],'one')}`);return tot}
function bump(p,d){if(!S||S.lock||K.mode!=='play'||S.li!==1)return;const v=S.q.v;v[p]=Math.max(0,Math.min(9,v[p]+d));K.fx([p*4+(d>0?7:0)],'sine',.06);
  if(showB()===S.q.ans){S.lock=1;S.right++;S.streak++;const p2=10+(S.t-S.t0<10?5:0);S.score+=p2;K.great();K.toast(`+${p2}`,800);hud();setTimeout(()=>{if(S)next()},1000)}}
function quiz(){let q,a,o;const r=Math.random();
  if(r<.2){const n=ri(1000,99999),s=String(n),k=ri(1,s.length-1),d=s[s.length-1-k];if(s.split('').filter(x=>x===d).length>1)return quiz();
    a=US(+d*10**k);q=`What is the value of the ${d} in ${US(n)}?`;o=[a,d,US(+d*10**Math.max(0,k-1)),US(+d*10**(k+1))]}
  else if(r<.35){const n=ri(1001,9899),to=pick([10,100,1000]),rd=Math.round(n/to)*to;a=US(rd);q=`Round ${US(n)} to the nearest ${US(to)}.`;o=[a,US(Math.floor(n/to)*to===rd?rd+to:Math.floor(n/to)*to),US(n),US(rd+to*10)]}
  else if(r<.5){const n=ri(1000000,99999999);a=IN(n);q=`How is ${US(n)} written with Indian commas?`;const s=String(n);o=[a,US(n),s.replace(/(\d)(?=(\d{4})+$)/g,'$1,'),s.slice(0,2)+','+s.slice(2)]}
  else if(r<.62){const h=ri(1,9),t=ri(0,9),u=ri(1,9);a=String(h*100+t*10+u);q=`Which number is ${U(h,'hundred')} + ${U(t,'ten')} + ${U(u,'one')}?`;o=[a,String(h*100+u*10+t),String(u*100+t*10+h),String(h*10+t+u)]}
  else if(r<.72){const l=ri(2,95);a=`${l} lakh`;q=`How do you say ${IN(l*100000)} in the Indian system?`;o=[a,`${l} crore`,`${l} thousand`,`${l*10} lakh`]}
  else{const left=QS.filter(f=>!S.used.includes(f[0])),f=pick(left.length?left:QS);S.used.push(f[0]);q=f[0];a=f[1];o=[f[1],...f[2]]}
  o=shuffle([...new Set(o)]);S.q={ans:a,opts:o};$('ask').innerHTML=q;
  $('opts').innerHTML=o.map((x,i)=>`<button class="ob" data-i="${i}">${esc(x)}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function answer(i){if(!S||S.lock||K.mode!=='play'||S.li!==2)return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=Math.min(3,1+Math.floor(S.streak/4)),p=(10+(S.t-S.t0<8?5:0))*m;S.score+=p;K.great();K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,1800)}
  hud();setTimeout(()=>{if(!S)return;if(S.lives<=0)finish();else next()},ok?1000:2000)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Super counting!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'star':'stars'} lit in Sundari’s sky.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
