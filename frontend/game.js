const IMG={cabin:"cabin.jpg",forest:"forest.jpg",woods:"woods.jpg",inside:"inside.jpg",hero:"hero.jpg",sprite:"sprite.png",intro1:"intro1.jpg",intro2:"intro2.jpg",home:"home.jpg",cabinOpen:"cabin_open.jpg",cabinCut:"cabin_cut.jpg"};
const $=i=>document.getElementById(i);
const IT={snow:["❄️","Snow"],wood:["🪵","Wood"],water:["💧","Water"],berries:["🍓","Berries"],mushroom:["🍄","Mushroom"],fish:["🐟","Fish"],herb:["🌿","Herb"],jam:["🍯","Berry jam"],soup:["🍲","Mushroom soup"],grill:["🍣","Grilled fish"],tea:["🍵","Herbal tea"],medicine:["💊","Medicine"]};
const C=k=>S.cnt[k],I=k=>S.inv[k];
const DAYS=[
 {h:"Day 1: Melt snow",p:"Learn the cabin routine: snow to water, fire for warmth, berries for food.",req:[
  ["Melt snow twice at the fireplace",()=>C("melt")>=2,()=>Math.min(2,C("melt"))+"/2"],
  ["Add a log to the fire",()=>C("fire")>=1,()=>Math.min(1,C("fire"))+"/1"],
  ["Pick berries once",()=>C("berry")>=1,()=>Math.min(1,C("berry"))+"/1"],
  ["Store a berry in the fridge",()=>(S.box.fridge.berries||0)>=1,()=>Math.min(1,S.box.fridge.berries||0)+"/1"]]},
 {h:"Day 2: Wood and water",p:"The cold is getting worse. Stock up on firewood and keep the fire burning.",req:[
  ["Chop wood 3 times",()=>C("chop")>=3,()=>Math.min(3,C("chop"))+"/3"],
  ["Store 3 wood in the cupboard",()=>(S.box.cupboard.wood||0)>=3,()=>Math.min(3,S.box.cupboard.wood||0)+"/3"],
  ["Keep 2 water in your pack",()=>I("water")>=2,()=>Math.min(2,I("water"))+"/2"],
  ["Add 2 logs to the fire",()=>C("fire")>=2,()=>Math.min(2,C("fire"))+"/2"]]},
 {h:"Day 3: Blankets and cleaning",p:"The nights are freezing. Find the old blankets, wash them, dry them on a wooden stand, and clean the cabin.",req:[
  ["Solve the puzzles and find 2 blankets",()=>S.d3.found.length>=2,()=>S.d3.found.length+"/2"],
  ["Wash the blankets at the fireplace (2 water)",()=>S.d3.washed,()=>+S.d3.washed+"/1"],
  ["Build a wooden stand (4 wood)",()=>S.d3.stand,()=>+S.d3.stand+"/1"],
  ["Squeeze the blankets dry 3 times",()=>S.d3.sq>=3,()=>S.d3.sq+"/3"],
  ["Sweep 3 places in the cabin",()=>S.d3.swept.length>=3,()=>S.d3.swept.length+"/3"]]},
 {h:"Day 4: Food is running low",p:"The berries won’t last. Unlock recipes from the old recipe book in the kitchen, forage mushrooms and fish, cook, and store food in the fridge.",req:[
  ["Unlock 3 recipes (pipe puzzles)",()=>Object.keys(S.d4.rec).length>=3,()=>Object.keys(S.d4.rec).length+"/3"],
  ["Cook all 3 dishes",()=>S.d4.made.length>=3,()=>S.d4.made.length+"/3"],
  ["Store a dish in the fridge",()=>["jam","soup","grill"].some(k=>(S.box.fridge[k]||0)>0),()=>["jam","soup","grill"].some(k=>(S.box.fridge[k]||0)>0)?"1/1":"0/1"]]},
 {h:"Day 5: Fever",p:"You’re sick. You move slowly and your energy drains fast. Gather herbs, brew tea, eat a hot meal and take medicine. It takes 5 minutes to work, and resting won’t speed it up.",req:[
  ["Gather 6 herbs",()=>S.d5.herbs>=6,()=>Math.min(6,S.d5.herbs)+"/6"],
  ["Brew herbal tea",()=>S.d5.tea>=1,()=>Math.min(1,S.d5.tea)+"/1"],
  ["Eat a cooked meal",()=>S.d5.ate,()=>+S.d5.ate+"/1"],
  ["Take medicine and survive 5 minutes",()=>S.d5.done,()=>S.d5.took?(S.d5.done?"done":fmt(D5-S.d5.t)+" left"):"not taken"]]},
 {h:"Day 6: Petrol and repairs",p:"The car is your way out. Pay for each job, then solve its dot puzzle. All five jobs cost ₹1000 in total. Short on cash? Chop wood, forage or fish to earn more.",req:[
  ["Find the key (₹100)",()=>S.d6.done.key,()=>+!!S.d6.done.key+"/1"],
  ["Get the petrol from the locked cabinet (₹300)",()=>S.d6.done.petrol,()=>+!!S.d6.done.petrol+"/1"],
  ["Oil the engine (₹150)",()=>S.d6.done.oil,()=>+!!S.d6.done.oil+"/1"],
  ["Find a spare part in the workshop (₹300)",()=>S.d6.done.part,()=>+!!S.d6.done.part+"/1"],
  ["Clear the snow off the car (₹150)",()=>S.d6.done.clean,()=>+!!S.d6.done.clean+"/1"]]},
 {h:"Day 7: The tunnel opens",p:"The snow has cleared. Pack up in the cabin, then start the car and drive home.",req:[
  ["Pack up in the cabin",()=>S.d7.packed,()=>+S.d7.packed+"/1"],
  ["Drive out of the tunnel",()=>false,()=>"0/1"]]}];
const SLEEP=[["Warmth 60 or more",()=>S.st.w>=60],["Hunger 50 or more",()=>S.st.h>=50],["Thirst 50 or more",()=>S.st.t>=50]];
let S={over:false,player:{name:"Traveller",team:""},d6:{paid:{},done:{}},d7:{packed:false},d4:{rec:{},made:[]},d5:{herbs:0,tea:0,took:false,t:0,done:false,ate:false},d3:{found:[],washed:false,stand:false,hung:false,sq:0,due:false,t:0,swept:[],dumped:0},day:0,coins:0,a:0,loc:"cabin",cnt:{melt:0,fire:0,chop:0,berry:0},box:{fridge:{},cupboard:{}},inv:{snow:0,wood:1,water:0,berries:0,mushroom:0,fish:0,herb:0,jam:0,soup:0,grill:0,tea:0,medicine:0},st:{w:55,h:70,t:70,e:90}};
const clamp=v=>Math.max(0,Math.min(100,v));

