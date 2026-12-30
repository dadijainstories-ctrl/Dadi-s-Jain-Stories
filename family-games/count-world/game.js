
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
const EN=['one','two','three','four','five','six','seven','eight','nine','ten'];
const L={Hindi:['ek','do','teen','chaar','paanch','chhah','saat','aath','nau','das'],Marathi:['ek','don','teen','chaar','paach','saha','saat','aath','nau','daha'],
 Gujarati:['ek','be','tran','chaar','paanch','chha','saat','aath','nav','das'],Tagalog:['isa','dalawa','tatlo','apat','lima','anim','pito','walo','siyam','sampu'],
 Spanish:['uno','dos','tres','cuatro','cinco','seis','siete','ocho','nueve','diez'],Sanskrit:['eka','dvi','tri','chatur','pancha','shat','sapta','ashta','nava','dasha']};
const PICS=['🪔','🪷','🛕','🔔','📿','🚩','🦚','🐘'];
const JW=[['Panch Parmeshthi','supreme beings we bow to in the Navkar Mantra',5],['Triratna','jewels of the Jain path',3],['Athai','days of the Shvetambara Paryushan festival',8],['Das Lakshana','days of the Digambara festival of virtues',10],['Ashtamangala','lucky symbols',8],['Chaturvidha Sangha','groups in the Jain community: monks, nuns, laymen and laywomen',4],['Panch Mahavrata','great vows of monks and nuns',5],['Shad Dravya','substances that make up the universe',6],['Navpad','holy ones honoured at Navpad Oli',9],['Saptabhangi','ways of describing something in Jain logic',7]];
const GRF=[['🔢','Jains call a set of all 24 Tirthankaras a chovisi. Which number word is inside it?','Chaubis, twenty-four',['Chaar, four','Chhah, six','Das, ten']],
 ['📜','The Navkar Mantra is in Prakrit, an old language. Mahavira taught in a Prakrit called…','Ardhamagadhi',['Tagalog','Latin','Spanish']],
 ['🪷','Ashtamangala means eight lucky symbols. Which Sanskrit number word is inside it?','Ashta, eight',['Sapta, seven','Nava, nine','Dasha, ten']],
['🔗','The Sanskrit words dvi and tri sound like the English two and three. Why?','Sanskrit and English come from one very old shared language family',['English borrowed them from Sanskrit last year','It is a coincidence','Both were invented by computers']],
 ['💬','Many Filipinos tell the time and count money with which language’s numbers, as well as Tagalog?','Spanish',['Hindi','Japanese','Latin']],
 ['🔢','Which Sanskrit word gives us the number words in many Indian languages for “ten”, like das and daha?','Dasha',['Eka','Nava','Sapta']],
 ['🗣️','Which language counts isa, dalawa, tatlo?','Tagalog',['Gujarati','Sanskrit','Spanish']],
 ['📏','The word “octagon” has octo, meaning eight. Which Sanskrit number word sounds like it?','Ashta',['Sapta','Nava','Pancha']]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}

