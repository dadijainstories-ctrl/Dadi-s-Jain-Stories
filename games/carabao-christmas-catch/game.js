// Carabao Christmas catch. Ported from the owner's claude.ai artifact of the same name
// (22 Dec 2026): same game, with styles and script in their own files for the site's CSP.
{
const $=i=>document.getElementById(i),cv=$('c'),g=cv.getContext('2d'),T=Math.PI*2;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

// Levels: tune these to make the game easier or harder. v = fall speed at start and end.
const LV=[
 {time:45,v:[165,205],gap:[1.15,.9],hw:78,coal:0,lives:0,sway:0,reach:170},
 {time:60,v:[250,430],gap:[.85,.5],hw:62,coal:.2,lives:3,sway:0,reach:260},
 {time:60,v:[360,640],gap:[.62,.34],hw:50,coal:.27,lives:3,sway:55,reach:380}];
const PER=10,LIGHTS=20,KEY='carabao-catch-1';
let save={best:[0,0,0],gifts:0,sound:true};
try{Object.assign(save,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){}
const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(save))}catch(e){}};

let W=400,H=800,k=1,bg=null,mode='menu',L=LV[1],li=1,S=null,items=[],bits=[],pops=[];
let px=0,tx=0,face=0,sad=0,keys={},last=0,now=0,party=0;
const snow=Array.from({length:calm?0:34},()=>({x:Math.random(),y:Math.random(),r:rnd(1.5,3.5),v:rnd(.02,.05)}));

/* ---------- scenery, painted once per size ---------- */
function size(){
  const d=Math.min(devicePixelRatio||1,2),w=innerWidth,h=innerHeight;
  cv.width=w*d;cv.height=h*d;k=h/800;H=800;W=w/k;
  bg=document.createElement('canvas');bg.width=cv.width;bg.height=cv.height;
  const b=bg.getContext('2d');b.scale(k*d,k*d);scene(b);
  g.setTransform(k*d,0,0,k*d,0,0);px=tx=W/2;
}
function palm(b,x,y,h,lean,col){
  b.strokeStyle=b.fillStyle=col;b.lineWidth=h*.045;b.lineCap='round';
  const tx=x+lean,ty=y-h;b.beginPath();b.moveTo(x,y);b.quadraticCurveTo(x+lean*.1,y-h*.6,tx,ty);b.stroke();
  for(let i=0;i<8;i++){const a=-Math.PI*1.12+i*Math.PI*1.24/7,r=h*.42,ex=tx+Math.cos(a)*r,ey=ty+Math.sin(a)*r*.55+r*.32;
    b.beginPath();b.moveTo(tx,ty);b.quadraticCurveTo(tx+Math.cos(a)*r*.6,ty+Math.sin(a)*r*.9-r*.12,ex,ey);
    b.quadraticCurveTo(tx+Math.cos(a)*r*.5,ty+Math.sin(a)*r*.5+r*.02,tx,ty);b.fill()}
}
function scene(b){
  let q=b.createLinearGradient(0,0,0,680);q.addColorStop(0,'#4a0a26');q.addColorStop(.5,'#b3243f');q.addColorStop(.82,'#ee6a45');q.addColorStop(1,'#ffb765');
  b.fillStyle=q;b.fillRect(0,0,W,H);
  b.fillStyle='#ffe9c9';for(let i=0;i<46;i++){const x=(i*137.5)%W,y=(i*89.3)%330;b.globalAlpha=.25+(i%4)*.18;b.beginPath();b.arc(x,y,1+(i%3)*.7,0,T);b.fill()}b.globalAlpha=1;
  b.fillStyle='#ffe2a6';b.beginPath();b.arc(W*.8,560,58,0,T);b.fill();
  const hill=(c,y,a,f,p)=>{b.fillStyle=c;b.beginPath();b.moveTo(0,H);for(let x=0;x<=W+20;x+=20)b.lineTo(x,y+Math.sin(x*f+p)*a+Math.sin(x*f*2.3+p)*a*.35);b.lineTo(W+20,H);b.fill()};
  hill('#c94a4a',600,34,.009,1);hill('#8e2a44',640,22,.013,3);
  palm(b,W*.93,700,250,-34,'#561532');palm(b,W*.84,700,170,20,'#561532');
  // bahay kubo
  const hx=Math.max(78,W*.17),hy=690;b.fillStyle='#4a1a22';[-40,-14,14,40].forEach(o=>b.fillRect(hx+o-3,hy-34,6,44));
  b.fillStyle='#9c5a34';b.fillRect(hx-50,hy-88,100,56);b.fillStyle='#7d4429';for(let i=0;i<5;i++)b.fillRect(hx-50+i*21,hy-88,3,56);
  b.fillStyle='#ffe08a';b.fillRect(hx-34,hy-76,26,24);b.fillRect(hx+10,hy-76,26,24);b.fillStyle='#7d4429';b.fillRect(hx-22,hy-76,3,24);b.fillRect(hx+22,hy-76,3,24);
  b.fillStyle='#6b3524';b.beginPath();b.moveTo(hx-70,hy-80);b.quadraticCurveTo(hx-34,hy-104,hx-20,hy-146);b.lineTo(hx+20,hy-146);b.quadraticCurveTo(hx+34,hy-104,hx+70,hy-80);b.fill();
  b.fillStyle='#8a4a2e';b.beginPath();b.moveTo(hx-70,hy-80);b.quadraticCurveTo(hx-34,hy-104,hx-20,hy-146);b.lineTo(hx-4,hy-146);b.quadraticCurveTo(hx-16,hy-104,hx-34,hy-80);b.fill();
  hill('#14543f',700,7,.016,0);b.fillStyle='#0c3a2d';b.fillRect(0,742,W,60);
  b.strokeStyle='#1d6d52';b.lineWidth=3;for(let x=6;x<W;x+=26){b.beginPath();b.moveTo(x,742);b.lineTo(x-5,730);b.moveTo(x,742);b.lineTo(x+4,728);b.stroke()}
}