function render(){
  const tm=["Morning","Noon","Evening","Night"][Math.min(3,Math.floor(S.a/4))];
  $("pill").innerHTML=`<span>📅 Day ${S.day+1}</span><span>☀️ ${tm}</span><span>₹${S.coins}</span>${Math.min(S.st.w,S.st.h,S.st.t)<=20?"<span>⚠️ Low!</span>":""}${pillX()}`;
  const rows=[["🌡️","Warmth","w","#d9453a"],["🍖","Hunger","h","#f0a030"],["💧","Thirst","t","#4aa3e8"],["⚡","Energy","e","#5cc24a"]];
  $("stats").innerHTML=rows.map(r=>`<div class="st"><span>${r[0]}</span><div class="tr" title="${r[1]}"><i style="width:${S.st[r[2]]}%;background:${r[3]}"></i></div></div>`).join("");
  const items=Object.keys(IT).filter(k=>S.inv[k]>0);
  let h=`<button class="sl axe" aria-label="Axe">🪓</button>`;
  for(let i=0;i<Math.max(8,items.length);i++){const k=items[i];h+=k?`<button class="sl" data-k="${k}" aria-label="${IT[k][1]}">${IT[k][0]}<small>${S.inv[k]}</small></button>`:`<button class="sl" disabled></button>`}
  $("bar").innerHTML=h;
  document.querySelectorAll(".sl[data-k]").forEach(b=>b.onclick=()=>use(b.dataset.k));
  checkDeath();
}
function checkDeath(){
  const why=S.st.w<=0?"You froze. Your warmth ran out.":S.st.h<=0?"You starved. Your hunger bar ran out.":S.st.t<=0?"You collapsed from thirst.":null;
  if(!why||S.over)return;
  keys={};tgt=null;
  open(`<h3>Game over</h3><p>${why}<br>You reached day ${S.day+1}.</p><button class="pb" id="again">Start again</button>`);
  $("again").onclick=()=>location.reload();S.over=true;Account.finished();
}
function use(k){if(EAT[k])return eat(k);if(k=="medicine")return takeMed();if(["mushroom","fish","herb"].includes(k))return say("Cook or brew this in the kitchen.","Ingredient");
  if(k=="water"){S.inv.water--;S.st.t=clamp(S.st.t+30);render()}
  else if(k=="berries"){S.inv.berries--;S.st.h=clamp(S.st.h+20);render()}
  else if(k=="dust")say("Dump this outside, away from the cabin.","Dust");else say(`${IT[k][1]} is a crafting item. Use it at the cabin fireplace.`);
}
function done(){const r=DAYS[S.day].req;return !!r&&r.every(x=>x[1]())}
const ready=()=>SLEEP.every(x=>x[1]());
const ck=(l,ok,x)=>`<div class="ck ${ok?"ok":""}">${ok?"✅":"⬜"} ${l}${x?" ("+x+")":""}</div>`;
function open(h){if(S.over)return;$("card").innerHTML=h;$("modal").classList.add("on")}
function close(){if(S.over)return;$("modal").classList.remove("on");$("card").innerHTML="";render()}
function say(t,t2){open(`<div class="row"><img src="${IMG.hero}" alt="Your character"><div><h3>${t2||""}</h3><p style="margin:0">${t}</p></div></div><button class="pb" id="ok">OK</button>`);$("ok").onclick=close}
function tick(){S.a++;const s=S.st;s.e=clamp(s.e-(S.day==4?9:5));s.h=clamp(s.h-3);s.t=clamp(s.t-4);if(S.loc!="inside")s.w=clamp(s.w-5)}
function win(items,coins,msg){
  for(const k in items)S.inv[k]+=items[k];coins*=2;S.coins+=coins;tick();render();
  open(`<h3>${msg}</h3><div class="rw">${Object.entries(items).map(([k,v])=>`+${v} ${IT[k][0]}`).join("  ")}  +₹${coins}</div><p>${Object.keys(items).length?"Added to your hotbar.":"Nicely done."}</p><button class="pb" id="ok">Continue</button>`);$("ok").onclick=close}
function fail(m,r){open(`<h3>${m}</h3><button class="pb" id="r">Try again</button><button class="pb alt" id="c">Leave</button>`);$("r").onclick=r;$("c").onclick=close}
function tired(){if(S.st.e<5){say("You’re too tired. Rest or sleep in the cabin first.","Exhausted");return true}return false}

function gather(em,item,n,name){
  if(tired())return;let got=0,t=10,alive=true;
  open(`<h3>${name}</h3><p>Tap ${n} in 10 seconds.</p><div class="arena" id="ar"></div><p id="s" style="margin-top:8px"></p>`);
  const ar=$("ar"),s=$("s");
  const upd=()=>s.textContent=`${got}/${n}   ${t}s`;
  function spawn(){if(!alive)return;ar.innerHTML="";const b=document.createElement("button");b.className="pile";b.textContent=em;b.setAttribute("aria-label",name);
    b.style.left=(12+Math.random()*76)+"%";b.style.top=(14+Math.random()*72)+"%";
    b.onclick=()=>{got++;upd();if(got>=n){alive=false;clearInterval(iv);if(item=="berries")S.cnt.berry++;if(item=="herb")S.d5.herbs+=3;win({[item]:item=="berries"?2:3},10,"Gathered!")}else spawn()};ar.appendChild(b)}
  const iv=setInterval(()=>{if(!alive||!$("modal").classList.contains("on")){clearInterval(iv);return}t--;upd();if(t<=0){alive=false;clearInterval(iv);fail("Time ran out",()=>gather(em,item,n,name))}},1000);
  upd();spawn();
}
function chop(){
  if(tired())return;let hits=0,pos=0,dir=1,run=true,last=0;const zs=38,zw=24;
  open(`<h3>Chop wood</h3><p>Swing when the marker is in the green zone. 3 hits.</p><div class="bar"><div class="zone" style="left:${zs}%;width:${zw}%"></div><div class="mark" id="mk"></div></div><div class="pips" id="pp"></div><button class="pb" id="sw">🪓 Swing</button>`);
  const mk=$("mk"),pp=$("pp");const upd=()=>pp.textContent="🪵".repeat(hits)+"▫️".repeat(3-hits);
  function loop(t){if(!run||!$("modal").classList.contains("on"))return;const dt=Math.min((t-last)/1000,.1);last=t;pos+=dir*dt*(70+hits*25);
    if(pos>=100){pos=100;dir=-1}if(pos<=0){pos=0;dir=1}mk.style.left=`calc(${pos}% - ${pos*.08}px)`;requestAnimationFrame(loop)}
  $("sw").onclick=()=>{if(!run)return;if(pos>=zs-2&&pos<=zs+zw){hits++;upd();if(hits>=3){run=false;S.cnt.chop++;win({wood:2},15,"Log split!")}}else pp.textContent="Missed! Aim for green."};
  upd();requestAnimationFrame(t=>{last=t;loop(t)});
}
function melt(){
  if(S.inv.snow<2||S.inv.wood<1){say("You need 2 ❄️ snow and 1 🪵 wood to melt water. Gather them outside.","Not enough");return}
  let temp=10,prog=0,heat=false,run=true,last=0;const lo=40,hi=70;
  open(`<h3>Melt snow</h3><p>Hold to heat. Stay in the green zone for 4 seconds. Don’t boil it dry.</p><div class="bar"><div class="zone" style="left:${lo}%;width:${hi-lo}%"></div><div class="mark" id="tf" style="width:6px"></div></div><div class="bar" style="height:18px"><div class="zone" id="pf" style="background:#4aa3e8;width:0"></div></div><p id="ms" style="min-height:22px"></p><button class="pb" id="hb">🔥 Hold to heat</button>`);
  const tf=$("tf"),pf=$("pf"),ms=$("ms"),hb=$("hb");const off=()=>heat=false;
  hb.onpointerdown=e=>{e.preventDefault();heat=true};hb.onpointerup=off;hb.onpointerleave=off;hb.onpointercancel=off;
  function loop(t){if(!run||!$("modal").classList.contains("on"))return;const dt=Math.min((t-last)/1000,.1);last=t;
    temp=Math.max(0,Math.min(100,temp+(heat?38:-24)*dt));
    if(temp>=lo&&temp<=hi){prog+=dt;ms.textContent=""}else if(temp>92){prog=Math.max(0,prog-dt*2);ms.textContent="Too hot! Let go."}else ms.textContent="";
    tf.style.left=`calc(${temp}% - ${temp*.06}px)`;pf.style.width=Math.min(100,prog/4*100)+"%";
    if(prog>=4){run=false;S.inv.snow-=2;S.inv.wood-=1;S.st.w=clamp(S.st.w+10);S.cnt.melt++;win({water:2},10,"Fresh water")}else requestAnimationFrame(loop)}
  requestAnimationFrame(t=>{last=t;loop(t)});
}
function fire(){const d=S.day==2?S.d3:null;open(`<h3>Fireplace</h3><p>The fire is crackling. What now?</p><button class="pb" id="m">Melt snow</button><button class="pb alt" id="a">Add a log (+warmth)</button>${d&&!d.washed?'<button class="pb alt" id="wash">🧺 Wash blankets (2 water)</button>':""}<button class="pb alt" id="c">Close</button>`);
  if($("wash"))$("wash").onclick=()=>{if(d.found.length<2)return say("Find both blankets first.","Not yet");if(S.inv.water<2)return say("You need 2 💧 water. Melt some snow first.","Not enough");S.inv.water-=2;d.washed=true;tick();render();say("The blankets are clean but soaking wet. Build a wooden stand and hang them to dry.","Washed")};
  $("m").onclick=melt;$("c").onclick=close;
  $("a").onclick=()=>{if(S.inv.wood<1){say("No wood to burn. Chop some at the lumber camp.","Out of wood");return}S.inv.wood--;S.cnt.fire++;S.st.w=clamp(S.st.w+20);close()}}
