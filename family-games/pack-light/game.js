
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
const TD=[['It’s bath time! What do we need?','🧼','soap',['🎈','🍕']],['It’s raining outside! What do we take?','☂️','an umbrella',['🕶️','🪁']],['Time to brush our teeth! What do we need?','🪥','a toothbrush',['🧦','🥁']],
 ['It’s cold and windy! What do we wear?','🧣','a scarf',['🩳','🏖️']],['Time to eat soup! What do we need?','🥄','a spoon',['✏️','⚽']],['Off to school! What do we carry?','🎒','a school bag',['🛁','🧸']],
 ['It’s bedtime! What do we need?','🛏️','a bed',['🚲','🍦']],['It’s dark! What helps us see?','🔦','a torch',['🎨','🧃']],['We’re thirsty! What do we drink?','💧','water',['🧱','🎺']]];
const NW=[['💧','A bottle of water','Need'],['💊','Medicine when you are ill','Need'],['🍚','Rice and dal for dinner','Need'],['🧥','A warm jacket in winter','Need'],['🏠','A safe home','Need'],['🪥','A toothbrush','Need'],
 ['🎮','A new video game','Want'],['🍭','A giant lollipop','Want'],['🧸','A tenth teddy bear','Want'],['📱','A newer phone when yours works','Want'],['👟','Shiny shoes when yours still fit','Want'],['🎆','A box of fireworks','Want']];
const IT=[['💧','water',1,5],['🍎','fruit',1,4],['🧥','jacket',2,4],['🩹','first-aid kit',1,5],['📚','big book',2,2],['🎮','game console',2,1],['🔦','torch',1,3],['🥾','spare shoes',2,2],['🧸','teddy',1,1],['🍫','chocolates',1,2],['☂️','umbrella',1,3],['🛏️','sleeping mat',3,4]];
const AP=[['What does aparigraha mean?','Owning and wanting only what you need',['Owning as much as you can','Never sharing your things','Buying something new every week']],
 ['Lay Jains may take a vow to set a limit on what they own. What is this vow called?','Parigraha parimana vrata, a limit on possessions',['Ahimsa vrata, no harm','Satya vrata, truth','Asteya vrata, no stealing']],
 ['What do Digambara Jain monks carry?','Only a peacock-feather whisk and a water pot',['A suitcase of clothes','A phone and a wallet','Nothing to eat or drink with ever']],
 ['Why do Jain monks and nuns walk from place to place with very few things?','So that nothing ties them down, and they harm less',['Because bags are not sold','To win races','Because they are always lost']],
 ['Which habit follows aparigraha best?','Give away a toy before you get a new one',['Keep every toy forever','Buy two of everything','Hide extra sweets in your room']],
 ['Which is the most useful thing to pack for a long walk on a hot day?','Water',['A big book','A game console','A teddy']],
 ['How does owning less help the Earth?','Less is made, shipped and thrown away',['It makes the Sun cooler','It stops the rain','It has no effect at all']],
 ['A wise traveller carries what?','What they need, and a little to share',['Everything they own','Nothing at all, not even water','Only things to show off']]];
const kg=n=>`${n} kg`;
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}

