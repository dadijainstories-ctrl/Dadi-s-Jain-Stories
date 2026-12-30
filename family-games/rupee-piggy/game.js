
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
const DEN=[100,50,20,10,5,2,1];
const isNote=v=>v>=20;
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const INR=n=>'₹'+n.toLocaleString('en-IN');
const best=t=>{let n=0;for(const d of DEN){n+=Math.floor(t/d);t%=d}return n};
const WORDS=['one','two','three','four','five','six','seven','eight','nine','ten'];
let pid=0;function piggy(n){const id='pc'+(++pid);const coins=Math.min(n,60);let c='';for(let i=0;i<coins;i++){const x=70+(i*37)%160,y=196-Math.floor(i/8)*9;c+=`<ellipse cx="${x}" cy="${y}" rx="11" ry="4" fill="#e9c86a" stroke="#a98430"/>`}
  return `<svg viewBox="0 0 300 240"><path d="M60 120c0-50 40-80 90-80s90 30 90 80c0 40-20 60-34 70l4 30h-26l-4-20c-10 2-20 3-30 3s-20-1-30-3l-4 20H90l4-30c-14-10-34-30-34-70z" fill="#c8693a" stroke="#8a3e1a" stroke-width="4"/>
<clipPath id="${id}"><path d="M66 120c0-46 38-74 84-74s84 28 84 74c0 36-18 56-32 66H98c-14-10-32-30-32-66z"/></clipPath><g clip-path="url(#${id})" opacity=".9">${c}</g>
<rect x="128" y="46" width="44" height="8" rx="4" fill="#5a2a0e"/><path d="M92 86q-8-22 10-30" fill="none" stroke="#8a3e1a" stroke-width="4"/><circle cx="110" cy="104" r="5" fill="#2e1a0c"/><circle cx="190" cy="104" r="5" fill="#2e1a0c"/><path d="M130 130q20 14 40 0" fill="none" stroke="#5a2a0e" stroke-width="4" stroke-linecap="round"/>
<path d="M110 150c0 10 80 10 80 0" fill="none" stroke="#e8a070" stroke-width="3"/></svg>`}
const QS=[['Which Jain vow means limiting what you own and want?','Aparigraha',['Ahimsa','Satya','Asteya']],
 ['What does the Jain vow of asteya mean?','Not taking what isn’t given',['Not telling lies','Not owning anything','Not eating at night']],
 ['How many paise make one rupee?','100',['10','50','1,000']],
 ['Which of these is only a note, never a coin, in India today?','₹500',['₹1','₹5','₹10']],
 ['A saying goes “A rupee saved is a rupee earned.” What does it teach?','Saving is as good as earning',['Spend fast','Coins are heavy','Borrow more']]];
