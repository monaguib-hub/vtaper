/* V-Taper Coach v2: offline-first personal training app. */
(function(){
"use strict";
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const ROT=["A","L","B","C"];
const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- program logic (same rules as V-Taper Coach, counted in workouts) ---------- */
function stageOf(w){
  if(w<=4)return{p:"Foundation",i:w-1};
  if(w===5)return{p:"Deload",i:0};
  if(w<=10)return{p:"Build",i:w-6};
  if(w===11)return{p:"Deload",i:0};
  if(w<=16)return{p:"Push",i:w-12};
  if(w===17)return{p:"Deload",i:0};
  const c=(w-18)%12;
  if(c<5)return{p:"Build",i:c,b2:true};
  if(c===5)return{p:"Deload",i:0,b2:true};
  if(c<11)return{p:"Push",i:c-6,b2:true};
  return{p:"Deload",i:0,b2:true};
}
const swapped=w=>w>=18&&Math.floor((w-18)/12)%2===0;
function weekInfo(w){
  const s=stageOf(w);let text=TXT[s.p][s.i]||TXT[s.p][0];
  if(s.b2&&s.p==="Build"&&s.i===0)text=(swapped(w)?"New block: some exercises are swapped (see Plan). ":"Block restarts with your original exercises. ")+"Start lighter, 3 reps short of failure.";
  const sets=s.p==="Foundation"?"2 sets":s.p==="Deload"?"Half the sets":s.p==="Build"?"Full sets":"Full sets, +1 on lat pulldowns and lateral raises";
  const effort=(s.p==="Foundation"||s.p==="Deload"||(s.b2&&s.p==="Build"&&s.i===0))?"3 reps short":"1–2 reps short";
  return{phase:s.p,sets,effort,text,swap:swapped(w),rir:effort.startsWith("3")?"3":null};
}
function setsFor(base,id,w){
  if(TIMED.has(id))return 1;
  const p=stageOf(w).p;
  if(p==="Foundation")return Math.min(2,base);
  if(p==="Deload")return Math.max(1,Math.ceil(base/2));
  if(p==="Push"&&WIDTH_EX.has(id))return base+1;
  return base;
}
const prog=place=>place==="home"?WB:WG;
function listFor(k,w,place){return prog(place)[k].list.map(r=>{const n=place!=="home"&&swapped(w)&&SWAP[k][r[0]];return n?[n,SWAPREPS[n]||r[1],...r.slice(2)]:r})}
const topOf=r=>parseInt(String(r).split(/[–\s]/).pop())||parseInt(r)||0;
const lowOf=r=>parseInt(r)||0;
const wkOfN=n=>Math.floor((n-1)/4)+1;            // workout number -> program week
const isHold=e=>e.unit==="sec";
const kind=id=>TIMED.has(id)?"time":isHold(EX[id])?"hold":EX[id].bw?"bw":"kg";

/* ---------- dates ---------- */
const pad=n=>String(n).padStart(2,"0");
const iso=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const today=()=>iso(new Date());
const parseD=s=>{const[y,m,d]=s.split("-").map(Number);return new Date(y,m-1,d)};
const MON=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const MONL=["January","February","March","April","May","June","July","August","September","October","November","December"];
const DOW=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const fmtD=s=>{const d=parseD(s);return d.getDate()+" "+MON[d.getMonth()]};
const fmtDL=s=>{const d=parseD(s);return DOW[d.getDay()]+" "+d.getDate()+" "+MONL[d.getMonth()]};
const daysBetween=(a,b)=>Math.round((parseD(b)-parseD(a))/864e5);
const fmtDur=sec=>{sec=Math.max(0,Math.round(sec));const h=Math.floor(sec/3600),m=Math.floor(sec%3600/60);return h?`${h} h ${m} min`:m?`${m} min`:"under 1 min"};
const clock=sec=>{sec=Math.max(0,Math.floor(sec));return Math.floor(sec/60)+":"+pad(sec%60)};
const num=v=>{const n=parseFloat(String(v).replace(",","."));return isNaN(n)?null:n};
const kgTxt=v=>{const n=num(v);return n==null?"":(Math.round(n*100)/100).toString()};

/* ---------- state ---------- */
const LS="vtaper.app.v2";
function fresh(){return{v:2,logs:{},sessions:[],next:"A",place:"gym",body:[],daily:{},cur:null,lastBackup:0,step:2.5,seeded:false,plan:{}}}
let S=fresh();
try{const r=localStorage.getItem(LS);if(r)S=Object.assign(fresh(),JSON.parse(r))}catch(e){}
if(!S.seeded&&!S.sessions.length&&typeof SEED!=="undefined"){
  S.logs=JSON.parse(JSON.stringify(SEED.logs));
  S.sessions=SEED.sessions.map((s,i)=>{const ex=[];let vol=0,sets=0;
    for(const[id,L]of Object.entries(S.logs))for(const e of L)if(e.d===s.d){e.sid="imp"+i;ex.push({id,s:e.s});e.s.forEach(x=>{sets++;vol+=(num(x[0])||0)*(num(x[1])||0)})}
    return{id:"imp"+i,d:s.d,k:s.k,place:s.place,n:i+1,w:1,dur:null,vol:Math.round(vol),sets,prs:[],ex,imported:true}});
  S.next=SEED.next;S.seeded=true;
}
S.seeded=true;
function save(){try{localStorage.setItem(LS,JSON.stringify(S))}catch(e){toast("Storage is full. Export a backup in Profile.")}}
save();
try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}

/* ---------- derived ---------- */
const nextN=()=>S.sessions.length+1;
function lastLog(id,beforeSid){const L=S.logs[id];if(!L||!L.length)return null;
  for(let i=L.length-1;i>=0;i--)if(!beforeSid||L[i].sid!==beforeSid)return L[i];return null}
const e1rm=(kg,r)=>kg*(1+r/30);
function bestOf(entry,id){ // a single comparable number for one session of one exercise
  const k=kind(id);let b=null;
  for(const[kgv,rv]of entry.s){const kg=num(kgv),r=num(rv);if(r==null)continue;
    const v=k==="kg"?(kg?e1rm(kg,r):null):r;if(v!=null&&(b==null||v>b))b=v}
  return b}
function topSet(entry,id){const k=kind(id);let t=null;
  for(const[kgv,rv]of entry.s){const kg=num(kgv)||0,r=num(rv)||0;
    if(!t||(k==="kg"?(kg>t[0]||(kg===t[0]&&r>t[1])):r>t[1]))t=[kg,r]}return t}
function setTxt(id,kg,r){const k=kind(id);
  if(k==="time")return `${r} min`;if(k==="hold")return `${r} s`;
  return (num(kg)?kgTxt(kg)+" kg":k==="kg"?"–":"BW")+" × "+r}
function entryTxt(id,e){const k=kind(id);
  if(k==="time")return e.s.map(x=>x[1]+" min").join(", ");
  const kgs=[...new Set(e.s.map(x=>kgTxt(x[0])).filter(Boolean))];
  return `${kgs.length?kgs.join(" / ")+" kg":k==="hold"?"hold":k==="kg"?"no weight entered,":"body weight"} ×${e.s.map(x=>(x[1]||"–")+(k==="hold"?"s":"")).join(", ")}`}
function weekStart(d){const x=parseD(d);x.setDate(x.getDate()-x.getDay());return iso(x)} // weeks start Sunday
function streakWeeks(){const by={};S.sessions.forEach(s=>{const w=weekStart(s.d);by[w]=(by[w]||0)+1});
  let w=weekStart(today()),n=0;const step=d=>{const x=parseD(d);x.setDate(x.getDate()-7);return iso(x)};
  if((by[w]||0)<3)w=step(w);
  while((by[w]||0)>=3){n++;w=step(w)}return n}
const last7=()=>S.sessions.filter(s=>daysBetween(s.d,today())<7).length;
function estMin(k,w,place){let t=8*60;for(const[id,reps,,,rest,base]of listFor(k,w,place)){
  if(TIMED.has(id)){t+=topOf(reps)*60;continue}const n=setsFor(base,id,w);t+=n*45+Math.max(0,n-1)*rest+60}
  return Math.round(t/300)*5}

/* ---------- toast / sheet ---------- */
function toast(m){const t=document.createElement("div");t.className="toast";t.setAttribute("role","status");t.textContent=m;document.body.appendChild(t);setTimeout(()=>t.remove(),2800)}
function sheet(html,onMount){const w=document.createElement("div");w.className="sheet-wrap";
  w.innerHTML=`<div class="sheet-bg"></div><section class="sheet" role="dialog" aria-modal="true"><div class="grab"></div><button class="sheet-x" aria-label="Close">${IC.x}</button><div class="sheet-body">${html}</div></section>`;
  document.body.appendChild(w);requestAnimationFrame(()=>w.classList.add("on"));
  const close=()=>{w.classList.remove("on");setTimeout(()=>w.remove(),250)};
  w.querySelector(".sheet-bg").onclick=close;w.querySelector(".sheet-x").onclick=close;
  onMount&&onMount(w.querySelector(".sheet-body"),close);return close}
function confirmSheet(title,body,yes,fn,danger){sheet(`<h2 class="sh-t">${esc(title)}</h2><p class="muted">${esc(body)}</p><div class="row2"><button class="btn ghost" data-c>Cancel</button><button class="btn ${danger?"danger":"pri"}" data-y>${esc(yes)}</button></div>`,(b,close)=>{b.querySelector("[data-c]").onclick=close;b.querySelector("[data-y]").onclick=()=>{close();fn()}})}

const IC={
 x:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
 chk:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
 play:'<svg viewBox="0 0 24 24"><path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/></svg>',
 pause:'<svg viewBox="0 0 24 24"><rect x="6" y="4.5" width="4" height="15" rx="1" fill="currentColor"/><rect x="14" y="4.5" width="4" height="15" rx="1" fill="currentColor"/></svg>',
 left:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
 right:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
 down:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 9l7 7 7-7"/></svg>',
 trophy:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5v1a3 3 0 0 0 3 3M16 6h3v1a3 3 0 0 1-3 3M12 13v4M9 20h6"/></svg>',
 today:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
 hist:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19V5M4 19h16M8 15l3.5-4 3 2.5L19 8"/></svg>',
 plan:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M9 3v4M15 3v4"/></svg>',
 prof:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20c1.2-4 4-5.5 7.5-5.5s6.3 1.5 7.5 5.5"/></svg>',
 cardio:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h4l2-5 4 10 2-5h6"/></svg>',
 steps:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3.5c1.8 0 2.6 2 2.6 4.2S9.5 12 8 12 5.6 10 5.6 7.6 6.3 3.5 8 3.5zM6 14.5h4l-.3 2.3a2 2 0 0 1-3.4 0zM16 8.5c1.7 0 2.4 2 2.4 4.2S17.3 17 16 17s-2.5-2-2.5-4.3.8-4.2 2.5-4.2zM14 19.5h4"/></svg>',
 save:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19h14"/></svg>',
 load:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V4M7.5 8.5L12 4l4.5 4.5M5 19h14"/></svg>',
 yt:'<svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>'
};

/* ---------- tabs ---------- */
let tab="today";
function go(t){tab=t;$$(".tabbar button").forEach(b=>b.setAttribute("aria-current",b.dataset.t===t?"page":"false"));
  $$("main > section").forEach(s=>s.hidden=s.id!=="v-"+t);render();scrollTo(0,0)}
$$(".tabbar button").forEach(b=>b.onclick=()=>go(b.dataset.t));
function render(){({today:drawToday,history:drawHistory,plan:drawPlan,profile:drawProfile})[tab]()}

/* ---------- TODAY ---------- */
let pick=null;   // workout chosen on the Today screen (defaults to the rotation)
function ring(done){ // four arcs, one per workout in this program week
  const r=46,c=2*Math.PI*r,seg=c/4,gap=7;
  return `<svg viewBox="0 0 120 120" class="ring" aria-hidden="true">${ROT.map((k,i)=>`<circle cx="60" cy="60" r="${r}" fill="none" stroke-width="10" stroke-linecap="round" class="${i<done?"arc-on":"arc-off"}" stroke-dasharray="${seg-gap} ${c-seg+gap}" stroke-dashoffset="${-(i*seg)+c/4-gap/2}"/>`).join("")}</svg>`}
function weekLetters(inWeek,k){ // workouts done this program week, then the queued ones
  const done=inWeek?S.sessions.slice(-inWeek).map(s=>s.k):[],out=done.slice();let x=ROT.indexOf(k);
  while(out.length<4){out.push(ROT[x%4]);x++}return out}
function drawToday(){
  const n=nextN(),w=wkOfN(n),wi=weekInfo(w),k=pick||S.next,place=S.place,W=prog(place)[k];
  const inWeek=(n-1)%4, hr=new Date().getHours(), greet=hr<5?"Late session":hr<12?"Good morning":hr<17?"Good afternoon":"Good evening";
  const td=today(),dl=S.daily[td]||{};
  const lastS=S.sessions[S.sessions.length-1],since=lastS?daysBetween(lastS.d,td):null;
  const needBackup=S.sessions.some(s=>!s.imported)&&(Date.now()-(S.lastBackup||0)>7*864e5);
  const dots=Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);const x=S.daily[iso(d)]||{};return x});
  $("#v-today").innerHTML=`
  <header class="pg-h"><p class="muted">${esc(fmtDL(td))}</p><h1>${greet}</h1></header>
  ${!S.sessions.length?`<button class="card backup" id="imp0"><b>Bring over your logged workouts</b><span class="muted">Import your V-Taper backup file so last-time weights and suggestions carry over.</span><span class="pill">Import backup</span></button><input type="file" id="imp0f" accept="application/json,.json" hidden>`:""}
  ${S.cur?`<button class="resume" id="resume"><span><b>Workout in progress</b><span class="muted">${esc(prog(S.cur.place)[S.cur.k].title)}, started ${clock((Date.now()-S.cur.start)/1000)} ago</span></span><span class="pill pri">Resume</span></button><button class="cancelcur" id="cancelcur">Cancel this workout</button>`:""}
  <article class="hero">
    <div class="hero-top"><span class="tag">${k===S.next?"Next in rotation":"Chosen workout"}</span><span class="tag ph-${wi.phase.toLowerCase()}">${wi.phase}</span></div>
    <h2 class="hero-t">${esc(W.title.replace(" (no gym)",""))}</h2>
    <p class="hero-s">${esc(W.focus)}</p>
    <div class="hero-meta"><span><b>${listFor(k,w,place).length}</b> exercises</span><span><b>~${estMin(k,w,place)}</b> min</span><span>Workout <b>${n}</b>, week <b>${w}</b></span></div>
    <div class="seg" role="group" aria-label="Workout">${ROT.map(x=>`<button data-k="${x}" aria-pressed="${x===k}">${x}${x===S.next?'<i class="nx"></i>':""}</button>`).join("")}</div>
    <div class="seg two" role="group" aria-label="Where are you training?"><button data-p="gym" aria-pressed="${place==="gym"}">Gym</button><button data-p="home" aria-pressed="${place==="home"}">No gym (offshore)</button></div>
    <button class="btn pri big" id="start">${S.cur?"Start new workout":"Start workout"}</button>
  </article>
  <section class="weekcard card">
    <div class="ringbox">${ring(inWeek)}<div class="ring-n"><b>${inWeek}</b><span>of 4</span></div></div>
    <div><h3>Week ${w} progress</h3><p class="muted">${inWeek===0?"A fresh program week starts with this workout.":`${inWeek} of this week's 4 workouts done.`} Train on any day: the app always queues the next one.</p>
    <div class="rot">${weekLetters(inWeek,k).map((x,i)=>`<span class="${i<inWeek?"on":i===inWeek?"cur":""}">${x}</span>`).join("")}</div></div>
  </section>
  <section class="stats">
    <div class="stat"><b>${S.sessions.length}</b><span>workouts logged</span></div>
    <div class="stat"><b>${last7()}</b><span>in the last 7 days</span></div>
    <div class="stat"><b>${streakWeeks()}</b><span>week streak (3+ a week)</span></div>
  </section>
  <section class="card">
    <h3>Every day</h3>
    <div class="habits">
      <button class="habit" data-h="cardio" aria-pressed="${!!dl.cardio}">${IC.cardio}<span><b>Easy cardio</b><span>30–40 min or a long walk</span></span><i>${IC.chk}</i></button>
      <button class="habit" data-h="steps" aria-pressed="${!!dl.steps}">${IC.steps}<span><b>Steps target</b><span>8,000–10,000 steps</span></span><i>${IC.chk}</i></button>
    </div>
    <div class="wk7" aria-label="Last 7 days">${dots.map((x,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);return `<span><i class="${x.cardio?"on":""}"></i><i class="${x.steps?"on2":""}"></i><small>${DOW[d.getDay()][0]}</small></span>`}).join("")}</div>
    <p class="fine">Top dot: cardio. Bottom dot: steps.</p>
  </section>
  <section class="card note"><h3>Week ${w}: ${wi.phase}</h3><p>${esc(wi.text)}</p><p class="muted">${esc(wi.sets)}. Stop ${esc(wi.effort)} of failure.</p>${since!=null&&since>6?`<p class="warnline">It's been ${since} days since your last workout. Start with lighter weights today.</p>`:""}</section>
  ${needBackup?`<button class="card backup" id="bk"><b>Back up your logs</b><span class="muted">Your last backup was ${S.lastBackup?Math.floor((Date.now()-S.lastBackup)/864e5)+" days ago":"never"}. Your data lives only on this phone.</span><span class="pill">Back up now</span></button>`:""}`;
  $$("#v-today [data-k]").forEach(b=>b.onclick=()=>{pick=b.dataset.k===S.next?null:b.dataset.k;drawToday()});
  $$("#v-today [data-p]").forEach(b=>b.onclick=()=>{S.place=b.dataset.p;save();drawToday()});
  $$("#v-today [data-h]").forEach(b=>b.onclick=()=>{const d=S.daily[td]=S.daily[td]||{};d[b.dataset.h]=d[b.dataset.h]?0:1;save();drawToday();if(d[b.dataset.h])haptic()});
  $("#start").onclick=()=>{const go2=()=>startWorkout(k,place);S.cur?confirmSheet("Start a new workout?","The workout in progress will be discarded. Finish it first if you want to keep it.","Discard and start",go2,true):go2()};
  if($("#resume"))$("#resume").onclick=()=>openFocus();
  if($("#cancelcur"))$("#cancelcur").onclick=cancelWorkout;
  if($("#bk"))$("#bk").onclick=()=>exportData();
  if($("#imp0")){$("#imp0").onclick=()=>$("#imp0f").click();$("#imp0f").onchange=ev=>importData(ev.target.files[0])}
}

/* ---------- next-time choice (keep / increase / lower) ---------- */
function suggestDec(id,reps,sets){const kd=kind(id);if(kd==="time")return null;const done=(sets||[]).filter(v=>v&&v[2]),top=topOf(reps);
  return done.length&&top&&done.length===sets.length&&done.every(v=>num(v[1])>=top)?"up":"keep"}
function nextBlock(c,i,id,reps){const kd=kind(id);if(kd==="time")return"";
  const sets=c.sets[i]||[],sug=suggestDec(id,reps,sets),cur=(c.next||{})[i]||sug,isKg=kd==="kg";
  const kgNow=isKg?Math.max(0,...sets.map(v=>num(v[0])||0)):0;
  const lab=d=>isKg?(d==="up"?(kgNow?`Increase to ${kgTxt(kgNow+S.step)} kg`:`Increase +${S.step} kg`):d==="down"?(kgNow>S.step?`Lower to ${kgTxt(kgNow-S.step)} kg`:"Lower"):(kgNow?`Keep ${kgTxt(kgNow)} kg`:"Keep"))
    :(d==="up"?"Harder":d==="down"?"Easier":"Same");
  return`<h4 class="nx-t">Next time</h4><div class="nxseg" role="group" aria-label="Next time for ${esc(EX[id].name)}">${["down","keep","up"].map(d=>`<button data-nxc="${i}" data-d="${d}" aria-pressed="${cur===d}">${esc(lab(d))}${d===sug?"<small>suggested</small>":""}</button>`).join("")}</div>
    <p class="fine nx-why">${sug==="up"?`You hit ${topOf(reps)} on every set, so going up is suggested.`:isKg?"Go up once you hit the top of the rep range on every set. Choose Lower if it hurt your joints.":"Make it harder once you hit the top of the range on every set."}</p>`}
function paintNext(i){const el=document.querySelector(`[data-nb="${i}"]`);if(el&&fx&&S.cur){const[id,reps]=fx.list[i];el.innerHTML=nextBlock(S.cur,i,id,reps)}}

/* ---------- WORKOUT (focus mode) ---------- */
function startWorkout(k,place){
  const n=nextN(),w=wkOfN(n),list=listFor(k,w,place);
  const sets={};
  const planned={};
  list.forEach(([id,reps,,,,base],i)=>{const cnt=setsFor(base,id,w),l=lastLog(id),kd=kind(id),pl=l&&(S.plan||{})[id],dk=pl?(pl.dec==="up"?1:pl.dec==="down"?-1:0):0;
    sets[i]=Array.from({length:cnt},(_,j)=>{const p=l&&(l.s[j]||l.s[l.s.length-1]);
      let kg=kd==="kg"&&p?kgTxt(p[0]):"";
      let r=p&&p[1]?String(p[1]):String(kd==="time"?topOf(reps):lowOf(reps)||topOf(reps)||"");
      if(kd==="kg"&&dk&&num(kg)!=null){kg=kgTxt(Math.max(0,num(kg)+dk*S.step));if(dk>0)r=String(lowOf(reps)||r)}
      return[kg,r,0]});
    if(pl&&kd!=="time")planned[i]={dec:pl.dec,d:pl.d,kg:kd==="kg"?Math.max(0,...sets[i].map(v=>num(v[0])||0)):null}});
  S.cur={k,place,w,n,start:Date.now(),sets,page:0,warm:{},planned,next:{}};pick=null;save();openFocus();
}
let fx=null; // focus runtime
function openFocus(){
  const c=S.cur;if(!c)return;const list=listFor(c.k,c.w,c.place),W=prog(c.place)[c.k],wi=weekInfo(c.w);
  const f=$("#focus");f.hidden=false;document.body.classList.add("lock");
  const pages=[warmPage(c)].concat(list.map((r,i)=>exPage(c,r,i,list.length,wi))).concat([endPage(c,list)]);
  f.innerHTML=`<header class="fx-h"><button class="ib" id="fx-min" aria-label="Minimise workout">${IC.down}</button>
    <div class="fx-tt"><b>${esc(W.title.replace(" (no gym)",""))}</b><span id="fx-el">0:00</span></div>
    <span class="fx-act"><button class="txtbtn quiet" id="fx-cancel">Cancel</button><button class="txtbtn" id="fx-fin">Finish</button></span></header>
    <div class="fx-bar"><i id="fx-pb"></i></div>
    <div class="pager" id="pager">${pages.map((p,i)=>`<div class="page" data-pg="${i}">${p}</div>`).join("")}</div>
    <nav class="fx-nav"><button class="ib" id="pv" aria-label="Previous exercise">${IC.left}</button><div class="pdots" id="pdots">${pages.map((_,i)=>`<i data-d="${i}"></i>`).join("")}</div><button class="ib" id="nx" aria-label="Next exercise">${IC.right}</button></nav>
    <div class="timer" id="timer" aria-live="polite"><div class="dial"><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="27" class="d-bg"/><circle cx="32" cy="32" r="27" class="d-fg" id="d-fg"/></svg><b id="tt">0:00</b></div><div class="t-l" id="tl"><b>Rest</b></div><button class="tbtn" id="tplus">+15 s</button><button class="tbtn" id="tskip">Skip</button></div>`;
  const pager=$("#pager");fx={list,pages:pages.length,obs:[],anims:[],photos:[]};
  pager.scrollLeft=(c.page||0)*pager.clientWidth;
  let st=0;pager.addEventListener("scroll",()=>{clearTimeout(st);st=setTimeout(()=>{const p=Math.round(pager.scrollLeft/pager.clientWidth);if(p!==c.page){c.page=p;save()}paintDots()},80)});
  $("#pv").onclick=()=>gotoPage((c.page||0)-1);$("#nx").onclick=()=>gotoPage((c.page||0)+1);
  $$("#pdots i").forEach(d=>d.onclick=()=>gotoPage(+d.dataset.d));
  $("#fx-min").onclick=closeFocus;$("#fx-fin").onclick=()=>finishFlow();$("#fx-cancel").onclick=cancelWorkout;
  wireSets(f);wireWarm(f);wireMedia(f);paintDots();progress();
  clearInterval(fx.el);const el=()=>{const e=$("#fx-el");if(e)e.textContent=clock((Date.now()-c.start)/1000)};el();fx.el=setInterval(el,1000);
  $("#tplus").onclick=()=>{if(Date.now()>tEnd)tEnd=Date.now();tEnd+=15000;tTot+=15;$("#timer").classList.remove("end");runTimer()};
  $("#tskip").onclick=stopTimer;
  f.querySelectorAll(".endfin").forEach(b=>b.onclick=()=>finishFlow());
}
function gotoPage(p){const pg=$("#pager");p=Math.max(0,Math.min(fx.pages-1,p));pg.scrollTo({left:p*pg.clientWidth,behavior:reduce?"auto":"smooth"})}
function paintDots(){const p=S.cur?S.cur.page||0:0;$$("#pdots i").forEach((d,i)=>d.className=i===p?"on":"");
  const pv=$("#pv"),nx=$("#nx");if(pv)pv.disabled=p===0;if(nx)nx.disabled=p===fx.pages-1}
function cancelWorkout(){if(!S.cur)return;
  const c=S.cur,done=Object.values(c.sets||{}).reduce((n,a)=>n+(a||[]).filter(v=>v&&v[2]).length,0);
  sheet(`<h2 class="sh-t">Cancel this workout?</h2><p class="muted">${done?`${done} ticked set${done>1?"s":""} will be thrown away. `:""}Nothing is saved, and it won't count toward your week or move the rotation on.</p><div class="row2"><button class="btn ghost" data-k>Keep going</button><button class="btn danger" data-x>Cancel workout</button></div>`,
    (b,close)=>{b.querySelector("[data-k]").onclick=close;b.querySelector("[data-x]").onclick=()=>{close();S.cur=null;save();
      if(!$("#focus").hidden)closeFocus();else render();toast("Workout cancelled. Nothing was saved.")}})}
