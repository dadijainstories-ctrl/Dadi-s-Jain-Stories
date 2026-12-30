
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
const FEW='🤏 A few',LOTS='🙌 Lots';
const COLS=['#e53935','#fdd835','#43a047','#1e88e5','#8e24aa','#fb8c00','#ec407a'];
function jar(n){const W=220,H=260;let s=`<svg viewBox="0 0 ${W} ${H}" aria-label="a jar of sweets"><rect x="70" y="6" width="80" height="22" rx="6" fill="#b0855a"/><path d="M60 30h100q20 0 20 24v170q0 28-28 28H68q-28 0-28-28V54q0-24 20-24z" fill="#eaf6ff" stroke="#9cc3df" stroke-width="5"/>`;
  const r=n>120?5:n>60?6.5:n>25?8.5:12,step=r*2.15,pts=[];for(let y=244-r;y>44+r;y-=step*0.9)for(let x=48+r;x<172-r;x+=step)pts.push([x+(Math.random()-.5)*r*.4,y+(Math.random()-.5)*r*.4]);
  pts.sort((a,b)=>b[1]-a[1]);const use=pts.slice(0,Math.min(n,pts.length));use.forEach(p=>s+=`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${r}" fill="${pick(COLS)}"/><circle cx="${(p[0]-r*.3).toFixed(1)}" cy="${(p[1]-r*.3).toFixed(1)}" r="${(r*.3).toFixed(1)}" fill="#fff" opacity=".6"/>`);
  return {svg:s+'</svg>',count:use.length}}
function fill(a,more){const s=new Set([String(a)]);for(const x of shuffle(more.map(String)))if(s.size<4&&x!==String(a))s.add(x);return shuffle([...s])}
const FERMI=[['If you say the Navkar Mantra 108 times every day, about how many times is that in a year?','About 40,000',['About 400','About 4,000','About 400,000']],
 ['The Ranakpur temple is said to have 1,444 carved pillars. What is that rounded to the nearest hundred?','About 1,400',['About 1,500','About 1,000','About 14,000']],
 ['About how many grains of rice are in a 1 kg bag for the puja?','About 50,000',['About 500','About 5,000','About 5,000,000']],
 ['About how many beads are on 10 malas of 108 beads?','About 1,000',['About 100','About 10,000','About 118']],
['About how many days old is a 10-year-old?','About 3,650',['About 365','About 36,500','About 100']],['About how many hours are there in a year?','About 8,760',['About 365','About 1,000','About 100,000']],
 ['About how many times does your heart beat in an hour, at rest?','About 4,000 to 5,000',['About 60','About 500','About 1,000,000']],['About how many breaths do you take in a day?','About 20,000',['About 200','About 2,000','About 2,000,000']],
 ['About how many minutes are in a week?','About 10,000',['About 1,000','About 100','About 100,000']],['A pilgrim climbs a hill of 3,500 steps, each about 15 cm high. About how high is the climb?','About 500 metres',['About 50 metres','About 5 kilometres','About 5 metres']]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}

