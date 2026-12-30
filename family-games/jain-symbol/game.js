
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
const SYM='<svg viewBox="0 0 120 150"><path d="M42 8 L78 8 L78 40 L96 52 L96 64 L70 60 L70 92 L100 140 L20 140 L50 92 L50 60 L24 64 L24 52 L42 40Z" fill="#fff3bf" stroke="#c2410c" stroke-width="3"/><circle cx="60" cy="20" r="3" fill="#c2410c"/><path d="M48 30 Q60 40 72 30" fill="none" stroke="#c2410c" stroke-width="3"/><circle cx="52" cy="46" r="3" fill="#c2410c"/><circle cx="60" cy="46" r="3" fill="#c2410c"/><circle cx="68" cy="46" r="3" fill="#c2410c"/><text x="60" y="80" font-size="22" text-anchor="middle" fill="#c2410c" font-family="Nunito,sans-serif">卐</text><path d="M46 132 L46 104 Q46 98 50 98 L50 112 L52 96 Q55 94 56 97 L56 112 L58 94 Q61 92 62 95 L62 112 L64 96 Q67 94 68 97 L68 114 L71 108 Q75 106 75 111 L70 126 Q66 134 58 134 Z" fill="#fff" stroke="#c2410c" stroke-width="2"/><circle cx="60" cy="120" r="6" fill="none" stroke="#c2410c" stroke-width="2"/></svg>';
const TD=[['Find the open hand.','✋','the open hand',['✊','👍']],['Find the wheel.','☸️','the wheel',['🎈','🍩']],['Find the moon.','🌙','the moon',['⭐','☀️']],
 ['Which one has three dots?','• • •','three dots',['• •','• • • •']],['The Jain flag has red. Find red.','🟥','red',['🟫','🟪']],['The Jain flag has green. Find green.','🟩','green',['🟧','🟫']],['The Jain flag has yellow. Find yellow.','🟨','yellow',['🟪','🟫']]];
const BK=[['✋','What does the raised open palm in the Jain symbol mean?','Do not be afraid, and do no harm',['Stop, no entry','Say hello','Give me money']],
 ['☸️','The wheel on the palm has 24 spokes. What do they stand for?','The 24 Tirthankaras',['24 hours in a day','24 states of India','24 colours']],
 ['✍️','Which word is written inside the wheel on the palm?','Ahimsa',['Karma','Moksha','Namaste']],
 ['•','What do the three dots in the Jain symbol stand for?','The three jewels: right faith, right knowledge and right conduct',['Three meals a day','Three temples','The three primary colours']],
 ['🌙','What does the crescent at the top of the Jain symbol stand for?','Siddhashila, the abode of liberated souls',['The night sky','A festival sweet','The Moon’s phases']],
 ['🙏','How do Jains often greet each other?','Jai Jinendra',['Good night','Sat Sri Akal','Shalom']],
 ['🎌','How many colours does the Jain flag have?','Five',['Three','Seven','Two']],
 ['🗓️','The Jain symbol was agreed by all Jain sects in 1974 to mark what?','2,500 years since Mahavira’s nirvana',['India’s independence','The first Jain temple','A cricket World Cup']]];
const GR=[['📜','What is the motto written under the Jain symbol?','Parasparopagraho Jivanam',['Satyameva Jayate','Vasudhaiva Kutumbakam','Jai Jawan Jai Kisan']],
 ['🤝','What does Parasparopagraho Jivanam mean?','Souls help and support one another',['Truth alone wins','The world is one family','Work is worship']],
 ['📖','The motto Parasparopagraho Jivanam comes from which Jain text?','The Tattvartha Sutra',['The Ramayana','The Kalpasutra','The Panchatantra']],
 ['🧍','The outline of the Jain symbol is shaped like what?','The universe, the loka, like a person standing with hands on hips',['A temple bell','A lotus flower','A map of India']],
 ['卐','In Jainism, the four arms of the swastika in the symbol stand for what?','The four kinds of birth: heavenly, human, animal and plant, and hellish',['The four seasons','The four directions only','Four festivals']],
 ['⬜','On the Jain flag, white stands for which of the five supreme beings?','Arihantas',['Siddhas','Acharyas','Sadhus']],
 ['🟥','On the Jain flag, red stands for which of the five supreme beings?','Siddhas',['Arihantas','Upadhyayas','Sadhus']],
 ['🟨','On the Jain flag, yellow stands for which of the five supreme beings?','Acharyas',['Siddhas','Upadhyayas','Arihantas']],
 ['🟩','On the Jain flag, green stands for which of the five supreme beings?','Upadhyayas',['Acharyas','Sadhus','Siddhas']],
 ['🟦','On the Jain flag, dark blue or black stands for which of the five supreme beings?','Sadhus, all monks and nuns',['Arihantas','Siddhas','Acharyas']]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}