/* ---------- drawings ---------- */
function star(r,q=.46,n=5){g.beginPath();for(let i=0;i<n*2;i++){const a=-Math.PI/2+i*Math.PI/n,R=i%2?r*q:r;g.lineTo(Math.cos(a)*R,Math.sin(a)*R)}g.closePath()}
const GC=[['#1fa08a','#fff4dc'],['#fff4dc','#d2333f'],['#ffd34d','#d2333f'],['#3f7fd0','#ffd34d']];
function item(o){
  g.save();g.translate(o.x,o.y);g.rotate(o.rot);g.lineJoin='round';g.lineCap='round';
  if(o.t==='gift'){const [a,b]=GC[o.c];g.fillStyle='#3a081e';rr(-29,-25,58,54,9);g.fill();
    g.fillStyle=a;rr(-25,-13,50,38,5);g.fill();rr(-28,-22,56,16,5);g.fill();g.fillStyle='#0002';g.fillRect(-25,-6,50,5);g.fillRect(10,-6,15,31);
    g.fillStyle=b;g.fillRect(-6,-22,12,47);g.strokeStyle=b;g.lineWidth=7;g.beginPath();g.ellipse(-10,-29,9,6,.5,0,T);g.moveTo(19,-29);g.ellipse(10,-29,9,6,-.5,0,T);g.stroke()}
  if(o.t==='cane'){const p=()=>{g.beginPath();g.moveTo(8,30);g.lineTo(8,-10);g.arc(-5,-10,13,0,Math.PI,true);g.stroke()};
    g.strokeStyle='#3a081e';g.lineWidth=20;p();g.strokeStyle='#fff';g.lineWidth=13;p();g.strokeStyle='#d2333f';g.setLineDash([8,10]);g.lineCap='butt';p();g.setLineDash([])}
  if(o.t==='parol')parol(30,20,o.y/60);
  if(o.t==='bell'){g.fillStyle='#3a081e';g.beginPath();g.arc(0,0,32,0,T);g.fill();g.fillStyle='#ffd34d';g.beginPath();g.moveTo(-23,15);g.quadraticCurveTo(-15,8,-15,-4);g.arc(0,-6,15,Math.PI,0);g.quadraticCurveTo(15,8,23,15);g.closePath();g.fill();
    g.fillStyle='#fff';g.fillRect(-9,-12,5,16);g.fillStyle='#d2333f';g.beginPath();g.arc(0,19,6,0,T);g.fill()}
  if(o.t==='coal'){g.fillStyle='#ffdca0';blob(33);g.fillStyle='#1d1420';blob(28);g.fillStyle='#46384c';g.beginPath();g.moveTo(-17,-12);g.lineTo(-3,-23);g.lineTo(8,-15);g.lineTo(-6,-9);g.fill();
    g.fillStyle='#fff';g.beginPath();g.arc(-9,3,5.5,0,T);g.arc(9,3,5.5,0,T);g.fill();g.fillStyle='#d2333f';g.beginPath();g.arc(-8,4,2.5,0,T);g.arc(8,4,2.5,0,T);g.fill();
    g.strokeStyle='#fff';g.lineWidth=3;g.beginPath();g.moveTo(-17,-6);g.lineTo(-5,-1);g.moveTo(17,-6);g.lineTo(5,-1);g.moveTo(-7,17);g.quadraticCurveTo(0,11,7,17);g.stroke()}
  g.restore();
}
function rr(x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
function blob(r){g.beginPath();[1,.9,1.04,.88,1,.93,1.05,.9].forEach((m,i)=>g.lineTo(Math.cos(i*T/8+.2)*r*m,Math.sin(i*T/8+.2)*r*m));g.closePath();g.fill()}
const PC=['#ffd34d','#1fa08a','#ff8c4a','#e84a7a','#58b7e8'];
function parol(r,lit,t){
  // tassels
  g.lineCap='round';for(const s of[-1,1]){g.save();g.translate(s*r*.59,r*.81);g.strokeStyle='#fff4dc';g.lineWidth=r*.045;for(let i=-2;i<3;i++){g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(i*r*.05,r*.2,i*r*.075+Math.sin(t*2+i)*r*.02,r*.42);g.stroke()}g.fillStyle='#e84a7a';g.beginPath();g.arc(0,r*.04,r*.09,0,T);g.fill();g.restore()}
  g.strokeStyle='#3a081e';g.lineWidth=r*.1;g.beginPath();g.arc(0,0,r*1.02,0,T);g.stroke();g.strokeStyle=lit>=LIGHTS?'#ffd34d':'#c98a4a';g.lineWidth=r*.05;g.stroke();
  const P=[];for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,R=i%2?r*.42:r;P.push([Math.cos(a)*R,Math.sin(a)*R])}
  for(let i=0;i<10;i++){const a=P[i],b=P[(i+1)%10],on=lit>=(i+1)*2,arm=Math.floor(((i+1)%10)/2);
    g.fillStyle=on?PC[arm]:'#6b1a36';g.beginPath();g.moveTo(0,0);g.lineTo(...a);g.lineTo(...b);g.closePath();g.fill();
    if(i%2===0){g.fillStyle='#0000002b';g.fill()}}
  g.strokeStyle='#3a081e';g.lineWidth=r*.035;g.lineJoin='round';star(r,.42);g.stroke();
  if(r>40)for(let i=0;i<LIGHTS;i++){const a=P[i>>1],b=P[((i>>1)+1)%10],m=i%2?.75:.25,x=a[0]+(b[0]-a[0])*m,y=a[1]+(b[1]-a[1])*m,on=i<lit;
    if(on){g.fillStyle='#fff2b055';g.beginPath();g.arc(x,y,r*(.085+(calm?0:Math.sin(t*4+i*1.7)*.02)),0,T);g.fill()}
    g.fillStyle=on?'#fffbe0':'#3a081e';g.beginPath();g.arc(x,y,r*.043,0,T);g.fill()}
  g.fillStyle=lit>0?'#fff4dc':'#a03a50';star(r*.2,.5);g.fill();
}
function carabao(x,y,s,hw,t){
  const bob=calm?0:Math.sin(t*5)*2,lean=clamp((tx-px)*.0015,-.1,.1);
  g.save();g.translate(x,y);g.scale(s,s);g.fillStyle='#0004';g.beginPath();g.ellipse(0,0,80,10,0,0,T);g.fill();g.rotate(lean);
  g.fillStyle='#38414f';[-42,16].forEach(o=>{rr(o,-34,26,36,8);g.fill()});g.fillStyle='#1c222c';[-42,16].forEach(o=>{rr(o,-8,26,10,4);g.fill()});
  g.fillStyle='#4d5968';g.beginPath();g.ellipse(0,-58,62,42,0,0,T);g.fill();g.fillStyle='#38414f';g.beginPath();g.ellipse(0,-42,50,24,0,0,T);g.fill();
  g.translate(0,bob);
  // horns
  for(const m of[-1,1]){g.save();g.scale(m,1);g.fillStyle='#e8d6b0';g.beginPath();g.moveTo(24,-128);g.quadraticCurveTo(96,-124,112,-178);g.quadraticCurveTo(118,-110,34,-100);g.closePath();g.fill();
    g.fillStyle='#b99f72';g.beginPath();g.moveTo(34,-100);g.quadraticCurveTo(118,-110,112,-178);g.quadraticCurveTo(106,-122,30,-110);g.fill();
    g.fillStyle='#38414f';g.beginPath();g.ellipse(56,-92,24,11,.35,0,T);g.fill();g.fillStyle='#e58f8f';g.beginPath();g.ellipse(57,-91,15,6,.35,0,T);g.fill();g.restore()}
  // head
  g.fillStyle='#5f6d7e';g.beginPath();g.moveTo(-40,-122);g.quadraticCurveTo(0,-142,40,-122);g.quadraticCurveTo(46,-82,30,-52);g.quadraticCurveTo(0,-36,-30,-52);g.quadraticCurveTo(-46,-82,-40,-122);g.fill();
  g.fillStyle='#8d9aa8';g.beginPath();g.ellipse(0,-58,35,22,0,0,T);g.fill();
  g.fillStyle='#2a313c';g.beginPath();g.ellipse(-12,-65,5,4,0,0,T);g.ellipse(12,-65,5,4,0,0,T);g.fill();
  const blink=(t%3.4)<.12;g.strokeStyle='#2a313c';g.lineWidth=4;g.lineCap='round';
  if(sad>0){for(const m of[-20,20]){g.beginPath();g.moveTo(m-6,-104);g.lineTo(m+6,-92);g.moveTo(m+6,-104);g.lineTo(m-6,-92);g.stroke()}g.beginPath();g.moveTo(-10,-46);g.quadraticCurveTo(0,-54,10,-46);g.stroke()}
  else{if(blink||face>0)for(const m of[-20,20]){g.beginPath();g.arc(m,-95,7,Math.PI*1.1,Math.PI*1.9);g.stroke()}
    else for(const m of[-20,20]){g.fillStyle='#fff';g.beginPath();g.arc(m,-98,9.5,0,T);g.fill();g.fillStyle='#1c222c';g.beginPath();g.arc(m+clamp((tx-px)*.05,-3,3),-99,5.5,0,T);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(m+2,-101,1.8,0,T);g.fill()}
    if(face>0){g.fillStyle='#7a1230';g.beginPath();g.arc(0,-55,12,0,Math.PI);g.fill()}else{g.beginPath();g.arc(0,-60,13,.35,Math.PI-.35);g.stroke()}}
  // scarf and bell
  g.fillStyle='#d2333f';g.beginPath();g.moveTo(-44,-42);g.quadraticCurveTo(0,-20,44,-42);g.lineTo(42,-27);g.quadraticCurveTo(0,-4,-42,-27);g.fill();g.fillStyle='#ffd34d';g.beginPath();g.arc(0,-16,10,0,T);g.fill();g.fillStyle='#7a4a10';g.fillRect(-6,-16,12,3);
  // basket
  g.fillStyle='#7d4429';g.beginPath();g.ellipse(0,-176,hw,10,0,0,T);g.fill();
  if(S&&S.gifts)for(let i=0;i<Math.min(5,Math.ceil(S.gifts/6));i++){g.fillStyle=GC[i%4][0];g.fillRect(-hw*.7+i*hw*.3,-190+(i%2)*5,hw*.27,18)}
  g.fillStyle='#d99a55';g.beginPath();g.moveTo(-hw,-176);g.quadraticCurveTo(0,-160,hw,-176);g.lineTo(hw*.68,-128);g.quadraticCurveTo(0,-116,-hw*.68,-128);g.closePath();g.fill();
  g.strokeStyle='#a8683a';g.lineWidth=3;for(let j=1;j<4;j++){const yy=-172+j*12,w=hw*(1-.08*j);g.beginPath();g.moveTo(-w,yy);g.quadraticCurveTo(0,yy+13,w,yy);g.stroke()}
  for(let i=-3;i<4;i++){g.beginPath();g.moveTo(i*hw*.27,-168);g.lineTo(i*hw*.19,-124);g.stroke()}
  g.strokeStyle='#ffe0a0';g.lineWidth=5;g.beginPath();g.moveTo(-hw,-176);g.quadraticCurveTo(0,-160,hw,-176);g.stroke();
  g.restore();
}

