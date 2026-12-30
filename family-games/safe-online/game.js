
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
const TD=[['Something on the screen makes you sad or scared. Who do you tell?','🧑','a grown-up',['🧸','🐟']],['Screen time is over. What shall we do now?','🏃','play outside',['📱','📺']],
 ['Which face is kind to friends online?','😊','the kind face',['😠','😝']],['Which one keeps our things locked and safe?','🔒','the lock',['🔓','🎈']],
 ['Someone you don’t know wants to chat. What do you do?','👩‍👦','ask a grown-up first',['💬','🤫']],['Your eyes feel tired from the screen. What helps?','👀','rest your eyes and look far away',['📱','🔦']]];
const BK=[['🔑','Which password is the strongest?','BlueTiger!Mango42',['123456','password','Your own first name']],
 ['🏠','Someone you met in a game asks where you live. What do you do?','Don’t tell them, and tell a grown-up',['Tell them your address','Send a photo of your house','Tell them your school instead']],
 ['🎁','A pop-up says “You won a prize! Click here!” What should you do?','Close it and tell a grown-up',['Click it quickly','Type in your name and address','Share it with friends']],
 ['😡','Someone sends you mean messages in a game. What should you do?','Don’t reply, block them, and tell a grown-up',['Send mean messages back','Keep it a secret','Give them your password']],
 ['📷','Before you post a photo online, what should you do?','Ask a grown-up and think about who will see it',['Post it straight away','Add your address to it','Post it everywhere']],
 ['🤫','Who can you share your password with?','Only your parents or carers',['Your best friend','Anyone who asks nicely','Your whole class']],
 ['📰','You read something surprising online. Is it always true?','No, check it with a grown-up or a trusted source',['Yes, everything online is true','Yes, if it has a picture','Yes, if lots of people liked it']],
 ['💬','Before you send a message, what is a good question to ask yourself?','Would I say this to their face?',['Is it long enough?','Does it have emojis?','Is it the middle of the night?']]];
const GR=[['🎣','Which of these is a common sign of a phishing message?','It urges you to click a link and sign in right away',['It comes from a friend you just spoke to','It has no links at all','It arrives during the day']],
 ['🔢','Someone calls saying they are from your bank and asks for the code sent to your phone. What do you do?','Never share it, hang up and call the bank’s own number',['Read the code out quickly','Share half of the code','Text it to them instead']],
 ['🛡️','What does two-step sign-in add to your accounts?','A second check, like a code, after your password',['A second password that’s the same','A longer username','Nothing useful']],
 ['🔄','Why install software updates on your phone and computer?','They fix security holes that criminals use',['They only change the colours','They slow your phone down on purpose','They delete your photos']],
 ['🗝️','What is a password manager for?','Keeping a different strong password for every account',['Sharing your passwords with friends','Making all your passwords the same','Writing passwords on sticky notes']],
 ['📞','A voice that sounds like a relative calls in a panic asking for money urgently. What should you do first?','Hang up and call them back on the number you know',['Send the money straight away','Share your bank details','Keep it secret from the family']],
 ['☕','Why be careful with banking on free public Wi-Fi?','Others on the network may try to see your data',['Public Wi-Fi is always faster','It charges your phone','It is against the law to use it']],
 ['🙏','Which Jain value means not forwarding rumours you haven’t checked?','Satya, truthfulness',['Aparigraha, owning less','Brahmacharya, self-control','Asteya, not stealing']],
 ['🕊️','Why do Jain teachers say cruel words online are a kind of himsa?','Words can hurt others as much as actions',['Because phones are made of metal','Because typing is tiring','Because the internet is new']]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}

const G={key:'safe-online-1',name:'Safe online',
  levels:['Tell a grown-up, be kind','Passwords, pop-ups and privacy','Scams, codes and kind words'],
  sub:s=>s.prog>=GOAL?'Your family’s online shield is at full power':'Every right answer adds strength to the family’s online shield',
  tally:s=>s.prog>=GOAL?`Your family made ${s.prog} safe choices`:s.prog?`${s.prog} of ${GOAL} shield points`:'Who’ll make the first safe choice?',
  learn:`<ul><li><b>Little one</b> learns to tell a grown-up, to be kind, and to stop when screen time ends.</li><li><b>Big kid</b> learns what makes a strong password, what never to share, and what to do about prize pop-ups, mean messages and strangers.</li>
<li><b>Grown-up</b> learns to spot phishing and fake calls, never to share a one-time code, why two-step sign-in and updates matter, and how satya and ahimsa apply online.</li></ul>
<p>The most important rule for children: if anything online feels wrong, stop and tell a grown-up. For grown-ups: no real bank will ever ask you for a one-time code.</p>
<p>Agree on your family’s online rules together, and write them on a card by the computer.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),f=n/GOAL;
  $('art').innerHTML=`<svg viewBox="0 0 300 200"><path d="M150 20 L220 45 Q220 130 150 180 Q80 130 80 45Z" fill="#fff" stroke="#5c5fd6" stroke-width="5"/><clipPath id="sh"><path d="M150 20 L220 45 Q220 130 150 180 Q80 130 80 45Z"/></clipPath><rect x="70" y="${180-160*f}" width="160" height="${160*f}" fill="#5c5fd6" opacity=".7" clip-path="url(#sh)"/><text x="150" y="115" font-size="42" text-anchor="middle">🔒</text></svg>`;fit()}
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
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,2800)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?(S.li===0?1400:1100):2900)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Safe surfer!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} safe ${s.right===1?'choice':'choices'}.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
