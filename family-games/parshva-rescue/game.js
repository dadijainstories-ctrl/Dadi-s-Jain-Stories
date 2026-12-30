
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
const LOG=`<svg viewBox="0 0 120 60"><rect x="6" y="14" width="108" height="36" rx="18" fill="#8a5a32" stroke="#5a3418" stroke-width="3"/><ellipse cx="108" cy="32" rx="10" ry="18" fill="#c8945a" stroke="#5a3418" stroke-width="3"/><ellipse cx="108" cy="32" rx="5" ry="9" fill="none" stroke="#8a5a32" stroke-width="2"/><path d="M22 24h40M30 40h50" stroke="#5a3418" stroke-width="2" stroke-linecap="round"/></svg>`;
const QS=[['Which Tirthankara saved the snakes from the burning log?','Parshvanath, the 23rd',['Mahavir, the 24th','Rishabhdev, the 1st','Neminath, the 22nd']],
 ['Who was burning the logs in a fire ritual?','An ascetic named Kamath',['King Shrenik','A farmer','Prince Bharat']],
 ['What did Prince Parshva recite to the dying snakes?','The Navkar Mantra',['A lullaby','A poem about fire','Nothing at all']],
 ['The two snakes were born again as which heavenly beings?','Dharanendra and Padmavati',['Indra and Indrani','Brahmi and Sundari','Gautam and Sudharma']],
 ['Years later, how did Dharanendra protect Parshvanath in a terrible storm?','He spread his hooded head over him like an umbrella',['He built him a house','He carried him away','He stopped the rain with a song']],
 ['What is Parshvanath’s emblem?','A snake',['A lion','A conch','A bull']],
 ['On which holy hill did Parshvanath reach moksha? It is also called Parasnath hill.','Sammed Shikharji',['Girnar','Shatrunjaya','Mount Abu']],
 ['Jain tradition places Parshvanath’s nirvana about how many years before Mahavir’s?','250',['25','1,000','2,500']],
 ['What lesson does Parshva’s choice teach?','Even a tiny, hidden life is worth protecting',['Fires are fun to watch','Snakes are dangerous','Never go to a ritual']]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));

