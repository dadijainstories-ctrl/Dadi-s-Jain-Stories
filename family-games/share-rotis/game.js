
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

const GOAL=150;
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const gcd=(a,b)=>b?gcd(b,a%b):a;
const NUM=['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve'];
const ORD={2:'half',3:'third',4:'quarter',5:'fifth',6:'sixth',8:'eighth',10:'tenth',12:'twelfth'};
const fr=(n,d)=>`<span class="fr"><i>${n}</i><i>${d}</i></span>`;
const frWords=(n,d)=>`${NUM[n]} ${ORD[d]}${n>1?(d===2?'ves':'s'):''}`.replace('halfs','halves');
const sweet=`<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="16" fill="#ff9a2c" stroke="#a8520a" stroke-width="2"/><g fill="#ffd34d"><circle cx="14" cy="15" r="2"/><circle cx="24" cy="13" r="2"/><circle cx="26" cy="23" r="2"/><circle cx="16" cy="25" r="2"/><circle cx="20" cy="19" r="2"/></g></svg>`;
function roti(n,k,size=200){const r=size/2-8,c=size/2;let h=`<svg viewBox="0 0 ${size} ${size}" aria-hidden="true"><circle cx="${c}" cy="${c}" r="${r+4}" fill="#c98a4a"/><circle cx="${c}" cy="${c}" r="${r}" fill="#f0c890"/>`;
  for(let i=0;i<n;i++){if(i<k){const a1=-Math.PI/2+i*T/n,a2=a1+T/n;h+=`<path d="M${c} ${c}L${(c+Math.cos(a1)*r).toFixed(1)} ${(c+Math.sin(a1)*r).toFixed(1)}A${r} ${r} 0 ${n<2?1:0} 1 ${(c+Math.cos(a2)*r).toFixed(1)} ${(c+Math.sin(a2)*r).toFixed(1)}Z" fill="#e0453a" opacity=".85"/>`}}
  for(let i=0;i<8;i++)h+=`<circle cx="${(c+Math.cos(i*2.4)*r*.6).toFixed(1)}" cy="${(c+Math.sin(i*2.4)*r*.55).toFixed(1)}" r="${size*.02}" fill="#a8622a" opacity=".6"/>`;
  for(let i=0;i<n;i++){const a=-Math.PI/2+i*T/n;h+=`<path d="M${c} ${c}L${(c+Math.cos(a)*r).toFixed(1)} ${(c+Math.sin(a)*r).toFixed(1)}" stroke="#7a3a10" stroke-width="${size*.015}"/>`}
  return h+'</svg>'}

