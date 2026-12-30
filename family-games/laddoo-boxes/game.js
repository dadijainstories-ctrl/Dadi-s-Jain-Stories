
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
const lad=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#ffa726" stroke="#e07a10" stroke-width="${r/6}"/><circle cx="${x-r/3}" cy="${y-r/3}" r="${r/4}" fill="#ffd080"/>`;
function box(r,c){const s=26,W=c*s+20,H=r*s+20;let h=`<svg viewBox="0 0 ${W} ${H}" aria-label="${r} rows of ${c} laddoos"><rect x="2" y="2" width="${W-4}" height="${H-4}" rx="10" fill="#c2185b"/><rect x="8" y="8" width="${W-16}" height="${H-16}" rx="6" fill="#fff0c8"/>`;
  for(let i=0;i<r;i++)for(let j=0;j<c;j++)h+=lad(10+s/2+j*s,10+s/2+i*s,10);return h+'</svg>'}
function plate(n){const P=[[50,50],[30,40],[70,40],[30,62],[70,62],[50,28],[50,72],[14,52],[86,52]];let h=`<svg viewBox="0 0 100 100" aria-label="${n} laddoos"><ellipse cx="50" cy="52" rx="46" ry="44" fill="#fff" stroke="#c9c9c9" stroke-width="3"/><ellipse cx="50" cy="52" rx="34" ry="32" fill="none" stroke="#eee" stroke-width="2"/>`;
  for(let i=0;i<n;i++)h+=lad(P[i][0],P[i][1],9);return h+'</svg>'}
const isPrime=n=>{if(n<2)return false;for(let d=2;d*d<=n;d++)if(n%d===0)return false;return true};
const gcd=(a,b)=>b?gcd(b,a%b):a;
const QS=[['24 Tirthankara statues stand in equal rows. How many different rectangles can they make, not counting turning one sideways?','4',['2','6','24']],
 ['A mala has 108 beads. Which of these is 108?','9 × 12',['8 × 12','9 × 11','6 × 17']],
 ['The Navkar Mantra is often said 108 times. How many rounds of 12 is that?','9',['8','10','12']],
 ['Parshvanatha was the 23rd Tirthankara and Mahavira the 24th. Which of these two numbers is prime?','23',['24','Both','Neither']],
 ['There are 8 kinds of karma and 12 vows for a householder. What is the lowest common multiple of 8 and 12?','24',['96','4','20']],
 ['One tradition counts 14 dreams of Queen Trishala and another counts 16. What is the highest common factor of 14 and 16?','2',['4','7','1']],
 ['Which number is both a square number and a cube number?','64',['16','27','36']],
 ['What is the smallest prime number?','2',['1','3','0']]];
const LBL={24:'24, the number of Tirthankaras',48:'48, the minutes in a samayika',108:'108, the beads on a mala',12:'12, the vows of a householder'};