function closeFocus(){const f=$("#focus");f.hidden=true;f.innerHTML="";document.body.classList.remove("lock");
  if(fx){clearInterval(fx.el);fx.obs.forEach(o=>o.disconnect());cancelAnimationFrame(fx.raf);clearInterval(fx.ph)}fx=null;stopTimer();render()}
function warmPage(c){
  const L=c.place==="home"
    ?[["March on the spot, 3–5 min",null],["Arm circles ×10 each way","armCircles"],["Wall slides ×10","wallSlide"],["Standing cat-cow, hands on a counter ×8","catCow"],["Glute bridge ×10","bridge"],["1 easy practice set of your first exercise",null]]
    :[["5 min easy bike or elliptical",null],["Arm circles ×10 each way","armCircles"],["Light cable face pulls ×15","facePull"],["Standing cat-cow with your hands on a bench ×8","catCow"],["Glute bridge ×10","bridge"],["Light ramp-up set before the first exercise (50% × 10, then 75% × 5)",null]];
  return `<div class="pg-in"><p class="kick">Before you lift</p><h2 class="ex-t">Warm-up, 8–10 min</h2>
  <ul class="warm">${L.map(([t,a],j)=>`<li><label><input type="checkbox" data-w="${j}" ${c.warm&&c.warm[j]?"checked":""}><span>${esc(t)}</span></label>${a?`<button class="mini" data-wa="${a}">Show me</button><div class="wanim" hidden></div>`:""}</li>`).join("")}</ul>
  <p class="muted">Swipe left for your first exercise.</p></div>`}