const G={key:'fair-shares-1',name:'Fair shares',
  levels:['Share the sweets fairly','What fraction is coloured?','Fractions of amounts and more'],
  sub:s=>s.prog>=GOAL?'Your family’s sweet tin is full!':'Every fair share adds a sweet to the family tin',
  tally:s=>s.prog>=GOAL?`Your family shared ${s.prog} times`:s.prog?`${s.prog} of ${GOAL} sweets in the tin`:'Who’s sharing first?',
  learn:`<p>Sharing fairly means everyone gets the same amount. That is what a <b>fraction</b> is: a whole split into equal parts.</p>
<p>Jain teaching values sharing and giving freely. Giving to others, called <b>dana</b>, is one of the four parts of Jain practice, with good conduct, self-discipline and inner reflection. After festivals like Paryushan, Jain communities often share a meal together, called <b>swamivatsalya</b>, where everyone is served the same.</p>
<ul><li><b>Little one</b> shares sweets so every plate has the same number: early division.</li>
<li><b>Big kid</b> names fractions: a flatbread cut into 4 equal parts with 3 coloured shows three quarters, written 3/4.</li>
<li><b>Grown-up</b> finds fractions of amounts (3/4 of 24 is 18), compares fractions and adds them. Tip: to add 1/2 and 1/3, turn both into sixths: 3/6 + 2/6 = 5/6.</li></ul>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:tin};
const K=makeKit(G);
function tin(){const n=Math.min(K.save.prog,GOAL),show=Math.min(40,Math.ceil(n/GOAL*40));let h=`<svg viewBox="0 0 300 260"><ellipse cx="150" cy="226" rx="120" ry="20" fill="#0002"/><path d="M40 90h220v120q0 24-110 24T40 210z" fill="#b8322a" stroke="#7a1d14" stroke-width="3"/><ellipse cx="150" cy="90" rx="110" ry="26" fill="#d84a3a" stroke="#7a1d14" stroke-width="3"/><ellipse cx="150" cy="90" rx="96" ry="20" fill="#5a1a10"/>`;
  for(let i=0;i<show;i++){const x=66+(i%10)*17,y=96-Math.floor(i/10)*12+(i%2)*3;h+=`<g transform="translate(${x-9} ${y-9}) scale(.45)">${sweet.replace('<svg viewBox="0 0 40 40" aria-hidden="true">','').replace('</svg>','')}</g>`}
  h+=`<path d="M80 150q70 30 140 0" stroke="#ffd34d" stroke-width="5" fill="none"/><circle cx="150" cy="166" r="12" fill="#ffd34d"/><text x="150" y="250" text-anchor="middle" font-size="15" font-weight="800" fill="#3a1a06">${n} of ${GOAL} sweets</text></svg>`;
  $('tin').innerHTML=h;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:6},{time:60,lives:3},{time:90,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0};next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function next(){S.n++;S.lock=0;S.t0=S.t;if(S.li===0)return share();const q=S.q=S.li===1?qBig():qGrown();
  $('ask').innerHTML=q.q;$('pic').innerHTML=q.pic||'';$('opts').innerHTML=q.opts.map((o,i)=>`<button class="ob" data-i="${i}" aria-label="${q.lab?q.lab(o):o}">${q.show(o)}</button>`).join('');
  $('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
/* little one */
function share(){const p=S.n<3?2:pick([2,3]),k=ri(1,S.n<3?2:3),total=p*k;S.sh={p,k,total,left:total,on:Array(p).fill(0)};
  $('ask').innerHTML=`Share ${total} sweets between ${p} plates for the community meal<small>Tap a plate to give it a sweet</small>`;say(`Share ${NUM[total]} sweets for the community meal, so every plate has the same!`);$('opts').innerHTML='';drawShare()}
function drawShare(){const s=S.sh;$('pic').innerHTML=`<div style="width:100%;display:grid;gap:12px;justify-items:center"><div>${Array(s.left).fill(sweet.replace('<svg','<svg style="width:34px;height:34px"')).join('')}</div><div id="plates">${s.on.map((n,i)=>`<button class="pl" data-i="${i}" aria-label="Plate ${i+1} with ${n} sweets">${Array(n).fill(sweet).join('')}</button>`).join('')}</div><button id="reset">Start again</button></div>`;
  $('pic').querySelectorAll('.pl').forEach(b=>b.onclick=()=>give(+b.dataset.i,b));$('reset').onclick=()=>{if(S&&!S.lock){S.sh.left=S.sh.total;S.sh.on=S.sh.on.map(()=>0);drawShare()}}}
function give(i,b){if(!S||S.lock||K.mode!=='play'||!S.sh.left)return;const s=S.sh;s.on[i]++;s.left--;K.fx([s.on[i]*2],'sine',.08);drawShare();
  if(!s.left){if(s.on.every(n=>n===s.k)){S.lock=1;S.right++;S.score++;K.great();say(`Fair! ${NUM[s.k]} each.`);K.toast(`${s.k} each!`,1000);hud();setTimeout(()=>{if(!S)return;if(S.n>=LV[0].rounds)finish();else next()},1500)}
    else{S.lock=1;say('Oh! Some plates have more. Let’s try again.');K.toast('Not fair yet!',1100);setTimeout(()=>{if(!S)return;S.lock=0;s.left=s.total;s.on=s.on.map(()=>0);drawShare()},1500)}}}
/* big kid */
function qBig(){if(Math.random()<.6){const d=pick([2,3,4,4,6,8]),n=ri(1,d-1),g=gcd(n,d),opts=new Set([`${n}/${d}`]);while(opts.size<4){const dd=pick([2,3,4,6,8]),nn=ri(1,dd-1);if(nn/dd!==n/d)opts.add(`${nn}/${dd}`)}
    const ans=`${n}/${d}`;return{q:'What fraction of the roti is red?',pic:roti(d,n),ans,opts:shuffle([...opts]),show:o=>fr(...o.split('/')),lab:o=>frWords(...o.split('/').map(Number)),ex:`${n} of ${d} equal parts: ${n}/${d}${g>1?` (the same as ${n/g}/${d/g})`:''}`}}
  const d=pick([2,3,4]),n=d===2?1:ri(1,d-1),ans=`${d}:${n}`,cand=new Set([ans]);while(cand.size<4){const dd=pick([2,3,4,6,8]),nn=ri(1,dd-1);if(nn/dd!==n/d)cand.add(`${dd}:${nn}`)}
  return{q:`Which roti shows ${frWords(n,d)}?`,ans,opts:shuffle([...cand]),show:o=>{const[a,b]=o.split(':').map(Number);return roti(a,b,100)},lab:o=>{const[a,b]=o.split(':').map(Number);return frWords(b,a)},ex:`${frWords(n,d)} means ${n} of ${d} equal parts`}}
/* grown-up */
function qGrown(){const r=Math.random();
  if(r<.45){const J=[[24,'the 24 Tirthankaras',[2,3,4,6,8,12]],[108,'the 108 beads of a mala',[2,3,4,6,9,12]],[12,'the 12 vows of a lay Jain',[2,3,4,6]],[48,'the 48 minutes of samayik',[2,3,4,6,8,12]],[8,'the 8 puja offerings',[2,4,8]]],[m,w,ds]=pick(J),d=pick(ds),n=ri(1,d-1),a=m*n/d;return{q:`What is ${fr(n,d)} of ${w}?`,ans:a,opts:nums(a,Math.max(2,Math.round(m/d))),show:o=>o,ex:`${m} ÷ ${d} × ${n} = ${a}`}}
  if(r<.55){const d=pick([2,3,4,5,6,8]),n=ri(1,d-1),m=d*ri(2,8),a=m*n/d;return{q:`What is ${fr(n,d)} of ${m} sweets for the community meal?`,ans:a,opts:nums(a,d),show:o=>o,ex:`${m} ÷ ${d} × ${n} = ${a}`}}
  if(r<.6){let a,b;do{a=[ri(1,5),pick([3,4,5,6,8])];b=[ri(1,5),pick([3,4,5,6,8])]}while(a[0]>=a[1]||b[0]>=b[1]||a[0]*b[1]===b[0]*a[1]);const ans=a[0]/a[1]>b[0]/b[1]?`${a[0]}/${a[1]}`:`${b[0]}/${b[1]}`;
    return{q:'Which fraction is bigger?',ans,opts:[`${a[0]}/${a[1]}`,`${b[0]}/${b[1]}`],show:o=>fr(...o.split('/')),ex:`${a[0]}/${a[1]} ≈ ${(a[0]/a[1]).toFixed(2)}, ${b[0]}/${b[1]} ≈ ${(b[0]/b[1]).toFixed(2)}`}}
  if(r<.8){const pairs=[[1,2,1,3],[1,2,1,4],[1,3,1,6],[1,4,1,4],[1,3,1,3],[1,2,1,6],[2,3,1,6],[1,4,1,2],[3,8,1,4],[1,5,2,5]],[a,b,c,d]=pick(pairs),N=a*d+c*b,D=b*d,g=gcd(N,D),ans=`${N/g}/${D/g}`;
    const o=new Set([ans,`${a+c}/${b+d}`]);while(o.size<4){const dd=pick([4,5,6,8,12]),nn=ri(1,dd-1),gg=gcd(nn,dd);o.add(`${nn/gg}/${dd/gg}`)}
    return{q:`${fr(a,b)} + ${fr(c,d)} = ?`,ans,opts:shuffle([...o]),show:o=>o.split('/')[1]==='1'?o.split('/')[0]:fr(...o.split('/')),ex:`${a*d}/${D} + ${c*b}/${D} = ${N}/${D}${g>1?` = ${N/g}/${D/g}`:''}`}}
  const base=pick([[1,2],[2,3],[3,4],[1,3],[2,5],[3,5]]),m=ri(2,4),n=base[0]*m,d=base[1]*m,ans=`${base[0]}/${base[1]}`,o=new Set([ans]);while(o.size<4){const dd=pick([2,3,4,5,6]),nn=ri(1,dd-1);if(nn/dd!==base[0]/base[1])o.add(`${nn}/${dd}`)}
  return{q:`Simplify ${fr(n,d)}`,ans,opts:shuffle([...o]),show:o=>fr(...o.split('/')),ex:`Divide top and bottom by ${m}: ${ans}`}}
function nums(a,s){const o=new Set([a]);let g=0;while(o.size<4&&g++<50){const v=a+pick([-1,1,2,-2,s,-s,s*2]);if(v>0)o.add(v)}return shuffle([...o])}
function answer(i){if(!S||S.lock||K.mode!=='play')return;S.lock=1;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li===2?Math.min(3,1+Math.floor(S.streak/4)):1,p=(10+(S.t-S.t0<5?5:0))*m;S.score+=p;K.great();K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(q.ex,2200)}
  hud();setTimeout(()=>{if(!S)return;if(S.lives<=0)finish();else next()},ok?900:2400)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'So fair and kind!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} fair ${s.right===1?'share':'shares'}, ${s.right} sweets for the tin.`});tin()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time&&!S.lock)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{tin();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
