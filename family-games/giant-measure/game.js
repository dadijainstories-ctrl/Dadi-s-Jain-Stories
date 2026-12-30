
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

const GOAL=170;
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const NUM=['zero','one','two','three','four','five','six','seven','eight','nine','ten'];
// A simple stone figure standing in meditation, with vines: drawn as plain shapes.
function figure(x,base,h,vine){const s=h/170;return `<g transform="translate(${x} ${base}) scale(${s})"><g fill="#b8b4a8" stroke="#6a665a" stroke-width="2"><circle cx="0" cy="-150" r="16"/><rect x="-9" y="-136" width="18" height="10"/><path d="M-26-126h52l-6 60h-40z"/><path d="M-26-124l-8 64h8l6-54zM26-124l8 64h-8l-6-54z"/><path d="M-20-66h17l-1 66h-14zM3-66h17l-2 66H4z"/></g>${vine?`<path d="M-14 0q-14-20 4-36t-6-34M12 0q14-24-2-40t10-30" stroke="#3c9a4a" stroke-width="4" fill="none"/><g fill="#5cc24a"><ellipse cx="-20" cy="-22" rx="6" ry="3"/><ellipse cx="-6" cy="-50" rx="6" ry="3"/><ellipse cx="20" cy="-30" rx="6" ry="3"/><ellipse cx="8" cy="-58" rx="6" ry="3"/></g>`:''}</g>`}
function hill(){const n=Math.min(K.save.prog,GOAL),grow=n/GOAL;
  $('hill').innerHTML=`<svg viewBox="0 0 400 300"><circle cx="320" cy="70" r="30" fill="#fff2c0"/><path d="M0 230q120-90 200-90t200 90v70H0z" fill="#a8a294"/><path d="M0 250q200-40 400 0v50H0z" fill="#8fc06a"/>
   ${Array.from({length:12},(_,i)=>`<rect x="${70+i*22}" y="${232-((i*7)%5)}" width="14" height="6" fill="#d8d2c4"/>`).join('')}
   ${figure(200,150,110,true)}<g transform="translate(200 150)"><path d="M-14 0v${-Math.round(grow*90)}" stroke="#2f7a3d" stroke-width="5"/><path d="M14 0v${-Math.round(grow*90)}" stroke="#2f7a3d" stroke-width="5"/></g>
   <text x="200" y="285" text-anchor="middle" font-size="15" font-weight="800" fill="#2a2420">Vines grown: ${n} of ${GOAL} cm</text></svg>`;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

const G={key:'giant-measure-1',name:'Measure the giant',
  levels:['Which is taller?','Read how tall the vine grew','Shadows, models and units'],
  sub:s=>s.prog>=GOAL?'The vines reach the giant’s shoulders!':'Every right answer grows the vines by 1 cm',
  tally:s=>s.prog>=GOAL?`Your family grew ${s.prog} cm of vines`:s.prog?`${s.prog} of ${GOAL} cm of vines grown`:'Who’s measuring first?',
  learn:`<p><b>Bahubali</b> was a son of Rishabhdev, the first Tirthankara. After a contest with his brother <b>Bharat</b>, he gave up his kingdom and stood still in meditation for a whole year, so still that vines grew up his arms and legs.</p>
<p>At <b>Shravanabelagola</b> in Karnataka, India, a giant statue of Bahubali, called Gommateshwara, was carved from a single granite rock over a thousand years ago. It is about 17 metres (57 feet) tall, with vines carved around its limbs. Every 12 years, a great ceremony bathes it from head to toe.</p>
<ul><li><b>Little one</b> compares heights: taller and shorter.</li><li><b>Big kid</b> reads a measuring scale, including halves.</li><li><b>Grown-up</b> uses shadows, scale models and unit changes to measure things too tall to reach. A 1 m stick and a tall statue cast shadows in the same ratio.</li></ul>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:hill};
const K=makeKit(G);
let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:60,lives:3},{time:90,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0};$('opts').hidden=i===0;next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
const C=['#e0453a','#4a90d9','#f2c14e','#3fae6a','#b36ad0'];
function tower(x,n,c,id){let h=`<g class="tw" data-t="${id}" role="button" aria-label="Tower of ${n} stones">`;for(let i=0;i<n;i++)h+=`<rect x="${x}" y="${300-(i+1)*30}" width="70" height="28" rx="5" fill="${c}" stroke="#2a2420" stroke-width="2"/>`;return h+`<rect x="${x-10}" y="0" width="90" height="300" fill="transparent"/></g>`}
function next(){S.n++;S.lock=0;S.t0=S.t;
  if(S.li===0){let a=ri(1,8),b=ri(1,8);while(a===b)b=ri(1,8);const tall=Math.random()<.6;S.want=tall?(a>b?0:1):(a<b?0:1);S.hs=[a,b];
    $('ask').innerHTML=`Which tower is ${tall?'taller':'shorter'}?<small>Tap it</small>`;say(`Which tower is ${tall?'taller':'shorter'}?`);
    $('pic').innerHTML=`<svg viewBox="0 0 260 310">${tower(30,a,C[S.n%5],0)}${tower(160,b,C[(S.n+2)%5],1)}<path d="M0 302h260" stroke="#4a5a3a" stroke-width="4"/></svg>`;
    $('pic').querySelectorAll('.tw').forEach(g=>g.addEventListener('click',()=>pickTower(+g.dataset.t)));return}
  let q;if(S.li===1){const half=S.n>5&&Math.random()<.5,v=half?ri(1,9)+.5:ri(1,10);q={q:'How tall did the vine grow?',sm:'Read the pole',ans:v,unit:'m',opts:opts(v,half?.5:1),pic:pole(v)}}
  else q=grownQ();
  S.q=q;$('ask').innerHTML=`${q.q}${q.sm?`<small>${q.sm}</small>`:''}`;$('pic').innerHTML=q.pic||figurePic();
  $('opts').innerHTML=q.opts.map((o,i)=>`<button class="ob" data-i="${i}">${String(o).replace('.5','½')} ${q.unit}</button>`).join('');
  $('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function opts(v,step){const s=new Set([v]);let g=0;while(s.size<4&&g++<60){const w=v+pick([-2,-1,1,2,3])*step;if(w>0)s.add(w)}return shuffle([...s])}
function pole(v){let ticks='';for(let i=0;i<=10;i++){const y=290-i*26;ticks+=`<path d="M120 ${y}h${i%5?14:22}" stroke="#2a2420" stroke-width="2"/><text class="rl" x="150" y="${y+5}">${i}</text>`;if(i<10)ticks+=`<path d="M120 ${y-13}h8" stroke="#2a2420" stroke-width="1.5"/>`}
  const top=290-v*26;return `<svg viewBox="40 0 160 310"><rect x="112" y="24" width="8" height="268" fill="#c9a26a" stroke="#6a4a2a"/>${ticks}<path d="M116 292${Array.from({length:Math.ceil(v*2)},(_,i)=>` q${i%2?10:-10} -6.5 0 -13`).join('').replace(/-13$/,'-13')}" stroke="#2f9a48" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M96 ${top}h40" stroke="#e0453a" stroke-width="3" stroke-dasharray="5 3"/><ellipse cx="110" cy="${top}" rx="9" ry="5" fill="#5cc24a"/><path d="M60 294h120" stroke="#4a5a3a" stroke-width="4"/></svg>`}
function figurePic(){return `<svg viewBox="0 0 200 220">${figure(100,210,190,true)}</svg>`}
function grownQ(){const r=Math.random();
  if(r<.22){const s=ri(2,4),h=ri(8,20);return{q:`A 1 m stick casts a ${s} m shadow. At the same time, a statue’s shadow is ${h*s} m long. How tall is the statue?`,ans:h,unit:'m',opts:opts(h,2),ex:`${h*s} ÷ ${s} = ${h} m`,pic:shadowPic()}}
  if(r<.42){const sc=pick([20,25,50,100]),h=sc===100?ri(10,20):sc===50?ri(6,20):sc===25?4*ri(2,5):5*ri(2,4),cm=h*100/sc;return{q:`A 1:${sc} model of a statue is ${cm} cm tall. How tall is the real statue?`,ans:h,unit:'m',opts:opts(h,sc>=50?1:2),ex:`${cm} × ${sc} = ${cm*sc} cm = ${h} m`}}
  if(r<.58){const m=ri(2,20);return Math.random()<.5?{q:`Something is ${m} m tall. How many centimetres is that?`,ans:m*100,unit:'cm',opts:opts(m*100,10),ex:`${m} × 100 = ${m*100} cm`}:{q:`The statue is about 17 m tall. A child is 1 m tall. About how many children tall is the statue?`,ans:17,unit:'',opts:[17,170,7,27].sort(()=>Math.random()-.5),ex:`17 ÷ 1 = 17`}}
  if(r<.74){const ft=pick([10,20,30,40,50,60]);return{q:`One foot is about 0.3 m. About how many metres is ${ft} feet?`,ans:ft*3/10,unit:'m',opts:opts(ft*3/10,3),ex:`${ft} × 0.3 = ${ft*3/10} m`}}
  if(r<.88){const n=ri(1,4);return{q:`The great bathing ceremony happens every 12 years. It was held in 2018. When is the ${['','next','second','third','fourth'][n]} one after that?`,ans:2018+12*n,unit:'',opts:shuffle([2018+12*n,2018+12*n+1,2018+12*(n+1),2018+10*n]),ex:`2018 + ${12*n} = ${2018+12*n}`}}
  const d=pick([2,3,4,5]),m=pick([1,1.2,1.5,2]),days=m*100/d;return Number.isInteger(days)?{q:`A vine grows ${d} cm a day. How many days to climb ${m} m?`,ans:days,unit:'days',opts:opts(days,5),ex:`${m*100} ÷ ${d} = ${days} days`}:grownQ()}
function shadowPic(){return `<svg viewBox="0 0 240 200"><path d="M0 180h240" stroke="#4a5a3a" stroke-width="4"/><circle cx="20" cy="24" r="14" fill="#ffd86b"/>${figure(150,180,150,false)}<path d="M150 180l80 0" stroke="#2a2420" stroke-opacity=".35" stroke-width="10"/><path d="M40 180v-30" stroke="#6a4a2a" stroke-width="4"/><path d="M40 180h16" stroke="#2a2420" stroke-opacity=".35" stroke-width="6"/></svg>`}
function pickTower(t){if(!S||S.lock||K.mode!=='play')return;const ok=t===S.want;
  if(ok){S.lock=1;S.right++;S.score++;K.great();const n=S.hs[t];say(`Yes! ${n} ${n===1?'stone':'stones'}.`);K.toast('Yes!',800);hud();setTimeout(()=>{if(!S)return;if(S.n>=LV[0].rounds)finish();else next()},1300)}
  else{K.fx([0,-3],'sine',.07);say(`Look again. Count the stones!`)}}
function answer(i){if(!S||S.lock||K.mode!=='play')return;S.lock=1;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li===2?Math.min(3,1+Math.floor(S.streak/4)):1,p=(10+(S.t-S.t0<5?5:0))*m;S.score+=p;K.great();K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(q.ex||`It was ${String(q.ans).replace('.5','½')} ${q.unit}`,2000)}
  hud();setTimeout(()=>{if(!S)return;if(S.lives<=0)finish();else next()},ok?900:2300)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Great measuring!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} right, so the vines grew ${s.right} cm.`});hill()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time&&!S.lock)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{hill();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