function media(e){
  const ak=window.ANIM_FOR&&ANIM_FOR[e.anim],usePhoto=PICS[e.anim]&&!(S.cur.place==="home"&&ak);
  if(usePhoto){const P=PICS[e.anim];
    return `<div class="stage" data-key="${e.anim}"><img class="a" alt="" decoding="async"><img class="b" alt="" decoding="async"><span class="ph-lab">Start</span><button class="pp" aria-label="Pause">${IC.pause}</button></div>
    ${P.v.length>1?`<div class="variants">${P.v.map((v,i)=>`<button aria-pressed="${i===0}">${esc(v[0])}</button>`).join("")}</div>`:""}
    ${P.note?`<p class="simnote">${esc(P.note)}</p>`:""}`}
  if(ak&&window.FLAT){const L=Array.isArray(ak)?ak:[["",ak]];
    return `<div class="astage" data-anims='${JSON.stringify(L.map(x=>x[1]))}'><svg class="asvg" viewBox="0 0 400 260" role="img" aria-label="Form animation: ${esc(e.name)}"></svg><div class="actl"><button class="amode">Show body</button><button class="pp" aria-label="Pause">${IC.pause}</button></div></div>
    ${L.length>1?`<div class="variants">${L.map((x,i)=>`<button aria-pressed="${i===0}">${esc(x[0])}</button>`).join("")}</div>`:""}`}
  return `<div class="nophoto">No photo for this exercise. Follow the steps below.</div>`}
