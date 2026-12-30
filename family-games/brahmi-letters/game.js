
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
const AB='ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const SCR=[['नमस्ते','Devanagari, used for Hindi, Marathi and Sanskrit'],['નમસ્તે','Gujarati'],['வணக்கம்','Tamil'],['ನಮಸ್ಕಾರ','Kannada'],['নমস্কার','Bengali'],['Kumusta','The Latin alphabet, used for Filipino and English']];
const WL=['apple','ant','banana','bee','cat','candle','dog','drum','egg','elephant','fish','frog','goat','grapes','hat','house','ink','jam','kite','king','lamp','lion','mango','moon','nest','owl','parrot','pen','queen','rabbit','rose','sun','star','tiger','tree','umbrella','van','water','yak','zebra'];
const BK=[['How many letters are there in the English alphabet?','26',['24','30','52']],['Which of these is a vowel?','E',['B','T','K']],['Which script do Marathi and Hindi share?','Devanagari',['Gujarati','Tamil','Latin']],
 ['Which of these scripts has no line along the top of its letters?','Gujarati',['Devanagari','Bengali','Gurmukhi']],['Which alphabet is used to write Filipino today?','The Latin alphabet',['Devanagari','Tamil','Gujarati']],
 ['In Jain tradition, who taught Brahmi to write?','Her father, Rishabhadeva',['Her brother Bharat','Mahavira','A travelling merchant']]];
const GR=[['Most scripts of India, and many in Southeast Asia, grew from which ancient script?','Brahmi',['Latin','Greek','Chinese']],['Emperor Ashoka’s rock and pillar edicts were mostly carved in which script?','Brahmi',['Devanagari','Gujarati','Latin']],
 ['Who first deciphered the Brahmi script, in 1837?','James Prinsep',['Charles Darwin','Isaac Newton','William Shakespeare']],['Baybayin, the old script of the Philippines, belongs to which family of scripts?','The Brahmic family, like Indian scripts',['The Latin family','The Chinese family','The Arabic family']],
 ['In what language are the oldest Jain scriptures, the Agamas, written?','Ardhamagadhi Prakrit',['English','Latin','Tagalog']],['Jain communities have kept centuries-old manuscripts safe in libraries called what?','Gyan bhandars',['Panjrapoles','Stupas','Dharamshalas']],
 ['Which Rajasthan desert city has a famous Jain manuscript library inside its fort?','Jaisalmer',['Mumbai','Chennai','Kolkata']],['Which way is Devanagari written?','Left to right',['Right to left','Top to bottom','In a spiral']],
 ['The English alphabet came from the Latin one. Where did the Latin alphabet come from?','The Greek alphabet, which came from the Phoenician',['Brahmi','Chinese characters','Egyptian hieroglyphs directly']]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.92;speechSynthesis.speak(u)}catch(e){}}

const G={key:'brahmi-letters-1',name:'Brahmi’s letters',
  levels:['Big and small letters','Alphabets and scripts','The story of writing'],
  sub:s=>s.prog>=GOAL?'Your family filled a whole palm-leaf book':'Every right answer writes a line in the family’s palm-leaf book',
  tally:s=>s.prog>=GOAL?`Your family wrote ${s.prog} lines`:s.prog?`${s.prog} of ${GOAL} lines written`:'Who’ll write the first line?',
  learn:`<ul><li><b>Little one</b> matches capital letters to small letters, like B and b.</li><li><b>Big kid</b> puts words in alphabetical order, spots vowels, and names scripts used across India and the Philippines.</li>
<li><b>Grown-up</b> learns how writing spread from the ancient Brahmi script.</li></ul>
<p>In Jain tradition, Rishabhadeva taught his daughter Brahmi to write, and the Brahmi script is named after her. Brahmi is the ancestor of Devanagari, Gujarati, Tamil, Kannada, Bengali and many more, and is related to Baybayin, the old script of the Philippines.</p>
<p>Jain communities have kept ancient manuscripts safe for centuries in libraries called gyan bhandars.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*6);let h='<svg viewBox="0 0 300 200"><rect x="30" y="60" width="240" height="90" rx="12" fill="#e9c27a"/><circle cx="90" cy="105" r="5" fill="#7a5320"/><circle cx="210" cy="105" r="5" fill="#7a5320"/>';
  for(let i=0;i<6;i++){h+=`<rect x="${50+(i%2)*110}" y="${74+Math.floor(i/2)*22}" width="${i<k?90:90}" height="5" rx="2" fill="${i<k?'#7a2e1e':'#d9b06a'}"/>`}
  h+='<text x="250" y="48" font-size="34" text-anchor="middle">🪶</text></svg>';$('art').innerHTML=h;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:100,lives:3},{time:110,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[],last:''};['big','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,cls,bcls){$('opts').className=cls||'';$('opts').innerHTML=o.map((x,i)=>`<button class="ob ${bcls||''}" data-i="${i}">${esc(String(x))}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function fresh(list,key){const left=list.filter(f=>!S.used.includes(key(f))),f=pick(left.length?left:list);S.used.push(key(f));return f}
function next(){S.n++;S.lock=0;S.t0=S.t;$('big').innerHTML='';$('big').className='';let q,a,o;
  if(S.li===0){let L;do L=pick([...AB]);while(L===S.last);S.last=L;const l=L.toLowerCase(),others=shuffle([...AB.toLowerCase()].filter(x=>x!==l)).slice(0,2);o=shuffle([l,...others]);S.q={ans:l,opts:o};
    $('ask').innerHTML=`Find the small letter that matches big ${L}`;$('big').textContent=L;say(`Big ${L}. Can you find small ${L}?`);setOpts(o,'three','big');return}
  const r=Math.random();
  if(S.li===1&&r<.3){const ws=shuffle(WL).slice(0,4).filter((w,i,arr)=>arr.findIndex(x=>x[0]===w[0])===i);if(ws.length<3)return redo();const first=[...ws].sort()[0];a=first;q='Which word comes first in alphabetical order?';o=shuffle(ws)}
  else if(S.li===1&&r<.6||S.li===2&&r<.15){const f=fresh(SCR,f=>f[0]);a=f[1];q='Which script is this word written in?';$('big').className='script';$('big').textContent=f[0];o=shuffle([a,...shuffle(SCR.filter(x=>x!==f)).slice(0,3).map(x=>x[1])])}
  else{const f=fresh(S.li===1?BK:GR,f=>f[0]);q=f[0];a=f[1];o=shuffle([f[1],...f[2]])}
  S.q={ans:a,opts:o};$('ask').innerHTML=esc(q);setOpts(o)}
function redo(){S.n--;return next()}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say(`That is small ${q.opts[i]}. Try again!`);return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<8?5:0))*m;S.score+=p;K.great();if(S.li===0)say(`Yes! Big ${q.ans.toUpperCase()}, small ${q.ans}!`);else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,2400)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?(S.li===0?1400:1100):2500)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Letter star!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'line':'lines'} written.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
