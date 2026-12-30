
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
const YES='🔌 Needs electricity',NO='🙅 No electricity';
const TD=[['🪔','a ghee lamp for the aarti',0],['🔔','a temple bell',0],['📿','a mala',0],['🐚','a conch shell',0],['📚','a book of Jain stories',0],['🚲','a bicycle',0],['📺','a television',1],['💡','an electric bulb',1],['📱','a phone',1],['🔦','a torch',1],['🌀','a fan',1],['💻','a laptop',1]];
const COND=['a copper wire','a steel spoon','aluminium foil','an iron nail','a brass key'];
const INS=['a plastic ruler','a rubber band','a wooden spoon','a glass marble','a cotton sock','a paper straw'];
const BK=[['Why do Jain families try to switch off lights and fans they are not using?','Using less harms fewer living beings and wastes less, as ahimsa and aparigraha teach',['Lights are bad luck','Fans scare away birds','The temple asks for the bill']],
 ['What do Jains light for the evening aarti in the temple?','A lamp with a cotton wick in ghee',['A bonfire','A torch with batteries','Fireworks']],
['Is it safe to touch a plug or switch with wet hands?','No, water can carry electricity to you',['Yes, water stops electricity','Only if the water is cold','Only with one hand']],
 ['What does a switch do in a circuit?','It opens or closes the gap so electricity can flow or stop',['It makes the battery bigger','It changes the colour of the light','It cools the wires']],
 ['Which of these saves electricity at home?','Switching off lights when you leave a room',['Leaving the fridge door open','Charging a full phone all night','Leaving the TV on standby all day']],
 ['What is the job of a battery in a circuit?','It pushes electricity around the circuit',['It makes light','It stops the electricity','It keeps the wires cool']],
 ['Why are electric wires covered in plastic?','Plastic does not let electricity through, so it keeps us safe',['To make them colourful','To make them heavier','So they bend less']]];
const GR=[['In Jain teaching, fire itself is made of one-sensed living beings. What are they called?','Tejaskaya (fire-bodied) beings',['Apkaya (water-bodied) beings','Vayukaya (air-bodied) beings','Vanaspatikaya (plant) beings']],
 ['Many Jain monks and nuns walk only by daylight and do not use torches. Why?','A flame or electric light counts as fire, which holds tiny living beings',['Torches are too heavy','They like the dark','Torches are not allowed on roads']],
['What unit is electrical power measured in?','Watts',['Litres','Metres','Grams']],['A solar panel turns what into electricity?','Sunlight',['Wind','Moonlight','Rain']],
 ['Why do LED bulbs save money compared with old filament bulbs?','They turn more of the electricity into light and less into heat',['They are smaller','They only work in daytime','They run on water']],
 ['Which of these is a renewable source of electricity?','Wind',['Coal','Oil','Natural gas']],['What is lightning?','A giant spark of electricity in the sky',['Burning gas','Light from the sun bouncing','Hot rain']],
 ['An electric current is a flow of what tiny particles?','Electrons',['Atoms of air','Water drops','Grains of sand']],
 ['What does a fuse or circuit breaker do?','Cuts the power if too much current flows',['Makes the lights brighter','Stores electricity','Changes the voltage']],
 ['Who flew a kite in a storm to show that lightning is electricity?','Benjamin Franklin',['Isaac Newton','Albert Einstein','Galileo Galilei']],
 ['What measures how much electricity a home uses?','An electricity meter',['A thermometer','A barometer','A speedometer']],
 ['Why do many Jain monks and nuns avoid using electric lights?','They see electricity as a form of fire, which Jain teaching counts as tiny living beings',['Electricity is too expensive','Lights hurt their eyes','They only travel at night']]];
function circuit(state){// state: closed, open, gap
  const sw=state==='open'?'<line x1="250" y1="110" x2="282" y2="86" stroke="#231d06" stroke-width="6" stroke-linecap="round"/>':'<line x1="250" y1="110" x2="290" y2="110" stroke="#231d06" stroke-width="6" stroke-linecap="round"/>';
  const top=state==='gap'?'<path d="M60 40H140M200 40H290" stroke="#c0392b" stroke-width="6" fill="none"/><text x="170" y="34" font-size="22" text-anchor="middle">✂️</text>':'<path d="M60 40H290" stroke="#c0392b" stroke-width="6" fill="none"/>';
  return `<svg viewBox="0 0 340 220" aria-label="circuit">${top}<path d="M290 40V110M290 110V180H60V130M60 90V40" stroke="#c0392b" stroke-width="6" fill="none"/>${sw}<circle cx="250" cy="110" r="6" fill="#231d06"/><circle cx="290" cy="110" r="6" fill="#231d06"/>
  <rect x="44" y="90" width="32" height="40" rx="5" fill="#2e86de"/><rect x="54" y="84" width="12" height="7" fill="#2e86de"/><text x="60" y="116" font-size="16" font-weight="800" fill="#fff" text-anchor="middle" font-family="Nunito,sans-serif">+</text>
  <circle cx="170" cy="180" r="20" fill="#fffbe6" stroke="#231d06" stroke-width="4"/><path d="M160 180q10-14 20 0" stroke="#231d06" stroke-width="3" fill="none"/><text x="318" y="116" font-size="14" font-weight="800" fill="#231d06" font-family="Nunito,sans-serif" text-anchor="middle">switch</text></svg>`}
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}

