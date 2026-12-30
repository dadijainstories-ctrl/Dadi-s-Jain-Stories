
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
const WX=[['🌧️','rainy','☂️','umbrella'],['☀️','sunny','🕶️','sunglasses'],['❄️','cold','🧣','scarf'],['🌬️','windy','🪁','kite'],['🌙','night time','🔦','torch']];
const MATTER=[['🧊','Ice','Solid'],['🪨','A stone','Solid'],['🥄','A spoon','Solid'],['🥛','Milk','Liquid'],['🧃','Juice','Liquid'],['🌊','Sea water','Liquid'],['♨️','Steam','Gas'],['🎈','The air in a balloon','Gas'],['💨','Air','Gas']];
const KQ=[['What happens when ice warms up?','It melts into water',['It turns into stone','It gets colder','It disappears for ever']],
 ['What happens when water is boiled?','It turns into steam',['It turns into ice','It turns into milk','Nothing changes']],
 ['What are clouds made of?','Tiny drops of water',['Cotton','Smoke','Sugar']],['When the sun warms puddles and the puddles dry up, where does the water go?','Into the air as water vapour',['Into the ground only','It vanishes for ever','Into the sun']],
 ['Which comes first in the water cycle?','Water warms and rises into the air',['Rain falls from clouds','Rivers run to the sea','Clouds form']],['What do we call water falling from clouds?','Rain',['Steam','Fog','Dew']],
 ['What does a rainbow need?','Sunshine and raindrops together',['Only darkness','Only wind','Only snow']],['Which season brings heavy rain to India?','The monsoon',['Winter','Spring','Autumn']]];
const GQ=[['At what temperature does water freeze?','0°C',['10°C','32°C','100°C']],['At what temperature does water boil at sea level?','100°C',['50°C','212°C','80°C']],
 ['Why do we see lightning before we hear thunder?','Light travels faster than sound',['Thunder starts later','Our eyes are closer to the sky','Sound travels faster than light']],
 ['What is Chaturmas?','Four rainy months when Jain monks and nuns stay in one place',['A summer holiday','A harvest festival','A winter fast']],
 ['Why do Jain monks and nuns stop travelling during Chaturmas?','To avoid harming the many tiny creatures that appear in the rain',['Because roads are closed','To rest after a long year','To grow crops']],
 ['Which Jain festival falls during Chaturmas?','Paryushan',['Mahavir Jayanti','Akshaya Tritiya','Holi']],
 ['Roughly when does the south-west monsoon bring rain to most of India?','June to September',['December to February','March to May','October to November']],
 ['About how many typhoons enter the Philippine area each year?','About 20',['About 2','About 60','About 200']],
 ['What is the name of the Philippines’ weather agency?','PAGASA',['NASA','IMD','UNESCO']]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));