const G={key:'estimation-jar-1',name:'Prabhavana estimation jar',
  levels:['A few or lots?','Good guesses and rounding','Big estimates'],
  sub:s=>s.prog>=GOAL?'Your family filled the giant sweet jar':'Every good estimate drops a sweet into the family jar',
  tally:s=>s.prog>=GOAL?`Your family dropped in ${s.prog} sweets`:s.prog?`${s.prog} of ${GOAL} sweets in the jar`:'Who’ll drop in the first sweet?',
  learn:`<p><b>Prabhavana</b> is the sharing of sweets or small gifts at the temple after a special puja or festival. This game starts with a jar of prabhavana sweets.</p>
<ul><li><b>Little one</b> decides whether the jar has a few sweets or lots.</li><li><b>Big kid</b> estimates how many sweets are in the jar without counting every one, and rounds numbers, like children at pathshala, to the nearest ten.</li>
<li><b>Grown-up</b> rounds pilgrim numbers to the nearest hundred or thousand, estimates sums and products, and makes big estimates: Navkar Mantras in a year, grains of rice in a bag, Ranakpur’s pillars.</li></ul>
<p>A good estimating trick: count a small part, like one row or one corner, then multiply. To round, look at the next digit: 5 or more rounds up, 4 or less rounds down.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL);$('art').innerHTML=jar(Math.max(3,Math.round(n/GOAL*80))).svg;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:90,lives:3},{time:110,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[],last:-1};['big','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,bcls){$('opts').innerHTML=o.map((x,i)=>`<button class="ob ${bcls||''}" data-i="${i}">${esc(String(x))}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function fresh(list,key){const left=list.filter(f=>!S.used.includes(key(f))),f=pick(left.length?left:list);S.used.push(key(f));return f}
const N=x=>x.toLocaleString('en-US');
function next(){S.n++;S.lock=0;S.t0=S.t;$('big').innerHTML='';let q,a,o;
  if(S.li===0){let lots=Math.random()<.5;if(S.last===+lots&&Math.random()<.5)lots=!lots;S.last=+lots;const j=jar(lots?ri(25,45):ri(2,4));a=lots?LOTS:FEW;S.q={ans:a,opts:[FEW,LOTS],lots};$('ask').innerHTML='A few sweets, or lots?<small>Sweets to share as prabhavana at the temple</small>';$('big').innerHTML=j.svg;say('Does the jar have a few sweets, or lots?');setOpts([FEW,LOTS],'big');return}
  const r=Math.random();
  if(S.li===1&&r<.55||S.li===2&&r<.3){const choices=S.li===1?[10,20,40,80]:[25,50,100,200];const pickN=pick(choices),j=jar(Math.round(pickN*(0.9+Math.random()*0.2)));a=`About ${pickN}`;q='About how many prabhavana sweets are in the jar?';$('big').innerHTML=j.svg;o=choices.map(c=>`About ${c}`)}
  else if(S.li===1){const n=ri(11,99);const r10=Math.round(n/10)*10;if(n%10===5)return redo();a=String(r10);q=`${n} children came to pathshala this month. Round ${n} to the nearest ten.`;$('big').textContent=n;o=fill(r10,[r10+10,r10-10,n-(n%10),Math.ceil(n/10)*10,n].filter(x=>x>0))}
  else{const k=Math.random();
    if(k<.3){const big=Math.random()<.5,n=big?ri(1001,9999):ri(101,999),unit=big?1000:100;const rr=Math.round(n/unit)*unit;if(Math.floor(n/(unit/10))%10===5)return redo();a=N(rr);q=`${N(n)} pilgrims climbed the hill at Palitana this week. Round ${N(n)} to the nearest ${big?'thousand':'hundred'}.`;$('big').textContent=N(n);o=fill(N(rr),[rr+unit,rr-unit,Math.floor(n/unit)*unit,Math.round(n/(unit/10))*(unit/10)].filter(x=>x>0).map(N))}
    else if(k<.6){const x=pick([19,21,29,31,39,41,49,51,59,61,99,101]),y=pick([9,11,19,21,49,51]);const ex=Math.round(x/10)*10*Math.round(y/10)*10;a=`About ${N(ex)}`;q=`${x} families each bring ${y} lamps for Diwali. Estimate: ${x} × ${y} is about…`;$('big').textContent='≈';o=fill(a,[ex*10,Math.round(ex/10),ex*2,x+y].map(v=>`About ${N(v)}`))}
    else{const f=fresh(Math.random()<.6?FERMI.slice(0,4).concat(FERMI.slice(-1)):FERMI,f=>f[0]);q=f[0];a=f[1];o=shuffle([f[1],...f[2]]);$('big').textContent='🤔'}}
  S.q={ans:a,opts:o};$('ask').innerHTML=esc(q);setOpts(o)}
function redo(){S.n--;return next()}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say(q.lots?'Look how full it is! Try again.':'Only a few in there. Try again!');return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<6?5:0))*m;S.score+=p;K.great();if(S.li===0)say(q.lots?'Yes! Lots and lots!':'Yes! Just a few.');else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,2200)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?(S.li===0?1300:1100):2400)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Great guessing!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'sweet':'sweets'} in the jar.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
