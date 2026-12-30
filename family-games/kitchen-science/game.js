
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
const TD=[['Which one is cold?','🍦','the ice cream',['☕','🍞']],['Which one is sour?','🍋','the lemon',['🍬','🍞']],['Which one is sweet?','🍯','the honey',['🍋','🧂']],
 ['Which one melts in the hot sun?','🧊','the ice',['🪨','🥄']],['What do we use to stir the dal?','🥄','a spoon',['🧦','🎈']],['Which one is hot? Don’t touch!','☕','the hot tea',['🍦','🧃']]];
const BK=[['🥄','You stir sugar into warm water and it seems to disappear. What happened?','It dissolved',['It melted into ice','It flew away','It turned into salt']],
 ['🧂','Which one dissolves in water?','Salt',['Sand','Pebbles','Rice grains']],
 ['🍫','Chocolate melts in the sun. Can that change be undone?','Yes, it hardens again when it cools',['No, never','Only if you add salt','Only in the dark']],
 ['🍳','You fry an egg. Can that change be undone?','No, a cooked egg can’t become raw again',['Yes, put it in the fridge','Yes, add water','Yes, stir it backwards']],
 ['🔥','Paper burns to ash. Can that change be undone?','No, the ash can’t turn back into paper',['Yes, add glue','Yes, freeze it','Yes, blow on it']],
 ['🥛','Which one is a liquid?','Milk',['An ice cube','A slice of bread','A spoon']],
 ['🫗','How can you get sand out of muddy water?','Pour it through a clean cloth to filter it',['Shake it harder','Add more sand','Put it in the sun for a minute']],
 ['🍞','What makes bread dough rise?','Yeast makes tiny bubbles of gas',['The oven blows air in','Salt pushes it up','The dough is scared']],
 ['🙏','Many Jains strain their drinking water through a cloth. Why?','To keep out dirt and tiny living beings',['To make it sweeter','To make it fizzy','To change its colour']]];
const GR=[['🍋','Lemon juice tastes sour because it is…','An acid',['A base','A metal','A gas']],
 ['🧼','Soap feels slippery because it is…','A base, also called an alkali',['An acid','A salt crystal','A sugar']],
 ['🟡','Turmeric paste touches soapy water. What colour does it turn?','Reddish brown',['Bright blue','Green','It stays yellow']],
 ['🫧','You mix baking soda with lemon juice. What are the bubbles?','Carbon dioxide gas',['Oxygen for breathing','Steam','Soap bubbles']],
 ['🍲','Why does a pressure cooker cook food faster?','Higher pressure makes water boil above 100 °C',['It adds extra fire','It cools the food first','It removes all the water']],
 ['⛰️','Why does water boil at a lower temperature high in the mountains?','The air pressure is lower',['The water is colder','The pots are smaller','There is more snow']],
 ['🍎','Why does a cut apple turn brown?','Its juices react with oxygen in the air',['It gets sunburnt','It is going to sleep','Ants bite it']],
 ['🍋','How can you slow down a cut apple going brown?','Squeeze a little lemon juice on it',['Add sugar','Put it in the sun','Shake it']],
 ['🫖','Many Jains drink water that has been boiled. What is one reason?','Boiling stops tiny living beings growing in it for many hours',['Boiled water is sweeter','It makes the water fizzy','It turns the water into milk']]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}

const G={key:'kitchen-science-1',name:'Kitchen science',
  levels:['Hot, cold, sweet, sour','Dissolving and changes','Acids, bases and pressure'],
  sub:s=>s.prog>=GOAL?'Your family has done every kitchen experiment':'Every right answer fills one more jar on the family science shelf',
  tally:s=>s.prog>=GOAL?`Your family ran ${s.prog} experiments`:s.prog?`${s.prog} of ${GOAL} jars filled`:'Who’ll start the first experiment?',
  learn:`<ul><li><b>Little one</b> finds what is hot, cold, sweet and sour in the kitchen, and learns never to touch hot things.</li><li><b>Big kid</b> learns what dissolves, which changes can be undone, like melting chocolate, and which can’t, like frying an egg, and how to filter water.</li>
<li><b>Grown-up</b> learns acids and bases with lemon, soap and turmeric, why pressure cookers cook faster, why cut apples go brown, and the science behind Jain water customs.</li></ul>
<p>Turmeric is a natural colour detector: it turns reddish brown with soap. Many Jains strain water through cloth and drink boiled water, to avoid harming tiny living beings.</p>
<p>Try the turmeric test with a grown-up: a dab of haldi paste on paper, then a drop of soapy water.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*6),c=['#ffd43b','#69db7c','#ff8787','#74c0fc','#b197fc','#ffa94d'];let h='<svg viewBox="0 0 300 200"><rect x="30" y="160" width="240" height="10" fill="#b35a00"/>';
  for(let i=0;i<6;i++){const x=45+i*38;h+=`<rect x="${x}" y="105" width="30" height="55" rx="6" fill="#fff" stroke="#b35a00" stroke-width="3"/><rect x="${x+3}" y="${i<k?118:157}" width="24" height="${i<k?39:0}" rx="4" fill="${c[i]}"/><rect x="${x-2}" y="98" width="34" height="9" rx="3" fill="#e67700"/>`}
  $('art').innerHTML=h+'</svg>';fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:6},{time:100,lives:3},{time:120,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[]};['big','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,cls,bcls){$('opts').className=cls||'';$('opts').innerHTML=o.map((x,i)=>`<button class="ob ${bcls||''}" data-i="${i}">${esc(String(x))}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function fresh(list,key){const left=list.filter(f=>!S.used.includes(key(f))),f=pick(left.length?left:list);S.used.push(key(f));return f}
function next(){S.n++;S.lock=0;S.t0=S.t;$('big').textContent='';let o;
  if(S.li===0){const f=fresh(TD,f=>f[0]);o=shuffle([f[1],...f[3]]);S.q={ans:f[1],opts:o,f};$('ask').textContent=f[0];say(f[0]);setOpts(o,'three','em');return}
  const f=fresh(S.li===1?BK:GR,f=>f[1]);o=shuffle([f[2],...f[3]]);$('big').textContent=f[0];S.q={ans:f[2],opts:o};$('ask').textContent=f[1];setOpts(o)}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say('Not that one. Try again!');return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<8?5:0))*m;S.score+=p;K.great();if(S.li===0)say(`Yes, ${q.f[2]}!`);else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,2700)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?(S.li===0?1400:1100):2800)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Little scientist!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'experiment':'experiments'} done.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