function exPage(c,[id,reps,rir0,restTxt,rest,base],i,total,wi){
  const e=EX[id],kd=kind(id),rir=rir0==="—"?null:(wi.rir||rir0),n=(c.sets[i]||[]).length,l=lastLog(id);
  const top=topOf(reps),unit=kd==="time"?"min":kd==="hold"?"sec":"reps";
  let hint="";const pl=(c.planned||{})[i];
  if(pl)hint=`<div class="hint plan ${pl.dec}"><span><b>${pl.dec==="up"?(kd==="kg"?"↑ Today: go up.":"↑ Today: make it harder."):pl.dec==="down"?(kd==="kg"?"↓ Today: go lighter.":"↓ Today: make it easier."):"= Today: same as last time."}</b> ${kd==="kg"?(pl.kg?`${kgTxt(pl.kg)} kg is filled in for you. `:""):pl.dec==="up"?"Lower for 3 s, add a pause, or do 1–2 more reps. ":pl.dec==="down"?"Fewer reps or less lean. ":"Same reps, clean form. "}<span class="muted">You chose this on ${esc(fmtD(pl.d))}.</span></span></div>`;
  else if(l&&kd!=="time"&&top&&l.s.length&&l.s.every(x=>num(x[1])>=top))
    hint=kd==="kg"?`<div class="hint"><span>You hit ${top} ${unit} on every set last time. Go up a weight today.</span><button class="mini pri" data-bump="${i}">+${S.step} kg to all sets</button></div>`
      :`<div class="hint"><span>You hit the top of the range last time. Make it harder: slower lowering, a longer pause, or more lean.</span></div>`;
  const rows=(c.sets[i]||[]).map((v,j)=>setRow(id,kd,i,j,v,unit)).join("");
  return `<div class="pg-in">${media(e)}
  <div class="ex-head"><div><p class="kick">Exercise ${i+1} of ${total}</p><h2 class="ex-t">${esc(e.name)}</h2><p class="tgt">${esc(e.tgt)}</p></div></div>
  <div class="rx"><span class="chip acc">${kd==="time"?esc(reps):`${n} × ${esc(reps)}`}</span>${rir?`<span class="chip">Stop ${rir} rep${rir==="1"?"":"s"} short of failure</span>`:""}${restTxt?`<span class="chip">Rest ${restTxt}</span>`:""}</div>
  ${l?`<p class="last">Last time, ${esc(fmtD(l.d))}: <b>${esc(entryTxt(id,l))}</b></p>`:`<p class="last">First time logging this one. Start light.</p>`}
  ${hint}
  <div class="sets" data-ex="${i}">${rows}</div>
  <div class="nextbox" data-nb="${i}">${nextBlock(c,i,id,reps)}</div>
  <details class="how"><summary>How to do it safely</summary>
    <h4>Steps</h4><ol>${e.steps.map(x=>`<li>${esc(x)}</li>`).join("")}</ol>
    <h4>Avoid</h4><ul>${e.mistakes.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>
    <div class="safe">${e.safe}</div><p class="swap"><b>If it hurts, swap to:</b> ${esc(e.swap)}</p>
    <p class="fine">Videos need internet: <a href="https://www.youtube.com/results?search_query=${encodeURIComponent(e.yt||e.name+" proper form")}" target="_blank" rel="noopener">video demos</a>, <a href="https://www.youtube.com/results?search_query=${encodeURIComponent((e.yt||e.name)+" physiotherapist")}" target="_blank" rel="noopener">physio videos</a>. Check any video against the safety note above.</p>
  </details></div>`}
function setRow(id,kd,i,j,v,unit){
  const done=!!v[2];
  const stp=(k,val,label,u)=>`<div class="stp" data-k="${k}"><button class="sb" data-a="-" aria-label="Less ${label}">−</button><label><input inputmode="decimal" value="${esc(val)}" placeholder="–" aria-label="${label}, set ${j+1}" data-i="${i}" data-j="${j}" data-k="${k}"><small>${u}</small></label><button class="sb" data-a="+" aria-label="More ${label}">+</button></div>`;
  return `<div class="set${done?" done":""}" data-i="${i}" data-j="${j}"><span class="sn">${kd==="time"?"":j+1}</span>
    ${kd==="kg"?stp(0,v[0],"Weight","kg"):""}
    ${stp(1,v[1],kd==="time"?"Minutes":kd==="hold"?"Seconds":"Reps",unit)}
    ${kd==="bw"||kd==="hold"?`<span class="bwt">Body weight</span>`:""}
    <button class="chk" aria-pressed="${done}" aria-label="Mark set ${j+1} done" data-i="${i}" data-j="${j}">${IC.chk}</button></div>`}
function wireSets(root){
  const c=S.cur;
  root.addEventListener("click",e=>{const b=e.target.closest("[data-nxc]");if(!b)return;const i=+b.dataset.nxc;c.next=c.next||{};c.next[i]=b.dataset.d;save();paintNext(i);haptic(5)});
  root.querySelectorAll(".set input").forEach(inp=>inp.addEventListener("input",()=>{const v=c.sets[+inp.dataset.i][+inp.dataset.j];v[+inp.dataset.k]=inp.value.trim();save();paintNext(+inp.dataset.i)}));
  root.querySelectorAll(".sb").forEach(b=>b.onclick=()=>{const inp=b.parentElement.querySelector("input"),i=+inp.dataset.i,j=+inp.dataset.j,k=+inp.dataset.k;
    const id=fx.list[i][0],kd=kind(id),stepv=k===0?S.step:kd==="hold"?5:1;
    let v=num(inp.value);if(v==null)v=k===0?0:0;v=Math.max(0,Math.round((v+(b.dataset.a==="+"?stepv:-stepv))*100)/100);
    inp.value=kgTxt(v);c.sets[i][j][k]=inp.value;save();paintNext(i);haptic(5)});
  root.querySelectorAll(".chk").forEach(b=>b.onclick=()=>{const i=+b.dataset.i,j=+b.dataset.j,v=c.sets[i][j];v[2]=v[2]?0:1;save();
    b.setAttribute("aria-pressed",!!v[2]);b.closest(".set").classList.toggle("done",!!v[2]);progress();paintNext(i);
    if(v[2]){haptic(15);const[id,, ,,rest]=fx.list[i];const n=c.sets[i].length;
      const last=c.sets[i].every(x=>x[2]);
      if(rest&&!TIMED.has(id))startTimer(rest,j+1<n?`Next: set ${j+2} of ${EX[id].name}`:`Next: ${i+1<fx.list.length?EX[fx.list[i+1][0]].name:"finish"}`);
      if(last&&!reduce)setTimeout(()=>{if((S.cur&&S.cur.page)===i+1)gotoPage(i+2)},rest?400:250)}});
  root.querySelectorAll("[data-bump]").forEach(b=>b.onclick=()=>{const i=+b.dataset.bump;c.sets[i].forEach((v,j)=>{if(!v[2]){const n=(num(v[0])||0)+S.step;v[0]=kgTxt(n);const inp=root.querySelector(`input[data-i="${i}"][data-j="${j}"][data-k="0"]`);if(inp)inp.value=v[0]}});save();b.disabled=true;b.textContent="Added";haptic(10)});
}
function wireWarm(root){root.querySelectorAll("[data-w]").forEach(x=>x.onchange=()=>{S.cur.warm=S.cur.warm||{};S.cur.warm[x.dataset.w]=x.checked;save()});
  root.querySelectorAll("[data-wa]").forEach(b=>b.onclick=()=>{const d=b.nextElementSibling;
    if(d.hidden){d.hidden=false;if(!d.firstElementChild){d.innerHTML=`<div class="astage" data-anims='["${b.dataset.wa}"]'><svg class="asvg" viewBox="0 0 400 260" role="img" aria-label="Warm-up animation"></svg><div class="actl"><button class="amode">Show body</button><button class="pp" aria-label="Pause">${IC.pause}</button></div></div>`;mountAnim(d.firstElementChild)}b.textContent="Hide"}
    else{d.hidden=true;b.textContent="Show me"}})}
function progress(){const c=S.cur;if(!c)return;let t=0,d=0;Object.values(c.sets).forEach(a=>a.forEach(v=>{t++;if(v[2])d++}));
  const pb=$("#fx-pb");if(pb)pb.style.width=(t?d/t*100:0)+"%";const e=$("#endsum");if(e)e.textContent=`${d} of ${t} sets ticked`}
function endPage(c,list){return `<div class="pg-in endpg"><p class="kick">That's the last exercise</p><h2 class="ex-t">Finish and save</h2><p class="muted" id="endsum"></p>
  <p class="muted">Only ticked sets are saved. You can come back to any exercise by swiping right.</p><button class="btn pri big endfin">Finish workout</button></div>`}

