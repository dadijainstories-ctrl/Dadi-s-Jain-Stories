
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
const R='#9a2414',O='#ffb020',Y='#ffd24a',B='#3d7fc4',GN='#3a8f3a',BR='#8a5a2a';
const st=(w=4,c=R)=>`fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;
const PIC={
 sw:`<path d="M20 9q10 7 20 0" ${st(3)}/><circle cx="30" cy="4" r="2" fill="${R}"/><circle cx="22" cy="15" r="2.4" fill="${R}"/><circle cx="30" cy="15" r="2.4" fill="${R}"/><circle cx="38" cy="15" r="2.4" fill="${R}"/><path d="M30 22V54M14 38H46M30 22H44M46 38V52M30 54H16M14 38V24" ${st(4.5)}/>`,
 sr:`<path d="M30 12L48 30L30 48L12 30Z" ${st(3.5)}/><circle cx="30" cy="12" r="6" ${st(3)}/><circle cx="48" cy="30" r="6" ${st(3)}/><circle cx="30" cy="48" r="6" ${st(3)}/><circle cx="12" cy="30" r="6" ${st(3)}/><path d="M30 22L38 30L30 38L22 30Z" fill="${O}"/>`,
 na:`<path d="M30 30V12H48V22M30 30H48V48H38M30 30V48H12V38M30 30H12V12H22" ${st(4)}/><circle cx="30" cy="30" r="3" fill="${O}"/>`,
 va:`<path d="M12 30Q30 8 48 30Z" fill="${O}" stroke="${R}" stroke-width="2.5"/><path d="M12 33Q30 56 48 33Z" fill="${Y}" stroke="${R}" stroke-width="2.5"/><circle cx="30" cy="15" r="3" fill="${R}"/>`,
 bh:`<rect x="18" y="10" width="24" height="22" rx="6" fill="${O}" stroke="${R}" stroke-width="2.5"/><rect x="12" y="30" width="36" height="9" rx="3" fill="${R}"/><path d="M18 39L15 53M42 39L45 53" ${st(4)}/><rect x="16" y="26" width="28" height="5" rx="2" fill="${Y}"/>`,
 ka:`<path d="M30 12q-8-10-16-4q8 0 12 8M30 12q8-10 16-4q-8 0-12 8" fill="${GN}"/><circle cx="30" cy="13" r="6" fill="${BR}"/><rect x="23" y="18" width="14" height="6" rx="2" fill="${R}"/><circle cx="30" cy="38" r="15" fill="${O}" stroke="${R}" stroke-width="2.5"/><path d="M17 36h26" ${st(2.5)}/><circle cx="30" cy="42" r="3" fill="${R}"/>`,
 da:`<ellipse cx="30" cy="24" rx="14" ry="17" fill="#cfe8ff" stroke="${O}" stroke-width="4"/><path d="M24 16q4-4 8-3" ${st(2.5,'#fff')}/><rect x="27" y="40" width="6" height="16" rx="3" fill="${R}"/>`,
 mi:`<path d="M10 20q14-12 28 0q-14 12-28 0z" fill="${O}" stroke="${R}" stroke-width="2"/><path d="M38 20l9-7v14z" fill="${R}"/><circle cx="16" cy="19" r="2" fill="${R}"/><path d="M50 40q-14-12-28 0q14 12 28 0z" fill="${Y}" stroke="${R}" stroke-width="2"/><path d="M22 40l-9-7v14z" fill="${R}"/><circle cx="44" cy="39" r="2" fill="${R}"/>`,
 bg:`<circle cx="28" cy="38" r="14" fill="${Y}" stroke="${R}" stroke-width="2.5"/><path d="M38 30L52 18" ${st(4)}/><path d="M22 24h12v-6H22z" fill="${R}"/><path d="M16 30q-8 6 0 14" ${st(3)}/><circle cx="28" cy="15" r="3" fill="${R}"/>`,
 ta:`<path d="M12 32A18 18 0 0 1 48 32Z" fill="${O}" stroke="${R}" stroke-width="2.5"/><path d="M30 32L18 18M30 32L30 14M30 32L42 18" ${st(2)}/><rect x="28" y="32" width="4" height="24" rx="2" fill="${BR}"/>`,
 dh:`<path d="M18 6V56" ${st(4,BR)}/><path d="M18 9H48L41 18L48 27H18Z" fill="${O}" stroke="${R}" stroke-width="2.5"/><circle cx="18" cy="6" r="3" fill="${R}"/>`,
 su:`<rect x="14" y="10" width="32" height="5" rx="2" fill="${R}"/><path d="M18 15H42L34 31L42 47H18L26 31Z" fill="${O}" stroke="${R}" stroke-width="2.5"/><rect x="14" y="47" width="32" height="6" rx="2" fill="${R}"/>`,
 ch:`<path d="M30 6V56" ${st(3.5,BR)}/><path d="M20 16Q30 4 40 16Z" fill="${O}" stroke="${R}" stroke-width="2"/><path d="M15 26Q30 12 45 26Z" fill="${Y}" stroke="${R}" stroke-width="2"/><path d="M10 37Q30 20 50 37Z" fill="${O}" stroke="${R}" stroke-width="2"/>`,
 cm:`<rect x="27" y="36" width="6" height="20" rx="3" fill="${BR}"/><rect x="24" y="32" width="12" height="6" rx="2" fill="${R}"/><path d="M30 32C20 24 14 14 18 4M30 32C26 22 26 12 30 4M30 32C34 22 34 12 30 4M30 32C40 24 46 14 42 4" fill="none" stroke="#e8dcc8" stroke-width="5" stroke-linecap="round"/>`};
const svg=id=>`<svg viewBox="0 0 60 60" aria-label="${N[id][1]}">${PIC[id]}</svg>`;
const N={sw:['Swastika','good-luck sign','swastika','Its four arms stand for the four kinds of life a soul can be born into: heavenly, human, animal or plant, and hellish. The three dots are the three jewels, and the crescent is where freed souls rest.'],
 sr:['Shrivatsa','blessed mark','knot','A mark often carved on the chest of Tirthankara statues.'],
 na:['Nandavarta','nine-cornered swastika','big swastika','A swastika with nine corners. Its name means “turning of joy”.'],
 va:['Vardhamanaka','covered bowl','two bowls','Two bowls, one upside down on the other. Its name means “growing”: a wish for goodness and plenty to grow.'],
 bh:['Bhadrasana','throne','throne','A blessed seat, like the throne a Tirthankara sits on.'],
 ka:['Kalasha','full pot','pot','A full pot with leaves and a coconut, a sign of fullness and good fortune.'],
 da:['Darpana','mirror','mirror','A mirror, a reminder to look at your own true self.'],
 mi:['Mina-yugala','pair of fish','fish','Two fish, a sign of joy and freedom.'],
 bg:['Bhringara','water jug','jug','A jug with a spout, used to pour water in worship.'],
 ta:['Tala','fan','fan','A fan, an old sign of honour and comfort.'],
 dh:['Dhvaja','flag','flag','A flag, often read as victory over inner enemies like anger and greed.'],
 su:['Supratishtha','stand','stand','A stand or seat for holy things.'],
 ch:['Chhatra','parasol','umbrella','A parasol of honour. A Tirthankara is often shown under three of them.'],
 cm:['Chamara','fly-whisk','whisk','A whisk waved in honour, as heavenly beings beside a Tirthankara are shown doing.']};
const LIST={sv:['sw','sr','na','va','bh','ka','da','mi'],dg:['bg','ta','ka','dh','su','ch','da','cm']};
const TN={sv:'Shvetambar',dg:'Digambar'};
const tr=()=>K.save.trad||'sv',list=()=>LIST[tr()],ALL=Object.keys(N);
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const FACTS=[['What does “ashta” in Ashtamangala mean?','Eight',['Lucky','Golden','Holy']],
 ['What does “mangala” mean?','Auspicious, bringing good fortune',['Shining','Ancient','Round']],
 ['What do the four arms of the Jain swastika stand for?','The four kinds of life a soul can be born into',['The four seasons','Four rivers','Four meals a day']],
 ['What do the three dots above the Jain swastika stand for?','The three jewels: right faith, knowledge and conduct',['Morning, noon and night','Three Tirthankaras','Three festivals']],
 ['What does the crescent at the top of the Jain swastika stand for?','Siddhashila, where freed souls rest',['The moon on Diwali','A boat','Night time']],
 ['Which two symbols are in both the Shvetambar and Digambar lists?','Full pot and mirror',['Swastika and fish','Throne and fan','Flag and parasol']],
 ['A swastika looks the same after a quarter turn. How many degrees is a quarter turn?','90°',['45°','180°','360°']],
 ['How many quarter turns make one full turn?','4',['2','3','8']],
 ['Above a Tirthankara statue there are often parasols stacked in how many tiers?','3',['2','5','8']]];

const G={key:'ashtamangala-1',name:'Eight lucky symbols',
  levels:['Find the same picture','Memory match','Meanings and lists'],
  sub:s=>s.prog>=GOAL?'Your family’s puja plate is full of rice':'Every right answer adds rice to the family puja plate',
  tally:s=>s.prog>=GOAL?`Your family has put out ${s.prog} handfuls of rice`:s.prog?`${s.prog} of ${GOAL} handfuls of rice`:'Who’ll draw the first symbol?',
  learn:`<p>The <b>Ashtamangala</b> are eight auspicious symbols. “Ashta” means eight and “mangala” means bringing good fortune. Jains carve them in temples, draw them in rice during worship and paint them in holy books.</p>
