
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

const D={elephant:'White elephant',bull:'White bull',lion:'Lion',lakshmi:'Goddess Lakshmi',garland:'Flower garland',moon:'Full moon',sun:'Sun',flag:'Flag',kalash:'Full water pot',lake:'Lotus lake',ocean:'Ocean',vimana:'Heavenly palace',jewels:'Heap of jewels',fire:'Smokeless fire',fishpair:'Pair of fish',throne:'Lion throne',palace:'Serpent king’s palace'};
const LIST={sv:['elephant','bull','lion','lakshmi','garland','moon','sun','flag','kalash','lake','ocean','vimana','jewels','fire'],
            dg:['elephant','bull','lion','lakshmi','garland','moon','sun','fishpair','kalash','lake','ocean','throne','vimana','palace','jewels','fire']};
const TN={sv:'Shvetambar, 14 dreams',dg:'Digambar, 16 dreams'};
const ic=id=>`<svg aria-hidden="true"><use href="#d-${id}"/></svg>`;
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.92;speechSynthesis.speak(u)}catch(e){}}
const list=()=>LIST[K.save.trad||'sv'];
const seenN=s=>LIST[s.trad||'sv'].filter(id=>(s.seen||[]).includes(id)).length;

const G={key:'trishala-dreams-1',name:'Trishala’s dreams',
  levels:['Find each dream','Remember the dreams in order','The whole list from memory'],
  sub:s=>seenN(s)>=LIST[s.trad||'sv'].length?'You remember every dream. Welcome, baby Vardhaman!':'Before Mahavir was born, his mother saw wonderful dreams',
  tally:s=>{const n=seenN(s),t=LIST[s.trad||'sv'].length;return n>=t?`Your family remembers all ${t} dreams`:n?`${n} of ${t} dreams remembered`:'Who’s dreaming first?'},
  learn:`<p>Before Mahavir was born, his mother, <b>Queen Trishala</b>, saw a series of wonderful dreams in one night. Wise dream readers told her they meant her son would become a great king or a great spiritual teacher. He became Mahavir, the 24th Tirthankara. As a child he was called <b>Vardhaman</b>.</p>
<p>The Shvetambar tradition counts <b>14 dreams</b>: ${LIST.sv.map(i=>D[i].toLowerCase()).join(', ')}.</p>
<p>The Digambar tradition counts <b>16 dreams</b>. It has no flag, and adds a pair of fish, a lion throne and the serpent king’s palace.</p>
<p>Many Jain families act out these dreams on Mahavir Jayanti and during Paryushan. Choose your family’s list with the button on the main screen.</p>
<small>The little-one game uses the 13 dreams both lists share, plus the flag.</small>`,
  begin,pause:()=>{if(S)S.pausedAt=performance.now()},resume:()=>{},stop:()=>finish(),onMenu:sky};
const K=makeKit(G);
const tb=document.createElement('button');tb.id='trad';$('menu').insertBefore(tb,$('learnbtn'));
const tUI=()=>{tb.textContent=`Dream list: ${TN[K.save.trad||'sv']} (tap to change)`};
tb.onclick=()=>{K.save.trad=(K.save.trad||'sv')==='sv'?'dg':'sv';K.store();tUI();K.show('menu')};

function sky(){tUI();const L=list(),seen=new Set(K.save.seen||[]),n=L.length;
  let h=`<svg viewBox="-200 -150 400 300">`;
  for(let i=0;i<50;i++)h+=`<circle cx="${(i*83)%400-200}" cy="${(i*47)%300-150}" r="${.8+(i%3)*.6}" fill="#fff5e6" opacity="${.25+(i%4)*.12}"/>`;
  h+=`<path d="M-70 140V40q0-50 70-70 70 20 70 70v100z" fill="#1a0d36" stroke="#f2c14e" stroke-width="3"/><path d="M-50 140v-60q0-30 50-44 50 14 50 44v60z" fill="#3a2270"/>
   <circle cx="20" cy="-6" r="16" fill="#f6f0d0"/><path d="M-60 120h120v20h-120z" fill="#7a1d2a"/><path d="M-56 112q56-16 112 0v10h-112z" fill="#fff5e6"/><ellipse cx="-34" cy="108" rx="14" ry="8" fill="#fff5e6"/>`;
  L.forEach((id,i)=>{const a=Math.PI*(1.05+i*.9/(n-1)),x=Math.cos(a)*165,y=Math.sin(a)*150+70,on=seen.has(id);
    h+=on?`<g><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="19" fill="#fff5e6"/><use href="#d-${id}" x="${(x-16).toFixed(1)}" y="${(y-16).toFixed(1)}" width="32" height="32"/></g>`:`<use href="#d-star" x="${(x-12).toFixed(1)}" y="${(y-12).toFixed(1)}" width="24" height="24"/>`});
  $('sky').innerHTML=h+'</svg>';fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||280)+'px')}
