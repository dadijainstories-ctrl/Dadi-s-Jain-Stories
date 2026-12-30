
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
const TD=[['Which one is the sun?','☀️','the sun',['🌙','⭐']],['Which one is the moon?','🌙','the moon',['☀️','🌊']],['Which one is a twinkly star?','⭐','a star',['🏔️','🌙']],
 ['Which one is a tall mountain?','🏔️','the mountain',['🌊','☀️']],['Which one is the ocean?','🌊','the ocean',['⭐','🏔️']],['Which one is a lotus flower?','🪷','the lotus',['🌙','🌊']]];
const ORDER=['Siddhashila, home of liberated souls','The upper world of the heavens','The middle world, where humans live','The lower world of the hells'];
const BK=[['🧍','In Jain teaching, the universe, called loka, is shaped like what?','A person standing with feet apart and hands on hips',['A flat plate','A ball','A long snake']],
 ['🌍','In which of the three worlds do humans and animals live?','The middle world, madhya loka',['The upper world','The lower world','Siddhashila']],
 ['🏔️','Which great mountain stands at the centre of the middle world?','Mount Meru',['Mount Abu','Mount Everest','Girnar']],
 ['⭕','What is the name of the round continent in the middle of the middle world?','Jambudvipa',['Lanka','Atlantis','Pavapuri']],
 ['🌊','Which ocean surrounds Jambudvipa?','The salt ocean, Lavana Samudra',['The milk ocean','The Indian Ocean','The sugar ocean']],
 ['✨','Where do liberated souls, the Siddhas, live for ever?','At Siddhashila, at the very top of the universe',['Deep under the ocean','On Mount Meru','Inside the moon']],
 ['🌑','What lies beyond the universe in Jain teaching?','Aloka, empty space with nothing in it',['More universes full of people','A great wall','A sea of fire']],
 ['☀️','In Jain cosmology, how many suns and moons light Jambudvipa?','Two suns and two moons',['One of each','Seven suns','No sun at all']]];
const GR=[['📍','In which region of Jambudvipa do we live, according to Jain texts?','Bharata kshetra',['Mahavideha','Airavata','Devakuru']],
 ['🙏','In which region does a Tirthankara always live and teach, even today?','Mahavideha kshetra',['Bharata kshetra','The lower world','Aloka']],
 ['🧘','Which Tirthankara is said to be teaching in Mahavideha right now?','Simandhar Swami',['Rishabhanatha','Mahavira','Bahubali']],
 ['🔥','How many levels of hell are there in the Jain lower world?','Seven',['Three','Twelve','Twenty-four']],
 ['🌱','Karmabhumis are lands where people work and can reach liberation. How many are there?','Fifteen',['Three','Seven','One hundred and eight']],
 ['📏','The height of the Jain universe is measured in a huge unit. How tall is it said to be?','14 rajju',['14 kilometres','7 metres','1,000 miles']],
 ['⏳','Which of these never ends in Jain teaching?','The universe, which was never created and will never be destroyed',['The present age','A human life','A day in the heavens']],
 ['🚶','Why do Jain teachers describe the universe at all?','To show where souls wander in samsara and where liberation is',['To plan holidays','To sell maps','To count stars for fun']]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}

