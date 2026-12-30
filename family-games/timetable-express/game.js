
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
const DAY='☀️ Day',NIGHT='🌙 Night';
const TD=[['🌞','The sun is shining',1],['⭐','The stars are twinkling',0],['🛕','Going to the temple for morning puja',1],['🍛','Eating dinner before the sun sets',1],['😴','Sleeping in bed',0],['🌕','The moon is up in the sky',0],
 ['🙏','Monks walking to collect their food',1],['🦇','Bats are flying',0],['🏫','Going to school',1],['✨','Fireflies are glowing',0],['🦋','Butterflies are flying',1],['🌙','Saying the Navkar Mantra before sleep',0]];
const LONG=[['Paryushan, eight days of prayer','One samayika, 48 minutes'],['Chaturmas, four rainy months','Paryushan, eight days'],['A samayika, 48 minutes','Saying the Navkar Mantra once'],['A pilgrimage up Shatrunjaya hill','Ringing the temple bell'],
 ['A whole year','A whole month'],['Mahavira’s twelve and a half years of meditation','One day of fasting'],['A school day','A sneeze'],['Growing a mango tree','Eating a mango']];
const UNIT=[['one samayika','Minutes'],['Paryushan','Days'],['chaturmas, the rainy season stay of monks','Months'],['saying the Navkar Mantra once','Seconds'],['a pilgrimage walk up Shatrunjaya hill','Hours'],['how old Dadi is','Years'],['a cricket match','Hours'],['brushing your teeth','Minutes']];
const CONV=[['How many seconds are in one minute?','60',['100','10','24']],['How many minutes are in one hour?','60',['100','12','30']],['How many hours are in one day?','24',['12','60','7']],['How many days are in one week?','7',['5','10','12']],['How many months are in one year?','12',['10','52','30']],['About how many weeks are in one year?','52',['12','100','365']]];
function hm(t){t=((t%1440)+1440)%1440;return `${Math.floor(t/60)}:${String(t%60).padStart(2,'0')}`}
function t12(t){t=((t%1440)+1440)%1440;const h=Math.floor(t/60),m=t%60;return `${(h+11)%12+1}:${String(m).padStart(2,'0')} ${h<12?'am':'pm'}`}
function t24(t){t=((t%1440)+1440)%1440;return `${String(Math.floor(t/60)).padStart(2,'0')}:${String(t%60).padStart(2,'0')}`}
function dur(m){const h=Math.floor(m/60),r=m%60;return [h?`${h} ${h===1?'hour':'hours'}`:'',r?`${r} minutes`:''].filter(Boolean).join(' ')}
const ZONES=[['Manila',480],['India',330],['Dubai',240],['Tokyo',540],['London (in winter)',0]];
const QS=[['Chauvihar means having no food or water at all after sunset. If sunset is at 6:12 pm, by when must dinner be finished?','By 6:12 pm',['By 7:00 pm','By 9:00 pm','Before 6:12 am']],
 ['Porsi is a vow to wait about one quarter of the day, roughly 3 hours, after sunrise before eating. If sunrise is at 6:30 am, about when can you eat?','About 9:30 am',['About 7:18 am','About 12:30 pm','About 6:30 pm']],
 ['A samayika lasts 48 minutes. If you start at 7:25 pm, when does it end?','8:13 pm',['8:25 pm','7:73 pm','8:03 pm']],
 ['Why do Jain monks and nuns not travel after sunset?','In the dark they could harm tiny creatures they cannot see',['Trains do not run at night','Temples close at night','They must sleep at 6 pm']],
 ['Why is the Philippines ahead of India on the clock?','It is further east, so the sun rises there first',['It has longer days','Its clocks run faster','It is closer to the moon']],
 ['Indian Standard Time is how far ahead of UTC, the world’s reference time?','5 hours 30 minutes',['5 hours','6 hours','4 hours 30 minutes']]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}