function bed(){const ok=done()&&ready();open(`<h3>Bed</h3>${checks()}<p style="margin-top:8px">${ok?"All set. Sleep to start the next day.":"Finish the checklist to sleep. You can still rest."}</p><button class="pb" id="s" ${ok?"":"disabled"}>Sleep until day ${S.day+2}</button><button class="pb alt" id="r">Rest a while (+30 energy)</button><button class="pb alt" id="c">Close</button>`);
  $("c").onclick=close;$("r").onclick=()=>{S.st.e=clamp(S.st.e+30);S.st.h=clamp(S.st.h-5);S.a++;close()};
  $("s").onclick=()=>{if(S.day>=6)return;const warm=S.d3.sq>=3;S.day++;S.a=0;S.cnt={melt:0,fire:0,chop:0,berry:0};["berries","mushroom","fish","herb"].forEach(k=>S.inv[k]=Math.floor(S.inv[k]/2));S.st.e=100;S.st.h=clamp(S.st.h-15);S.st.t=clamp(S.st.t-15);S.st.w=clamp(S.st.w-(warm?0:10));drawHS();render();
    say(S.day==1?"You slept by the embers. Berries left in your pack spoiled overnight, so keep food in the fridge. The wind is louder today.":S.day==2?"The night was bitterly cold. There must be some old blankets somewhere in this cabin.":S.day==3?"Clean blankets kept you warm all night. But the pantry is almost bare and the berries won’t last.":S.day==4?"You wake up shivering with a fever and aching limbs. Everything feels slower.":S.day==5?"The fever has broken, but the car still won’t start. Today is repair day. Every job costs money and needs a puzzle.":"You wake to silence. The wind has stopped and sunlight pours through the window. The tunnel must be open!","Day "+(S.day+1))}}
function checks(){const d=DAYS[S.day];return (d.req?`<p style="margin:6px 0 2px">Objectives</p>`+d.req.map(x=>ck(x[0],x[1](),x[2]())).join(""):"")+`<p style="margin:10px 0 2px">Before you sleep</p>`+SLEEP.map(x=>ck(x[0],x[1]())).join("")}
function goal(){const d=DAYS[S.day];open(`<h3>${d.h}</h3><p>${d.p}</p>${checks()}<button class="pb" id="ok">OK</button>`);$("ok").onclick=close}
function store(key,name,ok){
  const bx=S.box[key],cap=16,tot=()=>Object.values(bx).reduce((a,b)=>a+b,0);
  const draw=()=>{
    const mine=Object.keys(IT).filter(k=>S.inv[k]>0&&ok.includes(k)),held=Object.keys(bx).filter(k=>bx[k]>0);
    open(`<h3>${name}</h3><p>Holds ${tot()}/${cap}. ${key=="fridge"?"Keeps food and water fresh.":"Keeps anything safe."}</p>
    <p style="margin:6px 0 0;text-align:left">In your pack</p>${mine.map(k=>`<button class="pb alt" data-p="${k}">${IT[k][0]} ${IT[k][1]} ×${S.inv[k]}: store 1</button>`).join("")||"<p>Nothing to store.</p>"}
    <p style="margin:10px 0 0;text-align:left">Inside</p>${held.map(k=>`<button class="pb alt" data-t="${k}">${IT[k][0]} ${IT[k][1]} ×${bx[k]}: take 1</button>`).join("")||"<p>Empty.</p>"}
    <button class="pb" id="c">Close</button>`);
    $("card").querySelectorAll("[data-p]").forEach(b=>b.onclick=()=>{if(tot()>=cap)return;const k=b.dataset.p;S.inv[k]--;bx[k]=(bx[k]||0)+1;draw()});
    $("card").querySelectorAll("[data-t]").forEach(b=>b.onclick=()=>{const k=b.dataset.t;bx[k]--;S.inv[k]++;draw()});
    $("c").onclick=close};
  draw()}
const D5=300,fmt=s=>Math.floor(s/60)+":"+String(s%60).padStart(2,"0");
function pillX(){const d=S.d3,e=S.d5;let x="";
  if(S.day==2&&d.hung&&d.sq<3)x+=`<span id="cd">${d.due?"💧 Squeeze blankets!":"⏳ "+(60-d.t)+"s"}</span>`;
  if(S.day==4&&e.took&&!e.done)x+=`<span id="cd5">🤒 ${fmt(D5-e.t)}</span>`;else if(S.day==4&&!e.done)x+="<span>🤒 Sick</span>";return x}
setInterval(()=>{const d=S.d3;if(S.over||!d.hung||d.sq>=3||d.due)return;d.t++;if(d.t>=60){d.due=true;render()}else{const c=$("cd");if(c)c.textContent="⏳ "+(60-d.t)+"s"}},1000);

/* Day 6: paid repair jobs, each a connect-the-dots puzzle */
const JOBS={key:["Find the key",100,5,3],petrol:["Get the petrol",300,6,5],oil:["Oil the engine",150,5,4],part:["Find a spare part",300,6,5],clean:["Clear the snow",150,5,4]};
const JDONE={key:"You find a small brass key. The locked cabinet in the workshop can be opened now.",petrol:"You open the cabinet and fill a can with petrol.",oil:"The engine is freshly oiled.",part:"You find the spare part on a workshop shelf.",clean:"You brush the packed snow off the engine and wheels."};
const PAL=["#e5484d","#3b82f6","#f5c542","#3fb950","#d97bf0"];
function job(k){const d=S.d6,[n,cost]=JOBS[k];
  if(d.done[k])return say("That job is already finished.","Done");if(tired())return;if(d.paid[k])return dots(k);
  open(`<h3>${n}</h3><p>This job costs ₹${cost}. You have ₹${S.coins}.</p><button class="pb" id="p">Pay ₹${cost} and start</button><button class="pb alt" id="c">Not now</button>`);
  $("c").onclick=close;$("p").onclick=()=>{if(S.coins<cost)return say(`You’re ₹${cost-S.coins} short. Chop wood, forage or fish to earn more.`,"Not enough ₹");S.coins-=cost;d.paid[k]=true;render();dots(k)}}