/* media in focus */
function wireMedia(root){
  const pager=$("#pager");
  const io=new IntersectionObserver(es=>es.forEach(en=>{const o=en.target._m;if(o)o.vis=en.isIntersecting}),{root:pager,threshold:.3});fx.obs.push(io);
  root.querySelectorAll(".stage").forEach(st=>{const P=PICS[st.dataset.key],a=st.querySelector(".a"),b=st.querySelector(".b"),lab=st.querySelector(".ph-lab"),pp=st.querySelector(".pp");
    const chips=st.parentElement.querySelectorAll(".variants button");const o={vis:false,play:!reduce,show:0};st._m=o;
    const paint=()=>{a.style.opacity=o.show?0:1;b.style.opacity=o.show?1:0;lab.textContent=o.show?"End":"Start"};
    const load=i=>{const id=P.v[i][1];a.src=`img/${id}_0.jpg`;b.src=`img/${id}_1.jpg`;a.alt=P.v[i][0]+", start position";b.alt=P.v[i][0]+", end position";o.show=0;paint();chips.forEach((x,j)=>x.setAttribute("aria-pressed",j===i))};
    chips.forEach((x,j)=>x.onclick=()=>load(j));
    pp.onclick=()=>{o.play=!o.play;pp.innerHTML=o.play?IC.pause:IC.play;pp.setAttribute("aria-label",o.play?"Pause":"Play");if(!o.play){o.show=0;paint()}};
    if(!o.play)pp.innerHTML=IC.play;
    o.tick=()=>{if(o.play&&o.vis){o.show^=1;paint()}};load(0);fx.photos.push(o);io.observe(st)});
  fx.ph=setInterval(()=>fx&&fx.photos.forEach(o=>o.tick()),1400);
  root.querySelectorAll(".page .astage").forEach(st=>{mountAnim(st);io.observe(st)});
}
function mountAnim(st){if(!window.FLAT||!window.EXS){st.remove();return}
  const keys=JSON.parse(st.dataset.anims),svg=st.querySelector("svg"),pp=st.querySelector(".pp"),mb=st.querySelector(".amode");
  const a={key:keys[0],mode:"form",play:!reduce,t0:performance.now(),off:0,vis:true,last:0,svg};st._m=a;
  const clk=()=>a.play?(performance.now()-a.t0)/1000+a.off:a.off;
  const paint=()=>{try{svg.innerHTML=FLAT.render(EXS[a.key],clk(),a.mode)}catch(e){}};a.paint=paint;
  const holdT=k=>{const ex=EXS[k];return ex&&ex.tm?ex.tm[0]+ex.tm[1]*.5:0};if(!a.play)a.off=holdT(a.key);
  const chips=st.nextElementSibling&&st.nextElementSibling.classList.contains("variants")?st.nextElementSibling.querySelectorAll("button"):[];
  chips.forEach((c,i)=>c.onclick=()=>{a.key=keys[i];a.t0=performance.now();a.off=a.play?0:holdT(a.key);chips.forEach((d,j)=>d.setAttribute("aria-pressed",j===i));paint()});
  pp.innerHTML=a.play?IC.pause:IC.play;
  pp.onclick=()=>{if(a.play){a.off=clk();a.play=false}else{a.t0=performance.now();a.play=true}pp.innerHTML=a.play?IC.pause:IC.play;pp.setAttribute("aria-label",a.play?"Pause":"Play");paint()};
  mb.onclick=()=>{a.mode=a.mode==="form"?"body":"form";mb.textContent=a.mode==="form"?"Show body":"Show skeleton";paint()};
  paint();(fx?fx.anims:[]).push(a);
  if(fx&&!fx.raf){const tick=now=>{if(!fx)return;for(const x of fx.anims)if(x.vis&&x.play&&now-x.last>33){x.last=now;x.paint()}fx.raf=requestAnimationFrame(tick)};fx.raf=requestAnimationFrame(tick)}
}

/* rest timer */
let tEnd=0,tTot=0,tInt=0,actx=null,wake=null;
function startTimer(sec,next){tEnd=Date.now()+sec*1000;tTot=sec;const t=$("#timer");if(!t)return;$("#tl").innerHTML=`<b>Rest</b><span>${esc(next)}</span>`;t.classList.add("on");t.classList.remove("end");
  try{actx=actx||new(window.AudioContext||window.webkitAudioContext)();actx.resume&&actx.resume()}catch(e){}
  try{if(!wake&&navigator.wakeLock)navigator.wakeLock.request("screen").then(w=>{wake=w;w.addEventListener("release",()=>wake=null)}).catch(()=>{})}catch(e){}
  runTimer()}
function runTimer(){clearInterval(tInt);tInt=setInterval(tt,250);tt()}
function tt(){const r=Math.max(0,(tEnd-Date.now())/1000),e=$("#tt");if(!e){clearInterval(tInt);return}e.textContent=clock(Math.ceil(r));
  const fg=$("#d-fg"),C=2*Math.PI*27;fg.style.strokeDasharray=C;fg.style.strokeDashoffset=C*(1-(tTot?r/tTot:0));
  if(r<=0){clearInterval(tInt);$("#timer").classList.add("end");$("#tl").innerHTML="<b>Rest is over</b><span>Start your next set</span>";beep();haptic([200,100,200]);setTimeout(()=>{if(Date.now()-tEnd>7000)stopTimer()},8000)}}
function stopTimer(){clearInterval(tInt);const t=$("#timer");if(t)t.classList.remove("on","end")}
function beep(){try{if(!actx)return;[0,.25,.5].forEach(d=>{const o=actx.createOscillator(),g=actx.createGain();o.frequency.value=880;o.connect(g);g.connect(actx.destination);const t=actx.currentTime+d;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.3,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.18);o.start(t);o.stop(t+.2)})}catch(e){}}
function haptic(p){try{navigator.vibrate&&navigator.vibrate(p||10)}catch(e){}}
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"&&$("#timer.on")&&!wake&&navigator.wakeLock)navigator.wakeLock.request("screen").then(w=>wake=w).catch(()=>{})});

/* finish */
function finishFlow(){const c=S.cur;let d=0;Object.values(c.sets).forEach(a=>a.forEach(v=>{if(v[2])d++}));
  if(!d){toast("Tick at least one set first.");return}
  let t=0;Object.values(c.sets).forEach(a=>t+=a.length);
  if(d<t)confirmSheet("Finish with sets unticked?",`${d} of ${t} sets are ticked. Unticked sets won't be saved.`,"Finish and save",finish);else finish()}
function finish(){
  const c=S.cur,list=listFor(c.k,c.w,c.place),sid="s"+Date.now(),d=today();
  const ex=[],prs=[];let vol=0,sets=0;
  list.forEach(([id,reps],i)=>{const s=(c.sets[i]||[]).filter(v=>v[2]).map(v=>[v[0],v[1]]);if(!s.length)return;
    const prev=(S.logs[id]||[]).map(e=>bestOf(e,id)).filter(x=>x!=null),pb=prev.length?Math.max(...prev):null;
    const entry={d,sid,s},b=bestOf(entry,id);
    if(b!=null&&pb!=null&&b>pb+1e-9){const ts=topSet(entry,id);prs.push({id,txt:setTxt(id,ts[0],ts[1])})}
    S.logs[id]=(S.logs[id]||[]).concat([entry]);ex.push({id,s});
    if(kind(id)!=="time"){S.plan=S.plan||{};S.plan[id]={dec:(c.next||{})[i]||suggestDec(id,reps,c.sets[i]),d}}
    s.forEach(x=>{sets++;if(kind(id)==="kg")vol+=(num(x[0])||0)*(num(x[1])||0)})});
  const sess={id:sid,d,k:c.k,place:c.place,n:c.n,w:c.w,dur:Math.round((Date.now()-c.start)/1000),vol:Math.round(vol),sets,prs,ex};
  S.sessions.push(sess);S.next=ROT[(ROT.indexOf(c.k)+1)%4];S.cur=null;save();closeFocus();showSummary(sess,true)}
function showSummary(s,fresh){const W=prog(s.place)[s.k];
  sheet(`${fresh?`<div class="burst" aria-hidden="true">${IC.chk}</div><p class="kick center">Workout ${s.n} saved</p>`:`<p class="kick">${esc(fmtDL(s.d))}</p>`}
  <h2 class="sh-t ${fresh?"center":""}">${esc(W.title.replace(" (no gym)",""))}</h2>
  <div class="sumgrid"><div><b>${s.dur?fmtDur(s.dur):"–"}</b><span>duration</span></div><div><b>${s.vol.toLocaleString("en")}</b><span>kg lifted</span></div><div><b>${s.sets}</b><span>sets</span></div></div>
  ${s.prs.length?`<div class="prbox"><h3>${IC.trophy} New personal record${s.prs.length>1?"s":""}</h3><ul>${s.prs.map(p=>`<li><span>${esc(EX[p.id].name)}</span><b>${esc(p.txt)}</b></li>`).join("")}</ul></div>`:fresh?`<p class="muted center">No new records today. Consistent sessions are what build them.</p>`:""}
  <h3 class="sub">Exercises</h3><ul class="exlist">${s.ex.map(e=>`<li><span>${esc(EX[e.id].name)}</span><span class="muted">${esc(entryTxt(e.id,e))}</span></li>`).join("")}</ul>
  ${fresh&&s.ex.some(e=>(S.plan||{})[e.id])?`<h3 class="sub">Next time</h3><ul class="exlist">${s.ex.filter(e=>(S.plan||{})[e.id]).map(e=>{const p=S.plan[e.id],kd=kind(e.id),t=topSet(e,e.id),kg=t?t[0]:0;
    const txt=kd==="kg"&&kg?(p.dec==="up"?`↑ ${kgTxt(kg+S.step)} kg`:p.dec==="down"?`↓ ${kgTxt(Math.max(0,kg-S.step))} kg`:`= ${kgTxt(kg)} kg`):(p.dec==="up"?"↑ Harder":p.dec==="down"?"↓ Easier":"= Same");
    return`<li><span>${esc(EX[e.id].name)}</span><span class="nxv ${p.dec}">${txt}</span></li>`}).join("")}</ul>`:""}
  ${fresh?`<p class="muted center">Next in your rotation: <b>${esc(prog(s.place)[S.next].title.replace(" (no gym)",""))}</b></p><button class="btn pri big" data-done>Done</button>`:`${s.imported?'<p class="fine">Imported from V-Taper Coach, so there is no duration for this session.</p>':""}<button class="btn ghost danger-t" data-del>Delete this workout</button>`}`,
  (b,close)=>{const dn=b.querySelector("[data-done]");if(dn)dn.onclick=close;
    const del=b.querySelector("[data-del]");if(del)del.onclick=()=>{close();confirmSheet("Delete this workout?","Its sets are removed from your history and charts. This can't be undone.","Delete",()=>{deleteSession(s.id)},true)}})}