const G={key:'three-worlds-1',name:'Three worlds',
  levels:['Sun, moon and stars','Order the universe','Jambudvipa and beyond'],
  sub:s=>s.prog>=GOAL?'Your family has explored the whole loka':'Every right answer lights one more star in the family’s universe',
  tally:s=>s.prog>=GOAL?`Your family answered ${s.prog} questions`:s.prog?`${s.prog} of ${GOAL} stars lit`:'Who’ll light the first star?',
  learn:`<ul><li><b>Little one</b> finds the sun, the moon, the stars, the mountain and the ocean.</li><li><b>Big kid</b> puts the parts of the universe in order from top to bottom, and learns about Mount Meru, Jambudvipa and the salt ocean.</li>
<li><b>Grown-up</b> learns where we live in Jain cosmology, where Simandhar Swami teaches today, the seven hells, the fifteen karmabhumis and the empty space beyond, called aloka.</li></ul>
<p>Jain teaching pictures the universe, the loka, as shaped like a person standing with feet apart and hands on hips. At the top is Siddhashila, where liberated souls live, then the heavens, then the middle world of humans and animals, and below it the hells. It was never created and will never end.</p>
<p>Look at a picture of the loka at your temple and see which parts you can name.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*20);let h='<svg viewBox="0 0 300 200"><path d="M130 14 L170 14 L170 60 L198 78 L198 92 L170 86 L170 120 L210 186 L90 186 L130 120 L130 86 L102 92 L102 78 L130 60Z" fill="#221d4f" stroke="#b8a6ff" stroke-width="3"/><path d="M138 22 Q150 30 162 22" stroke="#ffd166" stroke-width="3" fill="none"/>';
  for(let i=0;i<20;i++)h+=`<circle cx="${(i*53)%300}" cy="${(i*37)%200}" r="2" fill="#ffd166" opacity="${i<k?1:.15}"/>`;$('art').innerHTML=h+'</svg>';fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:6},{time:110,lives:3},{time:120,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[],last:''};['big','opts','order'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,cls,bcls){$('opts').className=cls||'';$('opts').innerHTML=o.map((x,i)=>`<button class="ob ${bcls||''}" data-i="${i}">${esc(String(x))}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function fresh(list,key){const left=list.filter(f=>!S.used.includes(key(f))),f=pick(left.length?left:list);S.used.push(key(f));return f}
function next(){S.n++;S.lock=0;S.t0=S.t;$('big').textContent='';$('order').innerHTML='';let o;
  if(S.li===0){const f=fresh(TD,f=>f[0]);o=shuffle([f[1],...f[3]]);S.q={ans:f[1],opts:o,f};$('ask').textContent=f[0];say(f[0]);setOpts(o,'three','em');return}
  if(S.li===1&&S.last!=='ord'&&Math.random()<.35){S.last='ord';S.ord={got:0};S.q={ord:1,opts:shuffle([...ORDER])};$('ask').textContent='Tap the parts of the universe from the top down.';
    $('order').innerHTML=ORDER.map(()=>'<div></div>').join('');setOpts(S.q.opts);return}
  S.last='q';const f=fresh(S.li===1?BK:GR,f=>f[1]);o=shuffle([f[2],...f[3]]);$('big').textContent=f[0];S.q={ans:f[2],opts:o};$('ask').textContent=f[1];setOpts(o)}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,bs=[...$('opts').children];
  if(q.ord){const want=ORDER[S.ord.got];if(q.opts[i]===want){const d=$('order').children[S.ord.got];d.textContent=want;d.classList.add('f');bs[i].classList.add('gone');S.ord.got++;K.note(4+S.ord.got*2,0,.1,.06);
      if(S.ord.got===ORDER.length){S.lock=1;S.right++;S.streak++;const p=30*Math.min(3,1+Math.floor(S.streak/4));S.score+=p;K.great();K.toast(`+${p}`,900);hud();setTimeout(()=>{if(S)next()},1400)}}
    else{S.lock=1;S.lives--;S.streak=0;K.bad();K.toast(`Next comes: ${want}`,2600);hud();setTimeout(()=>{if(!S)return;if(S.lives<=0)finish();else{S.lock=0}},2700)}return}
  const ok=q.opts[i]===q.ans;
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say('Not that one. Try again!');return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<8?5:0))*m;S.score+=p;K.great();if(S.li===0)say(`Yes, ${q.f[2]}!`);else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,2600)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?(S.li===0?1400:1100):2700)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Star spotter!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} right ${s.right===1?'answer':'answers'}.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
