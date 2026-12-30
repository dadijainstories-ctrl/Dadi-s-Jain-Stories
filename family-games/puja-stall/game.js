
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

const ITEMS={water:['pot of water','pots of water',10],chandan:['sandalwood stick','sandalwood sticks',15],flower:['flower','flowers',3],dhoop:['incense stick','incense sticks',2],lamp:['ghee lamp','ghee lamps',12],rice:['packet of rice','packets of rice',8],sweet:['sweet','sweets',6],fruit:['fruit','fruits',9]};
const EMO={water:'🏺',chandan:'🪵',flower:'🌼',dhoop:'♨️',lamp:'🪔',rice:'🍚',sweet:'🍬',fruit:'🍎'};
const COINS=[20,10,5,1],GOAL=100;
const UP=[[20,'potted plant','plant'],[40,'string of lights','lights'],[60,'shop cat','cat'],[80,'star lantern','parol'],[100,'gold star sign','star']];
const ic=id=>`<svg viewBox="0 0 64 64" aria-hidden="true"><text x="32" y="50" font-size="44" text-anchor="middle">${EMO[id]}</text></svg>`;
const coin=v=>`<svg aria-hidden="true"><use href="#c${v}"/></svg>`;
const peso=v=>'₹'+v;
const PEOPLE=[{skin:'#c68a5a',hair:'bun',hc:'#d9d4cc',shirt:'#8b5fbf'},{skin:'#a8693e',hair:'cap',hc:'#1d1410',shirt:'#2a8fd0',cap:'#e0453a'},{skin:'#d9a273',hair:'long',hc:'#2a1a12',shirt:'#e86a92'},{skin:'#8d5530',hair:'short',hc:'#1d1410',shirt:'#3fae6a'},{skin:'#c68a5a',hair:'short',hc:'#cfcac2',shirt:'#e0a23a',glasses:1},{skin:'#b97a4b',hair:'long',hc:'#5a2e18',shirt:'#ffcd3c'}];
function person(p,mood){
  const back=p.hair==='long'?`<path d="M24 56Q24 18 60 18t36 38l3 46q-39-10-78 0z" fill="${p.hc}"/>`:'';
  let front=`<path d="M25 58Q24 20 60 20t35 38q-8-20-35-22-27 2-35 22z" fill="${p.hc}"/>`;
  if(p.hair==='bun')front+=`<circle cx="60" cy="18" r="13" fill="${p.hc}"/>`;
  if(p.hair==='cap')front+=`<path d="M24 48q2-32 36-32t36 32z" fill="${p.cap}"/><path d="M60 42l50 4q0 7-50 6z" fill="${p.cap}"/>`;
  const eyes=mood==='happy'?`<path d="M42 58q6-7 12 0M66 58q6-7 12 0" stroke="#2a1a12" stroke-width="4" fill="none" stroke-linecap="round"/>`:`<circle cx="48" cy="58" r="4.5" fill="#2a1a12"/><circle cx="72" cy="58" r="4.5" fill="#2a1a12"/>`;
  const mouth=mood==='happy'?`<path d="M46 72q14 16 28 0z" fill="#7a2420"/>`:mood==='sad'?`<path d="M48 80q12-8 24 0" stroke="#7a2420" stroke-width="4" fill="none" stroke-linecap="round"/>`:`<path d="M48 74q12 9 24 0" stroke="#7a2420" stroke-width="4" fill="none" stroke-linecap="round"/>`;
  const gl=p.glasses?`<g fill="none" stroke="#2a1a12" stroke-width="3"><circle cx="48" cy="58" r="10"/><circle cx="72" cy="58" r="10"/><path d="M58 58h4"/></g>`:'';
  return `<svg viewBox="0 0 120 150" aria-hidden="true"><path d="M8 150q4-48 52-52 48 4 52 52z" fill="${p.shirt}"/><rect x="50" y="84" width="20" height="22" rx="8" fill="${p.skin}"/>${back}<circle cx="60" cy="58" r="34" fill="${p.skin}"/><circle cx="26" cy="62" r="6" fill="${p.skin}"/><circle cx="94" cy="62" r="6" fill="${p.skin}"/>${front}${eyes}${gl}<circle cx="40" cy="70" r="5" fill="#ff7a6a" opacity=".45"/><circle cx="80" cy="70" r="5" fill="#ff7a6a" opacity=".45"/>${mouth}</svg>`;
}
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.9;u.pitch=1.15;speechSynthesis.speak(u)}catch(e){}}