addEventListener('resize',()=>{fit();if(S&&S.li)layout()});

/* ---------- rounds ---------- */
let S=null,tick=0;
const LV=[{time:0,finds:8},{time:0,lives:3},{time:90,lives:3}];
function begin(i){S={li:i,t:0,score:0,lives:LV[i].lives||0,found:0,seen:new Set(),n:3,pos:0,lock:0,order:list(),bubbles:[]};
  $('tiles').hidden=i===0;$('field').hidden=i!==0;
  if(i===0)nextFind();else if(i===1)round();else{deal();S.pos=0;ask()}hud()}
function hud(){const L=LV[S.li];K.hud(S.score,S.li===0?1-S.found/L.finds:S.li===1?1-S.n/S.order.length:1-S.t/L.time,S.lives,L.lives||0)}
function learnt(id){S.seen.add(id)}
/* little one: find the dream among floating bubbles */
function nextFind(){const pool=LIST.sv,want=pick(pool.filter(id=>id!==S.want));S.want=want;
  const others=shuffle(pool.filter(id=>id!==want)).slice(0,4),ids=shuffle([want,...others]);
  $('ask').innerHTML=`<div id="target">${ic(want)}<b>Find the ${D[want].toLowerCase()}!</b></div>`;say(`Find the ${D[want].toLowerCase()}!`);
  const f=$('field'),w=f.clientWidth||360,h=f.clientHeight||480,s=Math.min(110,w/3.4);
  S.bubbles=ids.map((id,i)=>({id,x:rnd(s/2,w-s/2),y:rnd(s/2,h-s/2),vx:rnd(-30,30),vy:rnd(-24,24),s}));
  f.innerHTML=S.bubbles.map((b,i)=>`<button class="bb" data-i="${i}" style="--s:${s}px;left:${b.x}px;top:${b.y}px" aria-label="${D[b.id]}">${ic(b.id)}</button>`).join('');
  f.querySelectorAll('.bb').forEach(el=>el.onclick=()=>pop(+el.dataset.i,el))}
function pop(i,el){if(!S||S.lock||K.mode!=='play')return;const b=S.bubbles[i];
  if(b.id===S.want){S.lock=1;S.found++;S.score++;learnt(b.id);K.great();K.toast(D[b.id],900);el.style.transition='transform .4s,opacity .4s';el.style.transform='translate(-50%,-50%) scale(1.6)';el.style.opacity='0';hud();
    setTimeout(()=>{if(!S)return;S.lock=0;if(S.found>=LV[0].finds)finish();else nextFind()},700)}
  else{el.classList.remove('no');void el.offsetWidth;el.classList.add('no');K.fx([0,-3],'sine',.07);say(`That’s the ${D[b.id].toLowerCase()}. Find the ${D[S.want].toLowerCase()}!`)}}
/* big kid and grown-up: tiles */
function deal(){const ids=shuffle(S.order);S.tiles=ids;
  $('tiles').innerHTML=ids.map((id,i)=>`<button class="dt" data-id="${id}" aria-label="${D[id]}">${ic(id)}<span>${D[id]}</span></button>`).join('');
  $('tiles').querySelectorAll('.dt').forEach(b=>b.onclick=()=>tap(b));layout()}