/* ---------- sound ---------- */
let ac=null,mg=null,beat=0,nextT=0;
const JB=[[4,1],[4,1],[4,2],[4,1],[4,1],[4,2],[4,1],[7,1],[0,1.5],[2,.5],[4,4],[5,1],[5,1],[5,1.5],[5,.5],[5,1],[4,1],[4,1],[4,.5],[4,.5],[4,1],[2,1],[2,1],[4,1],[2,2],[7,2],
 [4,1],[4,1],[4,2],[4,1],[4,1],[4,2],[4,1],[7,1],[0,1.5],[2,.5],[4,4],[5,1],[5,1],[5,1.5],[5,.5],[5,1],[4,1],[4,1],[4,.5],[4,.5],[7,1],[7,1],[5,1],[2,1],[0,4]];
function wake(){try{if(!ac){ac=new (window.AudioContext||webkitAudioContext)();mg=ac.createGain();mg.connect(ac.destination)}mg.gain.value=save.sound?1:0;ac.resume().catch(()=>{})}catch(e){}}
function note(n,at,d,vol,type='triangle'){if(!ac)return;const o=ac.createOscillator(),a=ac.createGain();o.type=type;o.frequency.value=523.25*2**(n/12);a.gain.setValueAtTime(vol,at);a.gain.exponentialRampToValueAtTime(.001,at+d);o.connect(a).connect(mg);o.start(at);o.stop(at+d)}
const fx=(ns,type,v=.13)=>{if(ac)ns.forEach((n,i)=>note(n,ac.currentTime+i*.06,.2,v,type))};
function music(){if(!ac)return;if(nextT<ac.currentTime)nextT=ac.currentTime+.05;const q=li===0?.32:.25;while(nextT<ac.currentTime+.25){const [n,d]=JB[beat++%JB.length];note(n,nextT,d*q*1.2,.05);note(n-12,nextT,d*q,.025,'sine');nextT+=d*q}}
$('snd').onclick=()=>{save.sound=!save.sound;store();wake();sndUI()};
function sndUI(){$('wave').style.display=save.sound?'':'none';$('snd').setAttribute('aria-pressed',save.sound);$('snd').setAttribute('aria-label',save.sound?'Sound on':'Sound off')}