<p>The two main Jain traditions list slightly different symbols. Tap the list button on the menu to switch.</p>
<p><b>Shvetambar:</b> ${LIST.sv.map(i=>`${N[i][0]} (${N[i][1]})`).join(', ')}.</p>
<p><b>Digambar:</b> ${LIST.dg.map(i=>`${N[i][0]} (${N[i][1]})`).join(', ')}.</p>
<ul><li><b>Little one</b> finds the same picture.</li><li><b>Big kid</b> plays memory, matching each symbol to its name.</li><li><b>Grown-up</b> answers questions on meanings, the two lists and symmetry.</li></ul>
<p>The meanings here are common explanations. Teachers sometimes explain the symbols in other ways too.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
const tb=document.createElement('button');tb.id='trad';$('menu').insertBefore(tb,$('learnbtn'));
const tUI=()=>{tb.textContent=`Symbol list: ${TN[tr()]} (tap to change)`};
tb.onclick=()=>{K.save.trad=tr()==='sv'?'dg':'sv';K.store();tUI();K.show('menu')};
function art(){tUI();const n=Math.min(K.save.prog,GOAL),lit=Math.round(n/GOAL*8),L=list();
  let h=`<svg viewBox="0 0 300 260"><ellipse cx="150" cy="134" rx="128" ry="112" fill="#d9a441" stroke="#9a6a20" stroke-width="5"/><ellipse cx="150" cy="134" rx="112" ry="96" fill="#f2c45a"/>`;
  for(let i=0;i<n;i++){const a=i*2.4,r=8+Math.sqrt(i)*7.5;h+=`<ellipse cx="${150+Math.cos(a)*r}" cy="${134+Math.sin(a)*r*.85}" rx="3" ry="1.6" fill="#fffaf0" transform="rotate(${i*37} ${150+Math.cos(a)*r} ${134+Math.sin(a)*r*.85})"/>`}
  L.forEach((id,i)=>{const a=i/8*Math.PI*2-Math.PI/2,x=150+Math.cos(a)*92-15,y=134+Math.sin(a)*78-15;h+=`<g transform="translate(${x} ${y}) scale(.5)" opacity="${i<lit?1:.28}"><circle cx="30" cy="30" r="30" fill="#fff"/>${PIC[id]}</g>`});
  $('art').innerHTML=h+'</svg>';fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:150},{time:90,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[],last:''};
  $('big').innerHTML='';$('grid').innerHTML='';$('opts').innerHTML='';$('opts').className='';
  if(i===1)deal();else next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,pic){$('opts').className=o.length===3?'three':'';
  $('opts').innerHTML=o.map((x,i)=>`<button class="ob" data-i="${i}">${pic?svg(x):esc(x)}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function next(){S.n++;S.lock=0;S.t0=S.t;let q,a,o,pic=0,big='';const L=list();
  if(S.li===0){let k;do k=pick(L);while(k===S.last);S.last=k;a=k;const os=new Set([k]);while(os.size<3)os.add(pick(L));o=shuffle([...os]);pic=1;big=svg(k);
    q=`Find the same picture!<small>The ${N[k][2]}</small>`;say(`Find the ${N[k][2]}!`)}
  else{const r=Math.random();
    if(r<.25){const k=pick(ALL);a=N[k][0];big=svg(k);q='What is this symbol called?';const os=new Set([a]);while(os.size<4)os.add(N[pick(ALL)][0]);o=shuffle([...os])}
    else if(r<.42){const k=pick(ALL);a=k;pic=1;q=`Which one is the ${N[k][0]} (${N[k][1]})?`;const os=new Set([k]);while(os.size<4)os.add(pick(ALL));o=shuffle([...os])}
    else if(r<.6){const k=pick(ALL),sv=LIST.sv.includes(k),dg=LIST.dg.includes(k);a=sv&&dg?'Both lists':sv?'Shvetambar list':'Digambar list';big=svg(k);q=`Which list of eight has the ${N[k][0]} (${N[k][1]})?`;o=['Shvetambar list','Digambar list','Both lists']}
    else if(r<.68){a='sw';pic=1;q='Which of these has no mirror line? (Its left and right halves can’t match.)';o=shuffle(['sw','ka','da','bh'])}
    else{const left=FACTS.filter(f=>!S.used.includes(f[0])),f=pick(left.length?left:FACTS);S.used.push(f[0]);q=f[0];a=f[1];o=shuffle([f[1],...f[2]])}}
  S.q={ans:a,opts:o};$('ask').innerHTML=q;$('big').innerHTML=big;setOpts(o,pic)}
function answer(i){if(!S||S.lock||K.mode!=='play'||S.li===1)return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say(`That’s the ${N[q.opts[i]][2]}. Try again!`);return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  const nm=x=>N[x]?N[x][0]:x;
  if(ok){S.right++;S.streak++;const m=S.li===2?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<6?5:0))*m;S.score+=p;K.great();if(S.li===0)say(`Yes! The ${N[q.ans][2]}!`);else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${nm(q.ans)}`,1800)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?1000:2000)}
