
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
const TD=[['What do we take off before going into the temple?','👟','shoes',['🧸','🍎'],'We take off our shoes outside.'],['What do we ring when we arrive?','🔔','the bell',['📱','⚽'],'Ding! We ring the temple bell.'],
 ['What do we wave during aarti?','🪔','the lamp',['🎈','🍦'],'We wave the little lamp during aarti.'],['How do we hold our hands to pray?','🙏','folded hands',['👊','✌️'],'We fold our hands and say Jai Jinendra.'],
 ['What can we bring for the puja?','🌼','flowers',['🍔','🎮'],'Flowers are a lovely offering.'],['How do we talk inside the temple?','🤫','quietly',['📢','🥁'],'We speak softly so everyone can pray.'],
 ['How do we walk around the temple?','🚶','slowly',['🏃','🛹'],'We walk slowly and carefully, so we don’t hurt even tiny creatures.'],['What do we wash our hands with before puja?','💧','water',['🍫','🧃'],'We wash with clean water first.']];
const BK=[['What is the tall pointed tower on top of a Jain temple called?','Shikhar',['Toran','Mandap','Kalash']],
 ['What is the decorated arch at the temple gateway called?','Toran',['Shikhar','Dhvaja','Ghanta']],
 ['What is the flag flying from the top of the temple called?','Dhvaja',['Toran','Mandap','Mala']],
 ['What is the big pillared hall where people gather in a temple called?','Mandap',['Shikhar','Toran','Dhvaja']],
 ['What is the innermost room, where the main image of the Tirthankara sits, called?','Garbhagriha',['Mandap','Toran','Kitchen']],
 ['Which greeting do Jains use with each other at the temple?','Jai Jinendra',['Good luck','Cheers','Bon voyage']],
 ['In the eight-part puja, which offering is a little lamp?','Deep',['Jal','Phal','Akshat']],
 ['In the eight-part puja, which offering is unbroken rice?','Akshat',['Deep','Dhoop','Chandan']],
 ['In the eight-part puja, which offering is sandalwood paste?','Chandan',['Phal','Deep','Jal']],
 ['In the eight-part puja, which offering is water?','Jal',['Dhoop','Phal','Akshat']],
 ['In the eight-part puja, which offering is incense?','Dhoop',['Chandan','Akshat','Jal']],
 ['In the eight-part puja, which offering is fruit?','Phal',['Deep','Jal','Dhoop']],
 ['How many offerings are there in the ashtaprakari puja?','8',['3','5','24']]];
const GR=[['Many Jains walk around the temple image three times. What do the three rounds stand for?','The three jewels: right faith, knowledge and conduct',['The three meals of the day','Three wishes','The three seasons']],
 ['What word do many Shvetambara Jains say on entering the temple, to leave worldly thoughts outside?','Nissihi',['Namaste','Swaha','Amen']],
 ['Why is unbroken rice, akshat, offered in puja?','It stands for the soul that is whole and never born again',['It is the cheapest grain','It cooks fastest','It is the god’s favourite food']],
 ['What does the lamp, deep, stand for in puja?','The light of knowledge that removes ignorance',['Keeping insects away','Warming the temple','Telling the time']],
 ['What does offering fruit, phal, stand for in puja?','Wishing for the fruit of moksha, freedom of the soul',['Paying the temple','Feeding the monks','Thanking the farmer']],
 ['Which Jain tradition worships without images or idols?','Sthanakvasi',['Murtipujak','Digambara','All Jains use images']],
 ['How many pillars hold up the Ranakpur temple in Rajasthan, each carved differently?','1,444',['108','500','10,000']],
 ['The Dilwara temples on Mount Abu are famous for what?','Delicate carving in white marble',['Being built of gold','Floating on a lake','Their giant bells']],
 ['The Jal Mandir at Pavapuri stands where?','In the middle of a lotus pond',['On a snowy peak','Inside a cave','On a ship']],
 ['Which is often called the oldest Jain temple in Delhi, built of red sandstone near the Red Fort?','Lal Mandir',['Dilwara','Ranakpur','Jal Mandir']],
 ['The word Tirthankara means “ford-maker”. What is a ford?','A shallow place to cross a river',['A tall tower','A temple bell','A mountain cave']]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}

const G={key:'temple-trail-1',name:'Temple trail',
  levels:['Temple manners','Inside the temple','Puja and its meanings'],
  sub:s=>s.prog>=GOAL?'Your family reached the top of the hill':'Every right answer climbs the family up the temple steps',
  tally:s=>s.prog>=GOAL?`Your family climbed ${s.prog} steps`:s.prog?`${s.prog} of ${GOAL} steps climbed`:'Who’ll take the first step?',
  learn:`<ul><li><b>Little one</b> learns temple manners: shoes off, ring the bell, fold hands, speak softly and walk slowly.</li><li><b>Big kid</b> names the parts of a temple and the eight offerings of the puja.</li><li><b>Grown-up</b> learns what each offering and custom means, and a few famous temples.</li></ul>
<p>A Jain temple has a gateway arch (<b>toran</b>), a pillared hall (<b>mandap</b>), an inner room (<b>garbhagriha</b>), a tall spire (<b>shikhar</b>) and a flag (<b>dhvaja</b>).</p>\n<p>The eight-part <b>ashtaprakari puja</b> offers water, sandalwood, flowers, incense, a lamp, unbroken rice, sweets and fruit. Each stands for a quality of the soul, like the lamp for the light of knowledge.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*10);let h='<svg viewBox="0 0 300 220"><path d="M0 220L150 40L300 220Z" fill="#d9a46a"/>';
  for(let i=0;i<10;i++){const y=200-i*15,w=120-i*9;h+=`<rect x="${150-w/2}" y="${y}" width="${w}" height="8" rx="2" fill="${i<k?'#fff2d2':'#b98650'}"/>`}
  h+='<path d="M132 44L150 18L168 44Z" fill="#fff"/><rect x="136" y="44" width="28" height="18" fill="#fff"/><path d="M150 18V4L164 9L150 13" fill="#e64a19"/>';
  h+=`<text x="${150}" y="${200-Math.max(0,k-1)*15+2}" font-size="16" text-anchor="middle">🚶</text></svg>`;$('art').innerHTML=h;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:100,lives:3},{time:110,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[]};['big','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,cls,bcls){$('opts').className=cls||'';$('opts').innerHTML=o.map((x,i)=>`<button class="ob ${bcls||''}" data-i="${i}">${esc(String(x))}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function fresh(list){const left=list.filter(f=>!S.used.includes(f[0])),f=pick(left.length?left:list);S.used.push(f[0]);return f}
function next(){S.n++;S.lock=0;S.t0=S.t;$('big').innerHTML='';let f;
  if(S.li===0){f=fresh(TD);const o=shuffle([f[1],...f[3]]);S.q={ans:f[1],opts:o,f};$('ask').innerHTML=esc(f[0]);$('big').textContent='🛕';say(f[0]);setOpts(o,'three','em');return}
  f=fresh(S.li===1?BK:Math.random()<.3?BK:GR);const o=shuffle([f[1],...f[2]]);S.q={ans:f[1],opts:o};$('ask').innerHTML=esc(f[0]);setOpts(o)}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say('Hmm, not that one. Try again!');return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<8?5:0))*m;S.score+=p;K.great();if(S.li===0)say('Yes! '+q.f[4]);else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,2400)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?(S.li===0?2000:1100):2500)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Lovely temple manners!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'step':'steps'} climbed.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