/* ---------- game ---------- */
const lights=()=>Math.min(LIGHTS,Math.floor(save.gifts/PER));
function show(m){mode=m;$('menu').hidden=m!=='menu';$('title').hidden=m!=='menu';$('hud').hidden=m!=='play'&&m!=='rest';$('over').hidden=m!=='over';$('rest').hidden=m!=='rest';$('snd').hidden=$('home').hidden=m==='play'||m==='rest';
  if(m==='menu'){S=null;items=[];const n=lights(),full=n>=LIGHTS;$('fresh').hidden=!full;$('sub').textContent=full?'Maligayang Pasko! You lit the whole parol':'Every gift you catch lights the parol';
    $('tally').textContent=full?`Your family caught ${save.gifts} gifts together`:save.gifts?`${n} of ${LIGHTS} lights lit, ${PER-save.gifts%PER} gifts to the next one`:'Who’s playing first?';
    LV.forEach((_,i)=>$('l'+i).querySelector('i').textContent=save.best[i]?'Best '+save.best[i]:'');if(full)party=6}
}
function begin(i){li=i;L=LV[i];wake();S={t:0,score:0,gifts:0,streak:0,lives:L.lives,next:1,lastX:W/2,slow:0,end:0};items=[];bits=[];pops=[];px=tx=W/2;face=sad=0;beat=0;nextT=0;party=0;hud();show('play');
  pops.push({x:W/2,y:330,s:'Slide to move!',a:2.6,z:44});if(i)pops.push({x:W/2,y:380,s:'Don’t catch the coal',a:2.6,z:28})}
