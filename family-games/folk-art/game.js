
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
const WARLI='<svg viewBox="0 0 120 120"><rect width="120" height="120" rx="12" fill="#8b3a1e"/><g fill="#fff6ec" stroke="#fff6ec" stroke-width="3" stroke-linecap="round"><circle cx="60" cy="24" r="9"/><path d="M44 38 L76 38 L60 62Z"/><path d="M60 62 L44 86 L76 86Z"/><line x1="48" y1="44" x2="30" y2="60"/><line x1="72" y1="44" x2="90" y2="60"/><line x1="50" y1="86" x2="44" y2="108"/><line x1="70" y1="86" x2="76" y2="108"/></g></svg>';
const TD=[['Warli artists draw the sun with which shape?','⚪','a circle',['🔺','🟫']],['Warli artists draw mountains with which shape?','🔺','a triangle',['⚪','➖']],
 ['Which one do artists paint with?','🖌️','a paintbrush',['🍴','🔨']],['Which one holds lots of paint colours?','🎨','a palette',['🍳','🧺']],
 ['This Warli person’s body is made of which shape?','🔺','triangles',['⚪','⭐'],1],['Which one is a lovely painted pot?','🏺','the pot',['👟','📱']]];
const BK=[['🎨','Warli art, with white stick figures on a reddish-brown wall, comes from which state?','Maharashtra',['Kerala','Punjab','Assam']],
 ['🐟','Madhubani paintings, with bright colours, fish and peacocks and double-line borders, come from which state?','Bihar',['Gujarat','Goa','Sikkim']],
 ['🖊️','Kalamkari means “pen work”. Which state is it famous in?','Andhra Pradesh',['Rajasthan','Haryana','Mizoram']],
 ['📜','Pattachitra, cloth scroll paintings of stories, comes from which state?','Odisha',['Punjab','Kerala','Ladakh']],
 ['🐅','Gond art, which fills animals and trees with dots and lines, comes from which state?','Madhya Pradesh',['Tamil Nadu','West Bengal','Goa']],
 ['🔺','Warli artists draw almost everything with just a few shapes. Which ones?','Circles, triangles, squares and lines',['Stars and hearts only','Letters of the alphabet','Only wavy lines']],
 ['💃','What do Warli paintings often show in a big circle?','People dancing the tarpa dance together',['Cars racing','A cricket match','Robots']],
 ['🚌','Which Philippine vehicle is famous for bright paintings, chrome horses and colourful signs?','The jeepney',['The tram','The bullock cart','The ferry']]];
const GR=[['📜','Jain artists in Gujarat painted many illustrated copies of which holy text, often with red backgrounds and gold?','The Kalpasutra',['The Mahabharata','The Quran','The Bible']],
 ['👁️','A famous feature of old Jain manuscript paintings is that faces in profile often show…','The far eye sticking out beyond the face',['No eyes at all','Three eyes','Sunglasses']],
 ['🍃','Before paper, early Jain manuscripts were written and painted on what?','Palm leaves',['Glass','Plastic','Iron sheets']],
 ['🧵','T’nalak cloth is woven from abaca fibre by which people, called the dream weavers?','The T’boli of South Cotabato',['The Ifugao of Banaue','The Tausug of Sulu','The Ilocano of Vigan']],
 ['🧺','In the Philippines, what is a banig?','A hand-woven sleeping mat',['A kind of drum','A rice cake','A fishing boat']],
 ['🖼️','Which painter, famous for sunlit scenes of rural life, was named the first National Artist of the Philippines?','Fernando Amorsolo',['José Rizal','Juan Luna','Raja Ravi Varma']],
 ['🖼️','Which Indian painter of the 1800s is famous for paintings of gods and heroines, printed for homes across India?','Raja Ravi Varma',['Fernando Amorsolo','M. F. Husain','Leonardo da Vinci']],
 ['🖊️','In Kalamkari, what does kalam mean?','Pen',['Cloth','Gold','Elephant']]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}

const G={key:'folk-art-1',name:'Folk art trail',
  levels:['Shapes and paintbrushes','Art of India’s states','Jain manuscripts and Filipino weaving'],
  sub:s=>s.prog>=GOAL?'Your family has painted the whole village wall':'Every right answer paints one more figure on the family wall',
  tally:s=>s.prog>=GOAL?`Your family painted ${s.prog} figures`:s.prog?`${s.prog} of ${GOAL} figures painted`:'Who’ll paint the first figure?',
  learn:`<ul><li><b>Little one</b> finds the circle, triangle and square that Warli artists draw with, and picks the paintbrush and palette.</li><li><b>Big kid</b> matches Warli, Madhubani, Kalamkari, Pattachitra and Gond art to their states and styles, and meets the painted jeepney.</li>
<li><b>Grown-up</b> learns about Jain manuscript paintings of the Kalpasutra, T’nalak cloth of the T’boli dream weavers, banig mats, Fernando Amorsolo and Raja Ravi Varma.</li></ul>
<p>Warli art comes from Maharashtra and draws people as two triangles joined at the tips. Jain artists in Gujarat painted beautiful manuscripts of the Kalpasutra, the story of Mahavira’s life, with red backgrounds and gold.</p>
<p>Draw a Warli dance together with white chalk or paint on brown paper: circles for heads, triangles for bodies, lines for arms.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*8);let h='<svg viewBox="0 0 300 200"><circle cx="150" cy="105" r="80" fill="none" stroke="#fff6ec" stroke-width="2" stroke-dasharray="4 6"/>';
  for(let i=0;i<8;i++){const a=i/8*Math.PI*2,x=150+80*Math.cos(a),y=105+80*Math.sin(a),o=i<k?1:.25;h+=`<g transform="translate(${x},${y}) scale(.45)" opacity="${o}" fill="#fff6ec" stroke="#fff6ec" stroke-width="4"><circle cx="0" cy="-30" r="8"/><path d="M-14 -18 L14 -18 L0 2Z"/><path d="M0 2 L-14 24 L14 24Z"/><line x1="-12" y1="-14" x2="-26" y2="-2"/><line x1="12" y1="-14" x2="26" y2="-2"/></g>`}
  $('art').innerHTML=h+'<circle cx="150" cy="105" r="12" fill="#ffd166"/></svg>';fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:6},{time:100,lives:3},{time:120,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[]};['big','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,cls,bcls){$('opts').className=cls||'';$('opts').innerHTML=o.map((x,i)=>`<button class="ob ${bcls||''}" data-i="${i}">${esc(String(x))}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function fresh(list,key){const left=list.filter(f=>!S.used.includes(key(f))),f=pick(left.length?left:list);S.used.push(key(f));return f}
function next(){S.n++;S.lock=0;S.t0=S.t;$('big').innerHTML='';let o;
  if(S.li===0){const f=fresh(TD,f=>f[0]);if(f[4])$('big').innerHTML=WARLI;o=shuffle([f[1],...f[3]]);S.q={ans:f[1],opts:o,f};$('ask').textContent=f[0];say(f[0]);setOpts(o,'three','em');return}
  const f=fresh(S.li===1?BK:GR,f=>f[1]);o=shuffle([f[2],...f[3]]);$('big').textContent=f[0];if(f[1].startsWith('Warli artists draw almost'))$('big').innerHTML=WARLI;S.q={ans:f[2],opts:o};$('ask').textContent=f[1];setOpts(o)}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say('Not that one. Try again!');return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<8?5:0))*m;S.score+=p;K.great();if(S.li===0)say(`Yes, ${q.f[2]}!`);else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,2600)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?(S.li===0?1400:1100):2700)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Little artist!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'figure':'figures'} painted.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
