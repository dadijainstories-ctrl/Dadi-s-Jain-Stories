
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
// g compost, b recycle, r reuse or give away, s special drop-off
const ITEMS=[['🍌','Banana peel','g'],['🍎','Apple core','g'],['🥕','Carrot tops','g'],['🍂','Dry leaves','g'],['🍉','Melon rind','g'],['🌽','Corn cob','g'],['🥔','Potato peels','g'],['🌸','Old flowers','g'],
 ['📰','Newspaper','b'],['🥫','Empty tin can','b'],['📦','Cardboard box','b'],['🫙','Glass jar','b'],['✉️','Paper envelope','b'],['🗞️','Old magazine','b'],
 ['👕','Outgrown T-shirt','r'],['🧸','Teddy you’ve outgrown','r'],['📚','Books you’ve read','r'],['👟','Shoes that don’t fit','r'],['🧩','Puzzle with every piece','r'],
 ['🔋','Used battery','s'],['💡','Old light bulb','s'],['📱','Broken phone','s'],['💊','Old medicine','s']];
const BIN={g:['🌱','Compost','food and plants'],b:['♻️','Recycle','paper, cans, glass'],r:['🎁','Reuse or give','still useful'],s:['⚠️','Special drop-off','can harm water and soil']};
const TOD={g:['🌱','Green bin','food and leaves'],b:['♻️','Blue bin','paper, cans, jars']};
const QS=[['Reduce, reuse, recycle: which saves the most?','Reduce, using less in the first place',['Recycle','Reuse','They all save the same']],
 ['Why shouldn’t a greasy pizza box go in the paper recycling?','Food grease spoils recycled paper',['It is too big','Cardboard can’t be recycled','It is too light']],
 ['Why do batteries need a special drop-off, not the normal bin?','They can leak harmful chemicals into soil and water',['They are too heavy','They might be reused','They are made of paper']],
 ['Which of these can be recycled again and again without wearing out?','A glass jar',['A greasy paper plate','A chips packet','A used tissue']],
 ['What does composting turn food scraps into?','Rich soil for plants',['Plastic','Clean water','Paper']],
 ['Jain teaching counts earth, water, fire, air and plants as beings with one sense. Which habit is kind to water beings?','Using only the water you need',['Leaving taps running','Washing toys every hour','Pouring paint down the drain']],
 ['Which Jain vow fits buying less and owning less?','Aparigraha',['Ahimsa','Satya','Brahmacharya']],
 ['Which is the best way to carry home groceries?','A cloth bag you use again and again',['A new plastic bag each time','A paper bag thrown away','Two plastic bags, one inside the other']]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));

