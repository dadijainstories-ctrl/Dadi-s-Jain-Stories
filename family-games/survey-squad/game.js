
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
const SETS=[['favourite Tirthankara sign',[['🦁','lion'],['🐂','bull'],['🐍','snake'],['🐘','elephant']]],['favourite puja offering',[['🌼','flowers'],['🪔','lamp'],['🍚','rice'],['🍎','fruit']]],
 ['favourite Jain festival',[['🪔','Diwali'],['🙏','Paryushan'],['🎉','Mahavir Jayanti'],['🥤','Akshaya Tritiya']]],['usual way to the temple',[['🚶','walking'],['🚲','bike'],['🚌','bus'],['🚗','car']]],
 ['favourite Jain story hero',[['🧘','Mahavira'],['🗿','Bahubali'],['🐘','Meghkumar'],['👧','Chandanbala']]]];
const CTX=['Samayikas each family member did this month:','Lamps each family lit at Diwali:','Rupees each child put in the temple donation box:','Jain stories each child read this week:','Times each child said the Navkar Mantra today:'];
function picto(cats,vals){const w=110,H=40+Math.max(...vals)*34;let s=`<svg viewBox="0 0 ${cats.length*w} ${H+40}" aria-label="picture chart"><line x1="0" y1="${H}" x2="${cats.length*w}" y2="${H}" stroke="#16655a" stroke-width="3"/>`;
  cats.forEach((c,i)=>{for(let k=0;k<vals[i];k++)s+=`<text x="${i*w+w/2}" y="${H-8-k*34}" font-size="30" text-anchor="middle">${c[0]}</text>`;s+=`<text x="${i*w+w/2}" y="${H+28}" font-size="18" font-weight="800" text-anchor="middle" fill="#0e2a26" font-family="Nunito,sans-serif">${c[1]}</text>`});return s+'</svg>'}
function bars(cats,vals,step){const top=Math.ceil(Math.max(...vals)/step)*step+step,W=420,H=210,x0=40,y0=180,sc=(y0-14)/top,bw=(W-x0)/cats.length;
  let s=`<svg viewBox="0 0 ${W} ${H+16}" aria-label="bar chart">`;for(let v=0;v<=top;v+=step){const y=y0-v*sc;s+=`<line x1="${x0}" y1="${y}" x2="${W}" y2="${y}" stroke="#cfe6e0"/><text x="${x0-6}" y="${y+5}" font-size="13" text-anchor="end" fill="#0e2a26" font-family="Nunito,sans-serif">${v}</text>`}
  const C=['#16a085','#f39c12','#e74c3c','#8e44ad'];cats.forEach((c,i)=>{const h=vals[i]*sc;s+=`<rect x="${x0+i*bw+bw*.2}" y="${y0-h}" width="${bw*.6}" height="${h}" rx="4" fill="${C[i]}"/><text x="${x0+i*bw+bw/2}" y="${y0+24}" font-size="20" text-anchor="middle">${c[0]}</text><text x="${x0+i*bw+bw/2}" y="${y0+42}" font-size="12" font-weight="800" text-anchor="middle" fill="#0e2a26" font-family="Nunito,sans-serif">${esc(c[1])}</text>`});
  return s+`<line x1="${x0}" y1="${y0}" x2="${W}" y2="${y0}" stroke="#16655a" stroke-width="3"/></svg>`}