const G={key:'parshva-rescue-1',name:'Parshva’s rescue',
  levels:['Two logs','Three logs','Four logs and the story'],
  sub:s=>s.prog>=GOAL?'Every snake is safe, just as Parshva wished':'Every snake you find is one more life saved',
  tally:s=>s.prog>=GOAL?`Your family saved ${s.prog} snakes`:s.prog?`${s.prog} of ${GOAL} snakes saved`:'Who’ll follow the first log?',
  learn:`<p>A Jain story tells of young <b>Prince Parshva</b>, who came upon an ascetic named Kamath burning great logs for a fire ritual. Parshva knew that a pair of snakes was trapped inside one log. He had the log split open and found them badly burned. He recited the <b>Navkar Mantra</b> to comfort them, and they were born again as the heavenly beings <b>Dharanendra and Padmavati</b>.</p>
<p>Years later, when Parshvanath sat in meditation and Kamath, in a new life, sent a terrible storm, Dharanendra spread his hooded head over him like an umbrella. That is why statues of Parshvanath often show a snake’s hoods above his head.</p>
<ul><li><b>Little one</b> watches the snake crawl into one of two logs and follows it as they swap.</li><li><b>Big kid</b> follows three logs, faster each time.</li><li><b>Grown-up</b> follows four logs, with questions on the story in between.</li></ul>
<p>Following a moving object with your eyes builds attention and working memory.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*10);let h=`<svg viewBox="0 0 300 220"><path d="M90 190c10-40 40-50 60-90 20 40 50 50 60 90z" fill="#ff6a3a" opacity="${n>=GOAL?.15:.6}"/><rect x="60" y="170" width="180" height="30" rx="15" fill="#8a5a32"/>`;
  for(let i=0;i<10;i++){const x=40+(i%5)*55,y=i<5?40:90;h+=`<text x="${x}" y="${y}" font-size="30" text-anchor="middle" opacity="${i<k?1:.18}">🐍</text>`}
  $('art').innerHTML=h+'</svg>';fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tm=[];
const LV=[{logs:2,rounds:6},{logs:3,lives:3,rounds:20},{logs:4,lives:3,rounds:20}];
const later=(f,ms)=>{const id=setTimeout(()=>{tm=tm.filter(x=>x!==id);if(K.mode==='rest'){later(f,300);return}f()},ms);tm.push(id)};
const clear=()=>{tm.forEach(clearTimeout);tm=[]};
function begin(i){clear();S={li:i,score:0,right:0,lives:LV[i].lives||0,n:0,lock:1,streak:0,used:[],paused:0};['stage','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,1-S.n/L.rounds,S.lives,L.lives||0)}
const slot=(p,N)=>{const w=90/N;return 5+p*w+(w-w*.92)/2};
function place(){const N=S.N;S.els.forEach((e,i)=>e.style.left=slot(S.pos[i],N)+'%')}
function next(){S.n++;S.lock=1;$('opts').innerHTML='';
  if(S.li===2&&S.n%3===0)return quiz();
  const N=LV[S.li].logs;S.N=N;S.pos=[...Array(N).keys()];S.snake=ri(0,N-1);
  const lvl=S.li===0?0:S.right;S.swaps=S.li===0?ri(1,2):Math.min(12,3+lvl+(S.li===2?2:0));S.sp=S.li===0?900:Math.max(260,650-lvl*35-(S.li===2?80:0));
  document.body.style.setProperty('--w',(90/N*.92)+'%');document.body.style.setProperty('--sp',(S.sp/1000)+'s');
  $('stage').innerHTML=[...Array(N).keys()].map(i=>`<button class="log" data-i="${i}" aria-label="Log">${LOG}${i===S.snake?'<span class="sn">🐍</span>':''}</button>`).join('')+'<div class="fire">🔥🔥🔥</div>';
  S.els=[...$('stage').querySelectorAll('.log')];place();S.els.forEach((b,i)=>b.onclick=()=>tap(i));
  $('ask').innerHTML='Watch the snake hide in a log…';if(S.li===0)say('Watch where the snake hides!');
  later(()=>{if(!S)return;S.els[S.snake].classList.add('hide');$('ask').innerHTML='Follow that log!';later(()=>shuffleStep(S.swaps),700)},1300)}
function shuffleStep(k){if(!S)return;if(k<=0){S.lock=0;$('ask').innerHTML='Which log has the snake?<small>Tap it to save the snake</small>';if(S.li===0)say('Which log has the snake?');return}
  const N=S.N;let a=ri(0,N-1),b;do b=ri(0,N-1);while(b===a);const ia=S.pos.indexOf(a),ib=S.pos.indexOf(b);S.pos[ia]=b;S.pos[ib]=a;place();K.fx([k%5*2],'sine',.04);later(()=>shuffleStep(k-1),S.sp+60)}
function tap(i){if(!S||S.lock||K.mode!=='play')return;S.lock=1;const ok=i===S.snake;S.els[S.snake].classList.remove('hide');S.els[S.snake].classList.add('ok');if(!ok)S.els[i].classList.add('no');
  if(ok){S.right++;S.streak++;const p=S.li===0?1:10+S.swaps*2+Math.min(10,S.streak*2);S.score+=p;K.great();if(S.li===0)say('You found the snake! It’s safe!');else K.toast(`Snake saved! +${p}`,900)}
  else{if(S.li){S.lives--;S.streak=0}K.bad();if(S.li===0)say('Here it is! Let’s try again.');else K.toast('It was in the bright log',1200)}
  hud();later(()=>{if(!S)return;if(S.n>=LV[S.li].rounds||S.li&&S.lives<=0)finish();else next()},1500)}
function quiz(){$('stage').innerHTML='';const left=QS.filter(f=>!S.used.includes(f[0])),f=pick(left.length?left:QS);S.used.push(f[0]);const o=shuffle([f[1],...f[2]]);
  S.q={ans:f[1],opts:o};S.lock=0;$('ask').innerHTML=f[0];$('opts').innerHTML=o.map((x,i)=>`<button class="ob" data-i="${i}">${esc(x)}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function answer(i){if(!S||S.lock||K.mode!=='play'||!S.q)return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];S.lock=1;S.q=null;
  bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.score+=15;K.great();K.toast('+15',800)}else{S.lives--;K.bad();K.toast(`Answer: ${q.ans}`,2200)}
  hud();later(()=>{if(!S)return;if(S.lives<=0||S.n>=LV[S.li].rounds)finish();else next()},ok?1000:2400)}
function finish(){if(!S)return;clear();const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Snake saver!':s.lives<=0?'Out of hearts':'You saved them all!',lines:`${s.right} ${s.right===1?'snake':'snakes'} saved.`});art()}
G.pause=()=>{};G.resume=()=>{};
K.boot(()=>{art()});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