function deleteSession(id){S.sessions=S.sessions.filter(s=>s.id!==id);
  for(const k of Object.keys(S.logs)){S.logs[k]=S.logs[k].filter(e=>e.sid!==id);if(!S.logs[k].length)delete S.logs[k]}
  S.sessions.forEach((s,i)=>{s.n=i+1;s.w=wkOfN(i+1)});save();render();toast("Workout deleted.")}

/* ---------- charts (single series, one axis, tap for values) ---------- */
function lineChart(pts,opt){ // pts: [{x:label,y:number,t:tooltip}]
  const W=340,H=opt.h||170,L=38,R=12,T=14,B=26;
  if(pts.length<2)return `<div class="chart-empty">${pts.length?"One entry so far. The chart appears after your second.":"No entries yet."}</div>`;
  let lo=Math.min(...pts.map(p=>p.y)),hi=Math.max(...pts.map(p=>p.y));
  if(opt.band){lo=Math.min(lo,opt.band[0]);hi=Math.max(hi,opt.band[1])}
  if(hi===lo){hi+=1;lo-=1}
  const raw=(hi-lo)/3,mag=Math.pow(10,Math.floor(Math.log10(raw))),stp=[1,2,2.5,5,10].map(m=>m*mag).find(s=>s>=raw);
  lo=Math.floor(lo/stp)*stp;hi=Math.ceil(hi/stp)*stp;if(opt.zero&&lo<0)lo=0;
  const X=i=>L+(W-L-R)*(pts.length===1?.5:i/(pts.length-1)),Y=v=>T+(H-T-B)*(1-(v-lo)/(hi-lo));
  const ticks=[];for(let v=lo;v<=hi+stp/2;v+=stp)ticks.push(v);
  const dec=stp<1?(stp<0.1?2:(String(stp).split(".")[1]||"").length):0;
  const path=pts.map((p,i)=>(i?"L":"M")+X(i).toFixed(1)+" "+Y(p.y).toFixed(1)).join("");
  const xl=[0,Math.floor((pts.length-1)/2),pts.length-1].filter((v,i,a)=>a.indexOf(v)===i);
  const id="c"+Math.random().toString(36).slice(2,8);
  return `<figure class="chart" id="${id}" data-pts='${esc(JSON.stringify(pts.map((p,i)=>[X(i),Y(p.y),p.t])))}'>
  <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(opt.label)}">
   ${opt.band?`<rect x="${L}" y="${Y(opt.band[1])}" width="${W-L-R}" height="${Y(opt.band[0])-Y(opt.band[1])}" class="band"/><text x="${W-R}" y="${Y(opt.band[1])-4}" class="ax" text-anchor="end">target ${opt.band[0]}–${opt.band[1]}</text>`:""}
   ${ticks.map(v=>`<line x1="${L}" x2="${W-R}" y1="${Y(v)}" y2="${Y(v)}" class="grid"/><text x="${L-6}" y="${Y(v)+4}" class="ax" text-anchor="end">${v.toFixed(dec)}</text>`).join("")}
   ${xl.map(i=>`<text x="${X(i)}" y="${H-6}" class="ax" text-anchor="${i===0?"start":i===pts.length-1?"end":"middle"}">${esc(pts[i].x)}</text>`).join("")}
   <path d="${path}" class="ln"/>
   ${pts.map((p,i)=>`<circle cx="${X(i)}" cy="${Y(p.y)}" r="4.5" class="dot"/>`).join("")}
   <line class="xh" y1="${T}" y2="${H-B}" x1="-10" x2="-10"/><circle class="hl" r="6.5" cx="-10" cy="-10"/>
  </svg><div class="tip" hidden></div>${opt.unit?`<figcaption class="fine">${esc(opt.unit)}</figcaption>`:""}</figure>`}
function wireCharts(root){root.querySelectorAll(".chart[data-pts]").forEach(fg=>{const P=JSON.parse(fg.dataset.pts),svg=fg.querySelector("svg"),tip=fg.querySelector(".tip"),xh=fg.querySelector(".xh"),hl=fg.querySelector(".hl");
  const show=ev=>{const r=svg.getBoundingClientRect(),x=(ev.clientX-r.left)/r.width*340;let b=0;P.forEach((p,i)=>{if(Math.abs(p[0]-x)<Math.abs(P[b][0]-x))b=i});
    const p=P[b];xh.setAttribute("x1",p[0]);xh.setAttribute("x2",p[0]);hl.setAttribute("cx",p[0]);hl.setAttribute("cy",p[1]);
    tip.hidden=false;tip.innerHTML=p[2];const px=p[0]/340*r.width;tip.style.left=Math.min(Math.max(px,60),r.width-60)+"px";tip.style.top=(p[1]/(svg.viewBox.baseVal.height)*r.height-8)+"px"};
  svg.addEventListener("pointerdown",show);svg.addEventListener("pointermove",ev=>{if(ev.buttons||ev.pointerType==="mouse")show(ev)});
  svg.addEventListener("pointerleave",()=>{tip.hidden=true;xh.setAttribute("x1",-10);xh.setAttribute("x2",-10);hl.setAttribute("cx",-10)})})}
function spark(vals){if(vals.length<2)return"";const W=72,H=24,lo=Math.min(...vals),hi=Math.max(...vals),r=hi-lo||1;
  return `<svg class="spark" viewBox="0 0 ${W} ${H}" aria-hidden="true"><path d="${vals.map((v,i)=>(i?"L":"M")+(2+(W-4)*i/(vals.length-1)).toFixed(1)+" "+(H-3-(H-6)*(v-lo)/r).toFixed(1)).join("")}"/></svg>`}