function dots(k){const [n,cost,N,K]=JOBS[k];
  /* random full-board path (snake plus backbite shuffles), cut into K pairs, so a full fill always exists */
  let path=[];for(let r=0;r<N;r++)for(let c=0;c<N;c++)path.push([r,r%2?N-1-c:c]);
  for(let i=0;i<600;i++){if(Math.random()<.5)path.reverse();const m={};path.forEach((p,x)=>m[p[0]*N+p[1]]=x);const e=path[path.length-1],
      nb=[[1,0],[-1,0],[0,1],[0,-1]].map(d=>[e[0]+d[0],e[1]+d[1]]).filter(q=>q[0]>=0&&q[0]<N&&q[1]>=0&&q[1]<N),q=nb[Math.floor(Math.random()*nb.length)],j=m[q[0]*N+q[1]];
    if(j<path.length-2)path=path.slice(0,j+1).concat(path.slice(j+1).reverse())}
  const lens=Array(K).fill(3);for(let rest=N*N-3*K;rest>0;rest--)lens[Math.floor(Math.random()*K)]++;
  const prs=[];let st=0;lens.forEach(L=>{prs.push([path[st],path[st+L-1]]);st+=L});
  const dot=Array.from({length:N},()=>Array(N).fill(-1)),own=Array.from({length:N},()=>Array(N).fill(-1)),paths=prs.map(()=>[]);let cur=-1,fin=false;
  prs.forEach((p,i)=>{dot[p[0][0]][p[0][1]]=i;dot[p[1][0]][p[1][1]]=i});
  open(`<h3>${n}</h3><p>Connect each pair of same-coloured dots. Paths can’t cross. Fill every square for a ₹${Math.round(cost*.25)} refund.</p><svg id="dg" viewBox="0 0 ${N} ${N}" style="width:100%;aspect-ratio:1;touch-action:none;user-select:none;background:#1b120b;border:3px solid var(--edge);border-radius:10px"></svg><p id="ds" style="margin-top:8px"></p><button class="pb alt" id="rs">Reset</button><button class="pb alt" id="c">Leave (you keep your payment)</button>`);
  $("c").onclick=close;const g=$("dg");
  const trunc=(k,len)=>{paths[k].slice(len).forEach(q=>own[q[0]][q[1]]=-1);paths[k]=paths[k].slice(0,len)};
  const comp=k=>{const p=paths[k];if(p.length<2)return false;const l=p[p.length-1];return dot[l[0]][l[1]]==k&&(l[0]!=p[0][0]||l[1]!=p[0][1])};
  const cell=e=>{const b=g.getBoundingClientRect(),x=(e.clientX-b.left-3)/(b.width-6),y=(e.clientY-b.top-3)/(b.height-6),c=Math.floor(x*N),r=Math.floor(y*N);return r<0||c<0||r>=N||c>=N?null:[r,c]};
  const draw=()=>{let h="";for(let i=1;i<N;i++)h+=`<path d="M${i} 0V${N}M0 ${i}H${N}" stroke="#3a281a" stroke-width=".04"/>`;
    paths.forEach((p,i)=>{if(p.length>1)h+=`<polyline points="${p.map(q=>(q[1]+.5)+","+(q[0]+.5)).join(" ")}" fill="none" stroke="${PAL[i]}" stroke-width=".46" stroke-linecap="round" stroke-linejoin="round" opacity="${comp(i)?1:.8}"/>`});
    prs.forEach((p,i)=>p.forEach(q=>h+=`<circle cx="${q[1]+.5}" cy="${q[0]+.5}" r=".3" fill="${PAL[i]}" ${comp(i)?'stroke="#fff" stroke-width=".07"':""}/>`));
    g.innerHTML=h;let f=0,cn=0;for(let r=0;r<N;r++)for(let c=0;c<N;c++)if(own[r][c]>=0||dot[r][c]>=0)f++;paths.forEach((_,i)=>{if(comp(i))cn++});
    $("ds").textContent=`Connected ${cn}/${K}   Filled ${Math.round(f/(N*N)*100)}%`;return [cn,f]};
  const step=(r,c)=>{const p=paths[cur],i=p.findIndex(x=>x[0]==r&&x[1]==c);
    if(i>=0){trunc(cur,i+1);return true}
    if(dot[r][c]>=0&&dot[r][c]!=cur)return false;if(own[r][c]>=0&&own[r][c]!=cur)return false;
    p.push([r,c]);if(dot[r][c]==cur)cur=-1;else own[r][c]=cur;return true};
  g.onpointerdown=e=>{e.preventDefault();if(fin)return;g.setPointerCapture(e.pointerId);const q=cell(e);if(!q)return;const [r,c]=q;
    if(dot[r][c]>=0){cur=dot[r][c];trunc(cur,0);paths[cur]=[[r,c]]}
    else if(own[r][c]>=0){cur=own[r][c];trunc(cur,paths[cur].findIndex(p=>p[0]==r&&p[1]==c)+1)}draw()};
  g.onpointermove=e=>{if(cur<0||fin)return;const q=cell(e);if(!q)return;
    for(let i=0;i<4&&cur>=0;i++){const p=paths[cur],l=p[p.length-1],dr=q[0]-l[0],dc=q[1]-l[1];if(!dr&&!dc)break;const v=Math.abs(dr)>=Math.abs(dc);
      if(!step(v?l[0]+Math.sign(dr):l[0],v?l[1]:l[1]+Math.sign(dc)))break}
    const [cn,f]=draw();
    if(cn==K){fin=true;S.d6.done[k]=true;tick();let msg=JDONE[k];if(f==N*N){const b=Math.round(cost*.25);S.coins+=b;msg+=` Perfect fill! ₹${b} refunded.`}render();say(msg,"Job done")}};
  g.onpointerup=g.onpointercancel=()=>{cur=-1};
  $("rs").onclick=()=>{if(fin)return;for(let i=0;i<K;i++)trunc(i,0);draw()};draw()}
function workshop(){S.day==5?job("part"):say("Tools hang on the wall. They’ll matter once the car needs fixing.","Workshop")}
function cabinet(){if(!S.d6.done.key&&!S.d6.done.petrol)return say("The metal cabinet is locked. Find the key first. Try the drawers inside the cabin.","Locked");job("petrol")}
function car(){const d=S.d6;
  if(S.day==6)return S.d7.packed?drive():say("Pack up your things in the cabin first.","Not yet");
  if(S.day<5)return say("The engine is dead and the tank is empty. Fix it once the fever passes and you have the money.","Car");
  open(`<h3>The car</h3><p>It needs petrol, a spare part, oil and a clear engine.</p>${[["petrol","Petrol in the tank"],["part","Spare part fitted"],["oil","Engine oiled"],["clean","Snow cleared"]].map(x=>ck(x[1],d.done[x[0]])).join("")}<button class="pb" id="o">🛢️ Oil the engine (₹150)</button><button class="pb" id="n">🧽 Clear the snow (₹150)</button><button class="pb alt" id="c">Close</button>`);
  $("o").onclick=()=>job("oil");$("n").onclick=()=>job("clean");$("c").onclick=close}
