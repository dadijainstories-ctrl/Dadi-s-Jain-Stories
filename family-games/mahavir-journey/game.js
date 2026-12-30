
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
const SEQ=[[['🌰','seed'],['🌱','sprout'],['🌳','tree']],[['👶','baby'],['🧒','child'],['🧓','grandpa']],[['🌅','morning'],['☀️','midday'],['🌙','night']],
 [['🌑','dark moon'],['🌓','half moon'],['🌕','full moon']],[['🌾','wheat'],['🥣','flour and water'],['🫓','roti']],[['☁️','cloud'],['🌧️','rain'],['🌈','rainbow']],[['🛏️','wake up'],['🪥','brush teeth'],['🎒','go to school']]];
const LIFE=['Queen Trishala sees wonderful dreams before her baby is born.','Prince Vardhaman is born in Kundagram, in today’s Bihar.','Young Vardhaman stays calm and brave when a snake appears while he plays.',
 'At about 30, Vardhaman leaves the palace to live as a monk.','He calms the angry serpent Chandkaushik with peace and kindness.','Chandanbala offers him food, and he ends a long, hard vow.',
 'At about 42, under a sal tree by the Rijubalika river, he gains kevala jnana, perfect knowledge.','Indrabhuti Gautam becomes his first chief disciple, with ten more ganadharas.','He teaches people across the land for about 30 years.','At 72, at Pavapuri, he reaches nirvana. Jains remember it on Diwali.'];
const QS=[['Jain tradition says Mahavir was born in 599 BCE and lived to 72. In which year did he reach nirvana?','527 BCE',['671 BCE','599 BCE','517 BCE']],
 ['Mahavir became a monk at about 30 and gained perfect knowledge at about 42½. How long was that?','About 12½ years',['About 30 years','About 72 years','About 2 years']],
 ['Mahavir gained perfect knowledge at about 42 and reached nirvana at 72. For how long did he teach?','About 30 years',['About 42 years','About 12 years','About 114 years']],
 ['What were the names of Mahavir’s parents?','King Siddhartha and Queen Trishala',['King Shrenik and Queen Chelna','King Dasharath and Queen Kaushalya','King Bharat and Queen Brahmi']],
 ['What was Mahavir’s name as a child?','Vardhaman, meaning “the one who grows”',['Gautam','Rishabh','Parshva']],
 ['Under which kind of tree did Mahavir gain perfect knowledge?','A sal tree',['A mango tree','A banyan tree','A neem tree']],
 ['Who was Mahavir’s first chief disciple?','Indrabhuti Gautam',['Chandanbala','Meghkumar','Bahubali']],
 ['How many ganadharas, chief disciples, did Mahavir have?','11',['5','12','24']],
 ['Where did Mahavir reach nirvana?','Pavapuri',['Palitana','Shravanabelagola','Mount Abu']],
 ['Which festival remembers Mahavir’s nirvana?','Diwali',['Holi','Raksha Bandhan','Navratri']],
 ['What do the Shvetambar and Digambar traditions say about Mahavir’s marriage?','Shvetambars say he married Yashoda; Digambars say he never married',['Both say he never married','Both say he married Yashoda','Neither tradition says anything']],
 ['Mahavir was which number of the 24 Tirthankaras?','24th, the last',['1st, the first','12th, the middle','23rd']],
 ['Which Jain calendar counts its years from Mahavir’s nirvana?','Vira Nirvana Samvat',['Vikram Samvat','Shaka Samvat','Hijri']]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));