/* ---------- HISTORY ---------- */
let hView="cal",calM=null;
function drawHistory(){
  $("#v-history").innerHTML=`<header class="pg-h"><h1>History</h1></header>
  <div class="seg three" role="tablist">${[["cal","Calendar"],["ex","Exercises"],["body","Body"]].map(([k,t])=>`<button data-hv="${k}" aria-pressed="${hView===k}">${t}</button>`).join("")}</div>
  <div id="hbody"></div>`;
  $$("[data-hv]").forEach(b=>b.onclick=()=>{hView=b.dataset.hv;drawHistory()});
  ({cal:drawCal,ex:drawExList,body:drawBody})[hView]($("#hbody"));
}
function drawCal(el){
  const now=new Date();calM=calM||[now.getFullYear(),now.getMonth()];const[y,m]=calM;
  const first=new Date(y,m,1),days=new Date(y,m+1,0).getDate(),off=first.getDay();
  const by={};S.sessions.forEach(s=>{(by[s.d]=by[s.d]||[]).push(s)});
  const mon=S.sessions.filter(s=>{const d=parseD(s.d);return d.getFullYear()===y&&d.getMonth()===m});
  const cells=[];for(let i=0;i<off;i++)cells.push("<span></span>");
  for(let d=1;d<=days;d++){const k=iso(new Date(y,m,d)),ss=by[k],dl=S.daily[k]||{},isT=k===today();
    cells.push(`<button class="day${ss?" has":""}${isT?" tdy":""}" ${ss?`data-s="${ss[ss.length-1].id}"`:"disabled"} aria-label="${d} ${MONL[m]}${ss?", "+ss.map(s=>prog(s.place)[s.k].title).join(", "):""}"><span>${d}</span>${ss?`<b>${ss.map(s=>s.k).join("")}</b>`:""}${dl.cardio||dl.steps?'<i></i>':""}</button>`)}
  el.innerHTML=`<section class="card"><div class="calh"><button class="ib" id="cp" aria-label="Previous month">${IC.left}</button><h3>${MONL[m]} ${y}</h3><button class="ib" id="cn" aria-label="Next month">${IC.right}</button></div>
  <div class="calg dow">${["S","M","T","W","T","F","S"].map(x=>`<span>${x}</span>`).join("")}</div><div class="calg">${cells.join("")}</div>
  <p class="fine">Letters show the workout done that day. A small dot means cardio or steps were ticked.</p></section>
  <h3 class="sub">${mon.length} workout${mon.length===1?"":"s"} in ${MONL[m]}</h3>
  ${mon.length?`<div class="slist">${mon.slice().reverse().map(sessRow).join("")}</div>`:`<p class="empty">No workouts this month yet. Start one from Today.</p>`}`;
  $("#cp").onclick=()=>{calM=m?[y,m-1]:[y-1,11];drawCal(el)};$("#cn").onclick=()=>{calM=m===11?[y+1,0]:[y,m+1];drawCal(el)};
  el.querySelectorAll("[data-s]").forEach(b=>b.onclick=()=>showSummary(S.sessions.find(s=>s.id===b.dataset.s)));
}
const sessRow=s=>`<button class="srow" data-s="${s.id}"><span class="badge">${s.k}</span><span class="sr-m"><b>${esc(prog(s.place)[s.k].title.replace(" (no gym)",""))}</b><span class="muted">${esc(fmtDL(s.d))}${s.place==="home"?", no gym":""}</span></span><span class="sr-r"><b>${s.sets} sets</b><span class="muted">${s.dur?fmtDur(s.dur):"imported"}</span></span>${s.prs.length?`<span class="prdot" title="New record">${IC.trophy}</span>`:""}</button>`;
function drawExList(el){
  const ids=Object.keys(S.logs).filter(id=>EX[id]).sort((a,b)=>S.logs[b][S.logs[b].length-1].d.localeCompare(S.logs[a][S.logs[a].length-1].d));
  if(!ids.length){el.innerHTML=`<p class="empty">Finish a workout and each exercise shows up here with its progress chart.</p>`;return}
  el.innerHTML=`<p class="muted">${ids.length} exercises logged. Tap one for its chart and records.</p><div class="slist">${ids.map(id=>{const L=S.logs[id],k=kind(id),bs=L.map(e=>bestOf(e,id)).filter(x=>x!=null);
    const best=L.reduce((a,e)=>{const t=topSet(e,id);return !a||(k==="kg"?(t[0]>a[0]||(t[0]===a[0]&&t[1]>a[1])):t[1]>a[1])?t:a},null);
    return `<button class="srow" data-x="${id}"><span class="sr-m"><b>${esc(EX[id].name)}</b><span class="muted">${L.length} session${L.length>1?"s":""}, best ${esc(setTxt(id,best[0],best[1]))}</span></span>${spark(bs)}</button>`}).join("")}</div>`;
  el.querySelectorAll("[data-x]").forEach(b=>b.onclick=()=>exDetail(b.dataset.x));
}
function exDetail(id){const L=S.logs[id],k=kind(id),e=EX[id];
  const pts=L.map(en=>{const t=topSet(en,id);const y=k==="kg"?t[0]:t[1];return{x:fmtD(en.d),y,t:`<b>${esc(fmtD(en.d))}</b>${esc(entryTxt(id,en))}`}});
  const unit=k==="kg"?"Heaviest set each session, kg":k==="time"?"Minutes each session":k==="hold"?"Longest hold each session, seconds":"Most reps in a set each session";
  const heavy=k==="kg"?Math.max(...L.flatMap(en=>en.s.map(x=>num(x[0])||0))):null;
  const e1=k==="kg"?Math.max(...L.map(en=>bestOf(en,id)||0)):null;
  const mostR=Math.max(...L.flatMap(en=>en.s.map(x=>num(x[1])||0)));
  sheet(`<p class="kick">${esc(e.tgt)}</p><h2 class="sh-t">${esc(e.name)}</h2>
  <div class="sumgrid">${k==="kg"?`<div><b>${kgTxt(heavy)}</b><span>heaviest kg</span></div><div><b>${e1.toFixed(1)}</b><span>est. 1-rep max, kg</span></div>`:""}<div><b>${mostR}</b><span>${k==="time"?"longest, min":k==="hold"?"longest hold, s":"most reps"}</span></div>${k!=="kg"?`<div><b>${L.length}</b><span>sessions</span></div>`:""}</div>
  ${lineChart(pts,{label:e.name+" progress",unit,dec:k==="kg"?1:0,zero:k!=="kg"})}
  ${k==="kg"?'<p class="fine">Estimated 1-rep max is calculated from your best set (Epley formula). It is for tracking only. Never test a real max.</p>':""}
  <h3 class="sub">All sessions</h3><table class="tbl"><tbody>${L.slice().reverse().map(en=>`<tr><td>${esc(fmtD(en.d))}</td><td>${esc(entryTxt(id,en))}</td></tr>`).join("")}</tbody></table>`,b=>wireCharts(b))}
function drawBody(el){
  const B=S.body.slice().sort((a,b)=>a.d.localeCompare(b.d)),last=B[B.length-1];
  const lastR=[...B].reverse().find(b=>b.shoulders&&b.waist);
  const ratio=lastR?lastR.shoulders/lastR.waist:null;
  el.innerHTML=`<section class="card vt"><div><p class="kick">V-taper score</p><b class="big-n">${ratio?ratio.toFixed(2):"–"}</b><p class="muted">Shoulders ÷ waist. Aim for 1.4–1.6 over time.</p></div>
    <div class="vbar" aria-hidden="true"><i style="bottom:${ratio?Math.min(100,Math.max(0,(ratio-1.1)/(1.7-1.1)*100)):0}%" ${ratio?"":"hidden"}></i><span class="tz"></span></div></section>
  <section class="card"><h3>Add a measurement</h3><p class="muted">Every 2 weeks, same time of day, before eating. Leave blank anything you didn't measure.</p>
   <form id="bf" class="bform">
    <label>Date<input type="date" name="d" value="${today()}" max="${today()}" required></label>
    <label>Body weight<span class="iu"><input name="wt" inputmode="decimal" placeholder="${last&&last.wt||"80"}"><small>kg</small></span></label>
    <label>Waist at belly button<span class="iu"><input name="waist" inputmode="decimal" placeholder="${last&&last.waist||"95"}"><small>cm</small></span></label>
    <label>Hips<span class="iu"><input name="hips" inputmode="decimal" placeholder="${last&&last.hips||"100"}"><small>cm</small></span></label>
    <label>Shoulders at widest<span class="iu"><input name="shoulders" inputmode="decimal" placeholder="${last&&last.shoulders||"120"}"><small>cm</small></span></label>
    <button class="btn pri">Save measurement</button></form></section>
  ${B.length?`<h3 class="sub">V-taper score</h3>${lineChart(B.filter(b=>b.shoulders&&b.waist).map(b=>({x:fmtD(b.d),y:+(b.shoulders/b.waist).toFixed(3),t:`<b>${esc(fmtD(b.d))}</b>${(b.shoulders/b.waist).toFixed(2)}`})),{label:"V-taper score over time",band:[1.4,1.6],dec:2})}
  <h3 class="sub">Waist</h3>${lineChart(B.filter(b=>b.waist).map(b=>({x:fmtD(b.d),y:b.waist,t:`<b>${esc(fmtD(b.d))}</b>${b.waist} cm`})),{label:"Waist over time",unit:"cm, should go down",dec:0})}
  <h3 class="sub">Body weight</h3>${lineChart(B.filter(b=>b.wt).map(b=>({x:fmtD(b.d),y:b.wt,t:`<b>${esc(fmtD(b.d))}</b>${b.wt} kg`})),{label:"Body weight over time",unit:"kg, aim to lose 0.25–0.5 kg a week",dec:1})}
  <h3 class="sub">All entries</h3><table class="tbl"><thead><tr><th>Date</th><th>kg</th><th>Waist</th><th>Hips</th><th>Shoulders</th><th></th></tr></thead><tbody>${B.slice().reverse().map(b=>`<tr><td>${esc(fmtD(b.d))}</td><td>${b.wt??"–"}</td><td>${b.waist??"–"}</td><td>${b.hips??"–"}</td><td>${b.shoulders??"–"}</td><td><button class="mini" data-bd="${b.id}" aria-label="Delete entry">${IC.x}</button></td></tr>`).join("")}</tbody></table>`
  :`<p class="empty">Your charts for V-taper score, waist and weight appear here after you save measurements.</p>`}`;
  wireCharts(el);
  $("#bf").onsubmit=ev=>{ev.preventDefault();const f=new FormData(ev.target),o={id:"b"+Date.now(),d:f.get("d")};let any=false;
    for(const k of["wt","waist","hips","shoulders"]){const v=num(f.get(k));if(v!=null&&v>0){o[k]=v;any=true}}
    if(!any){toast("Enter at least one measurement.");return}
    S.body.push(o);save();drawBody(el);toast("Measurement saved.")};
  el.querySelectorAll("[data-bd]").forEach(b=>b.onclick=()=>confirmSheet("Delete this entry?","It's removed from your body charts.","Delete",()=>{S.body=S.body.filter(x=>x.id!==b.dataset.bd);save();drawBody(el)},true));
}