/* Day 7: pack up, drive home, ending */
function pack(){const d=S.d7;if(d.packed)return say("You’re packed and ready. Head to the car.","Packed");d.packed=true;tick();render();say("You roll up the blankets, stash the food and bank the fire. Time to go home. Head to the car.","Packed up")}
function drive(){open(`<img src="${IMG.home}" alt="You finally made it home" style="width:100%;border:3px solid var(--edge);border-radius:10px"><p style="margin-top:10px">The engine roars to life and you drive out through the open tunnel. As night falls, ${S.player.name} pulls up at home. ♥</p><button class="pb" id="nx">Continue</button>`);$("nx").onclick=results}
function results(){const s=S.st,avg=Math.round((s.w+s.h+s.t+s.e)/4),stored=[...Object.values(S.box.fridge),...Object.values(S.box.cupboard)].reduce((a,b)=>a+b,0);
  const pts=avg+Math.min(30,Math.floor(S.coins/20))+Math.min(20,stored*2)+(S.d3.sq>=3?10:0)+(S.d5.done?10:0);
  const rk=pts>=130?["Master survivor","⭐⭐⭐","You planned ahead, stocked up and stayed warm. You didn’t just survive the week, you owned it."]:pts>=90?["Seasoned survivor","⭐⭐","A few close calls, but you kept your head and made it home in one piece."]:["Barely made it","⭐","Cold, hungry and worn out, but you made it. Next time, stock up and keep the fire going."];
  open(`<h3>🏠 ${S.player.name}, you made it!</h3><p>Seven days snowed in, and you survived every one.</p><div class="rw">${rk[1]} ${rk[0]}</div><p>${rk[2]}</p><div style="text-align:left"><div class="ck">📅 Days survived: 7</div><div class="ck">🌡️ Average condition: ${avg}%</div><div class="ck">💰 Money left: ₹${S.coins}</div><div class="ck">🥫 Food stored: ${stored}</div><div class="ck">🛌 Blankets dried: ${S.d3.sq>=3?"yes":"no"}</div><div class="ck">🤒 Fever beaten: ${S.d5.done?"yes":"no"}</div><div class="ck">⭐ Score: ${pts} / 170</div></div><button class="pb" id="again">Play again</button>`);
  $("again").onclick=()=>location.reload();Account.finished()}

/* Day 4: kitchen, recipe pipe puzzles, fishing */
const RC={jam:["Berry jam",{berries:4}],soup:["Mushroom soup",{mushroom:2,water:1}],grill:["Grilled fish",{fish:1,wood:1}],tea:["Herbal tea",{herb:1,water:1}],medicine:["Medicine",{herb:3,water:1}]};
const ST={jam:"🍓",soup:"🍄",grill:"🐟"},costTxt=c=>Object.entries(c).map(([k,v])=>v+IT[k][0]).join(" ");
function kitchen(m){
  if(S.day<3)return say("The stove is cold. You still have enough berries, so there’s no need to cook yet.","Kitchen");
  const L=Object.keys(RC).filter(k=>k=="tea"||k=="medicine"?S.day==4:true);
  open(`<h3>Kitchen</h3>${m?`<p style="color:#9be28f">${m}</p>`:"<p>An old recipe book lies open on the counter. Solve its pipe puzzles to unlock recipes.</p>"}`+L.map(k=>{const un=k=="tea"||k=="medicine"||S.d4.rec[k],ok=Object.entries(RC[k][1]).every(([i,v])=>S.inv[i]>=v);
    return un?`<button class="pb" data-c="${k}" ${ok?"":"disabled"}>${IT[k][0]} Cook ${RC[k][0]}: ${costTxt(RC[k][1])}</button>`:`<button class="pb alt" data-u="${k}">🔒 Unlock ${RC[k][0]} (puzzle)</button>`}).join("")+`<button class="pb alt" id="c">Close</button>`);
  $("card").querySelectorAll("[data-c]").forEach(b=>b.onclick=()=>cook(b.dataset.c));
  $("card").querySelectorAll("[data-u]").forEach(b=>b.onclick=()=>pipes(b.dataset.u));$("c").onclick=close}
function cook(k){const [n,c]=RC[k];if(!Object.entries(c).every(([i,v])=>S.inv[i]>=v))return;
  Object.entries(c).forEach(([i,v])=>S.inv[i]-=v);S.inv[k]++;
  if(S.day==3&&["jam","soup","grill"].includes(k)&&!S.d4.made.includes(k))S.d4.made.push(k);
  if(k=="tea")S.d5.tea++;S.st.w=clamp(S.st.w+3);tick();render();kitchen("Cooked "+n+"! It’s in your hotbar.")}
function pipes(k){if(tired())return;
  const COLS=4,ROWS=3,r0=Math.floor(Math.random()*ROWS),T=Array.from({length:ROWS},()=>Array(COLS).fill(null));let cur=r0;
  for(let c=0;c<COLS;c++){const t=Math.floor(Math.random()*ROWS),dir=t>cur?2:0;let rr=cur,ins=3;
    while(true){const last=rr==t;T[rr][c]=[ins,last?1:dir];if(last)break;rr+=dir==2?1:-1;ins=(dir+2)%4}cur=t}
  const r1=cur;
  for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){if(!T[r][c]){const a=Math.floor(Math.random()*4);T[r][c]=[a,(a+1+Math.floor(Math.random()*3))%4]}
    for(let n=Math.floor(Math.random()*4);n>0;n--)T[r][c]=T[r][c].map(x=>(x+1)%4)}
  const ok=()=>{let c=0,r=r0,inS=3,n=0;while(n++<20){const s=T[r][c];if(!s.includes(inS))return false;const o=s[0]==inS?s[1]:s[0];if(o==1&&c==COLS-1)return r==r1;c+=o==1?1:o==3?-1:0;r+=o==2?1:o==0?-1:0;if(c<0||c>=COLS||r<0||r>=ROWS)return false;inS=(o+2)%4}return false};
  const svg=s=>`<svg viewBox="0 0 40 40">${s.map(x=>`<path d="M20 20L${[20,40,20,0][x]} ${[0,20,40,20][x]}" stroke="#d9a05b" stroke-width="9" stroke-linecap="round" fill="none"/>`).join("")}</svg>`;
  open(`<h3>Recipe: ${RC[k][0]}</h3><p>Tap tiles to rotate the pipes. Connect ${ST[k]} to the pot 🍲.</p><div class="pg" id="pg"></div><button class="pb alt" id="c">Leave</button>`);$("c").onclick=close;
  const draw=()=>{let h="";for(let r=0;r<ROWS;r++){h+=`<span>${r==r0?ST[k]:""}</span>`;for(let c=0;c<COLS;c++)h+=`<button class="pt" data-r="${r}" data-c="${c}" aria-label="Pipe">${svg(T[r][c])}</button>`;h+=`<span>${r==r1?"🍲":""}</span>`}
    $("pg").innerHTML=h;$("pg").querySelectorAll(".pt").forEach(b=>b.onclick=()=>{const r=+b.dataset.r,c=+b.dataset.c;T[r][c]=T[r][c].map(x=>(x+1)%4);
      if(ok()){S.d4.rec[k]=true;tick();render();say("Recipe unlocked: "+RC[k][0]+". You can cook it in the kitchen now.","Recipe book")}else draw()})};
  draw();if(ok()){T[r0][0]=T[r0][0].map(x=>(x+1)%4);draw()}}
function fishing(){if(tired())return;let got=0,st="wait",to;
  open(`<h3>Ice fishing</h3><p>Wait for the bite, then tap fast. Catch 2 fish.</p><div class="rw" id="fs" style="font-size:40px">🎣</div><button class="pb" id="ft">Wait…</button><button class="pb alt" id="c">Leave</button>`);
  const b=$("ft");$("c").onclick=()=>{st="x";clearTimeout(to);close()};
  const arm=()=>{if(st=="x"||!$("fs"))return;st="wait";b.textContent="Wait…";$("fs").textContent="🎣";
    to=setTimeout(()=>{if(st!="wait"||!$("fs"))return;st="bite";$("fs").textContent="❗";b.textContent="Reel in!";
      to=setTimeout(()=>{if(st=="bite"&&$("fs")){$("fs").textContent="💨";arm()}},900)},1200+Math.random()*2000)};
  b.onclick=()=>{if(st=="wait"){clearTimeout(to);$("fs").textContent="🌊";b.textContent="Too early!";setTimeout(arm,600)}
    else if(st=="bite"){clearTimeout(to);got++;$("fs").textContent="🐟";if(got>=2){st="x";win({fish:2},12,"Two fish caught")}else{st="pause";b.textContent=`Caught ${got}/2`;setTimeout(arm,700)}}};
  arm()}