const G={key:'timetable-express-1',name:'A Jain day: time and timetables',
  levels:['Day or night?','How long does it take?','Jain timings and journeys'],
  sub:s=>s.prog>=GOAL?'Your family’s train reached the last station':'Every right answer moves the family train one station on',
  tally:s=>s.prog>=GOAL?`Your family’s train travelled ${s.prog} stations`:s.prog?`${s.prog} of ${GOAL} stations`:'Who’ll start the train?',
  learn:`<ul><li><b>Little one</b> sorts things that happen in the day from things that happen at night, like morning puja, dinner before sunset and the Navkar Mantra before sleep.</li><li><b>Big kid</b> decides which takes longer, like Paryushan or one samayika, picks the right unit of time, and reads yatra bus timetables to work out how long a ride or a wait is.</li>
<li><b>Grown-up</b> works out Jain timings, navkarsi, porsi, chauvihar and samayika, plus overnight pilgrim trains, time zones and speed, distance and time.</li></ul>
<p>Many Jain practices follow the sun: navkarsi waits 48 minutes after sunrise before eating, porsi waits about a quarter of the day, and chauvihar means no food or water after sunset. A samayika lasts 48 minutes.</p>
<p>Speed is distance divided by time: a train that goes 150 km in 2 hours travels at 75 km per hour.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*6);let h='<svg viewBox="0 0 300 200"><rect x="0" y="150" width="300" height="6" fill="#6b5a4a"/>';
  for(let i=0;i<30;i++)h+=`<rect x="${i*10+2}" y="156" width="6" height="6" fill="#8a7a6a"/>`;
  h+='<rect x="210" y="92" width="70" height="52" rx="10" fill="#d2452c"/><rect x="250" y="70" width="22" height="26" fill="#14203a"/><rect x="222" y="102" width="20" height="16" rx="3" fill="#bfe0ff"/>';
  for(let i=0;i<6;i++){const x=176-i*34;h+=`<rect x="${x}" y="104" width="30" height="40" rx="5" fill="${i<k?'#ffcf5a':'#c8d2e8'}"/><rect x="${x+6}" y="112" width="18" height="12" rx="2" fill="#fff"/>`}
  for(let i=0;i<9;i++)h+=`<circle cx="${30+i*30}" cy="148" r="6" fill="#14203a"/>`;
  h+='</svg>';$('art').innerHTML=h;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:100,lives:3},{time:110,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[]};['big','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,bcls){$('opts').innerHTML=o.map((x,i)=>`<button class="ob ${bcls||''}" data-i="${i}">${esc(String(x))}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function fill(a,more){const s=new Set([a]);for(const x of shuffle(more))if(s.size<4&&x!==a)s.add(x);return shuffle([...s])}
function fresh(list,key){const left=list.filter(f=>!S.used.includes(key(f))),f=pick(left.length?left:list);S.used.push(key(f));return f}
function board(lines){$('big').innerHTML=`<div class="board">${lines.map(esc).join('<br>')}</div>`}
function next(){S.n++;S.lock=0;S.t0=S.t;$('big').innerHTML='';let q,a,o;
  if(S.li===0){const f=fresh(TD,f=>f[1]);a=f[2]?DAY:NIGHT;S.q={ans:a,opts:[DAY,NIGHT],f};$('ask').innerHTML=esc(f[1]);$('big').textContent=f[0];say(f[1]+'. Is it day or night?');setOpts([DAY,NIGHT],'big');return}
  const r=Math.random();
  if(S.li===1){
    if(r<.25){const f=fresh(LONG,f=>f[0]);a=f[0];q='Which takes longer?';o=shuffle([f[0],f[1]])}
    else if(r<.45){const f=fresh(UNIT,f=>f[0]);a=f[1];q=`Which unit would you use to time ${f[0]}?`;o=['Seconds','Minutes','Hours','Weeks','Months','Years'].filter(x=>x!==a);o=shuffle([a,...shuffle(o).slice(0,3)])}
    else if(r<.6){const f=fresh(CONV,f=>f[0]);q=f[0];a=f[1];o=shuffle([f[1],...f[2]])}
    else if(r<.8){const dep=ri(7*12,17*12)*5,len=pick([15,20,25,30,35,40,45,50,55,60,75,90]);a=dur(len);q='How long is the yatra bus ride to the temple?';board([`🚌 Leaves: ${hm(dep)}`,`🏁 Arrives: ${hm(dep+len)}`]);o=fill(a,[dur(len+10),dur(Math.max(5,len-10)),dur(len+60),dur(len+5)])}
    else{const now=ri(8*12,18*12)*5,wait=pick([5,10,15,20,25,30,35,40]);a=`${wait} minutes`;q='How long do you wait for the bus to the temple?';board([`🕒 Time now: ${hm(now)}`,`🚌 Next bus: ${hm(now+wait)}`]);o=fill(a,[`${wait+10} minutes`,`${Math.max(5,wait-5)} minutes`,`${wait+5} minutes`,`${wait+20} minutes`])}}
  else{
    if(r<.18){const t=ri(13*12,23*12)*5;a=t24(t);q=`What is ${t12(t)} in 24-hour time?`;o=fill(a,[t24(t-120),t24(t-720),t24(t+120),t24(t-60)])}
    else if(r<.4){const [A,B]=shuffle(ZONES).slice(0,2),t=ri(16,40)*30,d=B[1]-A[1];a=t12(t+d);q=`When it is ${t12(t)} in ${A[0]}, what time is it in ${B[0]}?`;o=fill(a,[t12(t-d),t12(t+d+60),t12(t+d-60),t12(t+d+30)])}
    else if(r<.58){const dep=ri(19*12,23*12+11)*5,len=ri(6*12,11*12)*5;a=t24(dep+len);q=`An overnight train leaves Mumbai for Palitana at ${t24(dep)} and the journey takes ${dur(len)}. When does it arrive?`;o=fill(a,[t24(dep+len+60),t24(dep+len-60),t24(dep+len+30),t24(dep+len-90)])}
    else if(r<.7){const sp=pick([40,50,60,80,90,100,120]),h=pick([1.5,2,2.5,3,4]);if(Math.random()<.5){a=`${sp*h} km`;q=`A pilgrims’ train travels at ${sp} km per hour for ${dur(h*60)}. How far does it go?`;o=fill(a,[`${sp*h+sp} km`,`${sp*h-sp/2} km`,`${sp*h+sp/2} km`,`${sp*2*h} km`])}
      else{a=dur(h*60);q=`A yatra bus has ${sp*h} km to go to Sammed Shikharji at ${sp} km per hour. How long will it take?`;o=fill(a,[dur(h*60+30),dur(h*60-30),dur(h*60+60),dur(h*120)])}}
    else if(r<.8){const sr=ri(5*60+40,6*60+40);a=t12(sr+48);q=`Navkarsi means waiting 48 minutes after sunrise before eating or drinking. If sunrise is at ${t12(sr)}, when can breakfast start?`;o=fill(a,[t12(sr+60),t12(sr+40),t12(sr+30),t12(sr+84)])}
    else{const f=fresh(QS,f=>f[0]);q=f[0];a=f[1];o=shuffle([f[1],...f[2]])}}
  S.q={ans:a,opts:o};$('ask').innerHTML=esc(q);setOpts(o)}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say('Hmm, think again!');return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<8?5:0))*m;S.score+=p;K.great();if(S.li===0)say(q.f[2]?'Yes, that happens in the day!':'Yes, that happens at night!');else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,2400)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?(S.li===0?1500:1100):2500)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'All aboard!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'station':'stations'} reached.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