const heart='<path d="M12 21C-3 11 4 1 12 7c8-6 15 4 0 14z"/>';
function hud(){$('score').textContent=S.score;$('lives').innerHTML=Array.from({length:L.lives},(_,i)=>`<svg viewBox="0 0 24 24" class="${i<S.lives?'':'x'}">${heart}</svg>`).join('')}
const lane=()=>{const w=Math.min(W,620);return[(W-w)/2+40,(W+w)/2-40]};
function spawn(p){const [a,b]=lane(),r=Math.random();let t='gift';
  if(r<L.coal)t='coal';else{const q=Math.random();if(q<.09)t='parol';else if(q<.27)t='cane';else if(q<.31&&li)t='bell'}
  const x=clamp(S.lastX+rnd(-L.reach,L.reach),a,b);S.lastX=x;
  items.push({t,x,x0:x,y:-40,c:Math.floor(rnd(0,4)),rot:rnd(-.2,.2),w:rnd(-.5,.5),ph:rnd(0,T),v:(L.v[0]+(L.v[1]-L.v[0])*p)*(t==='parol'&&li?1.15:1)})}
function burst(x,y,n,cs){for(let i=0;i<(calm?4:n);i++)bits.push({x,y,vx:rnd(-190,190),vy:rnd(-320,-60),a:rnd(.5,1),c:cs[i%cs.length],r:rnd(3,7)})}
function caught(o,y){
  if(o.t==='coal'){S.lives--;S.streak=0;sad=.9;fx([-12,-15,-19],'sawtooth',.07);burst(o.x,y,12,['#1d1420','#46384c']);pops.push({x:px,y:y-30,s:'Oh no!',a:.9,z:34});if(navigator.vibrate)try{navigator.vibrate(120)}catch(e){}hud();if(S.lives<=0)finish();return}
  S.streak++;S.gifts++;face=.35;const m=li?Math.min(4,1+Math.floor(S.streak/8)):1,p=({gift:1,cane:2,parol:5,bell:1})[o.t]*m;S.score+=p;
  if(o.t==='bell'){S.slow=4;fx([12,16,19,24],'sine');pops.push({x:px,y:y-60,s:'Slow time!',a:1.2,z:36})}else if(o.t==='parol')fx([7,12,16,19]);else fx([12,16]);
  if(li&&S.streak%8===0&&S.streak<=24)pops.push({x:px,y:y-90,s:`${m}× points!`,a:1.2,z:40});
  burst(o.x,y,o.t==='parol'?22:9,PC);pops.push({x:o.x,y:y-20,s:'+'+p,a:.8,z:o.t==='parol'?44:30});hud()}