/* Day 5: eating, medicine, fever timer */
const EAT={jam:{h:35},soup:{h:30,w:15},grill:{h:45},tea:{w:15,t:20}};
function eat(k){const e=EAT[k],s=S.st;S.inv[k]--;if(e.h)s.h=clamp(s.h+e.h);if(e.w)s.w=clamp(s.w+e.w);if(e.t)s.t=clamp(s.t+e.t);if(S.day==4&&k!="tea")S.d5.ate=true;render()}
function takeMed(){const d=S.d5;if(S.day!=4)return say("You’re not sick right now.","Medicine");if(d.took)return say("You already took your medicine. Hold on until it works.","Medicine");
  S.inv.medicine--;d.took=true;d.t=0;render();say("You swallow the bitter medicine. It needs 5 minutes to work. Your bars will drop faster meanwhile, so eat, drink and keep warm. Resting won’t shorten the wait.","Medicine taken")}
setInterval(()=>{if(S.over||S.day!=4)return;const d=S.d5,s=S.st;s.e=clamp(s.e-(d.took&&!d.done?.18:.05));
  if(d.took&&!d.done){s.w=clamp(s.w-.22);s.h=clamp(s.h-.18);s.t=clamp(s.t-.22);d.t++;
    if(d.t>=D5){d.done=true;render();say("The fever finally breaks. The medicine worked and you feel like yourself again.","Recovered")}else{const c=$("cd5");if(c)c.textContent="🤒 "+fmt(D5-d.t)}}
  const bi=$("stats").querySelectorAll(".tr i");["w","h","t","e"].forEach((k,i)=>bi[i]&&(bi[i].style.width=s[k]+"%"));checkDeath()},1000);

/* Puzzle: match the patches to untie the blanket */
function blanket(id){const f=S.d3.found;if(f.includes(id))return say("Nothing else in here.","Empty");if(tired())return;
  const pairs=id=="basket"?3:4,sy=["🧵","🧶","🪡","🧣"].slice(0,pairs),deck=[...sy,...sy].sort(()=>Math.random()-.5);
  let a1=null,lock=false,matched=0,moves=0;
  open(`<h3>Tangled blanket</h3><p>A blanket is knotted up in here. Match the patches to untie it.</p><div class="mg" id="g"></div><p id="mv">Moves: 0</p><button class="pb alt" id="c">Leave</button>`);
  $("c").onclick=close;
  deck.forEach(s=>{const b=document.createElement("button");b.className="mc";b.textContent="❔";b.setAttribute("aria-label","Patch");
    b.onclick=()=>{if(lock||b.classList.contains("up"))return;b.classList.add("up");b.textContent=s;
      if(!a1){a1=b;return}
      moves++;$("mv").textContent="Moves: "+moves;
      if(a1.textContent==s){a1=null;if(++matched==pairs){f.push(id);tick();render();say(`The knots come loose and you pull out a dusty old blanket. (${f.length}/2)`,"Blanket found!")}}
      else{lock=true;const p=a1;a1=null;setTimeout(()=>{p.classList.remove("up");p.textContent="❔";b.classList.remove("up");b.textContent="❔";lock=false},650)}};
    $("g").appendChild(b)})}

/* Mini-game: steer the broom and push dust and leaves into the dustpan */
function sweep(id){
  const nm={bedroom:"bedroom",living:"living room",dining:"dining area"}[id],sw=S.d3.swept;
  if(sw.includes(id))return say("This spot is already spotless.","Tidy");if(tired())return;
  open(`<h3>Sweep the ${nm}</h3><p>Drag (or use WASD) to move the broom. Push the dust and leaves into the dustpan on the right.</p><canvas id="cv" width="360" height="240" style="width:100%;border-radius:10px;border:3px solid var(--edge);background:#6b4a2e;touch-action:none"></canvas><p id="sp"></p><button class="pb alt" id="c">Leave</button>`);
  const cv=$("cv"),g=cv.getContext("2d"),W=360,H=240,pan={x:300,y:70,h:100};
  let bx=60,by=120,tx=60,ty=120,run=true,last=0;const kk={},ds=[];
  for(let i=0;i<26;i++)ds.push({x:30+Math.random()*230,y:20+Math.random()*200,vx:0,vy:0,leaf:i%3==0});
  const kd=e=>{kk[kn(e)]=true;if(e.key.startsWith("Arrow"))e.preventDefault()},ku=e=>{kk[kn(e)]=false};
  addEventListener("keydown",kd);addEventListener("keyup",ku);
  const end=()=>{run=false;removeEventListener("keydown",kd);removeEventListener("keyup",ku)};
  $("c").onclick=()=>{end();close()};
  const mv=e=>{const r=cv.getBoundingClientRect();tx=(e.clientX-r.left)/r.width*W;ty=(e.clientY-r.top)/r.height*H};
  cv.onpointermove=mv;cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);mv(e)};
  function loop(t){if(!run)return;if(!modalOn())return end();
    const dt=Math.min((t-last)/1000,.05)||.016;last=t;
    if(kk.a||kk.ArrowLeft)tx-=170*dt;if(kk.d||kk.ArrowRight)tx+=170*dt;if(kk.w||kk.ArrowUp)ty-=170*dt;if(kk.s||kk.ArrowDown)ty+=170*dt;
    tx=Math.max(10,Math.min(W-10,tx));ty=Math.max(10,Math.min(H-10,ty));
    const ox=bx,oy=by;bx+=(tx-bx)*Math.min(1,12*dt);by+=(ty-by)*Math.min(1,12*dt);const vx=(bx-ox)/dt,vy=(by-oy)/dt;
    g.clearRect(0,0,W,H);g.fillStyle="#3b2a1b";g.fillRect(pan.x,pan.y,W-pan.x,pan.h);g.fillStyle="#ffe9c2";g.font="12px sans-serif";g.fillText("PAN",pan.x+14,pan.y-6);
    let left=0;
    ds.forEach(p=>{if(p.gone)return;const dx=p.x-bx,dy=p.y-by,d=Math.hypot(dx,dy)||1;
      if(d<28){const k=p.leaf?.6:1;p.vx=vx*.9*k+dx/d*50;p.vy=vy*.9*k+dy/d*50}
      p.x+=p.vx*dt;p.y+=p.vy*dt;const f=Math.pow(.03,dt);p.vx*=f;p.vy*=f;
      p.x=Math.max(6,Math.min(W-6,p.x));p.y=Math.max(6,Math.min(H-6,p.y));
      if(p.x>pan.x&&p.y>pan.y&&p.y<pan.y+pan.h){p.gone=true;return}
      left++;if(p.leaf){g.font="16px sans-serif";g.fillText("🍂",p.x-8,p.y+6)}else{g.fillStyle="#d8cdbd";g.fillRect(p.x-3,p.y-3,6,6)}});
    g.font="34px sans-serif";g.fillText("🧹",bx-17,by+12);$("sp").textContent="Left to sweep: "+left;
    if(!left){end();sw.push(id);win({},8,"Floor swept")}else requestAnimationFrame(loop)}
  requestAnimationFrame(t=>{last=t;loop(t)});
}