// Memory match: each symbol has a picture card and a name card.
function deal(){const L=list();S.cards=shuffle(L.flatMap(id=>[{id,k:'p'},{id,k:'n'}]));S.open=[];S.pairs=0;S.miss=0;
  $('ask').innerHTML=`Match each symbol to its name<small>${TN[tr()]} list</small>`;
  $('grid').innerHTML=S.cards.map((c,i)=>`<button class="card" data-i="${i}" aria-label="Card ${i+1}"><div>${c.k==='p'?svg(c.id):`${N[c.id][0]}<small>${N[c.id][1]}</small>`}</div></button>`).join('');
  $('grid').querySelectorAll('.card').forEach(b=>b.onclick=()=>flip(+b.dataset.i))}
function flip(i){if(!S||S.li!==1||S.lock||K.mode!=='play')return;const el=$('grid').children[i],c=S.cards[i];
  if(c.done||S.open.includes(i))return;el.classList.add('up');S.open.push(i);K.fx([12],'sine',.06);
  if(S.open.length<2)return;const [a,b]=S.open.map(j=>S.cards[j]);
  if(a.id===b.id){a.done=b.done=1;S.open.forEach(j=>{const e=$('grid').children[j];e.classList.remove('up');e.classList.add('done')});S.open=[];S.pairs++;S.right++;S.streak++;
    const p=20+Math.min(30,S.streak*5);S.score+=p;K.great();K.toast(`${N[a.id][0]}: ${N[a.id][1]}`,1300);say(N[a.id][0]);hud();
    if(S.pairs===8){S.lock=1;S.score+=Math.round(Math.max(0,LV[1].time-S.t));setTimeout(finish,1200)}}
  else{S.lock=1;S.streak=0;S.miss++;S.open.forEach(j=>$('grid').children[j].classList.add('no'));K.fx([0,-3],'sine',.07);
    setTimeout(()=>{if(!S)return;S.open.forEach(j=>{const e=$('grid').children[j];e.classList.remove('up','no')});S.open=[];S.lock=0},900)}}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  const title=s.li===0?'Sharp eyes!':s.li===1?(s.pairs===8?'All eight matched!':'Time’s up!'):s.lives<=0?'Out of hearts':'Time’s up!';
  K.end({score:s.score,added:s.right,title,lines:`${s.right} ${s.right===1?'handful':'handfuls'} of rice on the puja plate.`+(s.li===1&&s.pairs===8?` Time left became bonus points.`:'')});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time&&!(S.li===1&&S.pairs===8))finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