function tally(n){let s=`<svg viewBox="0 0 ${Math.max(1,Math.ceil(n/5))*70+20} 110" aria-label="tally marks">`;for(let g=0;g*5<n;g++){const c=Math.min(5,n-g*5),x=20+g*70;for(let k=0;k<Math.min(4,c);k++)s+=`<line x1="${x+k*12}" y1="20" x2="${x+k*12}" y2="90" stroke="#0e2a26" stroke-width="5" stroke-linecap="round"/>`;if(c===5)s+=`<line x1="${x-8}" y1="80" x2="${x+44}" y2="30" stroke="#e74c3c" stroke-width="5" stroke-linecap="round"/>`}return s+'</svg>'}
function distinct(n,lo,hi){const s=new Set();while(s.size<n)s.add(ri(lo,hi));return [...s]}
function fill(a,more){const s=new Set([String(a)]);for(const x of shuffle(more.map(String)))if(s.size<4&&x!==String(a)&&!x.startsWith('-'))s.add(x);let k=1;while(s.size<4){s.add(String(+a+k*(k%2?1:-1)>=0?+a+k:+a+k+1));k++}return shuffle([...s])}
const CH=[['Which chart is best for showing how many people came to the temple each day of Paryushan?','A line graph',['A pie chart','A tally chart','A pictogram']],['Which chart is best for showing what fraction of the temple donations went to each cause, like the animal shelter?','A pie chart',['A line graph','A tally chart','A table of times']],
 ['In data, what is the mode?','The value that appears most often',['The middle value','The biggest value','The total']],['In data, what is the median?','The middle value when they are put in order',['The value that appears most often','The total divided by how many','The biggest minus the smallest']],
 ['In data, what is the range?','The biggest value minus the smallest',['The middle value','The value that appears most often','The total']]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}