/* Wooden drying stand: build it, hang the washed blankets, squeeze them every minute */
function stand(){const d=S.d3;
  if(!d.stand){open(`<h3>Drying stand</h3><p>Build a wooden stand by the fireplace to hang the blankets. It needs 4 🪵 wood (you have ${S.inv.wood}).</p><button class="pb" id="b">Build the stand</button><button class="pb alt" id="c">Close</button>`);$("c").onclick=close;$("b").onclick=()=>S.inv.wood<4?say("You need 4 🪵 wood. Chop more at the lumber camp.","Not enough"):hammer();return}
  if(!d.hung){if(!d.washed)return say("The stand is ready. Wash the blankets at the fireplace first.","Stand built");
    d.hung=true;d.due=true;d.t=0;render();return say("You hang the soaking blankets on the stand. Squeeze them out now, and again every minute. Three squeezes will dry them.","Hung up")}
  if(d.sq>=3)return say("The blankets are dry and warm.","Dry");
  if(!d.due)return say(`Still dripping. Come back in ${60-d.t} seconds.`,"Wait a bit");
  squeeze()}
function hammer(){if(tired())return;let hits=0,pos=0,dir=1,run=true,last=0;const zs=38,zw=24;
  open(`<h3>Build the stand</h3><p>Hit the nails when the marker is in the green zone. 4 hits.</p><div class="bar"><div class="zone" style="left:${zs}%;width:${zw}%"></div><div class="mark" id="mk"></div></div><div class="pips" id="pp"></div><button class="pb" id="sw">🔨 Hammer</button>`);
  const mk=$("mk"),pp=$("pp"),upd=()=>pp.textContent="🔩".repeat(hits)+"▫️".repeat(4-hits);
  function loop(t){if(!run||!modalOn())return;const dt=Math.min((t-last)/1000,.1)||.016;last=t;pos+=dir*dt*(75+hits*20);if(pos>=100){pos=100;dir=-1}if(pos<=0){pos=0;dir=1}mk.style.left=`calc(${pos}% - ${pos*.08}px)`;requestAnimationFrame(loop)}
  $("sw").onclick=()=>{if(!run)return;if(pos>=zs-2&&pos<=zs+zw){hits++;upd();if(hits>=4){run=false;S.inv.wood-=4;S.d3.stand=true;tick();render();say("A sturdy wooden stand now stands by the fireplace.","Stand built")}}else pp.textContent="Missed! Aim for green."};
  upd();requestAnimationFrame(t=>{last=t;loop(t)})}
function squeeze(){const d=S.d3;let v=0,run=true,last=0;
  open(`<h3>Squeeze the blankets</h3><p>Tap fast to wring out the water. Squeeze ${d.sq+1} of 3.</p><div class="bar" style="height:26px"><div class="zone" id="sf" style="background:#4aa3e8;width:0"></div></div><button class="pb" id="t">💧 Squeeze!</button><button class="pb alt" id="c">Leave</button>`);
  $("c").onclick=()=>{run=false;close()};const sf=$("sf");
  function loop(t){if(!run||!modalOn())return;const dt=Math.min((t-last)/1000,.1)||.016;last=t;v=Math.max(0,v-22*dt);sf.style.width=v+"%";requestAnimationFrame(loop)}
  $("t").onclick=()=>{if(!run)return;v+=8;sf.style.width=Math.min(100,v)+"%";if(v>=100){run=false;d.sq++;d.due=false;d.t=0;tick();S.st.w=clamp(S.st.w+3);render();say(d.sq>=3?"The blankets are finally dry and warm!":`Water pours out. They need another squeeze in a minute. (${d.sq}/3)`,d.sq>=3?"Dry!":"Squeezed")}};
  requestAnimationFrame(t=>{last=t;loop(t)})}
const SC={
 cabin:{hs:[
  [30,47,"🚪 Enter cabin",()=>go("inside")],
  [62,53,"🚗 Car",car],
  [52,40,"🧰 Workshop",workshop],
  [91,24,"🚧 Tunnel",()=>S.day==6?say("The tunnel is open! Pack up and drive home.","Tunnel"):say("The tunnel is buried under snow. Rescue crews say it will take a week.","Tunnel")],
  [93,56,"🪧 Forest trail",()=>go("forest")],
  [68,45,"🗄️ Locked cabinet",cabinet,5]]},
 forest:{hs:[
  [22,32,"🧊 Frozen pond",()=>gather("🧊","snow",8,"Break ice")],
  [37,64,"❄️ Snow drift",()=>gather("❄️","snow",8,"Gather snow")],
  [49,36,"🍓 Red berries",()=>gather("🍓","berries",6,"Pick berries")],
  [80,47,"🫐 Blueberries",()=>gather("🍓","berries",6,"Pick berries")],
  [49,23,"🪵 Fallen log",chop],
  [85,66,"🪵 Log stack",chop],
  [86,35,"🪧 Lumber camp",()=>go("woods")],
  [30,50,"🍄 Mushrooms",()=>gather("🍄","mushroom",7,"Pick mushrooms"),[3,4,5]],
  [62,74,"🌿 Winter herbs",()=>gather("🌿","herb",6,"Pick herbs"),4]]},
 woods:{hs:[
  [69,41,"🪓 Chop logs",chop],
  [63,22,"🪵 Fallen log",chop],
  [30,68,"🧊 Frozen lake",()=>gather("🧊","snow",8,"Break ice")],
  [90,50,"🪧 Back to cabin",()=>go("cabin")],
  [16,67,"🎣 Ice fishing",fishing,[3,4,5]]]},
 inside:{hs:[
  [72,24,"🔥 Fireplace",fire],
  [22,42,"🛏️ Bed",bed],
  [16,66,"🧊 Fridge",()=>store("fridge","Fridge",Object.keys(IT))],
  [32,64,"🍳 Kitchen",kitchen],
  [81,66,"🗄️ Cupboard",()=>store("cupboard","Cupboard",Object.keys(IT))],
  [50,92,"🚪 Go outside",()=>go("cabin",[30,58])],
  [69,64,"🧺 Basket",()=>blanket("basket"),2],
  [37,22,"👗 Wardrobe",()=>blanket("wardrobe"),2],
  [34,40,"🧹 Bedroom floor",()=>sweep("bedroom"),2],
  [58,58,"🧹 Living room",()=>sweep("living"),2],
  [52,78,"🧹 Dining area",()=>sweep("dining"),2],
  [70,42,"🪵 Drying stand",stand,2],
  [87,50,"🔑 Drawer",()=>job("key"),5],
  [50,58,"🎒 Pack up",pack,6]]}
};
const SP={cabin:[45,78,4,97,20],forest:[45,80,6,94,22],woods:[50,80,3,96,14],inside:[50,84,12,88,10]};
const BK={
 cabin:[[15,5,47,56.5],[46,10,72,48],[55,49,70,60],[17,64,51,73],[59,64,81,73],[75,32,81,69],[10,32,14,68]],
 forest:[[9,19,26,37],[41,14,56,31],[43,56,51,67],[80,56,91,70]],
 woods:[[0,18,34,64],[59,17,72,32],[62,36,74,54],[32,30,52,63],[33,2,46,25],[76,12,90,44],[88,44,94,56]],
 inside:[[13,17,24.5,46],[25,22,29,32],[33,12,41,30],[41,5,43,40],[11,48.5,41,50.5],[41,50.5,43,71],[13,52,41,71],[29,71,47,88],[13,77,18,87],[43,17,50,31],[50,18,66,34],[66,2,78,32],[74,28,84,46],[83,32,88,46],[53,38,65,48],[74,58,89,77],[67,62,72,78]]};