const G={key:'puja-stall-1',name:'Puja stall',
  levels:['Count out what they ask for','Add the prices, pay in coins','Give the right change'],
  sub:s=>s.prog>=GOAL?'Your stall is the best by the temple':'Every visitor you serve makes your stall grow',
  tally:s=>{const n=UP.find(u=>s.prog<u[0]);return n?(s.prog?`${s.prog} visitors served. ${n[0]-s.prog} more and your stall gets a ${n[1]}.`:'Who’s minding the stall first?'):`${s.prog} visitors served together. Thank you!`},
  learn:`<p>Outside many Jain temples there is a small stall selling things for puja. In the ashtaprakari puja, the eight-part worship, each offering stands for a good quality.</p>
<ul><li><b>Water:</b> washing away bad karma. <b>Sandalwood:</b> a cool, calm mind. <b>Flowers:</b> a gentle, kind life. <b>Incense:</b> rising above anger and greed.</li>
<li><b>Lamp:</b> the light of knowledge. <b>Rice:</b> the wish for liberation, since unbroken rice never sprouts again. <b>Sweets:</b> freedom from craving tasty food. <b>Fruit:</b> moksha, the final fruit.</li></ul>
<ul><li><b>Little one</b> counts out what each visitor asks for, one tap at a time.</li><li><b>Big kid</b> adds two or three prices and pays with ₹1, ₹5, ₹10 and ₹20 coins.</li><li><b>Grown-up</b> works out a total, sometimes multiplying, then gives change from a ₹50 or ₹100 note.</li></ul>
<small>Customs differ: many Digambara Jains offer dry items, such as yellow rice in place of flowers. Prices in the game are made up for practice.</small>`,
  begin, pause:()=>{S.paused=1}, resume:()=>{S.paused=0}, stop:()=>finish(),
  onMenu:()=>{showCust(PEOPLE[0],'happy');$('bub').innerHTML=`<b class="h">Hello!</b>Can you mind the puja stall today?`;$('tray').innerHTML='';$('sum').textContent='';decor();fit()}
};
const K=makeKit(G);

function decor(){
  const p=K.save.prog,has=k=>UP.find(u=>u[2]===k)[0]<=p;
  ['plant','cat','parol','star'].forEach(k=>$(k).hidden=!has(k));$('lights').hidden=!has('lights');
  $('lights').innerHTML=has('lights')?Array.from({length:14},(_,i)=>`<i style="--c:${['#ffcd3c','#ff6b8a','#5fd0ff','#7be07b'][i%4]}"></i>`).join(''):'';
}
function shelves(){const ks=Object.keys(ITEMS);$('sh1').innerHTML=ks.concat(ks).slice(0,9).map(k=>ic(k)).join('');$('sh2').innerHTML=ks.slice().reverse().concat(ks).slice(0,9).map(k=>ic(k)).join('')}
function showCust(p,mood){$('cust').innerHTML=person(p,mood)}
function fit(){const vis=['menu','over','rest'].map($).find(e=>!e.hidden);$('stage').style.setProperty('--ph',(K.mode==='menu'||K.mode==='over'?vis.offsetHeight:0)+'px')}
addEventListener('resize',fit);