const G={key:'light-it-up-1',name:'Lamps and light',
  levels:['Needs electricity?','Circuits and safety','Energy and Jain care with fire'],
  sub:s=>s.prog>=GOAL?'Your family lit up the whole street':'Every right answer lights a lamp on the family street',
  tally:s=>s.prog>=GOAL?`Your family lit ${s.prog} lamps`:s.prog?`${s.prog} of ${GOAL} lamps lit`:'Who’ll light the first lamp?',
  learn:`<ul><li><b>Little one</b> sorts things that need electricity from things that don’t, like the ghee lamp for the aarti and the temple bell.</li><li><b>Big kid</b> decides whether a circuit lights the bulb, finds which materials let electricity through, and learns why Jain families switch off what they are not using.</li>
<li><b>Grown-up</b> works out energy use and cost, and learns why Jain teaching counts fire as tiny living beings, called tejaskaya, and why many monks and nuns avoid electric lights and torches.</li></ul>
<p>Energy used = power × time. A 100-watt bulb on for 10 hours uses 1 kilowatt-hour, the unit on an electricity bill.</p>
<p>Jain teaching sees fire, and so electricity, as home to one-sensed beings. Using less energy, and switching off what we don’t need, is a small, daily way to practise ahimsa and aparigraha.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*6);let h='<svg viewBox="0 0 300 200"><rect x="0" y="170" width="300" height="30" fill="#8a8aa0"/>';
  for(let i=0;i<6;i++){const x=30+i*48;h+=`<rect x="${x-3}" y="80" width="6" height="90" fill="#33307a"/><path d="M${x} 80q0-14 14-14" stroke="#33307a" stroke-width="5" fill="none"/>`;if(i<k)h+=`<circle cx="${x+16}" cy="72" r="18" fill="#ffd21f" opacity=".35"/>`;h+=`<circle cx="${x+16}" cy="72" r="7" fill="${i<k?'#ffd21f':'#cfcfe0'}"/>`}
  h+='</svg>';$('art').innerHTML=h;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:90,lives:3},{time:110,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[]};['big','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,bcls){$('opts').innerHTML=o.map((x,i)=>`<button class="ob ${bcls||''}" data-i="${i}">${esc(String(x))}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function fresh(list,key){const left=list.filter(f=>!S.used.includes(key(f))),f=pick(left.length?left:list);S.used.push(key(f));return f}
function fill(a,more){const s=new Set([a]);for(const x of shuffle(more))if(s.size<4&&x!==a)s.add(x);return shuffle([...s])}
function next(){S.n++;S.lock=0;S.t0=S.t;$('big').innerHTML='';let q,a,o;
  if(S.li===0){const f=fresh(TD,f=>f[1]);a=f[2]?YES:NO;S.q={ans:a,opts:[YES,NO],f};$('ask').innerHTML=`Does ${esc(f[1])} need electricity?`;$('big').textContent=f[0];say(`Does ${f[1]} need electricity?`);setOpts([YES,NO],'big');return}
  const r=Math.random();
  if(S.li===1&&r<.35||S.li===2&&r<.1){const st=pick(['closed','closed','open','gap']);a=st==='closed'?'Yes, it lights up':'No, it stays dark';q='Will the bulb light up?';$('big').innerHTML=circuit(st);o=['Yes, it lights up','No, it stays dark']}
  else if(S.li===1&&r<.65){if(Math.random()<.5){a=pick(COND);q='Which one lets electricity flow through it?';o=shuffle([a,...shuffle(INS).slice(0,3)])}else{a=pick(INS);q='Which one stops electricity, so it’s safe to hold?';o=shuffle([a,...shuffle(COND).slice(0,3)])}}
  else if(S.li===2&&r<.55){const w=pick([10,20,40,60,100,200,500,1000,1500,2000]),h=pick([1,2,4,5,10]);const wh=w*h;
    if(r<.33){const kwh=wh/1000;a=`${kwh} kWh`;q=`A ${w}-watt appliance in the temple office runs for ${h} ${h===1?'hour':'hours'}. How much energy does it use?`;const R=x=>+(+x).toFixed(4);o=fill(a,[`${wh} kWh`,`${R(kwh*10)} kWh`,`${R(kwh/10)} kWh`,`${w+h} kWh`])}
    else{const price=pick([8,10,12]),kwh=pick([2,3,5,10,15]),cur=pick(['₹','₱']);a=`${cur}${price*kwh}`;q=`Electricity for the pathshala costs ${cur}${price} per kWh. How much do ${kwh} kWh cost?`;o=fill(a,[`${cur}${price+kwh}`,`${cur}${price*kwh+price}`,`${cur}${price*kwh*10}`,`${cur}${price*(kwh-1)}`])}}
  else{const f=fresh(S.li===1?BK:(Math.random()<.45?GR.slice(0,3).concat(GR.slice(-1)):GR),f=>f[0]);q=f[0];a=f[1];o=shuffle([f[1],...f[2]])}
  S.q={ans:a,opts:o};$('ask').innerHTML=esc(q);setOpts(o)}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say(q.f[2]?'Hmm, does it plug in or need charging? Try again!':'Hmm, it works without a plug or battery. Try again!');return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<8?5:0))*m;S.score+=p;K.great();if(S.li===0)say(q.f[2]?'Yes! It needs electricity.':'Yes! No electricity needed.');else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,2400)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?(S.li===0?1400:1100):2500)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Bright spark!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'lamp':'lamps'} lit.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