const G={key:'rupee-piggy-1',name:'Rupee piggy bank',
  levels:['Count coins in','Make the amount','Savings and smart buys'],
  sub:s=>s.prog>=GOAL?'Your family piggy bank is full!':'Every right answer drops a coin in the family piggy bank',
  tally:s=>s.prog>=GOAL?`Your family saved ${s.prog} coins`:s.prog?`${s.prog} of ${GOAL} coins saved`:'Who’ll drop in the first coin?',
  learn:`<ul><li><b>Little one</b> counts coins into the piggy bank, one at a time.</li><li><b>Big kid</b> makes an exact amount with rupee coins and notes. Using the fewest pieces earns a bonus: start with the biggest note that fits, then keep going.</li>
<li><b>Grown-up</b> works out savings, change, discounts, best buys and giving.</li></ul>
<p>Indian money: 100 paise make a rupee (₹). Everyday coins are ₹1, ₹2, ₹5, ₹10 and ₹20, and notes are ₹10, ₹20, ₹50, ₹100, ₹200 and ₹500.</p>
<p>One of the five Jain vows is <b>aparigraha</b>: limiting what you own and want, and sharing the rest. Many Jain families set aside part of what they earn for <b>dana</b>, giving to people, animals and good causes.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){$('art').innerHTML=piggy(Math.min(K.save.prog,GOAL));fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:6},{time:120},{time:90,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[],saved:0};
  ['pot','tray','ctl','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
const btn=v=>`<button class="mny ${isNote(v)?'n n'+v:'c'+v}" data-v="${v}">${INR(v)}</button>`;
const mini=v=>`<span class="mini ${isNote(v)?'n n'+v:'c'+v}">${v}</span>`;
function next(){S.n++;S.lock=0;S.t0=S.t;S.pile=[];
  if(S.li===0){const k=ri(1,Math.min(10,3+S.n));S.q={ans:k};$('ask').innerHTML=`Drop ${k} ${k===1?'coin':'coins'} in the piggy bank!`;say(`Drop ${WORDS[k-1]} ${k===1?'coin':'coins'} in!`);
    $('pot').innerHTML=piggy(S.saved)+`<div id="sum">0</div>`;$('tray').innerHTML=`<button class="mny c1" data-v="1" aria-label="A one rupee coin">₹1</button>`;$('ctl').innerHTML='';
    $('tray').firstChild.onclick=drop0}
  else if(S.li===1){const hard=S.right>=4,t=hard?ri(51,199):ri(8,49);S.q={ans:t,best:best(t)};
    $('ask').innerHTML=`Make exactly ${INR(t)}<small>Fewest pieces: ${S.q.best}. Can you match it?</small>`;
    $('pot').innerHTML=`<div id="sum">${INR(0)}<small>0 pieces</small></div><div id="pile"></div>`;
    $('tray').innerHTML=[1,2,5,10,20,50,100].map(btn).join('');$('tray').querySelectorAll('.mny').forEach(b=>b.onclick=()=>add(+b.dataset.v));
    $('ctl').innerHTML=`<button id="undo">Undo</button><button id="clear">Start over</button>`;$('undo').onclick=()=>{if(S&&!S.lock){S.pile.pop();show1()}};$('clear').onclick=()=>{if(S&&!S.lock){S.pile=[];show1()}}}
  else quiz()}
function drop0(){if(!S||S.lock||K.mode!=='play')return;S.pile.push(1);S.saved++;const c=S.pile.length;$('sum').textContent=c;$('pot').querySelector('svg').outerHTML=piggy(S.saved);
  K.fx([c%8*2]);say(WORDS[c-1]||String(c));
  if(c===S.q.ans){S.lock=1;S.right++;S.score++;K.great();setTimeout(()=>{say(`Yes! ${WORDS[c-1]} ${c===1?'coin':'coins'}!`)},500);hud();setTimeout(()=>{if(!S)return;if(S.n>=LV[0].rounds)finish();else next()},1700)}}
function show1(){const t=S.pile.reduce((a,b)=>a+b,0);$('sum').innerHTML=`${INR(t)}<small>${S.pile.length} ${S.pile.length===1?'piece':'pieces'}</small>`;$('pile').innerHTML=S.pile.map(mini).join('');return t}
function add(v){if(!S||S.lock||K.mode!=='play'||S.li!==1)return;S.pile.push(v);const t=show1();
  if(t>S.q.ans){K.fx([0,-3],'sine',.07);K.toast('Too much! Take one back.',1100);S.pile.pop();setTimeout(()=>S&&show1(),500);return}
  K.fx([7],'sine',.06);
  if(t===S.q.ans){S.lock=1;S.right++;const top=S.pile.length<=S.q.best;S.streak=top?S.streak+1:0;const p=10+(top?10:0)+(S.t-S.t0<8?5:0);S.score+=p;K.great();K.toast(top?`Fewest pieces! +${p}`:`Made it! +${p}`,1000);hud();
    setTimeout(()=>{if(S)next()},1100)}}
function quiz(){let q,a,o;const r=Math.random();
  if(r<.15){const w=pick([20,50,100,150]),n=pick([4,6,8,10,12]);a=INR(w*n);q=`You save ${INR(w)} every week. How much will you have after ${n} weeks?`;o=[a,INR(w*(n+1)),INR(w+n),INR(w*n/2)]}
  else if(r<.3){const p=ri(105,480),pay=p<200?200:500;a=INR(pay-p);q=`Something costs ${INR(p)}. You pay with a ${INR(pay)} note. How much change?`;o=[a,INR(pay-p+10),INR(pay-p-10),INR(p)]}
  else if(r<.45){const price=pick([400,600,800,1200,2000]),pc=pick([10,20,25,50]);a=INR(price*(100-pc)/100);q=`A kurta costs ${INR(price)} with ${pc}% off. How much do you pay?`;o=[a,INR(price*pc/100),INR(price-pc),INR(price*(100-pc/2)/100)]}
  else if(r<.58){const e=pick([500,1000,1500,2400,5000]),pc=pick([5,10]);a=INR(e*pc/100);q=`You set aside ${pc}% of ${INR(e)} as dana, for giving. How much is that?`;o=[a,INR(e*pc/50),INR(e*pc/100+50),INR(e-e*pc/100)]}
  else if(r<.72){const pa=pick([3,4,5]),ca=pa*pick([30,35,40]),pb=pa+pick([2,3,4]),cb=pb*pick([24,28,32]);const ua=ca/pa,ub=cb/pb;if(ua===ub)return quiz();
    a=ua<ub?`Pack A (${INR(ua)} each)`:`Pack B (${INR(ub)} each)`;q=`Which is the better buy for mangoes?<small>Pack A: ${pa} for ${INR(ca)}. Pack B: ${pb} for ${INR(cb)}.</small>`;o=[`Pack A (${INR(ua)} each)`,`Pack B (${INR(ub)} each)`]}
  else if(r<.82){const g=pick([600,900,1200,1500]),w=pick([50,75,100]);a=String(g/w);q=`You want to save ${INR(g)} for a gift and can put away ${INR(w)} a week. How many weeks will it take?`;o=[a,String(g/w+2),String(g/w-2),String(g/w*2)]}
  else{const left=QS.filter(f=>!S.used.includes(f[0])),f=pick(left.length?left:QS);S.used.push(f[0]);q=f[0];a=f[1];o=[f[1],...f[2]]}
  o=shuffle([...new Set(o)]);S.q={ans:a,opts:o};$('ask').innerHTML=q;
  $('opts').innerHTML=o.map((x,i)=>`<button class="ob" data-i="${i}">${esc(x)}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function answer(i){if(!S||S.lock||K.mode!=='play'||S.li!==2)return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=Math.min(3,1+Math.floor(S.streak/4)),p=(10+(S.t-S.t0<8?5:0))*m;S.score+=p;K.great();K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,1800)}
  hud();setTimeout(()=>{if(!S)return;if(S.lives<=0)finish();else next()},ok?1000:2000)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Great counting!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'coin':'coins'} saved in the family piggy bank.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
