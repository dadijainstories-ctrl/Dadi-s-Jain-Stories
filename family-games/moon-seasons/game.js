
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
const TD=[['Which one is the round, full moon?','🌕','the full moon',['🌙','☀️']],['Which one is the thin crescent moon, the sign of Chandraprabha?','🌙','the crescent moon',['🌕','⭐']],['Which one is the sun?','☀️','the sun',['🌕','🌙']],
 ['Which one is a twinkly star?','⭐','a star',['🌕','☀️']],['Which one is the half moon?','🌓','the half moon',['🌕','☀️']],['Which one is a cloud?','☁️','a cloud',['🌙','⭐']]];
const PH=[['🌑','new moon'],['🌒','waxing crescent'],['🌓','first quarter'],['🌔','waxing gibbous'],['🌕','full moon'],['🌖','waning gibbous'],['🌗','last quarter'],['🌘','waning crescent']];
const BK=[['The crescent moon is the sign of which Tirthankara?','Chandraprabha',['Mahavira','Rishabhdev','Neminath']],
 ['Jains count days by the Moon. What is a lunar day called?','A tithi',['A paksha','A samayika','A yatra']],
 ['On which night of the Moon do Jains celebrate Diwali, the night of Mahavira’s nirvana?','The new moon night',['The full moon night','The half moon night','Any night of the month']],
['Why do we have day and night?','The Earth spins around once a day',['The Sun goes round the Earth','The Moon blocks the Sun','Clouds cover the Sun']],['How long does the Earth take to spin around once?','About 24 hours',['About 1 hour','About a week','About a year']],
 ['How long does the Moon take to go through all its phases?','About a month (29½ days)',['About a day','About a week','About a year']],['How long does the Earth take to go once around the Sun?','About 365¼ days',['About 30 days','About 24 hours','About 100 days']],
 ['Why does the Moon shine?','It reflects light from the Sun',['It is on fire','It is made of glowing rock','It has lamps on it']],['Why do we add an extra day, 29 February, every four years?','To catch up the extra quarter day each year',['To have a holiday','Because February is short','Because of the Moon']]];
const GR=[['Mahavir Jayanti falls on the 13th day of the bright half of which month?','Chaitra',['Kartik','Bhadrapada','Ashadha']],
 ['On Kartik Purnima, the full moon after the rainy season, what reopens for Jain pilgrims?','The climb up Shatrunjaya hill at Palitana',['The Ranakpur temple doors','The road to Sammed Shikharji','The caves at Ellora']],
 ['Which two lunar days each fortnight are special days of fasting and prayer for many Jains?','The 8th and the 14th (ashtami and chaturdashi)',['The 1st and the 2nd','The 5th and the 10th','Only the full moon']],
['What causes the seasons on Earth?','The tilt of the Earth’s axis, about 23.5°',['The Earth getting closer to the Sun','The Moon’s phases','The Sun getting hotter']],['When it is summer in India, what season is it in Australia?','Winter',['Summer','Spring','Monsoon']],
 ['Instead of four seasons, the Philippines mainly has which two?','A wet season and a dry season',['Summer and winter','Spring and autumn','Snow and sun']],['What happens in a solar eclipse?','The Moon passes between the Earth and the Sun',['The Earth passes between the Sun and the Moon','The Sun goes out','A cloud covers the Sun']],
 ['What happens in a lunar eclipse?','The Earth’s shadow falls on the Moon',['The Moon’s shadow falls on the Earth','The Moon turns off','The Sun hides the Moon']],['In the Indian and Jain calendar, what is a tithi?','A lunar day, based on the Moon’s phase',['A week','A festival meal','A temple bell']],
 ['In the Jain calendar, what is shukla paksha?','The bright half of the month, as the Moon grows',['The dark half of the month','A kind of fast','A temple festival']],['Jains celebrate Diwali, Mahavira’s nirvana, on which night of the Moon?','The new moon (Amavasya)',['The full moon','The half moon','Any night']],
 ['Why do Jain festival dates move around in the everyday calendar?','They follow the Moon, and lunar months are shorter than solar months',['Temples choose them by lottery','They follow the weather','They follow school holidays']],['What is the longest day of the year in the northern half of the Earth called?','The summer solstice',['The equinox','The eclipse','The new moon']]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}

