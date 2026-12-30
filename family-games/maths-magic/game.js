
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
const fmt=n=>n.toLocaleString('en-IN');
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}
function near(a,ds){const s=new Set();let g=0;while(s.size<3&&g++<200){const d=a+pick(ds);if(d>0&&d!==a&&Number.isInteger(d))s.add(d)}return shuffle([a,...s])}

const G={key:'maths-magic-1',name:'Jain maths magic',
  levels:['Temple lamp doubles','Double, halve, times 5 and 10','Tricks for grown-ups'],
  sub:s=>s.prog>=GOAL?'Your family is a team of maths magicians':'Every right answer adds a star to the family’s magic hat',
  tally:s=>s.prog>=GOAL?`Your family cast ${s.prog} maths spells`:s.prog?`${s.prog} of ${GOAL} stars in the hat`:'Who’ll cast the first spell?',
  learn:`<ul><li><b>Little one</b> counts the lamps on both sides of the temple. Both sides match, so it’s a double.</li><li><b>Big kid</b> doubles and halves pilgrims, almonds and lamps in their head, and multiplies by 5, 10 and 100. Times 5, like the five great vows, is half of times 10.</li>
<li><b>Grown-up</b> uses tricks: times 9, like the nine lines of the Navkar Mantra, times 99, like the 99 climbs of the Navvanu yatra at Shatrunjaya, times 11, squaring numbers that end in 5, divisibility rules and quick percentages for daan.</li></ul>
<p>Jain thinkers loved numbers. Jain texts on cosmology work with huge numbers, and the mathematician Mahaviracharya, a Jain scholar in 9th century Karnataka, wrote a famous book of arithmetic, the Ganita Sara Sangraha.</p>
<p>Try one trick at the dinner table tonight and see who can explain why it works.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*7);let h='<svg viewBox="0 0 300 200"><path d="M110 170 L150 70 L190 170Z" fill="#311b56" stroke="#ffcf4a" stroke-width="4"/><rect x="95" y="165" width="110" height="14" rx="6" fill="#ffcf4a"/>';
  for(let i=0;i<7;i++){const a=Math.PI*(1.1+i*0.13);h+=`<text x="${150+95*Math.cos(a)}" y="${90+70*Math.sin(a)+40}" font-size="22" text-anchor="middle" opacity="${i<k?1:.2}">⭐</text>`}$('art').innerHTML=h+'</svg>';fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:90,lives:3},{time:120,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,last:''};['big','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,cls,bcls){$('opts').className=cls||'';$('opts').innerHTML=o.map((x,i)=>`<button class="ob ${bcls||''}" data-i="${i}">${esc(String(x))}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function big(t,cls){$('big').className=cls||'';$('big').textContent=t}
function next(){S.n++;S.lock=0;S.t0=S.t;big('');let q,a,o,tip='';
  if(S.li===0){const n=ri(1,5),d='🪔'.repeat(n);$('big').className='wings';$('big').innerHTML=`<span class="w">${d}</span><span class="b">🛕</span><span class="w">${d}</span>`;
    a=2*n;o=shuffle([a,...shuffle([1,2,3,4,5,6,7,8,9,10].filter(x=>x!==a)).slice(0,2)]);S.q={ans:a,opts:o,n};$('ask').textContent='Dadi put the same number of lamps on each side of the temple. How many lamps altogether?';say(`${n} lamps on each side of the temple. How many lamps altogether?`);setOpts(o,'three','em');return}
  let type;do type=pick(S.li===1?['dbl','half','x10','x100','x5','neard']:['x11','sq5','div','x9','pct','x4','x99']);while(type===S.last);S.last=type;
  if(type==='dbl'){const n=ri(11,49);q='Twice as many pilgrims came today. Double it!';big(`2 × ${n}`);a=2*n;o=near(a,[-10,-2,2,10,1,-1]);tip=`Double ${Math.floor(n/10)*10} is ${Math.floor(n/10)*20}, double ${n%10} is ${2*(n%10)}`}
  else if(type==='half'){const n=2*ri(11,49);q='Half the almonds go on the puja plate. Halve it!';big(`½ of ${n}`);a=n/2;o=near(a,[-10,-5,5,10,1,-1]);tip=`Half of ${n} is ${a}`}
  else if(type==='x10'){const n=ri(12,99);q=`10 rows of ${n} lamps. Times 10 moves every digit one place to the left.`;big(`${n} × 10`);a=n*10;o=shuffle([a,n*100,n+10,n*10+10]).filter((v,i,ar)=>ar.indexOf(v)===i);tip=`${n} × 10 = ${a}`}
  else if(type==='x100'){const n=ri(3,45);q=`${n} bags of 100 rice grains for the puja. Times 100 moves every digit two places to the left.`;big(`${n} × 100`);a=n*100;o=shuffle([a,n*10,n*1000,n+100]);tip=`${n} × 100 = ${fmt(a)}`;o=o.map(fmt);a=fmt(a)}
  else if(type==='x5'){const n=2*ri(6,48);q=`${n} children each learn the 5 great vows. Trick: times 5 is half of times 10.`;big(`${n} × 5`);a=n*5;o=near(a,[-10,-5,5,10,50,-50]);tip=`${n} × 10 = ${n*10}, half is ${a}`}
  else if(type==='neard'){const n=ri(6,24);q=`${n} boys and ${n+1} girls at pathshala. Near doubles: double the smaller number, then add 1.`;big(`${n} + ${n+1}`);a=2*n+1;o=near(a,[-2,-1,1,2]);tip=`Double ${n} is ${2*n}, plus 1 is ${a}`}
  else if(type==='x11'){let x,y;do{x=ri(1,9);y=ri(0,9)}while(x+y>9);const n=10*x+y;q=`11 rows of ${n} pilgrims. Trick: put the sum of the two digits in the middle.`;big(`${n} × 11`);a=n*11;o=near(a,[-11,11,-10,10,100,-100]);tip=`${x} (${x}+${y}) ${y} → ${a}`}
  else if(type==='sq5'){const t=ri(1,9),n=10*t+5;q=`A square temple courtyard, ${n} tiles on each side. Trick: tens digit × next number, then write 25.`;big(`${n}²`);a=n*n;o=near(a,[-100,100,-200,200,-50,50]).map(fmt);a=fmt(a);tip=`${t} × ${t+1} = ${t*(t+1)}, then 25 → ${a}`}
  else if(type==='div'){const d=pick([3,9]),ok=Math.random()<.5;let n;do n=ri(1000,9999);while((n%d===0)!==ok);const ds=[...String(n)].reduce((s,c)=>s+ +c,0);q=`Can ${fmt(n)} grains of rice be shared equally onto ${d} puja plates? Add up its digits.`;big(fmt(n));a=ok?'Yes':'No';o=['Yes','No'];tip=`The digits add to ${ds}, which ${ds%d===0?'is':'is not'} divisible by ${d}`}
  else if(type==='x9'){const n=ri(12,89);q=`The Navkar Mantra has 9 lines. ${n} children each say it once. Trick: times 10, then take away the number once.`;big(`${n} × 9`);a=n*9;o=near(a,[-9,9,-10,10,1,-1]);tip=`${n*10} − ${n} = ${a}`}
  else if(type==='pct'){const p=pick([10,5,15,20]),b=pick([200,400,600,800,1200,1500,2400,3000]);q=p===10?'Trick: 10% is dividing by 10.':p===5?'Trick: 5% is half of 10%.':p===15?'Trick: 15% is 10% plus 5%.':'Trick: 20% is double 10%.';big(`${p}% of ₹${fmt(b)}`);q='Dadi gives this share to the temple as daan. '+q;a=b*p/100;o=near(a,[-a/2,a/2,a,-10,10]).map(v=>'₹'+fmt(v));a='₹'+fmt(a);tip=`10% is ₹${fmt(b/10)}`}
  else if(type==='x4'){const n=ri(13,49);q=`The samavasarana has 4 gates, with ${n} people at each. Trick: times 4 is double, then double again.`;big(`${n} × 4`);a=n*4;o=near(a,[-4,4,-2,2,10,-10]);tip=`Double ${n} is ${2*n}, double again is ${a}`}
  else{const n=ri(12,49);q=`In the Navvanu yatra, pilgrims climb Shatrunjaya hill 99 times. ${n} pilgrims finish it: how many climbs? Trick: times 100, then take away the number once.`;big(`${n} × 99`);a=n*99;o=near(a,[-99,99,-100,100,-1,1]).map(fmt);a=fmt(a);tip=`${fmt(n*100)} − ${n} = ${a}`}
  S.q={ans:a,opts:o,tip};$('ask').textContent=q;setOpts(o)}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say('Count both wings again!');return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<8?5:0))*m;S.score+=p;K.great();if(S.li===0)say(`Yes! ${q.n} and ${q.n} make ${q.ans}!`);else K.toast(`+${p}. ${q.tip}`,1500)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`${q.tip}. Answer: ${q.ans}`,3000)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?(S.li===0?1500:1500):3100)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Butterfly counter!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} maths ${s.right===1?'spell':'spells'} cast.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