/* ---------- PLAN ---------- */
function drawPlan(){const n=nextN(),cw=wkOfN(n);
  const row=w=>{const i=weekInfo(w);return `<button class="wrow${w===cw?" cur":""}" data-wk="${w}"><span class="wn">${w}</span><span class="wm"><b>${i.phase}</b><span class="muted">Workouts ${(w-1)*4+1}–${w*4}. ${esc(i.sets)}, stop ${esc(i.effort)}</span></span>${w===cw?'<span class="pill pri">Now</span>':""}</button>`};
  const rng=(a,b)=>Array.from({length:b-a+1},(_,k)=>row(a+k)).join("");
  $("#v-plan").innerHTML=`<header class="pg-h"><h1>Plan</h1><p class="muted">Fat loss first, while building width in your back and shoulders.</p></header>
  <section class="card"><h3>How the rotation works</h3>
   <p>Your four workouts always run in the same order. Train on any day you can: the app queues the next one, so a missed day or an offshore trip never breaks the plan.</p>
   <ol class="rotlist">${ROT.map(k=>`<li><span class="badge">${k}</span><span><b>${esc(WG[k].title)}</b><span class="muted">${esc(WG[k].focus)}</span></span></li>`).join("")}</ol>
   <p class="muted">Every 4 workouts count as one program week. Aim for 3–4 workouts a week, plus easy cardio once a week and 8,000–10,000 steps a day.</p></section>
  <section class="card"><h3>Program weeks</h3><p class="muted">You are on workout ${n}, in week ${cw}. Tap a week to see its workouts.</p>
   <h4 class="sub">Block 1, weeks 1–17</h4><div class="wlist">${rng(1,17)}</div>
   <h4 class="sub">Block 2, weeks 18–29, some exercises swapped</h4><div class="wlist">${rng(18,29)}</div>
   <p class="fine">After week 29 the swaps reverse and the cycle repeats.</p></section>
  <section class="card"><h3>Exercise swaps in block 2</h3><ul>
    <li>Lat pulldown ↔ close neutral-grip pulldown</li><li>Chest-supported DB row ↔ seated cable row</li><li>Seated DB lateral raise ↔ single-arm cable lateral raise</li><li>Face pull ↔ chest-supported reverse fly (also swaps in Upper C)</li><li>Floor press ↔ incline push-up</li></ul>
   <p class="fine">Upper A and Upper B trade these exercises. Lower + Core and the machine chest press stay the same.</p></section>
  <section class="card"><h3>No gym? Offshore version</h3>
   <p>Switch Today to <b>No gym (offshore)</b>. Same four workouts, weeks, sets and safety rules, using only your body weight.</p>
   <h4 class="sub">You need</h4><ul><li>No equipment: no weights, bands, bottles or backpack</li><li>The floor (with a mat or rug) or a firm bed</li><li>A wall and a solid door frame</li><li>A sturdy chair pushed against a wall so it can't slide</li><li>A counter or sturdy table</li></ul>
   <h4 class="sub">Progress without weights</h4><ul><li>Add reps (or seconds on holds) until you reach the top of the range on every set.</li><li>Then make it harder: lower for 3 seconds, pause 1–2 seconds at the hardest point, hold longer, lean further back on rows, or use a lower push-up surface.</li><li>Change only one thing at a time.</li></ul></section>
  <section class="card"><h3>Safety rules for your joints</h3><ul>
    <li><b>Knees:</b> no deep squats, lunges, jumping or running. Squat only to a high bench. Never kneel on the floor or a bench. If a video shows kneeling, stand or sit instead.</li>
    <li><b>Lower back:</b> every row is chest- or hand-supported. No barbell squats or deadlifts. Brace your abs on every rep.</li>
    <li><b>Shoulder (pushing):</b> neutral grip on all presses, shortened range (floor press, stop at chin height, chest press stops a fist from your chest), elbows ~45° from your body.</li>
    <li>8–20 reps, 2 seconds down, 1 second up. Never test a max.</li>
    <li><b>Sharp or joint pain means stop</b> and use the swap. Muscle burn and next-day soreness are normal.</li></ul></section>
  <section class="card"><h3>Nutrition for fat loss</h3><ul>
    <li><b>Calories:</b> 300–500 kcal a day below maintenance. Aim to lose 0.25–0.5 kg a week.</li>
    <li><b>Protein:</b> 1.6–2.2 g per kg of body weight a day, spread over 3–5 meals.</li>
    <li><b>Carbs</b> mostly around training. <b>Fats</b> about 0.7–1 g per kg.</li>
    <li>Vegetables at 2+ meals. Water 2.5–3.5 L. Minimise sugary drinks.</li>
    <li><b>Sleep 7–9 hours.</b></li>
    <li>If your weight is flat for 3 weeks: 150–200 kcal a day less, or 2,000 more steps a day.</li>
    <li>When your waist stops going down, it's time to review the goal and move towards building size.</li></ul>
   <p class="fine">General fitness guidance, not medical advice. Get a check-up before starting a calorie deficit and cardio.</p></section>
  <section class="card"><h3>Track every 2 weeks</h3><p>Waist at the belly button (should go down), hips (down), shoulders at the widest point (up). Log them in History, Body.</p></section>`;
  $$("[data-wk]").forEach(b=>b.onclick=()=>weekSheet(+b.dataset.wk));
}
function weekSheet(w){const i=weekInfo(w),place=S.place;
  sheet(`<p class="kick">Workouts ${(w-1)*4+1}–${w*4}${place==="home"?", offshore version":i.swap?", block 2 exercises":""}</p><h2 class="sh-t">Week ${w}: ${i.phase}</h2><p class="muted">${esc(i.text)} ${esc(i.sets)}, stop ${esc(i.effort)} of failure.</p>
  ${ROT.map(k=>{const W=prog(place)[k];return `<h3 class="sub">${k}: ${esc(W.title.replace(" (no gym)",""))}</h3><table class="tbl"><tbody>${listFor(k,w,place).map(([id,reps,rir0,restTxt,rest,base])=>{const n=setsFor(base,id,w),rir=rir0==="—"?null:(i.rir||rir0);
    return `<tr><td><b>${esc(EX[id].name)}</b><div class="fine">${rir?`Stop ${rir} short`:""}${restTxt?`${rir?", ":""}rest ${restTxt}`:""}</div></td><td class="r">${TIMED.has(id)?esc(reps):`${n} × ${esc(reps)}`}</td></tr>`}).join("")}</tbody></table>`}).join("")}`)}

/* ---------- PROFILE ---------- */
function drawProfile(){const kb=new Blob([JSON.stringify(S)]).size/1024;
  $("#v-profile").innerHTML=`<header class="pg-h"><h1>Profile</h1></header>
  <section class="card"><h3>Backup</h3><p class="muted">Your workouts are saved only on this phone. Export a backup every week and keep it in iCloud Drive or email it to yourself.</p>
   <p>Last backup: <b>${S.lastBackup?esc(fmtDL(iso(new Date(S.lastBackup)))):"never"}</b></p>
   <div class="row2"><button class="btn pri" id="ex">${IC.save}Export</button><button class="btn ghost" id="im">${IC.load}Import</button></div>
   <input type="file" id="imf" accept="application/json,.json" hidden></section>
  <section class="card"><h3>Weight steps</h3><p class="muted">How much the + and − buttons change the weight. Match the smallest jump your gym's dumbbells and stacks allow.</p>
   <div class="seg three">${[1,2,2.5].map(v=>`<button data-st="${v}" aria-pressed="${S.step===v}">${v} kg</button>`).join("")}</div></section>
  <section class="card"><h3>Next workout</h3><p class="muted">The rotation normally moves on by itself. Change it here if you trained without logging.</p>
   <div class="seg">${ROT.map(k=>`<button data-nx="${k}" aria-pressed="${S.next===k}">${k}</button>`).join("")}</div></section>
  <section class="card"><h3>Offline</h3><p id="offst" class="muted">Checking…</p><p class="fine">${S.sessions.length} workouts and ${S.body.length} measurements, ${kb.toFixed(0)} KB on this phone.</p></section>
  <section class="card"><h3>Erase everything</h3><p class="muted">Deletes all workouts, measurements and settings from this phone. Export a backup first.</p><button class="btn ghost danger-t" id="wipe">Erase all data</button></section>
  <p class="fine center">V-Taper Coach 2.0</p>`;
  $("#ex").onclick=exportData;$("#im").onclick=()=>$("#imf").click();$("#imf").onchange=ev=>importData(ev.target.files[0]);
  $$("[data-st]").forEach(b=>b.onclick=()=>{S.step=+b.dataset.st;save();drawProfile()});
  $$("[data-nx]").forEach(b=>b.onclick=()=>{S.next=b.dataset.nx;pick=null;save();drawProfile();toast("Next workout set to "+WG[S.next].title+".")});
  $("#wipe").onclick=()=>confirmSheet("Erase all data?","Every workout, measurement and setting on this phone is deleted. This can't be undone.","Erase all data",()=>{S=fresh();S.seeded=true;save();go("today");toast("All data erased.")},true);
  offlineStatus();
}
async function offlineStatus(){const el=$("#offst");if(!el)return;
  if(!("serviceWorker" in navigator)){el.textContent="This browser can't store the app for offline use.";return}
  try{const r=await navigator.serviceWorker.getRegistration();const has=await caches.has(CACHE_NAME());
    el.innerHTML=r&&r.active&&has?`<b class="ok">Ready to use without internet.</b> The app, exercise photos and animations are stored on this phone.`:"Still saving the app for offline use. Keep it open for a minute with internet on."}catch(e){el.textContent="Offline status unavailable."}}
const CACHE_NAME=()=>window.VT_CACHE||"";
function exportData(){const data=JSON.stringify({app:"vtaper",exported:new Date().toISOString(),state:Object.assign({},S,{cur:null})});
  const name=`vtaper-backup-${today()}.json`,file=new File([data],name,{type:"application/json"});
  const done=()=>{S.lastBackup=Date.now();save();render();toast("Backup exported.")};
  if(navigator.canShare&&navigator.canShare({files:[file]})){navigator.share({files:[file],title:"V-Taper backup"}).then(done).catch(err=>{if(err&&err.name!=="AbortError")dl()})}else dl();
  function dl(){const a=document.createElement("a");a.href=URL.createObjectURL(file);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);done()}}
function importData(f){if(!f)return;const r=new FileReader();r.onload=()=>{let o;try{o=JSON.parse(r.result)}catch(e){toast("That file isn't a V-Taper backup.");return}
  const st=o&&o.app==="vtaper"?o.state:null;if(!st||!Array.isArray(st.sessions)||typeof st.logs!=="object"){toast("That file isn't a V-Taper backup.");return}
  confirmSheet("Replace data with this backup?",`The backup has ${st.sessions.length} workouts and ${(st.body||[]).length} measurements. Everything on this phone now is replaced.`,"Replace with backup",()=>{S=Object.assign(fresh(),st,{seeded:true,cur:null});save();go("today");toast("Backup imported.")},true)};r.readAsText(f)}

/* ---------- boot ---------- */
go("today");
if(S.cur)toast("You have a workout in progress. Tap Resume.");
if("serviceWorker" in navigator&&location.protocol!=="file:"){navigator.serviceWorker.register("sw.js").then(()=>navigator.serviceWorker.ready).then(()=>{if(tab==="profile")offlineStatus()}).catch(()=>{})}
window.__vt={get S(){return S},go,startWorkout,finish:()=>finish()};
})();