const G={key:'moon-seasons-1',name:'Moon, tithis and seasons',
  levels:['Moon, sun and stars','Phases and spinning','Seasons, eclipses and the Jain calendar'],
  sub:s=>s.prog>=GOAL?'Your family has watched a whole year of moons':'Every right answer moves the family’s moon one night along',
  tally:s=>s.prog>=GOAL?`Your family watched ${s.prog} nights`:s.prog?`${s.prog} of ${GOAL} nights watched`:'Who’ll spot the first moon?',
  learn:`<ul><li><b>Little one</b> finds the full moon, the crescent moon, which is Chandraprabha’s sign, the sun and the stars.</li><li><b>Big kid</b> puts the Moon’s phases in order, learns why we have day and night, and that Jains count days by the Moon, in tithis, and celebrate Diwali on the new moon.</li>
<li><b>Grown-up</b> learns why seasons happen and how eclipses work, and how the Jain calendar follows the Moon: Mahavir Jayanti on Chaitra Shukla 13, Kartik Purnima at Palitana, and the parva tithis, the 8th and 14th days.</li></ul>
<p>The Moon grows from new to full in the bright half of the month, shukla paksha, and shrinks again in the dark half, krishna paksha. Jain festivals follow these lunar days, so their dates move a little each year.</p>
<p>Look at the Moon tonight together: is it growing or shrinking?</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*8);let h='<svg viewBox="0 0 300 200">';for(let i=0;i<30;i++)h+=`<circle cx="${(i*61)%300}" cy="${(i*37)%200}" r="1.2" fill="#fff" opacity=".5"/>`;
  PH.forEach((p,i)=>{const a=(180+i*22.5)*Math.PI/180;h+=`<text x="${150+110*Math.cos(a)}" y="${170+110*Math.sin(a)}" font-size="26" text-anchor="middle" opacity="${i<k?1:.25}">${p[0]}</text>`});h+='</svg>';$('art').innerHTML=h;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:100,lives:3},{time:110,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[]};['big','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,cls,bcls){$('opts').className=cls||'';$('opts').innerHTML=o.map((x,i)=>`<button class="ob ${bcls||''}" data-i="${i}">${esc(String(x))}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function fresh(list,key){const left=list.filter(f=>!S.used.includes(key(f))),f=pick(left.length?left:list);S.used.push(key(f));return f}
function next(){S.n++;S.lock=0;S.t0=S.t;$('big').innerHTML='';let q,a,o;
  if(S.li===0){const f=fresh(TD,f=>f[0]);o=shuffle([f[1],...f[3]]);S.q={ans:f[1],opts:o,f};$('ask').innerHTML=esc(f[0]);say(f[0]);setOpts(o,'three','em');return}
  const r=Math.random();
  if(S.li===1&&r<.45||S.li===2&&r<.2){const k=Math.floor(Math.random()*8),nx=PH[(k+1)%8];if(Math.random()<.5){a=nx[0];q=`The Moon looks like ${PH[k][0]} (${PH[k][1]}). Which shape comes next?`;o=shuffle([a,...shuffle(PH.filter(p=>p!==nx&&p!==PH[k])).slice(0,2).map(p=>p[0])]);S.q={ans:a,opts:o};$('ask').innerHTML=esc(q);setOpts(o,'three','em');return}
    a=PH[k][1];q='What is this phase of the Moon called?';$('big').textContent=PH[k][0];o=shuffle([a,...shuffle(PH.filter(p=>p!==PH[k])).slice(0,3).map(p=>p[1])])}
  else{const f=fresh(Math.random()<.5?(S.li===1?BK.slice(0,3):GR.slice(0,3).concat(GR.slice(8,12))):(S.li===1?BK:GR),f=>f[0]);q=f[0];a=f[1];o=shuffle([f[1],...f[2]]);$('big').textContent=S.li===1?'🌍':'🌗'}
  S.q={ans:a,opts:o};$('ask').innerHTML=esc(q);setOpts(o)}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say('Not that one. Look again!');return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<8?5:0))*m;S.score+=p;K.great();if(S.li===0)say(`Yes! That is ${q.f[2]}!`);else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,2400)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?(S.li===0?1400:1100):2500)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Sky spotter!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'night':'nights'} watched.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