/* ---------- a round ---------- */
let S=null;
const LV=[{time:0,count:6},{time:75,lives:3},{time:90,lives:3}];
function begin(i){
  S={li:i,score:0,served:0,lives:LV[i].lives||0,t:0,paused:0,busy:0,n:0,tray:[],cust:null,start:0};
  fit();keys();next();hud();
}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.served/L.count,S.lives,L.lives||0)}
function keys(){
  if(S.li===0){$('acts').hidden=true;return}
  $('acts').hidden=false;
  $('keys').innerHTML=COINS.slice().reverse().map(v=>`<button class="key" data-c="${v}" aria-label="${v} rupee coin">${coin(v)}</button>`).join('');
  $('keys').querySelectorAll('.key').forEach(b=>b.onclick=()=>addCoin(+b.dataset.c));
}
function next(){
  S.busy=0;S.tray=[];S.n++;S.start=S.t;const p=pick(PEOPLE.filter(x=>x!==S.cust?.p));
  $('cust').classList.remove('out');
  if(S.li===0){
    const ks=shuffle(['water','flower','dhoop','lamp','rice','sweet','fruit']).slice(0,4),want=pick(ks),max=S.n<=2?3:S.n<=4?4:5;
    S.cust={p,want,count:1+Math.floor(Math.random()*max)};
    $('keys').innerHTML=ks.map(k=>`<button class="key" data-k="${k}" aria-label="${ITEMS[k][0]}">${ic(k)}</button>`).join('');
    $('keys').querySelectorAll('.key').forEach(b=>b.onclick=()=>addItem(b.dataset.k,b));
    const [one,many]=ITEMS[want],c=S.cust.count,w=c===1?one:many;
    $('bub').innerHTML=`<b class="h">Hello! I’d like…</b><div class="big2">${c} ${ic(want)}</div><div style="text-align:center">${c} ${w}, please</div><div class="dots">${'<i></i>'.repeat(c)}</div>`;
    say(`${c} ${w}, please!`);
  }else if(S.li===1){
    const k=S.n<=2?1:S.n<=5?2:3,list=shuffle(Object.keys(ITEMS)).slice(0,k);
    S.cust={p,list,total:list.reduce((a,x)=>a+ITEMS[x][2],0)};
    $('bub').innerHTML=`<b class="h">Hello! I’d like…</b>`+list.map(x=>`<div class="ln">${ic(x)}<span>${ITEMS[x][0]}</span><b>${peso(ITEMS[x][2])}</b></div>`).join('')+`<div style="margin-top:6px">How much do I pay?</div>`;
  }else{
    const k=S.n<=2?1:2,list=shuffle(Object.keys(ITEMS)).slice(0,k).map(x=>[x,S.n<=1?1:1+Math.floor(Math.random()*(x==='chandan'?2:4))]);
    const total=list.reduce((a,[x,q])=>a+ITEMS[x][2]*q,0);let bill=total<50&&Math.random()<.5?50:100;if(total>=bill)bill=total<100?100:200;
    if(total===bill)return next();
    S.cust={p,list,total,bill,change:bill-total};
    $('bub').innerHTML=`<b class="h">Hello! I’d like…</b>`+list.map(([x,q])=>`<div class="ln">${ic(x)}<span>${q} × ${q===1?ITEMS[x][0]:ITEMS[x][1]}</span><b>${peso(ITEMS[x][2])}${q>1?' each':''}</b></div>`).join('')+`<div style="margin-top:6px">Here’s <span class="bill" style="background:${bill===50?'#c0392b':bill===100?'#6c3fa0':'#2e7d4f'}">${peso(bill)}</span>. My change?</div>`;
  }
  showCust(p,'');draw();
}
function draw(){
  if(S.li===0){$('tray').innerHTML=S.tray.map((k,i)=>`<span class="${i===S.tray.length-1?'pop':''}">${ic(k)}</span>`).join('');$('sum').textContent=S.tray.length||'';
    $('bub').querySelectorAll('.dots i').forEach((d,i)=>d.classList.toggle('on',i<S.tray.length));return}
  $('tray').innerHTML=S.tray.map((v,i)=>`<button data-i="${i}" aria-label="Take back ${v} rupees" class="${i===S.tray.length-1?'pop':''}">${coin(v)}</button>`).join('');
  $('tray').querySelectorAll('button').forEach(b=>b.onclick=()=>{if(S.busy)return;S.tray.splice(+b.dataset.i,1);K.fx([4],'triangle',.08);draw()});
  $('tray').classList.toggle('many',S.tray.length>8);const s=S.tray.reduce((a,b)=>a+b,0);$('sum').textContent=s?peso(s):'';
}
const NUM=['zero','one','two','three','four','five','six','seven','eight','nine','ten'];
function addItem(k,b){
  if(S.busy||K.mode!=='play')return;const c=S.cust;
  if(k!==c.want){b.classList.remove('shake');void b.offsetWidth;b.classList.add('shake');K.fx([0,-3],'sine',.08);say(`That’s ${ITEMS[k][0]==='bag of chips'?'chips':'a '+ITEMS[k][0]}. Find the ${ITEMS[c.want][0]}!`);K.toast(`Find the ${ITEMS[c.want][0]}!`);return}
  S.tray.push(k);const n=S.tray.length;K.fx([n*2]);say(NUM[n]);K.toast(String(n),700);draw();
  if(n>=c.count)serve(1,`${n}! Thank you!`);
}
function addCoin(v){if(S.busy||K.mode!=='play')return;if(S.tray.length>=24)return;S.tray.push(v);K.fx([v===1?0:v===5?4:v===10?7:12],'sine',.1);draw()}
function fewest(n){let c=0;for(const v of COINS){c+=Math.floor(n/v);n%=v}return c}
$('clear').onclick=()=>{if(S&&!S.busy){S.tray=[];draw()}};
$('payb').onclick=()=>{
  if(!S||S.busy||K.mode!=='play')return;const s=S.tray.reduce((a,b)=>a+b,0),c=S.cust;
  if(!s){K.toast(S.li===1?'Tap coins to pay':'Tap coins for the change');return}
  const want=S.li===1?c.total:c.change;
  if(s===want){let pts=10,extra=[];const fast=S.t-S.start<(S.li===1?10:15);if(fast){pts+=5;extra.push('fast')}
    if(S.li===2&&S.tray.length===fewest(want)){pts+=5;extra.push('fewest coins')}
    S.score+=pts;serve(pts,`Thank you! +${pts}`+(extra.length?` (${extra.join(', ')})`:''))}
  else{S.lives--;S.busy=1;K.bad();showCust(c.p,'sad');$('cust').classList.add('jig');setTimeout(()=>$('cust').classList.remove('jig'),400);
    $('bub').innerHTML=`<b class="h">Hmm, not quite</b>${S.li===1?`It comes to ${c.list.map(x=>peso(ITEMS[x][2])).join(' + ')} = <b>${peso(c.total)}</b>.`:`${peso(c.bill)} − ${peso(c.total)} = <b>${peso(c.change)}</b> change.`} You gave ${peso(s)}.`;
    hud();setTimeout(()=>{if(!S)return;if(S.lives<=0)finish();else leave()},2600)}
};
function serve(pts,msg){
  S.busy=1;S.served++;if(S.li===0)S.score++;K.great();showCust(S.cust.p,'happy');$('bub').innerHTML=`<b class="h">${msg}</b>`;hud();
  setTimeout(()=>{if(!S)return;if(S.li===0&&S.served>=LV[0].count)finish();else leave()},S.li===0?1500:1100)}
function leave(){$('cust').classList.add('out');setTimeout(()=>{if(!S||K.mode==='over'||K.mode==='menu')return;$('tray').innerHTML='';$('sum').textContent='';next()},380)}
function finish(){
  if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  const before=K.save.prog;
  const got=UP.filter(u=>before<u[0]&&before+s.served>=u[0]).map(u=>u[1]);
  K.end({score:s.score,added:s.served,title:s.li===0?'Hooray, all done!':s.lives<=0?'Stall closed for today':'Closing time!',
    lines:`${s.served} ${s.served===1?'visitor':'visitors'} served.`+(got.length?` Your stall got a ${got.join(' and a ')}!`:'')});
  decor();fit();
}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&!S.paused&&LV[S.li].time){S.t+=d;hud();if(S.t>=LV[S.li].time&&!S.busy)finish()}
  requestAnimationFrame(loop)}
K.boot(()=>{shelves();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