const G={key:'mahavir-journey-1',name:'Mahavir’s journey',
  levels:['What comes first?','Mahavir’s life in order','Ages, dates and the story'],
  sub:s=>s.prog>=GOAL?'Your family has walked the whole path':'Every right answer lights a lamp along Mahavir’s path',
  tally:s=>s.prog>=GOAL?`Your family lit ${s.prog} lamps`:s.prog?`${s.prog} of ${GOAL} lamps lit`:'Who’ll take the first step?',
  learn:`<p><b>Mahavir</b>, the 24th Tirthankara, was born as Prince <b>Vardhaman</b> to King Siddhartha and Queen Trishala, in Kundagram in today’s Bihar. Jain tradition dates his life from about 599 to 527 BCE.</p>
<ul><li>At about 30 he left the palace to become a monk.</li><li>For about 12½ years he lived in silence, fasting and meditation. In these years he calmed the serpent Chandkaushik and accepted food from Chandanbala.</li>
<li>At about 42, under a sal tree by the Rijubalika river, he gained <b>kevala jnana</b>, perfect knowledge.</li><li>He taught for about 30 years, with Indrabhuti Gautam as his first of eleven chief disciples.</li>
<li>At 72 he reached <b>nirvana</b> at Pavapuri, remembered on Diwali.</li></ul>
<p>Shvetambar tradition says he married Yashoda and had a daughter, Priyadarshana. Digambar tradition says he never married.</p>
<p>A maths note for grown-ups: there is no year 0, so 1 BCE is followed straight away by 1 CE.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),lit=Math.round(n/GOAL*10);let h='<svg viewBox="0 0 300 240"><path d="M20 210C80 200 60 150 120 140S200 120 190 80 250 40 280 30" fill="none" stroke="#d9a860" stroke-width="16" stroke-linecap="round"/><path d="M20 210C80 200 60 150 120 140S200 120 190 80 250 40 280 30" fill="none" stroke="#fff6e4" stroke-width="3" stroke-dasharray="6 10"/>';
  const P=[[30,206],[62,190],[86,158],[120,140],[160,128],[192,104],[196,76],[226,54],[254,40],[280,30]];
  P.forEach((p,i)=>{const on=i<lit;h+=`<path d="M${p[0]-9} ${p[1]+4}q9 8 18 0z" fill="#b5651d"/>`+(on?`<path d="M${p[0]} ${p[1]-12}q6 7 0 12q-6-5 0-12z" fill="#ffb020"/>`:'')});
  $('art').innerHTML=h+'</svg>';fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:6},{time:150},{time:90,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[],last:-1};['line','cards','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function next(){S.n++;S.lock=0;S.t0=S.t;S.miss=0;
  if(S.li===2)return quiz();
  let items;if(S.li===0){let k;do k=ri(0,SEQ.length-1);while(k===S.last);S.last=k;items=SEQ[k].map((x,i)=>({i,h:`${x[0]}<small>${x[1]}</small>`,t:x[1],e:x[0]}));
    $('ask').innerHTML='What comes first? Tap them in order';say(`What comes first? ${shuffle(SEQ[k].map(x=>x[1])).join(', ')}?`)}
  else{const k=Math.min(6,4+Math.floor(S.right/3)),idx=shuffle([...LIFE.keys()]).slice(0,k).sort((a,b)=>a-b);items=idx.map((j,i)=>({i,h:esc(LIFE[j]),t:LIFE[j]}));
    $('ask').innerHTML=`Put these in order<small>Tap the earliest first</small>`}
  S.q={items,at:0};let mix;do mix=shuffle(items.map(x=>x));while(mix.every((m,j)=>m.i===j));
  $('line').className=S.li===0?'pics':'';$('cards').className=S.li===0?'pics':'';$('line').innerHTML='';
  $('cards').innerHTML=mix.map(m=>`<button class="cd" data-i="${m.i}">${m.h}</button>`).join('');$('cards').querySelectorAll('.cd').forEach(b=>b.onclick=()=>tapC(+b.dataset.i,b))}
function tapC(i,b){if(!S||S.lock||K.mode!=='play'||S.li===2)return;const q=S.q;
  if(i!==q.at){b.classList.remove('no');void b.offsetWidth;b.classList.add('no');K.fx([0,-3],'sine',.07);S.miss++;if(S.li===0)say(`Not yet! What comes before ${q.items[i].t}?`);return}
  b.classList.add('used');const it=q.items[i];$('line').insertAdjacentHTML('beforeend',S.li===0?`<div>${it.e}</div>`:`<div><b>${i+1}</b>${esc(it.t)}</div>`);K.fx([i*3],'sine',.08);if(S.li===0)say(it.t);q.at++;
  if(q.at===q.items.length){S.lock=1;S.right++;if(S.li===0){S.score++;K.great();setTimeout(()=>say('Well done!'),600)}
    else{const clean=!S.miss;S.streak=clean?S.streak+1:0;const p=8+q.items.length*2+(clean?10:0);S.score+=p;K.great();K.toast(clean?`Perfect order! +${p}`:`+${p}`,1000)}
    hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds)finish();else next()},S.li===0?1800:1500)}}
function quiz(){let q,a,o;const r=Math.random();$('line').innerHTML='';$('cards').innerHTML='';
  if(r<.12){const y=pick([2026,2027,2030]);a=String(527+y-1);q=`Nirvana was in 527 BCE. How many years is it from then to ${y} CE? (Remember, there is no year 0.)`;o=[a,String(527+y),String(y-527),String(527+y-2)]}
  else{const left=QS.filter(f=>!S.used.includes(f[0])),f=pick(left.length?left:QS);S.used.push(f[0]);q=f[0];a=f[1];o=[f[1],...f[2]]}
  o=shuffle([...new Set(o)]);S.q={ans:a,opts:o};$('ask').innerHTML=q;
  $('opts').innerHTML=o.map((x,i)=>`<button class="ob" data-i="${i}">${esc(x)}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function answer(i){if(!S||S.lock||K.mode!=='play'||S.li!==2)return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=Math.min(3,1+Math.floor(S.streak/4)),p=(10+(S.t-S.t0<10?5:0))*m;S.score+=p;K.great();K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,2200)}
  hud();setTimeout(()=>{if(!S)return;if(S.lives<=0)finish();else next()},ok?1000:2400)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Great ordering!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'lamp':'lamps'} lit along Mahavir’s path.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