const hit=(x,y)=>BK[S.loc].some(r=>x>r[0]&&x<r[2]&&y>r[1]&&y<r[3]);
let P={x:45,y:78,face:1},keys={},tgt=null,lastT=0;
const modalOn=()=>$("modal").classList.contains("on");
function go(id,pos){
  const sc=$("scene");sc.classList.add("out");
  setTimeout(()=>{
    S.loc=id;$("bg").src=(id=="cabin"&&S.day==6)?IMG.cabinOpen:IMG[id];
    drawHS();
    const s=pos?[pos[0],pos[1]]:SP[id];P.x=s[0];P.y=s[1];tgt=null;place();
    sc.classList.remove("out");close();
  },$("bg").src?220:0);
}
const live=()=>SC[S.loc].hs.filter(h=>h[4]===undefined||(Array.isArray(h[4])?h[4].includes(S.day):h[4]===S.day));
function drawHS(){const sc=$("scene");sc.querySelectorAll(".hs").forEach(e=>e.remove());
  live().forEach(h=>{const b=document.createElement("button");b.className="hs";b.style.left=h[0]+"%";b.style.top=h[1]+"%";b.textContent=h[2];b.onclick=()=>poke(h);h.b=b;sc.appendChild(b)})}
const nearD=()=>$("scene").clientWidth*.1;
function dist(h){const sc=$("scene");return Math.hypot((P.x-h[0])/100*sc.clientWidth,(P.y-h[1])/100*sc.clientHeight)}
function nearest(){let b=null,d=1e9;live().forEach(h=>{const k=dist(h);if(k<d){d=k;b=h}});return d<nearD()?b:null}
function poke(h){if(modalOn())return;if(dist(h)<nearD())h[3]();else tgt=h}
function place(){const sc=$("scene"),e=$("hero"),st=$("stage");e.style.left=P.x+"%";e.style.top=P.y+"%";$("sh").style.left=P.x+"%";$("sh").style.top=P.y+"%";e.classList.toggle("flip",P.face<0);st.scrollLeft=P.x/100*sc.clientWidth-st.clientWidth/2}
function frame(t){
  const dt=Math.min((t-lastT)/1000,.05);lastT=t;const sc=$("scene");
  if(!modalOn()&&!sc.classList.contains("out")){
    const w=sc.clientWidth,h=sc.clientHeight;
    let vx=(keys.d||keys.ArrowRight?1:0)-(keys.a||keys.ArrowLeft?1:0),vy=(keys.s||keys.ArrowDown?1:0)-(keys.w||keys.ArrowUp?1:0);
    if(vx||vy)tgt=null;
    else if(tgt){const dx=(tgt[0]-P.x)/100*w,dy=(tgt[1]-P.y)/100*h,d=Math.hypot(dx,dy);if(d<nearD()*.7){const a=tgt;tgt=null;a[3]()}else{vx=dx/d;vy=dy/d}}
    const m=Math.hypot(vx,vy),mv=m>0;let moved=false;
    if(mv){const sp=w*.2*(S.day==4?.55:1)*dt/m,b=SP[S.loc];const ox=P.x,oy=P.y,nx=Math.max(b[2],Math.min(b[3],P.x+vx*sp/w*100)),ny=Math.max(b[4],Math.min(96,P.y+vy*sp/h*100));if(!hit(nx,P.y))P.x=nx;if(!hit(P.x,ny))P.y=ny;if(vx)P.face=vx;moved=P.x!=ox||P.y!=oy;if(tgt&&!moved)tgt=null;place()}
    $("hero").classList.toggle("walk",mv&&moved);
    const n=nearest();live().forEach(k=>k.b&&k.b.classList.toggle("near",k===n));
  }
  requestAnimationFrame(frame)}
const kn=e=>e.key.length==1?e.key.toLowerCase():e.key;
addEventListener("keydown",e=>{if(modalOn()||document.body.classList.contains("intro")||/INPUT|TEXTAREA/.test(e.target.tagName))return;const k=kn(e);
  if(["w","a","s","d","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," "].includes(k))e.preventDefault();
  if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();
  if(k=="e"||k==" "||k=="Enter"){const n=nearest();if(n)n[3]()}else keys[k]=true});
addEventListener("keyup",e=>{keys[kn(e)]=false});
document.querySelectorAll("#pad button").forEach(b=>{const k=b.dataset.k;b.onpointerdown=e=>{e.preventDefault();keys[k]=true};["pointerup","pointerleave","pointercancel"].forEach(v=>b.addEventListener(v,()=>keys[k]=false))});
$("act").onpointerdown=e=>{e.preventDefault();const n=nearest();if(!modalOn()&&n)n[3]()};
$("bag").onclick=goal;
$("exp").onclick=()=>{open(`<h3>Explore</h3><p>Where to?</p><button class="pb" data-l="cabin">🏠 Cabin yard</button><button class="pb" data-l="forest">🌲 Forest</button><button class="pb" data-l="woods">🪓 Lumber camp</button><button class="pb alt" id="c">Stay here</button>`);
  $("card").querySelectorAll("[data-l]").forEach(b=>b.onclick=()=>go(b.dataset.l));$("c").onclick=close};
$("hero").src=IMG.sprite;render();go("cabin");requestAnimationFrame(t=>{lastT=t;frame(t)});
function intro(){const el=$("intro"),nm=()=>S.player.name;
  const title=()=>Account.start({
    onNew:u=>{S.player.name=u.username;S.player.team=u.team||"";slide(0)},          // brand-new run: play the story
    onResume:(saved,u)=>{resumeGame(saved,u)}});                                     // returning player: straight back into the game
  const SL=()=>[
    {img:"intro1",t:`${nm()} had been away on a long trip, and the road home finally felt close.`},
    {img:"intro2",t:`But up ahead, the tunnel was completely buried in snow. There was no way through.`},
    {img:"intro2",dim:1,t:`📞 ${nm()} calls the road authority.<br><b>Authority:</b> “I’m sorry, a heavy snowstorm is on its way. We won’t be able to clear the tunnel for a week.”<br><b>${nm()}:</b> “A whole week?!”`},
    {img:"cabinCut",t:`Through the falling snow, ${nm()} spots a house nearby. It’s empty and abandoned. With nowhere else to go, ${nm()} decides to stay there until the tunnel opens.<br><b>Survive 7 days and find your way home.</b>`}];
  const slide=i=>{const L=SL(),s=L[i],last=i==L.length-1;
    el.innerHTML=`<div class="cs"><img class="${s.dim?"dim":""}" src="${IMG[s.img]}" alt=""><div class="cap">${s.t}</div><div class="ib"><button class="pb alt" id="sk">Skip</button><button class="pb" id="nx">${last?"Begin Day 1":"Next"}</button></div></div>`;
    const end=()=>{document.body.classList.remove("intro");render();goal();Account.touch()};
    $("sk").onclick=end;$("nx").onclick=()=>last?end():slide(i+1)};
  title()}
/* Accounts: restore a saved run, and autosave whenever the game redraws. */
function resumeGame(saved,u){
  const merge=(t,s)=>{for(const k of Object.keys(s)){const v=s[k];if(v&&typeof v==="object"&&!Array.isArray(v)&&t[k]&&typeof t[k]==="object"&&!Array.isArray(t[k]))merge(t[k],v);else t[k]=v}};
  merge(S,saved);S.over=false;S.player.name=u.username;S.player.team=S.player.team||u.team||"";
  document.body.classList.remove("intro");render();go(SC[S.loc]?S.loc:"cabin");
  setTimeout(()=>{if(!S.over&&!modalOn())say("Welcome back, "+S.player.name+". Your progress was restored.","Day "+(S.day+1))},400);
}
{const r0=render;render=function(){r0.apply(this,arguments);Account.touch()}}
intro();