const G={key:'laddoo-boxes-1',name:'Nirvana laddoo boxes',
  levels:['More or fewer','Rows and columns','Factors and primes'],
  sub:s=>s.prog>=GOAL?'Your family filled the biggest sweet box':'Every right answer adds a laddoo to the family box',
  tally:s=>s.prog>=GOAL?`Your family packed ${s.prog} laddoos`:s.prog?`${s.prog} of ${GOAL} laddoos packed`:'Who’s packing the first box?',
  learn:`<p>On the morning of Diwali many Jains, especially Digambara Jains, offer a <b>Nirvana laddoo</b> at the temple to mark the day Mahavira reached nirvana at Pavapuri. This game packs those laddoos.</p>
<ul><li><b>Little one</b> picks the plate with more, or fewer, laddoos.</li><li><b>Big kid</b> counts laddoos packed in rows and columns. 3 rows of 4 is 3 × 4 = 12, and 4 rows of 3 is also 12. This picture, called an array, is how times tables work.</li>
<li><b>Grown-up</b> answers questions on factors, primes and common multiples using Jain numbers: 24 Tirthankaras, 108 mala beads, 48 minutes of samayika, 8 karmas and 12 vows.</li></ul>
<p>A <b>factor</b> divides a number exactly. A <b>prime</b> has exactly two factors, 1 and itself. 24 Tirthankaras can stand as 1 × 24, 2 × 12, 3 × 8 or 4 × 6. A mala’s 108 beads make 9 × 12.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),f=Math.round(n/GOAL*24);const s=30;let h=`<svg viewBox="0 0 300 220"><rect x="20" y="20" width="260" height="180" rx="18" fill="#c2185b"/><rect x="32" y="32" width="236" height="156" rx="10" fill="#fff0c8"/>`;
  for(let i=0;i<24;i++){const x=60+(i%6)*36,y=56+Math.floor(i/6)*36;h+=i<f?lad(x,y,13):`<circle cx="${x}" cy="${y}" r="13" fill="none" stroke="#e8d0a0" stroke-width="2" stroke-dasharray="4 4"/>`}
  $('art').innerHTML=h+'</svg>';fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:90,lives:3},{time:90,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[]};['show','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,lab,cls){$('opts').className=cls||'';$('opts').innerHTML=o.map((x,i)=>`<button class="ob" data-i="${i}">${lab(x)}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function near(a,f){const o=new Set([a]);let k=0;while(o.size<4&&k++<50){const v=f();if(v>0)o.add(v)}return shuffle([...o])}
function next(){S.n++;S.lock=0;S.t0=S.t;$('opts').innerHTML='';
  if(S.li===0){const a=ri(1,7);let b;do b=ri(1,8);while(Math.abs(a-b)<1||(S.n<4&&Math.abs(a-b)<2));const more=Math.random()<.65;const ans=(more?a>b:a<b)?0:1;
    S.q={ans,opts:[0,1],n:[a,b]};$('ask').innerHTML=`Which plate has ${more?'more':'fewer'} laddoos?<small>for Mahavira’s Nirvana day</small>`;say(`Which plate has ${more?'more':'fewer'} laddoos?`);
    $('show').innerHTML=[a,b].map((n,i)=>`<button data-i="${i}" aria-label="Plate ${i+1}">${plate(n)}</button>`).join('');$('show').querySelectorAll('button').forEach(b=>b.onclick=()=>answer(+b.dataset.i,1))}
  else if(S.li===1){const top=S.right<5?5:9,r=ri(2,top),c=ri(2,top);
    if(Math.random()<.7){const a=r*c;S.q={ans:String(a),opts:near(a,()=>pick([a+r,a-r,a+c,a-c,r+c,(r+1)*c,r*(c+1)])).map(String)};
      $('ask').innerHTML=`How many laddoos?<small>${r} rows of ${c}</small>`;$('show').innerHTML=box(r,c);setOpts(S.q.opts,x=>x)}
    else{const key=`${r}×${c}`;const alts=new Set([key]);while(alts.size<4){const r2=ri(2,top),c2=ri(2,top);if(r2*c2!==r*c)alts.add(`${r2}×${c2}`)}const o=shuffle([...alts]);
      S.q={ans:key,opts:o};$('ask').innerHTML=`Which box shows ${r} × ${c}?<small>${r} rows, ${c} in each row</small>`;$('show').innerHTML='';
      setOpts(o,x=>{const [a,b]=x.split('×').map(Number);return box(a,b)},'pics')}}
  else quiz()}
function quiz(){let q,a,o;const r=Math.random();$('show').innerHTML='';
  if(r<.12){const ps=[...Array(60).keys()].filter(isPrime).filter(x=>x>10);const p=pick(ps);a=String(p);const comp=()=>{let v;do v=ri(12,60);while(isPrime(v)||v%2===0&&Math.random()<.5);return v};o=[a,String(comp()),String(comp()),String(comp())];q='Which of these is a prime number?'}
  else if(r<.24){const n=pick([12,18,24,36,48,108]);const fs=[...Array(n+1).keys()].filter(d=>d>0&&n%d===0);a=String(fs.length);q=`How many factors does ${LBL[n]||n} have?`;o=[a,String(fs.length+1),String(fs.length-1),String(fs.length+2)]}
  else if(r<.36){const x=pick([2,3,4,5,6]),y=pick([3,4,6,8,9,10]);if(x===y)return quiz();const l=x*y/gcd(x,y);a=`${l} seconds`;q=`Two temple bells ring, one every ${x} seconds and one every ${y} seconds. They ring together now. When do they next ring together?`;o=[a,`${x*y} seconds`,`${x+y} seconds`,`${Math.max(x,y)*2+1} seconds`]}
  else if(r<.45){const s=ri(4,12);a=String(s);q=`A square box holds ${s*s} laddoos in equal rows and columns. How many are in each row?`;o=[a,String(s+1),String(s*2),String(s-1)]}
  else if(r<.54){const x=pick([12,18,24,30,36]),y=pick([8,16,20,27,42]);const g=gcd(x,y);if(g===1)return quiz();a=String(g);q=`You pack ${x} kaju katli and ${y} laddoos into gift boxes for the community meal, each box the same, with nothing left over. What is the most boxes you can fill?`;o=[a,String(g*2),String(x+y),'1']}
  else if(r<.62){const n=pick([7,8,9,12]),m=ri(6,12);a=String(n*m);q=`${m} families each bring ${n} laddoos to offer on Mahavira’s Nirvana day. How many laddoos altogether?`;o=near(n*m,()=>pick([n*m+n,n*m-n,n*m+m,n+m*10])).map(String)}
  else{const left=QS.filter(f=>!S.used.includes(f[0])),f=pick(left.length?left:QS);S.used.push(f[0]);q=f[0];a=f[1];o=[f[1],...f[2]]}
  o=shuffle([...new Set(o)]);S.q={ans:a,opts:o};$('ask').innerHTML=q;setOpts(o,x=>esc(x))}
function answer(i,plt){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...(plt?$('show'):$('opts')).children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say(`That plate has ${WORDS[q.n[i]-1]}. Try the other one!`);return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<6?5:0))*m;S.score+=p;K.great();
    if(S.li===0)say(`Yes! ${WORDS[q.n[i]-1]} laddoos!`);else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans.replace('×',' × ')}`,1800)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?1100:2000)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Sweet work!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'laddoo':'laddoos'} packed in the family box.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