const G={key:'survey-squad-1',name:'Pathshala survey squad',
  levels:['Picture charts','Tallies and bar charts','Averages and percentages'],
  sub:s=>s.prog>=GOAL?'Your family’s survey report is complete':'Every right answer adds a result to the family survey report',
  tally:s=>s.prog>=GOAL?`Your family recorded ${s.prog} results`:s.prog?`${s.prog} of ${GOAL} results recorded`:'Who’ll record the first result?',
  learn:`<ul><li><b>Little one</b> reads a picture chart of pathshala votes, like favourite Tirthankara sign or puja offering, to find what got the most or fewest.</li><li><b>Big kid</b> reads tally marks, where a line across four marks makes five, and bar charts of Jain festivals and story heroes, to find totals and differences.</li>
<li><b>Grown-up</b> works out the mean, median, mode and range of things like samayikas done this month or lamps lit at Diwali, and turns pathshala survey results into percentages.</li></ul>
<p>The <b>mean</b> is the total divided by how many values there are. The <b>median</b> is the middle value in order, the <b>mode</b> is the most common, and the <b>range</b> is the biggest minus the smallest.</p>
<p>Try a real survey at home or at pathshala: ask everyone their favourite Jain story and draw a tally chart together.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*5);let h='<svg viewBox="0 0 300 200"><rect x="60" y="20" width="180" height="170" rx="10" fill="#fff" stroke="#16655a" stroke-width="4"/><rect x="120" y="10" width="60" height="22" rx="6" fill="#16655a"/>';
  const hs=[40,70,55,95,80];for(let i=0;i<5;i++)h+=`<rect x="${82+i*30}" y="${170-hs[i]}" width="20" height="${hs[i]}" rx="3" fill="${i<k?['#16a085','#f39c12','#e74c3c','#8e44ad','#2e86de'][i]:'#e2efec'}"/>`;
  h+='<line x1="76" y1="170" x2="226" y2="170" stroke="#16655a" stroke-width="3"/></svg>';$('art').innerHTML=h;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:100,lives:3},{time:110,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[]};['big','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,cls,bcls,html){$('opts').className=cls||'';$('opts').innerHTML=o.map((x,i)=>`<button class="ob ${bcls||''}" data-i="${i}">${html?html(x):esc(String(x))}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function next(){S.n++;S.lock=0;S.t0=S.t;$('big').innerHTML='';let q,a,o;
  if(S.li===0){const st=pick(SETS),cats=shuffle(st[1]).slice(0,3),vals=distinct(3,1,5),most=Math.random()<.65,idx=vals.indexOf(most?Math.max(...vals):Math.min(...vals));
    a=cats[idx];o=cats.slice();S.q={ans:a,opts:o};$('ask').innerHTML=`Which ${most?'got the most':'got the fewest'}?`;$('big').innerHTML=picto(cats,vals);say(`Look at the chart. Which ${most?'got the most':'got the fewest'}?`);setOpts(o,'three','em',x=>`<b>${x[0]}</b>${esc(x[1])}`);return}
  const r=Math.random();
  if(S.li===1){
    if(r<.25){const n=ri(3,S.right<4?12:23);a=n;q='What number do these tally marks show?';$('big').innerHTML=tally(n);o=fill(n,[n+1,n-1,n+5,n-5,n+2])}
    else{const st=pick(SETS),cats=st[1],step=S.right<5?1:2,vals=distinct(4,1,step===1?9:10).map(v=>v*step),k=ri(0,3);let j=ri(0,3);while(j===k||vals[j]===vals[k])j=ri(0,3);
      $('big').innerHTML=bars(cats,vals,step);const kind=Math.random();
      if(kind<.35){a=vals[k];q=`In a survey about ${st[0]}, how many chose ${cats[k][1]}?`;o=fill(a,[a+step,a-step,a+2*step,a-2*step])}
      else if(kind<.65){const [b,c]=vals[k]>vals[j]?[k,j]:[j,k];a=vals[b]-vals[c];q=`How many more chose ${cats[b][1]} than ${cats[c][1]}?`;o=fill(a,[a+step,a-step,vals[b],vals[b]+vals[c]])}
      else if(kind<.85){a=vals.reduce((x,y)=>x+y,0);q=`In a survey about ${st[0]}, how many people answered altogether?`;o=fill(a,[a+step,a-step,a+2*step,Math.max(...vals)])}
      else{const mi=vals.indexOf(Math.min(...vals));a=cats[mi][1];q=`In a survey about ${st[0]}, which was chosen least?`;o=shuffle(cats.map(c=>c[1]))}}}
  else{
    if(r<.42){const n=pick([5,5,6,7]);let xs;do{xs=Array.from({length:n},()=>ri(1,12))}while(xs.reduce((a,b)=>a+b,0)%n);const srt=[...xs].sort((a,b)=>a-b),sum=xs.reduce((a,b)=>a+b,0),kind=pick(['mean','median','range','mode']);
      const ctx=pick(CTX);$('big').innerHTML=`<div class="list"><small>${ctx}</small><br>${xs.join(', ')}</div>`;
      if(kind==='mode'){const c={};xs.forEach(x=>c[x]=(c[x]||0)+1);const mx=Math.max(...Object.values(c));const modes=Object.keys(c).filter(k=>c[k]===mx);if(mx<2||modes.length>1)return redo();}
      if(kind==='median'&&n%2===0)return redo();
      const v={mean:sum/n,median:srt[(n-1)>>1],range:srt[n-1]-srt[0]};
      if(kind==='mode'){const c={};xs.forEach(x=>c[x]=(c[x]||0)+1);a=+Object.keys(c).find(k=>c[k]===Math.max(...Object.values(c)))}else a=v[kind];
      q=`What is the ${kind} of these numbers?`;o=fill(a,[v.mean,v.median,v.range,srt[n-1],sum,a+1,a-1].filter(x=>x!==a&&Number.isInteger(x)))}
    else if(r<.72){const tot=pick([20,40,50,100]),pc=pick([10,20,25,30,40,50,60,75,80].filter(x=>tot*x%100===0)),part=tot*pc/100;a=`${pc}%`;
      q=`${tot} children at pathshala, the Jain Sunday school, were asked about their ${pick(SETS)[0]}. ${part} gave the same answer. What percentage is that?`;o=fill(pc,[pc+5,pc-5,part,pc*2,100-pc].filter(x=>x>0&&x<=100)).map(x=>x+'%')}
    else{const left=CH.filter(f=>!S.used.includes(f[0])),f=pick(left.length?left:CH);S.used.push(f[0]);q=f[0];a=f[1];o=shuffle([f[1],...f[2]])}}
  S.q={ans:String(a),opts:o.map(String)};$('ask').innerHTML=esc(q);setOpts(S.q.opts)}
function redo(){S.n--;return next()}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say('Count the pictures in each column. Try again!');return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  const show=Array.isArray(q.ans)?q.ans[1]:q.ans;
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<10?5:0))*m;S.score+=p;K.great();if(S.li===0)say(`Yes! ${show}!`);else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${show}`,2400)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?(S.li===0?1400:1100):2500)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Chart reader!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'result':'results'} recorded.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
