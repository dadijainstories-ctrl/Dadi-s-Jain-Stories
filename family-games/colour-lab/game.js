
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
const THING={red:[['🍎','apple for the puja'],['🌹','rose'],['🚩','temple flag']],yellow:[['🍌','banana'],['🌼','marigold'],['🐥','chick']],green:[['🐸','frog'],['🍃','leaf'],['🦜','parrot']],
 blue:[['🐳','whale'],['🦚','peacock'],['🫐','blueberries']],orange:[['🍊','orange'],['🪔','lamp flame'],['🦊','fox']],purple:[['🍇','grapes'],['🍆','brinjal'],['☂️','umbrella']]};
const FLAG={red:'Red on the Jain flag stands for the Siddhas.',yellow:'Yellow on the Jain flag stands for the Acharyas.',green:'Green on the Jain flag stands for the Upadhyayas.',blue:'Dark blue on the Jain flag stands for the monks and nuns.'};
const HEX={red:'#e53935',yellow:'#fdd835',blue:'#1e88e5',green:'#43a047',orange:'#fb8c00',purple:'#8e24aa',brown:'#795548',pink:'#f48fb1',grey:'#9e9e9e',white:'#ffffff',black:'#212121',light_blue:'#90caf9'};
const MIX=[['red','yellow','orange'],['blue','yellow','green'],['red','blue','purple'],['red','white','pink'],['black','white','grey'],['blue','white','light_blue']];
const nm=c=>c.replace('_',' ');
function blobs(a,b,q){return `<svg viewBox="0 0 260 110"><circle cx="45" cy="55" r="36" fill="${HEX[a]}" stroke="#0002" stroke-width="3"/><text x="100" y="66" font-size="34" font-weight="800" text-anchor="middle">+</text><circle cx="155" cy="55" r="36" fill="${HEX[b]}" stroke="#0002" stroke-width="3"/><text x="215" y="66" font-size="34" font-weight="800" text-anchor="middle">= ?</text></svg>`}
const QS=[['The Jain flag has five colours for the five supreme beings of the Navkar Mantra. Which colour stands for the Arihantas?','White',['Red','Yellow','Green']],
 ['On the Jain flag, which colour stands for the Siddhas, the liberated souls?','Red',['White','Green','Dark blue']],
 ['On the Jain flag, which colour stands for the monks and nuns?','Dark blue',['Yellow','Red','White']],
 ['Jain texts give each Tirthankara a body colour. How many are described as golden?','16',['24','2','8']],
 ['Which two Tirthankaras are described as red in colour?','Padmaprabha and Vasupujya',['Rishabhdev and Mahavira','Parshvanath and Neminath','Shantinath and Kunthunath']],
 ['Which two Tirthankaras are described as white in colour?','Chandraprabha and Pushpadanta',['Mallinath and Munisuvrata','Ajitnath and Sambhavnath','Neminath and Parshvanath']],
 ['Jain teaching describes six leshyas, colours of the soul’s state of mind. Which colour is the purest?','White (shukla)',['Black (krishna)','Blue (nila)','Grey (kapota)']],
 ['In the famous leshya story, six travellers see a fruit tree. The kindest one only picks up fruit that has fallen. Which leshya colour does that show?','White, the purest',['Black, the darkest','Blue','Grey']],
 ['What are the colours of the rainbow, in order?','Red, orange, yellow, green, blue, indigo, violet',['Red, yellow, blue, green, orange, violet, indigo','Violet, red, green, yellow, blue, orange, indigo','Blue, red, yellow, green, orange, violet, indigo']],
 ['What does a glass prism do to white sunlight?','Splits it into all the colours of the rainbow',['Turns it black','Makes it hotter only','Turns it all red']],
 ['Why does the sky look blue on a clear day?','Air scatters blue light from the sun more than other colours',['The sky reflects the sea','Space is painted blue','Clouds are blue inside']],
 ['About how fast does light travel?','About 3,00,000 km (300,000 km) every second',['About 300 km every hour','About 3 km every second','Exactly as fast as sound']],
 ['About how long does sunlight take to reach the Earth?','About 8 minutes',['About 8 seconds','About 8 hours','About 8 days']],
 ['Mixing red, green and blue light together makes which colour?','White',['Black','Brown','Purple']],
 ['Why does a red apple look red?','It reflects red light and soaks up the other colours',['It makes its own red light','It reflects every colour','Our eyes paint it red']],
 ['Which are usually called the three primary colours of paint?','Red, yellow and blue',['Green, orange and purple','Black, white and grey','Pink, brown and gold']],
 ['Which colours are called warm colours?','Red, orange and yellow',['Blue, green and purple','Black and white','Grey and silver']],
 ['On a hot day, which T-shirt keeps you cooler in the sun?','A white one',['A black one','A dark blue one','They are all the same']]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));

