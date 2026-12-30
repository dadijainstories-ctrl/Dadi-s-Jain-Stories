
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

// The 24 Tirthankaras of this time cycle and their emblems (lanchhan). Where the Shvetambar and Digambar traditions differ, both are given.
const TT=[[1,'Rishabhdev','Bull','bull'],[2,'Ajitnath','Elephant','elephant'],[3,'Sambhavnath','Horse','horse'],[4,'Abhinandannath','Monkey','monkey'],
 [5,'Sumatinath','Water bird','bird','Traditions name the bird differently: krauncha, goose or flamingo.'],[6,'Padmaprabha','Red lotus','lotusr'],[7,'Suparshvanath','Swastika','swastika'],
 [8,'Chandraprabha','Crescent moon','moon'],[9,'Suvidhinath','Crocodile','croc','Also called Pushpadant. The emblem is a makara, a crocodile-like water creature.'],
 [10,'Shitalnath','Shrivatsa or wish-tree',['shrivatsa','kalpa'],'Shvetambar: the Shrivatsa mark. Digambar: the Kalpavriksha, a wish-fulfilling tree.'],[11,'Shreyansnath','Rhinoceros','rhino'],
 [12,'Vasupujya','Buffalo','buffalo'],[13,'Vimalnath','Boar','boar'],[14,'Anantnath','Falcon or porcupine',['falcon','porcupine'],'Shvetambar: a falcon. Digambar: a porcupine.'],
 [15,'Dharmanath','Vajra','vajra','A vajra is a thunderbolt.'],[16,'Shantinath','Deer','deer'],[17,'Kunthunath','Goat','goat'],[18,'Aranath','Nandyavarta or fish',['nandy','fish'],'Shvetambar: the Nandyavarta, a nine-cornered swastika pattern. Digambar: a fish.'],
 [19,'Mallinath','Kalash','kalash','A kalash is a water pot.'],[20,'Munisuvrat','Tortoise','tortoise'],[21,'Naminath','Blue lotus','lotusb'],[22,'Neminath','Conch','conch'],[23,'Parshvanath','Snake','snake'],[24,'Mahavir','Lion','lion']]
 .map(([n,name,em,ic,note])=>({n,name,em,ic,note}));
const SURE=TT.filter(t=>!t.note||t.n===9||t.n===15||t.n===19);   // emblems every tradition agrees on
const ord=n=>n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th');
const icon=t=>Array.isArray(t.ic)?`<span class="two">${t.ic.map(i=>`<svg aria-hidden="true"><use href="#e-${i}"/></svg>`).join('')}</span>`:`<svg aria-hidden="true"><use href="#e-${t.ic}"/></svg>`;
const icon1=t=>`<svg aria-hidden="true"><use href="#e-${Array.isArray(t.ic)?t.ic[0]:t.ic}"/></svg>`;
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.92;speechSynthesis.speak(u)}catch(e){}}

