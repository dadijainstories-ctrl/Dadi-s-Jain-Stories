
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
const DAYS=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
const MLEN=[31,28,31,30,31,30,31,31,30,31,30,31];
const FEST=[['Which festival marks the night Mahavir reached moksha?','Diwali',['Holi','Mahavir Jayanti','Akshaya Tritiya']],
 ['Which festival celebrates Mahavir’s birthday?','Mahavir Jayanti',['Diwali','Paryushan','Gyan Panchami']],
 ['How many days does Paryushan last in the Shvetambar tradition?','8',['10','5','12']],
 ['How many days does Das Lakshana Parva, the Digambar festival after Paryushan, last?','10',['8','7','15']],
 ['On Samvatsari, the last day of Paryushan, what do Jains ask each other for?','Forgiveness',['Gifts','Sweets','Good luck']],
 ['On Akshaya Tritiya, what did Rishabhdev break his year-long fast with?','Sugarcane juice',['Milk','Rice','Mango']],
 ['Which festival, a few days after Diwali, honours knowledge and holy books?','Gyan Panchami',['Holi','Navratri','Raksha Bandhan']],
 ['In which season does Paryushan usually fall?','The monsoon (August or September)',['Winter (December)','Spring (March)','Summer (May)']],
 ['Mahavir Jayanti usually falls in which months?','March or April',['October or November','June or July','January']]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const ordn=n=>n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th');

const G={key:'festival-calendar-1',name:'Festival calendar',
  levels:['Days of the week','Counting days and months','Dates and Jain festivals'],
  sub:s=>s.prog>=GOAL?'Your family filled the calendar':'Every right answer marks a day on the calendar',
  tally:s=>s.prog>=GOAL?`Your family marked ${s.prog} days`:s.prog?`${s.prog} of ${GOAL} days marked`:'Who’s turning the first page?',
  learn:`<ul><li><b>Little one</b> learns the seven days of the week in order.</li><li><b>Big kid</b> counts days forward and learns the twelve months. A week has 7 days, so 7 days after Monday is Monday again.</li>
<li><b>Grown-up</b> works out dates across months, and answers questions about Jain festivals.</li></ul>
<p>Some Jain festivals:</p><ul><li><b>Mahavir Jayanti</b>, Mahavir’s birthday, in March or April.</li><li><b>Akshaya Tritiya</b>, when Rishabhdev ended a fast of about a year with sugarcane juice.</li>
<li><b>Paryushan</b>, 8 days of fasting, prayer and reflection for Shvetambar Jains in August or September, ending with <b>Samvatsari</b>, the day of asking forgiveness. Digambar Jains then keep the 10-day <b>Das Lakshana Parva</b>.</li>
<li><b>Diwali</b>, the night of Mahavir’s moksha, and <b>Gyan Panchami</b> a few days later, honouring knowledge.</li></ul>
<p>Jain festivals follow the moon-based Indian calendar, so their dates move a little each year.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:cal};
const K=makeKit(G);
function cal(){const n=Math.min(K.save.prog,GOAL),marks=Math.ceil(n/GOAL*35);let h='<svg viewBox="0 0 300 260"><rect x="30" y="30" width="240" height="210" rx="14" fill="#fff" stroke="#2a5a9a" stroke-width="4"/><rect x="30" y="30" width="240" height="44" rx="14" fill="#2a5a9a"/><rect x="30" y="56" width="240" height="18" fill="#2a5a9a"/>';
  h+=`<path d="M80 18v26M220 18v26" stroke="#ff9a3c" stroke-width="8" stroke-linecap="round"/><text x="150" y="60" text-anchor="middle" font-size="18" font-weight="800" fill="#fff">Our year</text>`;
  for(let i=0;i<35;i++){const x=46+(i%7)*31,y=88+Math.floor(i/7)*30,on=i<marks;h+=`<rect x="${x}" y="${y}" width="26" height="24" rx="5" fill="${on?'#ff9a3c':'#f2ece4'}"/>`+(on?`<path d="M${x+7} ${y+12}l5 5 8-10" stroke="#fff" stroke-width="3" fill="none"/>`:'')}
  $('cal').innerHTML=h+'</svg>';fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:75,lives:3},{time:90,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[]};next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function opts4(ans,pool){const o=new Set([ans]);while(o.size<4)o.add(pick(pool));return shuffle([...o])}
function next(){S.n++;S.lock=0;S.t0=S.t;let q,a,o,strip='';
  if(S.li===0){const d=ri(0,6),after=Math.random()<.7;a=after?DAYS[(d+1)%7]:DAYS[(d+6)%7];q=`Which day comes ${after?'after':'before'} ${DAYS[d]}?`;o=opts4(a,DAYS);say(q);
    strip=DAYS.map((x,i)=>`<span class="${i===(after?(d+1)%7:(d+6)%7)?'q':''}">${i===(after?(d+1)%7:(d+6)%7)?'?':x.slice(0,3)}</span>`).join('')}
  else if(S.li===1){const r=Math.random();
    if(r<.4){const d=ri(0,6),k=ri(2,9);a=DAYS[(d+k)%7];q=`What day is it ${k} days after ${DAYS[d]}?`;o=opts4(a,DAYS)}
    else if(r<.65){const m=ri(0,11),after=Math.random()<.6;a=after?MONTHS[(m+1)%12]:MONTHS[(m+11)%12];q=`Which month comes ${after?'after':'before'} ${MONTHS[m]}?`;o=opts4(a,MONTHS)}
    else if(r<.85){const d=ri(0,6);a=DAYS[(d+7)%7];q=`Paryushan lasts 8 days. If it starts on a ${DAYS[d]}, which day is its last day?`;o=opts4(a,DAYS)}
    else{const QS=[['How many days are in a week?','7',['5','10','12']],['How many months are in a year?','12',['10','7','52']],['How many days are in a year that is not a leap year?','365',['366','360','300']],['Which month is the shortest?','February',['April','June','November']],['How many days are in a fortnight?','14',['7','10','15']]];
      const x=pick(QS);q=x[0];a=x[1];o=shuffle([x[1],...x[2]])}}
  else{const r=Math.random();
    if(r<.45){const m=ri(0,11),len=MLEN[m],d=ri(Math.max(1,len-12),len),k=ri(5,20);let dd=d+k,mm=m;if(dd>len){dd-=len;mm=(m+1)%12}a=`${dd} ${MONTHS[mm]}`;q=`What date is ${k} days after ${d} ${MONTHS[m]}?`;
      o=new Set([a,`${dd+1} ${MONTHS[mm]}`,`${Math.max(1,dd-1)} ${MONTHS[mm]}`,`${d+k} ${MONTHS[m]}`]);o=shuffle([...o]);while(o.length<4)o.push(`${dd+2} ${MONTHS[mm]}`)}
    else if(r<.6){const y=pick([2024,2025,2026,2027,2028,2100,2000,1900]),leap=(y%4===0&&y%100!==0)||y%400===0;a=leap?'Yes':'No';q=`Is ${y} a leap year?`;o=['Yes','No']}
    else{const left=FEST.filter(f=>!S.used.includes(f[0])),f=pick(left.length?left:FEST);S.used.push(f[0]);q=f[0];a=f[1];o=shuffle([f[1],...f[2]])}}
  S.q={ans:a,opts:o};$('ask').innerHTML=q;$('week').innerHTML=strip;
  $('opts').innerHTML=o.map((x,i)=>`<button class="ob" data-i="${i}">${esc(x)}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say(`Not ${q.opts[i]}. Try again!`);return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li===2?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<5?5:0))*m;S.score+=p;K.great();if(S.li===0)say(`Yes, ${q.ans}!`);else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,1800)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?1000:2000)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'You know your days!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'day':'days'} marked on the calendar.`});cal()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time&&!S.lock)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{cal();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