const G={key:'sort-waste-1',name:'Clean river crew',
  levels:['Green bin or blue bin','Sort the waste','Reduce, reuse, recycle'],
  sub:s=>s.prog>=GOAL?'Your family river is sparkling clean':'Every right sort brings a fish back to the family river',
  tally:s=>s.prog>=GOAL?`Your family brought back ${s.prog} fish`:s.prog?`${s.prog} of ${GOAL} fish are back`:'Who’ll start the clean-up?',
  learn:`<ul><li><b>Little one</b> drops each thing in the green bin (food and leaves) or the blue bin (paper, cans and jars).</li>
<li><b>Big kid</b> sorts things into four bins before the time runs out: <b>compost</b> for food and plants, <b>recycle</b> for paper, cans and glass, <b>reuse or give</b> for things still useful, and <b>special drop-off</b> for batteries, bulbs, phones and medicine.</li>
<li><b>Grown-up</b> answers questions on reducing waste, with some waste maths.</li></ul>
<p>Rules differ from city to city, so check what your own area collects.</p>
<p>Jain teaching sees life even in earth, water, fire, air and plants, the one-sensed beings. Wasting less, and keeping harmful things out of soil and water, is a way of practising <b>ahimsa</b>. Owning less, <b>aparigraha</b>, means less waste in the first place.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),fish=Math.round(n/GOAL*12),junk=Math.max(0,6-Math.round(n/GOAL*6));
  let h=`<svg viewBox="0 0 300 240"><path d="M0 70q75-20 150 0t150 0v170H0z" fill="${n>=GOAL?'#4fb8e8':'#6aa8c0'}"/><path d="M0 70q75-20 150 0t150 0" fill="none" stroke="#fff" stroke-width="3" opacity=".6"/>
<path d="M0 64q40-30 80-6 30-26 70-4 40-24 80 0 40-22 70 4v-4H0z" fill="#5cb85c"/>`;
  for(let i=0;i<junk;i++){const x=30+i*44,y=120+(i%2)*50;h+=`<rect x="${x}" y="${y}" width="18" height="12" rx="2" fill="#8a8a7a" transform="rotate(${i*23} ${x+9} ${y+6})"/>`}
  for(let i=0;i<fish;i++){const x=24+(i%6)*46,y=104+Math.floor(i/6)*60+(i%2)*14,c=['#ff8a3c','#ffd34a','#ff5c7a'][i%3];h+=`<g transform="translate(${x} ${y})"><path d="M0 8q12-10 24 0q-12 10-24 0z" fill="${c}"/><path d="M24 8l8-6v12z" fill="${c}"/><circle cx="6" cy="7" r="1.6" fill="#12301e"/></g>`}
  $('art').innerHTML=h+'</svg>';fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:90,lives:3},{time:90,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[],last:''};['item','bins','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function bins(keys,map){document.body.style.setProperty('--n',keys.length);
  $('bins').innerHTML=keys.map(k=>`<button class="bin ${k}" data-k="${k}"><b>${map[k][0]}</b>${map[k][1]}<small>${map[k][2]}</small></button>`).join('');
  $('bins').querySelectorAll('.bin').forEach(b=>b.onclick=()=>sort(b.dataset.k))}
function next(){S.n++;S.lock=0;S.t0=S.t;
  if(S.li===2)return quiz();
  const pool=S.li===0?ITEMS.filter(x=>x[2]==='g'||x[2]==='b'):ITEMS;let it;do it=pick(pool);while(it[1]===S.last);S.last=it[1];
  S.q={ans:it[2],it};S.lim=S.li===1?Math.max(3.5,7-S.right*.15):0;
  $('ask').innerHTML=S.li===0?'Which bin does it go in?':'Sort it before time runs out!';
  $('item').innerHTML=`<div class="em">${it[0]}</div><div class="nm">${esc(it[1])}</div>`+(S.lim?'<div class="tm"><i></i></div>':'');
  if(S.n===1||!$('bins').children.length)S.li===0?bins(['g','b'],TOD):bins(['g','b','r','s'],BIN);
  [...$('bins').children].forEach(b=>b.classList.remove('ok','no'));
  if(S.li===0)say(`${it[1]}. Green bin or blue bin?`)}
function sort(k){if(!S||S.lock||K.mode!=='play'||S.li===2)return;const q=S.q,ok=k===q.ans,el=$('bins').querySelector(`[data-k="${k}"]`);
  if(S.li===0&&!ok){el.classList.remove('no');void el.offsetWidth;el.classList.add('no');K.fx([0,-3],'sine',.07);say('Try the other bin!');return}
  S.lock=1;const good=$('bins').querySelector(`[data-k="${q.ans}"]`);good.classList.add('ok');if(!ok)el.classList.add('no');
  if(ok){S.right++;S.streak++;const m=S.li===1?Math.min(3,1+Math.floor(S.streak/5)):1,p=S.li===0?1:(10+(S.t-S.t0<2.5?5:0))*m;S.score+=p;K.great();
    if(S.li===0)say(`Yes! ${q.it[1]} goes in the ${TOD[q.ans][1].toLowerCase()}!`);else K.toast(`+${p}`,700)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`${q.it[1]}: ${BIN[q.ans][1]}`,1800)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?(S.li===0?1300:650):1800)}
function timeout(){if(!S||S.lock)return;S.lock=1;S.lives--;S.streak=0;K.bad();$('bins').querySelector(`[data-k="${S.q.ans}"]`).classList.add('ok');K.toast(`Too slow! ${S.q.it[1]}: ${BIN[S.q.ans][1]}`,1800);hud();
  setTimeout(()=>{if(!S)return;if(S.lives<=0)finish();else next()},1800)}
function quiz(){let q,a,o;const r=Math.random();$('item').innerHTML='';$('bins').innerHTML='';
  if(r<.15){const k=pick([2,3,4,5]);a=`${k*52} kg`;q=`Your family composts about ${k} kg of food scraps a week. How much is that in a year of 52 weeks?`;o=[a,`${k*12} kg`,`${k*365} kg`,`${k*30} kg`]}
  else if(r<.3){const b=pick([3,4,5,6]);a=String(b*52);q=`A cloth bag saves ${b} plastic bags a week. How many bags does it save in a year of 52 weeks?`;o=[a,String(b*12),String(b*365),String(b+52)]}
  else if(r<.45){const t=pick([20,40,80,100]),pc=pick([25,50,75]);const c=t*pc/100;a=`${c}%`;q=`Out of ${t} things in a bin, ${c} could have been recycled. What percent is that?`;a=`${pc}%`;o=[a,`${c}%`,`${100-pc}%`,`${pc/5}%`]}
  else{const left=QS.filter(f=>!S.used.includes(f[0])),f=pick(left.length?left:QS);S.used.push(f[0]);q=f[0];a=f[1];o=[f[1],...f[2]]}
  o=shuffle([...new Set(o)]);S.q={ans:a,opts:o};$('ask').innerHTML=q;
  $('opts').innerHTML=o.map((x,i)=>`<button class="ob" data-i="${i}">${esc(x)}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function answer(i){if(!S||S.lock||K.mode!=='play'||S.li!==2)return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=Math.min(3,1+Math.floor(S.streak/4)),p=(10+(S.t-S.t0<8?5:0))*m;S.score+=p;K.great();K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,1800)}
  hud();setTimeout(()=>{if(!S)return;if(S.lives<=0)finish();else next()},ok?1000:2000)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Great sorting!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} fish came back to the family river.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;
    if(S.lim&&!S.lock){const f=1-(S.t-S.t0)/S.lim,bar=$('item').querySelector('.tm i');if(bar)bar.style.transform=`scaleX(${Math.max(0,f)})`;if(f<=0)timeout()}
    if(S&&S.t>=LV[S.li].time)finish();else if(++tick%6===0&&S)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