function layout(){const n=S.order.length,cols=4,rows=Math.ceil(n/cols),box=$('tiles'),w=(box.clientWidth||innerWidth-24),h=(box.clientHeight||innerHeight-160),c=Math.min((w-8*(cols-1))/cols,(h-8*(rows-1))/rows,130);
  box.style.gridTemplateColumns=`repeat(${cols},${Math.floor(c)}px)`;box.style.gridAutoRows=Math.floor(c)+'px'}
function tileOf(id){return $('tiles').querySelector(`[data-id="${id}"]`)}
function round(){deal();S.pos=0;S.lock=1;$('ask').innerHTML=`Watch the first ${S.n} dreams<small>Trishala saw them in this order</small>`;
  const gap=S.n>8?650:850;S.order.slice(0,S.n).forEach((id,i)=>{setTimeout(()=>{if(!S||K.mode==='over')return;const b=tileOf(id);if(!b)return;b.classList.add('on');K.fx([i%12],'sine',.08);say(D[id]);setTimeout(()=>b.classList.remove('on'),gap-150)},400+i*gap)});
  setTimeout(()=>{if(!S||K.mode==='over')return;S.lock=0;$('ask').innerHTML=`Your turn: tap them in order<small>${S.n} dreams</small>`},400+S.n*gap)}
function ask(){$('ask').innerHTML=`Tap dream number ${S.pos+1}<small>${TN[K.save.trad||'sv']}</small>`}
function tap(b){if(!S||S.lock||K.mode!=='play'||b.classList.contains('done'))return;const id=b.dataset.id,want=S.order[S.pos];
  if(id===want){S.pos++;learnt(id);S.score+=10;b.classList.add(S.li===2?'done':'ok');K.fx([S.pos%12]);
    if(S.li===1){if(S.pos>=S.n){S.lock=1;K.great();K.toast(S.n>=S.order.length?'You remembered them all!':`${S.n} in a row!`,1100);
        setTimeout(()=>{if(!S)return;if(S.n>=S.order.length){S.score+=100;finish()}else{S.n++;hud();round()}},1300)}}
    else{if(S.pos>=S.order.length){S.score+=Math.round(LV[2].time-S.t)*2;K.great();return finish()}else ask()}
    hud()}
  else{S.lives--;K.bad();b.classList.remove('no');void b.offsetWidth;b.classList.add('no');const t=tileOf(want);t&&t.classList.add('on');say(`Next was the ${D[want].toLowerCase()}.`);K.toast(`Next: ${D[want]}`,1300);hud();S.lock=1;
    setTimeout(()=>{t&&t.classList.remove('on');if(!S)return;S.lock=0;if(S.lives<=0)return finish();if(S.li===1)round()},1300)}}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  const add=[...s.seen].filter(id=>!(K.save.seen||[]).includes(id));K.save.seen=[...new Set([...(K.save.seen||[]),...s.seen])];
  K.end({score:s.score,added:0,title:s.li===0?'Sweet dreams!':s.lives<=0?'Out of hearts':s.li===1?'Wonderful memory!':'Time’s up!',
    lines:(s.li===0?`${s.found} dreams found.`:s.li===1?`You remembered ${Math.max(0,s.n-(s.pos>=s.n?0:1))} dreams in order.`:`${s.pos} of ${s.order.length} dreams in order.`)+(add.length?` ${add.length} new ${add.length===1?'dream':'dreams'} remembered!`:'')});
  K.save.prog=seenN(K.save);K.store();sky()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'){if(S.li===0){const f=$('field'),w=f.clientWidth||360,h=f.clientHeight||480;
      S.bubbles.forEach((b,i)=>{if(calm)return;b.x+=b.vx*d;b.y+=b.vy*d;if(b.x<b.s/2||b.x>w-b.s/2)b.vx*=-1;if(b.y<b.s/2||b.y>h-b.s/2)b.vy*=-1;b.x=clamp(b.x,b.s/2,w-b.s/2);b.y=clamp(b.y,b.s/2,h-b.s/2);const el=f.children[i];if(el){el.style.left=b.x+'px';el.style.top=b.y+'px'}})}
    if(S&&S.li===2){S.t+=d;if(S.t>=LV[2].time&&!S.lock)finish();else if(++tick%6===0)hud()}}
  requestAnimationFrame(loop)}
K.boot(()=>{sky();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