const G={key:'pack-light-1',name:'Pack light',
  levels:['What do we need?','Needs, wants and weights','Best bag and aparigraha'],
  sub:s=>s.prog>=GOAL?'Your family’s backpack reached the mountain top':'Every smart choice moves the family’s backpack one step up the hill',
  tally:s=>s.prog>=GOAL?`Your family made ${s.prog} smart choices`:s.prog?`${s.prog} of ${GOAL} steps up the hill`:'Who’ll pack the first bag?',
  learn:`<ul><li><b>Little one</b> picks the one thing we need for bath time, rain, bedtime and more.</li><li><b>Big kid</b> sorts needs from wants and adds weights to see what still fits in the bag.</li>
<li><b>Grown-up</b> chooses the most useful load that fits the bag, and learns about aparigraha.</li></ul>
<p>Aparigraha is the Jain idea of owning and wanting only what we need. Lay Jains may set themselves a limit on what they own, and Digambara monks carry only a peacock-feather whisk and a water pot. A lighter bag is easier to carry, and a life with fewer things leaves more room for people.</p>
<p>Before your next trip, let the children pack their own bag and weigh it together.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),x=40+n/GOAL*200,y=170-n/GOAL*120;
  $('art').innerHTML=`<svg viewBox="0 0 300 200"><path d="M20 180 L240 45 L280 180Z" fill="#d9b58a"/><path d="M225 55 L240 45 L255 60 L245 58 L240 64 L233 57Z" fill="#fff"/><text x="${x}" y="${y}" font-size="34" text-anchor="middle">🎒</text></svg>`;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:100,lives:3},{time:120,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[],last:''};['key','big','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,cls,bcls){$('opts').className=cls||'';$('opts').innerHTML=o.map((x,i)=>`<button class="ob ${bcls||''}" data-i="${i}">${esc(String(x))}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function setKey(items){$('key').innerHTML=items.map(x=>`<span>${esc(x)}</span>`).join('')}
function fresh(list,key){const left=list.filter(f=>!S.used.includes(key(f))),f=pick(left.length?left:list);S.used.push(key(f));return f}
function big(t,txt){$('big').className=txt?'txt':'';$('big').textContent=t}
function knap(){for(let tries=0;tries<200;tries++){const it=shuffle(IT).slice(0,4),L=3+Math.floor(Math.random()*3),subs=[];
    for(let m=1;m<16;m++){const s=it.filter((_,i)=>m>>i&1),w=s.reduce((a,x)=>a+x[2],0),v=s.reduce((a,x)=>a+x[3],0);subs.push({s,w,v})}
    const fit=subs.filter(x=>x.w<=L).sort((a,b)=>b.v-a.v),over=subs.filter(x=>x.w>L&&x.v>fit[0].v);
    if(fit.length<3||fit[0].v===fit[1].v)continue;const others=shuffle(fit.slice(1).filter(x=>x.v<fit[0].v)).slice(0,over.length?2:3);if(others.length<2)continue;
    const lab=x=>x.s.map(i=>i[0]).join(' ');const opts=[fit[0],...others];if(over.length)opts.push(pick(over));
    return{it,L,ans:lab(fit[0]),opts:shuffle(opts.map(lab)),best:fit[0]}}}
function next(){S.n++;S.lock=0;S.t0=S.t;setKey([]);big('');let q,a,o;
  if(S.li===0){const f=fresh(TD,f=>f[0]);o=shuffle([f[1],...f[3]]);S.q={ans:f[1],opts:o,f};$('ask').textContent=f[0];say(f[0]);setOpts(o,'three','em');return}
  let type;do type=pick(S.li===1?['nw','nw','room','sum']:['knap','knap','ap','ap','room']);while(type===S.last&&Math.random()<.6);S.last=type;
  if(type==='nw'){const f=fresh(NW,f=>f[1]);q=`${f[1]}: is it a need or a want?`;big(f[0]);a=f[2];o=['Need','Want']}
  else if(type==='sum'){const it=shuffle(IT).slice(0,3),t=it.reduce((x,i)=>x+i[2],0);setKey(it.map(i=>`${i[0]} ${i[1]} ${kg(i[2])}`));q='How heavy is the bag with all three things inside?';big(it.map(i=>i[0]).join(' + '));
    a=kg(t);const bad=new Set();while(bad.size<3){const d=t+pick([-2,-1,1,2,3]);if(d>0&&d!==t)bad.add(kg(d))}o=shuffle([a,...bad])}
  else if(type==='room'){const L=5+Math.floor(Math.random()*6),R=1+Math.floor(Math.random()*3),P=L-R,fitIt=pick(IT.filter(i=>i[2]<=R)),big3=shuffle(IT.filter(i=>i[2]>R)).slice(0,3);
    if(big3.length<3)return next();q=`The bag can hold ${kg(L)}. You have packed ${kg(P)}. Which one still fits?`;big(`${kg(P)} of ${kg(L)}`,1);a=`${fitIt[0]} ${fitIt[1]} ${kg(fitIt[2])}`;o=shuffle([a,...big3.map(i=>`${i[0]} ${i[1]} ${kg(i[2])}`)])}
  else if(type==='knap'){const k=knap();if(!k)return next();setKey(k.it.map(i=>`${i[0]} ${i[1]} ${kg(i[2])} ★${i[3]}`));q=`The bag holds ${kg(k.L)}. Which load fits and has the most stars for usefulness?`;a=k.ans;o=k.opts;S.q={ans:a,opts:o,why:`${a} weighs ${kg(k.best.w)} and has ${k.best.v} stars`}}
  else{const f=fresh(AP,f=>f[0]);q=f[0];a=f[1];o=shuffle([f[1],...f[2]]);big('🎒')}
  if(type!=='knap')S.q={ans:a,opts:o};$('ask').textContent=q;setOpts(o)}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say('Hmm, not that one. Try again!');return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<10?5:0))*m;S.score+=p;K.great();if(S.li===0)say(`Yes! We need ${q.f[2]}!`);else K.toast(q.why?`+${p}. ${q.why}`:`+${p}`,q.why?1600:800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(q.why?`Best: ${q.why}`:`Answer: ${q.ans}`,2600)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?(S.li===0?1400:(q.why?1600:1100)):2700)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Super packer!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} smart ${s.right===1?'choice':'choices'}.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