const G={key:'count-world-1',name:'Count with Jain words',
  levels:['How many lamps?','Number words and Jain words','Sanskrit, Prakrit and Jain numbers'],
  sub:s=>s.prog>=GOAL?'Your family can count all around the world':'Every right answer stamps one more country in the family passport',
  tally:s=>s.prog>=GOAL?`Your family counted ${s.prog} times`:s.prog?`${s.prog} of ${GOAL} passport stamps`:'Who’ll start counting?',
  learn:`<ul><li><b>Little one</b> finds the group with the right number of lamps, lotuses, bells or temples, from one to five.</li><li><b>Big kid</b> matches numbers to their words in Hindi, Marathi, Gujarati, Tagalog and Spanish, and finds the number inside Jain words like Triratna, three jewels, and Panch Parmeshthi, the five supreme beings.</li>
<li><b>Grown-up</b> learns Sanskrit numbers, the numbers inside Athai, Das Lakshana, Navpad and Saptabhangi, and the Prakrit language of the Navkar Mantra.</li></ul>
<p>Many Jain words carry a number: tri in Triratna, panch in Panch Parmeshthi, ashta in Ashtamangala and chaubis in chovisi, the set of 24 Tirthankaras. Sanskrit dvi, tri and sapta also sound like English two, three and the “sept” in September, because these languages share a very old family.</p>
<p>Count the temple steps together in a different language each visit.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*6),f=['🇮🇳','🇵🇭','🇪🇸','🇮🇳','🇵🇭','🌍'];let h='<svg viewBox="0 0 300 200"><rect x="80" y="20" width="140" height="170" rx="10" fill="#0b7285"/><text x="150" y="52" font-size="16" font-weight="800" text-anchor="middle" fill="#fff" font-family="Nunito,sans-serif">PASSPORT</text>';
  f.forEach((e,i)=>h+=`<text x="${112+(i%3)*38}" y="${100+Math.floor(i/3)*50}" font-size="28" text-anchor="middle" opacity="${i<k?1:.2}">${e}</text>`);$('art').innerHTML=h+'</svg>';fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:7},{time:100,lives:3},{time:120,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,last:'',fi:0};next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,cls,bcls,lab){$('opts').className=cls||'';$('opts').innerHTML=o.map((x,i)=>`<button class="ob ${bcls||''}" data-i="${i}">${esc(String(lab?lab(x):x))}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function next(){S.n++;S.lock=0;S.t0=S.t;$('big').innerHTML='';let q,a,o;
  if(S.li===0){const n=ri(1,5),pic=pick(PICS),nums=shuffle([n,...shuffle([1,2,3,4,5].filter(x=>x!==n)).slice(0,2)]);$('big').textContent=n;
    S.q={ans:n,opts:nums,pic};$('ask').textContent=`Which group has ${EN[n-1]}?`;say(`Which group has ${EN[n-1]}?`);setOpts(nums,'three','em',x=>pic.repeat(x));return}
  const langs=S.li===1?['Hindi','Marathi','Gujarati','Tagalog','Spanish']:['Sanskrit','Sanskrit','Tagalog','Spanish'];
  let type;do type=pick(S.li===1?['toNum','toWord','jain','jain']:['toNum','toWord','fact','add','jain']);while(type===S.last&&type!=='toNum');S.last=type;
  const lg=pick(langs),n=ri(1,10);
  if(type==='toNum'){q=`In ${lg}, which number is “${L[lg][n-1]}”?`;$('big').innerHTML=`${esc(L[lg][n-1])}<small>${lg}</small>`;a=n;o=shuffle([n,...shuffle([1,2,3,4,5,6,7,8,9,10].filter(x=>x!==n)).slice(0,3)])}
  else if(type==='toWord'){q=`How do you say ${n} in ${lg}?`;$('big').innerHTML=`${n}<small>${lg}</small>`;a=L[lg][n-1];o=shuffle([a,...shuffle(L[lg].filter(x=>x!==a)).slice(0,3)])}
  else if(type==='jain'){const w=pick(JW);q=`The Jain word “${w[0]}” tells you the number of ${w[1]}. How many?`;$('big').innerHTML=`${esc(w[0])}<small>Jain word</small>`;a=w[2];o=shuffle([a,...shuffle([1,2,3,4,5,6,7,8,9,10].filter(x=>x!==a)).slice(0,3)])}
  else if(type==='add'){const x=ri(1,5),y=ri(1,10-x);q=`Sanskrit maths: ${L.Sanskrit[x-1]} + ${L.Sanskrit[y-1]} = ?`;$('big').innerHTML=`${esc(L.Sanskrit[x-1])} + ${esc(L.Sanskrit[y-1])}<small>Sanskrit</small>`;a=L.Sanskrit[x+y-1];o=shuffle([a,...shuffle(L.Sanskrit.filter(w=>w!==a)).slice(0,3)])}
  else{const f=GRF[S.fi++%GRF.length];$('big').textContent=f[0];q=f[1];a=f[2];o=shuffle([f[2],...f[3]])}
  S.q={ans:a,opts:o};$('ask').textContent=q;setOpts(o)}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say('Count them again!');return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<8?5:0))*m;S.score+=p;K.great();if(S.li===0)say(`Yes! ${EN[q.ans-1]}!`);else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,2600)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?(S.li===0?1400:1100):2700)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Super counter!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'stamp':'stamps'} in the passport.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