const G={key:'jain-symbol-1',name:'The Jain symbol',
  levels:['Hand, wheel, moon and colours','What each part means','Motto, universe and the flag'],
  sub:s=>s.prog>=GOAL?'Your family knows every part of the Jain symbol':'Every right answer raises the family’s Jain flag a little higher',
  tally:s=>s.prog>=GOAL?`Your family answered ${s.prog} questions`:s.prog?`${s.prog} of ${GOAL} steps up the flagpole`:'Who’ll raise the flag first?',
  learn:`<ul><li><b>Little one</b> finds the open hand, the wheel, the moon, three dots, and the colours of the Jain flag.</li><li><b>Big kid</b> learns what each part of the Jain symbol means, from the raised palm to the three dots for the three jewels.</li>
<li><b>Grown-up</b> learns the motto Parasparopagraho Jivanam, why the outline is shaped like the universe, and which of the five supreme beings each colour of the flag stands for.</li></ul>
<p>All Jain sects agreed on this symbol in 1974, for the 2,500th anniversary of Mahavira’s nirvana. Its motto, from the Tattvartha Sutra, means that souls help and support one another.</p>
<p>Look for the Jain symbol next time you visit a temple, and see who can explain each part.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),y=150-n/GOAL*110,c=['#ffffff','#e03131','#fcc419','#2f9e44','#1c4f9c'];let h='<svg viewBox="0 0 300 200"><line x1="110" y1="190" x2="110" y2="20" stroke="#6b4220" stroke-width="5"/>';
  c.forEach((col,i)=>h+=`<rect x="113" y="${y+i*8}" width="70" height="8" fill="${col}" stroke="#0002"/>`);h+=`<g transform="translate(205,60) scale(.75)">${SYM.replace('<svg viewBox="0 0 120 150">','').replace('</svg>','')}</g></svg>`;$('art').innerHTML=h;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:7},{time:100,lives:3},{time:120,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[]};['big','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,cls,bcls){$('opts').className=cls||'';$('opts').innerHTML=o.map((x,i)=>`<button class="ob ${bcls||''}" data-i="${i}">${esc(String(x))}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function fresh(list,key){const left=list.filter(f=>!S.used.includes(key(f))),f=pick(left.length?left:list);S.used.push(key(f));return f}
function next(){S.n++;S.lock=0;S.t0=S.t;$('big').innerHTML='';let o;
  if(S.li===0){const f=fresh(TD,f=>f[0]);o=shuffle([f[1],...f[3]]);S.q={ans:f[1],opts:o,f};$('ask').textContent=f[0];say(f[0]);setOpts(o,'three','em');return}
  const f=fresh(S.li===1?BK:GR,f=>f[1]);o=shuffle([f[2],...f[3]]);if(Math.random()<.4||f[1].includes('outline'))$('big').innerHTML=SYM;else $('big').textContent=f[0];S.q={ans:f[2],opts:o};$('ask').textContent=f[1];setOpts(o)}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say('Not that one. Try again!');return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<8?5:0))*m;S.score+=p;K.great();if(S.li===0)say(`Yes, ${q.f[2]}!`);else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,2700)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?(S.li===0?1400:1100):2800)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Sharp spotter!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} right ${s.right===1?'answer':'answers'}.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