const G={key:'tirthankara-emblems-1',name:'Tirthankara emblems',
  levels:['Find the matching pictures','Match each emblem to its name','Quick quiz on all 24'],
  sub:s=>lit(s)>=24?'All 24 lamps are lit. Well done!':'Every emblem you learn lights a lamp',
  tally:s=>{const n=lit(s);return n>=24?'Your family learned all 24 emblems':n?`${n} of 24 lamps lit`:'Who’s playing first?'},
  learn:`<p>A <b>Tirthankara</b> is a "ford-maker": a teacher who crosses the river of rebirth and shows others the way. Jains honour 24 Tirthankaras in this half of the wheel of time, from Rishabhdev to Mahavir.</p>
<p>Their statues look much alike, so each has an emblem, or <b>lanchhan</b>, carved on the base. Next time you visit a temple, look below the statue to find out who it is.</p>
<ul>${TT.map(t=>`<li><b>${t.n}. ${t.name}</b>: ${t.em.toLowerCase()}${t.note?`. <i>${t.note}</i>`:''}</li>`).join('')}</ul>
<small>The little-one and big-kid games use only the emblems that both traditions share. The grown-up quiz shows both where they differ.</small>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:ring};
const K=makeKit(G);
const lit=s=>(s.lit||[]).length;

/* ---------- ring of 24 lamps (the menu picture) ---------- */
function ring(){const L=new Set(K.save.lit||[]),R=150;
  let h=`<svg viewBox="-200 -200 400 400"><defs><radialGradient id="gl"><stop offset="0" stop-color="#ffd76a" stop-opacity=".9"/><stop offset="1" stop-color="#ffd76a" stop-opacity="0"/></radialGradient></defs>`;
  h+=`<circle r="${R}" fill="none" stroke="#e0b45a" stroke-opacity=".35" stroke-width="2" stroke-dasharray="4 8"/>`;
  TT.forEach((t,i)=>{const a=-Math.PI/2+i*T/24,x=Math.cos(a)*R,y=Math.sin(a)*R,on=L.has(t.n);
    h+=`<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">${on?`<circle r="30" fill="url(#gl)"/>`:''}<path d="M-14 4q14 14 28 0z" fill="${on?'#e0a040':'#5a6688'}"/><path d="M0 4q-7-6 0-18 7 12 0 18z" fill="${on?'#ffcf5a':'#3a4670'}"/>
    ${on?`<use href="#e-${Array.isArray(t.ic)?t.ic[0]:t.ic}" x="-11" y="8" width="22" height="22"/>`:`<text y="24" text-anchor="middle" font-size="12" font-weight="800" fill="#8a96bb">${t.n}</text>`}</g>`});
  const n=L.size;h+=`<use href="#e-back" x="-46" y="-70" width="92" height="92"/><text class="rn" y="44" text-anchor="middle" fill="#fff6e2">${n}/24</text><text y="68" text-anchor="middle" font-size="15" font-weight="800" fill="#e0b45a">lamps lit</text></svg>`;
  $('ring').innerHTML=h;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||130,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--rt',(t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',()=>{fit();if(S&&S.li<2)layout()});

/* ---------- rounds ---------- */
let S=null,tick=0;
const LV=[{time:0},{time:90},{time:75,lives:3}];
function begin(i){S={li:i,t:0,score:0,lives:LV[i].lives||0,streak:0,found:0,board:0,newLit:new Set(),open:[],lock:0,q:null,qn:0};
  $('grid').hidden=i===2;$('quiz').hidden=i!==2;if(i<2)deal();else nextQ();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:S.found/7,S.lives,L.lives||0)}
function learnt(t){if(!(K.save.lit||[]).includes(t.n))S.newLit.add(t.n)}
function deal(){
  S.board++;S.open=[];S.lock=0;let cards;
  if(S.li===0){const n=S.board===1?3:4,pick=shuffle(SURE).slice(0,n);cards=shuffle(pick.flatMap(t=>[{t,k:'e'},{t,k:'e'}]))}
  else{const pick=shuffle(SURE).slice(0,6);cards=shuffle(pick.flatMap(t=>[{t,k:'e'},{t,k:'n'}]))}
  S.cards=cards;
  $('grid').innerHTML=cards.map((c,i)=>`<button class="cd" data-i="${i}" data-n="${c.t.n}" aria-label="Card ${i+1}, face down"><div><div class="b"><svg aria-hidden="true"><use href="#e-back"/></svg></div><div class="f">${c.k==='e'?`${icon1(c.t)}<span>${c.t.em}</span>`:`<i>${ord(c.t.n)}</i><b>${c.t.name}</b>`}</div></div></button>`).join('');
  $('grid').querySelectorAll('.cd').forEach(b=>b.onclick=()=>flip(+b.dataset.i,b));layout()}
function layout(){const n=S.cards.length,cols=n<=6?3:4,rows=Math.ceil(n/cols),bw=$('board').clientWidth-24||innerWidth-24,bh=($('board').clientHeight||innerHeight-90)-10,gap=10;
  const cw=Math.min((bw-gap*(cols-1))/cols,((bh-gap*(rows-1))/rows)*.75,150);$('grid').style.gridTemplateColumns=`repeat(${cols},${Math.floor(cw)}px)`}
function flip(i,b){
  if(!S||K.mode!=='play'||S.lock)return;const c=S.cards[i];if(c.done||S.open.includes(i))return;
  b.classList.add('up');b.setAttribute('aria-label',c.k==='e'?c.t.em:c.t.name);S.open.push(i);K.fx([7],'sine',.08);
  if(S.open.length<2)return;
  const [a,z]=S.open.map(j=>S.cards[j]),ok=a.t.n===z.t.n&&(S.li===0||a.k!==z.k),bs=S.open.map(j=>$('grid').children[j]);
  if(ok){a.done=z.done=1;bs.forEach(x=>{x.classList.add('done');x.classList.remove('up')});S.open=[];S.found++;learnt(a.t);
    const p=S.li===0?1:10+(S.streak>0?5:0);S.streak++;S.score+=p;K.great();
    K.toast(`${a.t.em}: ${a.t.name}`,1500);say(`The ${a.t.em.toLowerCase()} is the sign of ${a.t.name}, the ${ord(a.t.n)} Tirthankara.`);hud();
    if(S.cards.every(c=>c.done)){S.lock=1;setTimeout(()=>{if(!S)return;if(S.li===0&&S.board>=2)finish();else deal()},1300)}}
  else{S.streak=0;S.lock=1;K.fx([0,-2],'sine',.06);bs.forEach(x=>x.classList.add('bad'));
    setTimeout(()=>{bs.forEach(x=>{x.classList.remove('up','bad');x.setAttribute('aria-label','Card, face down')});if(S){S.open=[];S.lock=0}},S.li===0?900:1000)}
}
function nextQ(){
  S.qn++;const t=pick(TT.filter(x=>!S.q||x!==S.q.t)),rev=S.qn>3&&Math.random()<.45,others=shuffle(TT.filter(x=>x!==t)).slice(0,3),opts=shuffle([t,...others]);
  S.q={t,rev,opts,t0:S.t,lim:Math.max(5,9-S.qn*.2),done:0};
  if(rev){$('qcard').innerHTML=`<small>${ord(t.n)} Tirthankara</small><b>${t.name}</b>`;$('qq').textContent='Which is this Tirthankara’s emblem?';
    $('opts').innerHTML=opts.map((o,i)=>`<button class="op" data-i="${i}">${icon1(o)}<span>${o.em}</span></button>`).join('')}
  else{$('qcard').innerHTML=`${icon(t)}<b>${t.em}</b>${t.note&&Array.isArray(t.ic)?`<small>${t.note}</small>`:''}`;$('qq').textContent='Whose emblem is this?';
    $('opts').innerHTML=opts.map((o,i)=>`<button class="op" data-i="${i}">${o.name}</button>`).join('')}
  $('opts').querySelectorAll('.op').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function answer(i){const q=S.q;if(!q||q.done||K.mode!=='play')return;q.done=1;const ok=i>=0&&q.opts[i]===q.t,bs=[...$('opts').children];
  bs.forEach((b,j)=>{if(q.opts[j]===q.t)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.streak++;learnt(q.t);const m=Math.min(3,1+Math.floor(S.streak/5)),p=(10+(S.t-q.t0<3?5:0))*m;S.score+=p;S.found++;K.great();K.toast(`+${p}${m>1?` (${m}×)`:''}`,800)}
  else{S.streak=0;S.lives--;K.bad();K.toast(i<0?'Too slow!':`${q.t.em}: ${q.t.name}`,1600);say(`The ${q.t.em.toLowerCase()} is the sign of ${q.t.name}.`)}
  hud();setTimeout(()=>{if(!S)return;if(S.lives<=0||S.t>=LV[2].time)finish();else nextQ()},ok?700:1800)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  const add=[...s.newLit];K.save.lit=[...new Set([...(K.save.lit||[]),...add])].sort((a,b)=>a-b);
  K.end({score:s.score,added:add.length,title:s.li===0?'Hooray, all matched!':s.li===2&&s.lives<=0?'Out of hearts':'Time’s up!',
    lines:`${s.found} ${s.li===2?'right':s.found===1?'pair':'pairs'}`+(s.li===2?' answers':'')+'.'+(add.length?` ${add.length} new ${add.length===1?'lamp':'lamps'} lit!`:'')});
  K.save.prog=lit(K.save);K.store();ring()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'){const L=LV[S.li];
    if(L.time){S.t+=d;if(S.li===2&&S.q&&!S.q.done){const f=1-(S.t-S.q.t0)/S.q.lim;$('qring').firstElementChild.style.transform=`scaleX(${clamp(f,0,1)})`;if(f<=0)answer(-1)}
      if(S.t>=L.time&&!(S.li===2&&S.q&&S.q.done))finish();else if(++tick%6===0)hud()}}
  requestAnimationFrame(loop)}
K.boot(()=>{ring();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));
}