const G={key:'colour-lab-1',name:'Colours of the Jain flag',
  levels:['Find the colour','Mix the paints','The Jain flag, the leshyas and light'],
  sub:s=>s.prog>=GOAL?'Your family painted a full rainbow':'Every right answer adds a drop of paint to the family rainbow',
  tally:s=>s.prog>=GOAL?`Your family mixed ${s.prog} colours`:s.prog?`${s.prog} of ${GOAL} drops of paint`:'Who’s painting first?',
  learn:`<ul><li><b>Little one</b> finds something of the colour asked for, like a red temple flag or a yellow marigold, and hears what that colour means on the Jain flag.</li><li><b>Big kid</b> mixes colours for a rangoli: red and yellow make orange, blue and yellow make green, red and blue make purple. White makes colours lighter.</li>
<li><b>Grown-up</b> answers questions on the five colours of the Jain flag, the body colours of the Tirthankaras, the six leshyas, and how light and the rainbow work.</li></ul>
<p>The Jain flag’s five colours stand for the five supreme beings of the Navkar Mantra: white for the Arihantas, red for the Siddhas, yellow for the Acharyas, green for the Upadhyayas and dark blue for the monks and nuns.</p>
<p>Jain texts describe 16 Tirthankaras as golden, 2 as red, 2 as white and 2 as dark blue; the traditions differ on the colours of the other two.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),b=Math.round(n/GOAL*7),C=['#e53935','#fb8c00','#fdd835','#43a047','#1e88e5','#3949ab','#8e24aa'];let h='<svg viewBox="0 0 300 200"><path d="M40 170q-10-40 20-60" stroke="#8a5a2a" stroke-width="6" fill="none"/><ellipse cx="80" cy="150" rx="60" ry="38" fill="#f6e2c0" stroke="#8a5a2a" stroke-width="4"/><circle cx="70" cy="160" r="10" fill="#fff6ec"/>';
  for(let i=0;i<7;i++){const a=-2.6+i*.32,x=80+Math.cos(a)*40,y=150+Math.sin(a)*24;h+=`<circle cx="${x}" cy="${y}" r="8" fill="${i<b?C[i]:'#e8d8c0'}"/>`;const r=120-i*10;h+=`<path d="M${190-r*.6} 190A${r*.6} ${r*.6} 0 0 1 ${190+r*.6} 190" fill="none" stroke="${i<b?C[i]:'#eee'}" stroke-width="6"/>`}
  $('art').innerHTML=h+'</svg>';fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:90,lives:3},{time:90,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[],last:''};['big','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,lab,cls){$('opts').className=cls||'';$('opts').innerHTML=o.map((x,i)=>`<button class="ob" data-i="${i}">${lab(x)}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function next(){S.n++;S.lock=0;S.t0=S.t;$('big').innerHTML='';let q,a,o;
  if(S.li===0){const cs=Object.keys(THING);let c;do c=pick(cs);while(c===S.last);S.last=c;const right=pick(THING[c]);const others=shuffle(cs.filter(x=>x!==c)).slice(0,2).map(x=>pick(THING[x]));o=shuffle([right,...others]);
    S.q={ans:right[1],opts:o.map(x=>x[1])};$('ask').innerHTML=`Find something ${c}!${FLAG[c]?`<small>${FLAG[c]}</small>`:''}`;say(`Can you find something ${c}?`);setOpts(o,x=>`<b>${x[0]}</b>${x[1]}`,'three');return}
  if(S.li===1){const r=Math.random();
    if(r<.6){const m=pick(MIX),sw=Math.random()<.5;$('big').innerHTML=blobs(sw?m[1]:m[0],sw?m[0]:m[1]);a=m[2];q=`Mixing colours for the Diwali rangoli: what colour do ${nm(m[0])} and ${nm(m[1])} make?`;o=[a,...shuffle(['orange','green','purple','pink','grey','brown','light_blue'].filter(x=>x!==a)).slice(0,3)];
      S.q={ans:a,opts:shuffle(o)};$('ask').innerHTML=q;setOpts(S.q.opts,x=>`<i style="background:${HEX[x]}"></i>${nm(x)}`);return}
    else if(r<.8){const m=pick(MIX.slice(0,3));a=m[1];q=`${nm(m[0])[0].toUpperCase()+nm(m[0]).slice(1)} and which colour make ${m[2]}?`;o=['red','yellow','blue','white'].filter(x=>x!==m[0]);S.q={ans:a,opts:o};$('ask').innerHTML=q;setOpts(o,x=>`<i style="background:${HEX[x]}"></i>${nm(x)}`);return}
    else{const warm=Math.random()<.5;a=warm?pick(['red','orange','yellow']):pick(['blue','green','purple']);q=`Which of these is a ${warm?'warm':'cool'} colour?`;o=[a,...shuffle(warm?['blue','green','purple']:['red','orange','yellow']).slice(0,2)];S.q={ans:a,opts:shuffle(o)};$('ask').innerHTML=q;setOpts(S.q.opts,x=>`<i style="background:${HEX[x]}"></i>${x}`,'three');return}}
  if(Math.random()<.15){const t=pick([2,3,4,5]);a=`${(300000*t).toLocaleString('en-IN')} km`;q=`Light travels about 3,00,000 km every second. How far does it go in ${t} seconds?`;o=shuffle([a,`${(300000+t).toLocaleString('en-IN')} km`,`${(30000*t).toLocaleString('en-IN')} km`,`${(3000000*t).toLocaleString('en-IN')} km`]);S.q={ans:a,opts:o};$('ask').innerHTML=q;setOpts(o,x=>esc(x));return}
  const J=QS.slice(0,8),left0=(Math.random()<.65?J:QS).filter(f=>!S.used.includes(f[0])),f=pick(left0.length?left0:QS);S.used.push(f[0]);q=f[0];a=f[1];o=shuffle([f[1],...f[2]]);S.q={ans:a,opts:o};$('ask').innerHTML=q;setOpts(o,x=>esc(x))}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say(`The ${q.opts[i]} is a different colour. Try again!`);return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<6?5:0))*m;S.score+=p;K.great();if(S.li===0)say(`Yes! The ${q.ans}!`);else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${nm(q.ans)}`,2200)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?1100:2400)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Colour detective!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'drop':'drops'} of paint for the family rainbow.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