function finish(){
  if(S.end)return;S.end=1;const old=lights();save.gifts+=S.gifts;const rec=S.score>save.best[li];if(rec)save.best[li]=S.score;store();
  const add=lights()-old,out=L.lives&&S.lives<=0;
  $('msg').textContent=rec?'New best score!':out?'Bonked by coal!':li?'Time’s up!':'Hooray, well done!';$('pts').textContent=S.score;
  $('det').textContent=`${S.gifts} ${S.gifts===1?'gift':'gifts'} caught`+(add>0?`, and ${add} new parol ${add===1?'light':'lights'}!`:'')+(rec?'':` Best is ${save.best[li]}.`).replace(/^ /,add>0?' ':'. ');
  items=[];fx(out?[4,0,-5]:[0,4,7,12,16]);if(!out||rec)party=2.5;show('over')}
function step(d){
  S.t+=d;const p=clamp(S.t/L.time,0,1);if(S.slow>0)S.slow-=d;const sd=d*(S.slow>0?.5:1);
  const [a,b]=lane();if(keys.l)tx-=620*d;if(keys.r)tx+=620*d;tx=clamp(tx,a-10,b+10);px+=(tx-px)*Math.min(1,d*16);
  S.next-=sd;if(S.next<=0&&S.t<L.time-1){spawn(p);S.next=L.gap[0]+(L.gap[1]-L.gap[0])*p}
  const rim=748-176;
  for(const o of items){const y0=o.y;o.y+=o.v*sd;o.rot+=o.w*sd;if(L.sway)o.x=clamp(o.x0+Math.sin(o.y*.012+o.ph)*L.sway,a,b);
    const hw=L.hw+(o.t==='coal'?-8:16);if(!o.hit&&y0<rim+22&&o.y>=rim-14&&Math.abs(o.x-px)<hw){o.hit=1;caught(o,rim);if(mode!=='play')return}
    else if(!o.hit&&o.y>740){o.hit=1;if(o.t!=='coal'){if(li)S.streak=0;burst(o.x,742,4,['#1d6d52','#fff4dc'])}}}
  items=items.filter(o=>!o.hit);$('bar').firstElementChild.style.transform=`scaleX(${1-p})`;music();if(p>=1)finish();
}
function frame(ts){
  const d=Math.min(.04,(ts-last)/1000||0);last=ts;if(mode!=='rest')now+=d;
  if(mode==='play')step(d);
  if(mode!=='rest'){face-=d;sad-=d;for(const b of bits){b.x+=b.vx*d;b.y+=b.vy*d;b.vy+=700*d;b.a-=d}bits=bits.filter(b=>b.a>0);for(const q of pops){q.a-=d;q.y-=36*d}pops=pops.filter(q=>q.a>0);
    if(party>0){party-=d;if(Math.random()<d*5)burst(rnd(W*.1,W*.9),rnd(140,420),16,PC)}}
  g.drawImage(bg,0,0,W,H);
  g.fillStyle='#fff8ea';for(const s of snow){s.y=(s.y+s.v*d)%1;g.globalAlpha=.6;g.beginPath();g.arc(((s.x+Math.sin(now*.5+s.x*20)*.02)*W+W)%W,s.y*H,s.r,0,T);g.fill()}g.globalAlpha=1;
  if(mode==='play'||mode==='rest'){carabao(px,748,1,L.hw,now);items.forEach(item);if(S.slow>0){g.fillStyle='#58b7e822';g.fillRect(0,0,W,H)}}
  else{
    const el=mode==='menu'?$('menu'):$('over'),top=el.getBoundingClientRect().top/k,th=mode==='menu'?$('title').getBoundingClientRect().bottom/k:50;
    tx=W/2+(calm?0:Math.sin(now*.8)*60);px=W/2;const cs=.95,room=top-150-th,r=clamp(room*.36,40,Math.min(W*.34,190)),y=th+room*.46;
    g.strokeStyle='#3a081e';g.lineWidth=4;g.beginPath();g.moveTo(W/2,mode==='menu'?th+4:0);g.lineTo(W/2,y-r);g.stroke();
    const n=lights();if(n){const q=g.createRadialGradient(W/2,y,r*.3,W/2,y,r*2);q.addColorStop(0,`rgba(255,226,140,${.15+.5*n/LIGHTS})`);q.addColorStop(1,'rgba(255,200,110,0)');g.fillStyle=q;g.fillRect(W/2-r*2,y-r*2,r*4,r*4)}
    g.save();g.translate(W/2,y);g.rotate(calm?0:Math.sin(now*1.1)*.05);parol(r,n,now);g.restore();
    carabao(W/2,top+42,cs,70,now)}
  for(const b of bits){g.globalAlpha=Math.min(1,b.a*2);g.fillStyle=b.c;g.fillRect(b.x-b.r/2,b.y-b.r/2,b.r,b.r*1.3)}g.globalAlpha=1;
  g.textAlign='center';g.lineJoin='round';for(const q of pops){g.globalAlpha=Math.min(1,q.a*3);g.font=`${q.z}px "Lilita One",Nunito,sans-serif`;g.lineWidth=8;g.strokeStyle='#4a0a26';const x=clamp(q.x,q.s.length*q.z*.27,W-q.s.length*q.z*.27);g.strokeText(q.s,x,q.y);g.fillStyle='#fff4dc';g.fillText(q.s,x,q.y)}g.globalAlpha=1;
  requestAnimationFrame(frame);
}

/* ---------- controls ---------- */
const move=e=>{if(mode==='play')tx=e.clientX/k};
cv.addEventListener('pointerdown',e=>{try{cv.setPointerCapture(e.pointerId)}catch(x){}move(e)});cv.addEventListener('pointermove',move);
const pause=()=>{if(mode==='play')show('rest')},go=()=>{wake();show('play')};
addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='a')keys.l=1;if(e.key==='ArrowRight'||e.key==='d')keys.r=1;if(e.key==='Escape'||e.key==='p')mode==='play'?pause():mode==='rest'&&go()});
addEventListener('keyup',e=>{if(e.key==='ArrowLeft'||e.key==='a')keys.l=0;if(e.key==='ArrowRight'||e.key==='d')keys.r=0});
addEventListener('blur',()=>{keys={}});document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
LV.forEach((_,i)=>$('l'+i).onclick=()=>begin(i));
$('pause').onclick=pause;$('resume').onclick=go;$('quit').onclick=()=>finish();$('again').onclick=()=>begin(li);$('pass').onclick=()=>{wake();show('menu')};
$('fresh').onclick=()=>{save.gifts=0;party=0;store();show('menu')};
addEventListener('resize',size);
size();sndUI();show('menu');requestAnimationFrame(frame);
}