const G={key:'rain-or-shine-1',name:'Rain or shine',
  levels:['What do we take?','Ice, water and steam','Weather maths and monsoon'],
  sub:s=>s.prog>=GOAL?'Your family made a rainbow!':'Every right answer adds a colour to the family rainbow',
  tally:s=>s.prog>=GOAL?`Your family has ${s.prog} rainbow points`:s.prog?`${s.prog} of ${GOAL} rainbow points`:'Who’s checking the weather first?',
  learn:`<ul><li><b>Little one</b> picks what to take for rainy, sunny, cold or windy weather.</li><li><b>Big kid</b> learns how ice melts into water and water boils into steam, sorts things into solids, liquids and gases, and follows the water cycle.</li>
<li><b>Grown-up</b> answers questions on Celsius and Fahrenheit, rainfall maths, thunder and lightning, the monsoon and typhoons.</li></ul>
<p>To change Celsius to Fahrenheit, multiply by 9, divide by 5 and add 32. Count the seconds between lightning and thunder and divide by 3 to find roughly how many kilometres away the storm is.</p>
<p><b>Chaturmas</b> is the four rainy months when Jain monks and nuns stay in one place instead of walking from town to town, so they don’t harm the many small creatures that come out in the wet season. Paryushan falls in this time.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),b=Math.round(n/GOAL*7),C=['#e74c3c','#ff8c1a','#ffd03a','#4caf50','#2e86de','#3f51b5','#8e44ad'];
  let h='<svg viewBox="0 0 300 220">';for(let i=0;i<7;i++){const r=120-i*10;h+=`<path d="M${150-r} 190A${r} ${r} 0 0 1 ${150+r} 190" fill="none" stroke="${i<b?C[i]:'#d8e6f4'}" stroke-width="10"/>`}
  h+=`<g fill="#fff"><circle cx="40" cy="190" r="22"/><circle cx="64" cy="184" r="26"/><circle cx="236" cy="184" r="26"/><circle cx="260" cy="190" r="22"/></g><circle cx="250" cy="40" r="22" fill="#ffd03a"/></svg>`;$('art').innerHTML=h;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:90,lives:3},{time:90,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[],last:''};['scene','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,lab,cls){$('opts').className=cls||'';$('opts').innerHTML=o.map((x,i)=>`<button class="ob" data-i="${i}">${lab(x)}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
const fresh=(L)=>{const left=L.filter(f=>!S.used.includes(f[0])),f=pick(left.length?left:L);S.used.push(f[0]);return f};
function next(){S.n++;S.lock=0;S.t0=S.t;let q,a,o;$('scene').innerHTML='';
  if(S.li===0){let w;do w=pick(WX);while(w[1]===S.last);S.last=w[1];const os=new Set([w[3]]);while(os.size<3)os.add(pick(WX)[3]);o=shuffle([...os]);a=w[3];$('scene').innerHTML=w[0];
    S.q={ans:a,opts:o};$('ask').innerHTML=`It’s ${w[1]}! What should we take?`;say(`It’s ${w[1]}! What should we take?`);setOpts(o,x=>`<b>${WX.find(y=>y[3]===x)[2]}</b>${x}`,'pics');return}
  if(S.li===1){if(Math.random()<.45){const m=pick(MATTER);$('scene').innerHTML=m[0];q=`Is ${m[1].toLowerCase()} a solid, a liquid or a gas?`;a=m[2];o=['Solid','Liquid','Gas']}
    else{const f=fresh(KQ);q=f[0];a=f[1];o=shuffle([f[1],...f[2]])}}
  else{const r=Math.random();
    if(r<.2){const c=pick([0,10,20,25,30,35,40,100]),f=c*9/5+32;a=`${f}°F`;q=`What is ${c}°C in Fahrenheit?`;o=shuffle([...new Set([a,`${c+32}°F`,`${c*2}°F`,`${f+10}°F`])])}
    else if(r<.35){const s=pick([3,6,9,12,15]);a=`About ${s/3} km`;q=`You count ${s} seconds between a lightning flash and its thunder. About how far away is the storm?`;o=shuffle([...new Set([a,`About ${s} km`,`About ${s*3} km`,`About ${s/3+2} km`])])}
    else if(r<.5){const d=[ri(0,30),ri(0,30),ri(0,30),ri(0,30)],t=d.reduce((x,y)=>x+y,0);a=`${t} mm`;q=`It rained ${d.slice(0,3).join(' mm, ')} mm and ${d[3]} mm over four days. How much rain fell in total?`;o=shuffle([...new Set([a,`${t+10} mm`,`${t+5} mm`,`${Math.round(t/4)} mm`])])}
    else if(r<.6){const lo=ri(20,26),hi=lo+ri(4,10);a=`${hi-lo}°C`;q=`In Manila the lowest temperature today is ${lo}°C and the highest is ${hi}°C. What is the difference?`;o=shuffle([...new Set([a,`${hi+lo}°C`,`${hi-lo+2}°C`,`${hi}°C`])])}
    else{const f=fresh(GQ);q=f[0];a=f[1];o=shuffle([f[1],...f[2]])}}
  S.q={ans:a,opts:o};$('ask').innerHTML=q;setOpts(o,x=>esc(x))}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say(`Hmm, not the ${q.opts[i]}. Try again!`);return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<8?5:0))*m;S.score+=p;K.great();if(S.li===0)say(`Yes! Take the ${q.ans}!`);else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,2200)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?1200:2400)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Ready for any weather!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} rainbow ${s.right===1?'point':'points'} for the family.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
