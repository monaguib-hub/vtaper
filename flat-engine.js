/* Form-check exercise animator: faded body + skeleton + live joint angles.
   Original 2D SVG figure. viewBox 0 0 400 260, floor at y=230.
   Views: "side" (faces right), "front", "top" (lying face down, seen from above). */
(function(){
const SEG={torso:62,neck:9,head:13,ua:35,fa:31,th:50,sh:48};
const C={skin:"#e2ab85",skinFar:"#c98f6a",shirt:"#2f6fd6",shirtFar:"#2558b0",shorts:"#2b3038",shortsFar:"#1d2127",hair:"#2b211b",shoe:"#f2f4f6",shoeFar:"#d9dde2",sole:"#7c8590",hi:"#ff6a3d",bone:"#1f6feb"};
const rad=d=>d*Math.PI/180,dir=d=>[Math.cos(rad(d)),Math.sin(rad(d))];
const add=(a,b,s=1)=>[a[0]+b[0]*s,a[1]+b[1]*s],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]];
const len=v=>Math.hypot(v[0],v[1]),nrm=v=>{const l=len(v)||1;return[v[0]/l,v[1]/l]},perp=v=>[-v[1],v[0]];
const lerpP=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const f=n=>n.toFixed(1);
function ik(r,t,a,b,s){const d0=sub(t,r);let d=len(d0);d=Math.min(Math.max(d,Math.abs(a-b)+.1),a+b-.1);
  const base=Math.atan2(d0[1],d0[0]),c=(a*a+d*d-b*b)/(2*a*d),ang=base+s*Math.acos(Math.max(-1,Math.min(1,c)));
  return[[r[0]+a*Math.cos(ang),r[1]+a*Math.sin(ang)],[r[0]+d*Math.cos(base),r[1]+d*Math.sin(base)]]}
function capsule(a,b,ra,rb,fill,extra=""){const u=nrm(sub(b,a)),n=perp(u);
  const p1=add(a,n,ra),p2=add(b,n,rb),p3=add(b,n,-rb),p4=add(a,n,-ra);
  return`<path d="M${f(p1[0])} ${f(p1[1])}L${f(p2[0])} ${f(p2[1])}A${f(rb)} ${f(rb)} 0 0 0 ${f(p3[0])} ${f(p3[1])}L${f(p4[0])} ${f(p4[1])}A${f(ra)} ${f(ra)} 0 0 0 ${f(p1[0])} ${f(p1[1])}Z" fill="${fill}" ${extra}/>`}
const circ=(c,r,fill,extra="")=>`<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(r)}" fill="${fill}" ${extra}/>`;
function smooth(pts){let d=`M${f(pts[0][0])} ${f(pts[0][1])}`;const n=pts.length;
  for(let i=0;i<n;i++){const p0=pts[(i-1+n)%n],p1=pts[i],p2=pts[(i+1)%n],p3=pts[(i+2)%n];
    const c1=[p1[0]+(p2[0]-p0[0])/6,p1[1]+(p2[1]-p0[1])/6],c2=[p2[0]-(p3[0]-p1[0])/6,p2[1]-(p3[1]-p1[1])/6];
    d+=`C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(p2[0])} ${f(p2[1])}`}return d+"Z"}
const PROF=[[-.12,7,-10],[-.02,11,-14],[.12,12,-13],[.35,10.5,-10.5],[.6,12.5,-11.5],[.8,14,-12],[.94,10,-9],[1.0,6.5,-6]];
function profAt(t){for(let i=1;i<PROF.length;i++)if(t<=PROF[i][0]){const a=PROF[i-1],b=PROF[i],k=(t-a[0])/(b[0]-a[0]);return[a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k]}return PROF[PROF.length-1].slice(1)}
function torsoPath(J,t0,t1){const fr=[],bk=[],N=9;
  for(let i=0;i<=N;i++){const t=t0+(t1-t0)*i/N,pa=profAt(t),cvo=(J.cv||0)*Math.sin(Math.PI*Math.max(0,Math.min(1,t))),c=add(add(J.H,J.u,t*SEG.torso),J.n,cvo);
    fr.push(add(c,J.n,pa[0]));bk.push(add(c,J.n,pa[1]))}
  return smooth(fr.concat(bk.reverse()))}

/* ---------- side view ---------- */
function solveSide(p){
  const H=[p.x,p.y],u=dir(p.t),n=perp(u),Nk=add(H,u,SEG.torso);
  const J={H,u,n,N:Nk,S:add(add(Nk,u,-7),n,-1),cv:p.cv||0};
  J.hu=dir(p.t+(p.hd||0));J.hn=perp(J.hu);J.head=add(add(Nk,J.hu,SEG.neck+SEG.head),J.hn,1.5);
  for(const s of["1","2"]){
    const own=p["h"+s]||(p["h"+s+"r"]?add(J.S,p["h"+s+"r"]):null);
    const copy=(s==="2"&&!p.a2)?(p.h1||(p.h1r?add(J.S,p.h1r):null)):null;
    const ht=own||copy;
    if(ht){const[E,Hd]=ik(J.S,ht,SEG.ua,SEG.fa,(s==="2"&&p.eb2!=null)?p.eb2:(p.eb??1));J["E"+s]=E;J["Hd"+s]=Hd}
    else{const a=p["a"+s]||p.a1;J["E"+s]=add(J.S,dir(a[0]),SEG.ua);J["Hd"+s]=add(J["E"+s],dir(a[1]),SEG.fa)}
    const hip=add(H,n,s==="1"?1:-1);
    const ft=p["f"+s]||(s==="2"&&!p.f2&&!p.l2?p.f1:null);
    if(ft){const[K,A]=ik(hip,ft,SEG.th,SEG.sh,p.kb??-1);J["K"+s]=K;J["A"+s]=A}
    else{const l=p["l"+s]||p.l1;J["K"+s]=add(hip,dir(l[0]),SEG.th);J["A"+s]=add(J["K"+s],dir(l[1]),SEG.sh)}
    J["Hp"+s]=hip;
    const shin=nrm(sub(J["A"+s],J["K"+s]));
    let fd=p["fd"+s]!=null?dir(p["fd"+s]):(p.fd!=null?dir(p.fd):(J["A"+s][1]>216?[1,0]:perp(shin)));
    if(fd[0]<0&&J["A"+s][1]>216)fd=[1,0];J["F"+s]=fd;
  }
  return J}
function shoe(A,fd,col){const n=perp(fd),heel=add(A,fd,-6),toe=add(add(A,fd,17),n,3);
  return capsule(add(heel,n,3),add(toe,n,1),5.5,4.5,col)+capsule(add(heel,n,7.5),add(toe,n,5.5),2.2,2,C.sole)}
function leg(J,s,far){const sk=far?C.skinFar:C.skin,sh=far?C.shortsFar:C.shorts,Hp=J["Hp"+s],K=J["K"+s],A=J["A"+s];
  return capsule(K,A,8,5.2,sk)+capsule(Hp,K,12,8.4,sk)+capsule(Hp,lerpP(Hp,K,.48),13.5,11.2,sh)+shoe(A,J["F"+s],far?C.shoeFar:C.shoe)}
function arm(J,s,far){const sk=far?C.skinFar:C.skin,sh=far?C.shirtFar:C.shirt,E=J["E"+s],Hd=J["Hd"+s],W=add(Hd,nrm(sub(Hd,E)),-3);
  return capsule(J.S,E,7.2,5.8,sk)+capsule(E,W,5.6,4.2,sk)+circ(Hd,5.2,sk)+capsule(J.S,lerpP(J.S,E,.42),9.2,8,sh)}
function head(J){const h=J.head,u=J.hu,n=J.hn;
  const hair=`<path d="${smooth([add(add(h,u,13.5),n,-2),add(add(h,u,9),n,-11.5),add(add(h,u,-1),n,-13.6),add(add(h,u,4),n,-6),add(add(h,u,11),n,6)])}" fill="${C.hair}"/>`;
  return capsule(J.N,add(J.N,u,SEG.neck+3),5.6,5.2,C.skin)+circ(h,SEG.head,C.skin)+hair+circ(add(add(h,u,-1),n,-2.5),3,C.skinFar)+circ(add(add(h,u,1),n,12.4),2.4,C.skin)}
function hiSide(J,parts){let s="";const op='fill-opacity=".7"';
  for(const p of parts){
    if(p==="glutes"){const c=add(add(J.H,J.n,-8),J.u,-2);s+=`<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="10.5" ry="9" fill="${C.hi}" ${op} transform="rotate(${f(Math.atan2(J.u[1],J.u[0])*180/Math.PI)} ${f(c[0])} ${f(c[1])})"/>`}
    if(p==="lats"){const pts=[.3,.45,.6,.74].map(t=>add(add(J.H,J.u,t*SEG.torso),J.n,profAt(t)[1]+1)).concat([.72,.5,.32].map(t=>add(add(J.H,J.u,t*SEG.torso),J.n,-2)));s+=`<path d="${smooth(pts)}" fill="${C.hi}" ${op}/>`}
    if(p==="upback"){const pts=[.72,.84,.95].map(t=>add(add(J.H,J.u,t*SEG.torso),J.n,profAt(t)[1]+.5)).concat([.93,.75].map(t=>add(add(J.H,J.u,t*SEG.torso),J.n,-4)));s+=`<path d="${smooth(pts)}" fill="${C.hi}" ${op}/>`}
    if(p==="core"){const pts=[.1,.3,.5].map(t=>add(add(J.H,J.u,t*SEG.torso),J.n,profAt(t)[0]-1)).concat([.48,.12].map(t=>add(add(J.H,J.u,t*SEG.torso),J.n,2)));s+=`<path d="${smooth(pts)}" fill="${C.hi}" ${op}/>`}
    if(p==="delts")s+=circ(add(J.S,J.n,-1),8.6,C.hi,op);
    if(p==="chest")s+=`<path d="${smooth([.7,.82,.9].map(t=>add(add(J.H,J.u,t*SEG.torso),J.n,profAt(t)[0]-.5)).concat([.88,.72].map(t=>add(add(J.H,J.u,t*SEG.torso),J.n,4))))}" fill="${C.hi}" ${op}/>`;
    if(p==="triceps")s+=capsule(lerpP(J.S,J.E1,.2),lerpP(J.S,J.E1,.9),6,5,C.hi,op);
    if(p==="biceps")s+=capsule(lerpP(J.S,J.E1,.2),lerpP(J.S,J.E1,.9),6,5,C.hi,op);
    if(p==="hams")s+=capsule(lerpP(J.Hp1,J.K1,.2),lerpP(J.Hp1,J.K1,.85),7,5,C.hi,op);
    if(p==="quads")s+=capsule(lerpP(J.Hp1,J.K1,.15),lerpP(J.Hp1,J.K1,.85),8,6,C.hi,op);
    if(p==="calves")s+=capsule(lerpP(J.K1,J.A1,.12),lerpP(J.K1,J.A1,.6),6.5,4.5,C.hi,op);
  }return s}
function drawSide(p,ex){const J=solveSide(p);
  return{J,body:arm(J,"2",true)+leg(J,"2",true)+`<path d="${torsoPath(J,-.12,.24)}" fill="${C.shorts}"/><path d="${torsoPath(J,.16,1.0)}" fill="${C.shirt}"/>`+head(J)+leg(J,"1",false)+arm(J,"1",false),hi:hiSide(J,ex.hi||[])}}

/* ---------- front view ---------- */
function solveFront(p){const H=[p.x,p.y],Nk=[p.x,p.y-SEG.torso],J={H,N:Nk,head:[p.x,p.y-SEG.torso-SEG.neck-SEG.head],front:true};
  for(const[s,m]of[["1",1],["2",-1]]){const S=[p.x+21*m,Nk[1]+7];J["S"+s]=S;
    const a=p["a"+s]||p.a1,E=add(S,[Math.cos(rad(a[0]))*m,Math.sin(rad(a[0]))],SEG.ua);J["E"+s]=E;J["Hd"+s]=add(E,[Math.cos(rad(a[1]))*m,Math.sin(rad(a[1]))],SEG.fa);
    const Hp=[p.x+10*m,p.y+2],l=p["l"+s]||p.l1||[90,90],K=add(Hp,[Math.cos(rad(l[0]))*m,Math.sin(rad(l[0]))],SEG.th);
    J["Hp"+s]=Hp;J["K"+s]=K;J["A"+s]=add(K,[Math.cos(rad(l[1]))*m,Math.sin(rad(l[1]))],SEG.sh)}
  return J}
function drawFront(p,ex){const J=solveFront(p),x=p.x,y=p.y,T=SEG.torso;let s="";
  for(const k of["1","2"]){const Hp=J["Hp"+k],K=J["K"+k],A=J["A"+k];s+=capsule(K,A,8,5.4,C.skin)+capsule(Hp,K,12.5,8.6,C.skin)+capsule(Hp,lerpP(Hp,K,.45),13.5,11.5,C.shorts)+`<ellipse cx="${f(A[0])}" cy="${f(A[1]+6)}" rx="8" ry="5.5" fill="${C.shoe}"/>`}
  s+=`<path d="${smooth([[x-17,y+6],[x-18,y-12],[x-15,y-30],[x-21,y-52],[x-23,y-T+6],[x-8,y-T+1],[x+8,y-T+1],[x+23,y-T+6],[x+21,y-52],[x+15,y-30],[x+18,y-12],[x+17,y+6]])}" fill="${C.shirt}"/>`;
  s+=`<path d="${smooth([[x-16,y-13],[x+16,y-13],[x+18,y+6],[x,y+9],[x-18,y+6]])}" fill="${C.shorts}"/>`;
  s+=capsule([x,y-T+2],[x,y-T-SEG.neck],6,5.4,C.skin);
  const hd=J.head;s+=circ(hd,SEG.head,C.skin)+`<path d="M${x-13} ${f(hd[1]-1)}C${x-14} ${f(hd[1]-17)} ${x+14} ${f(hd[1]-17)} ${x+13} ${f(hd[1]-1)}C${x+9} ${f(hd[1]-9)} ${x-9} ${f(hd[1]-9)} ${x-13} ${f(hd[1]-1)}Z" fill="${C.hair}"/>`+circ([x-13.2,hd[1]+1],2.6,C.skin)+circ([x+13.2,hd[1]+1],2.6,C.skin);
  for(const k of["1","2"]){const S=J["S"+k],E=J["E"+k],Hd=J["Hd"+k];s+=capsule(S,E,7.4,6,C.skin)+capsule(E,add(Hd,nrm(sub(Hd,E)),-3),5.8,4.4,C.skin)+circ(Hd,5.2,C.skin)+capsule(S,lerpP(S,E,.4),9.6,8.4,C.shirt)}
  let hi="";for(const h of ex.hi||[]){
    if(h==="delts")for(const k of(ex.hiSide||["1","2"]))hi+=circ(J["S"+k],8.8,C.hi,'fill-opacity=".7"');
    if(h==="traps")hi+=`<path d="${smooth([[x-19,y-T+7],[x-8,y-T+1],[x+8,y-T+1],[x+19,y-T+7],[x+8,y-T+12],[x-8,y-T+12]])}" fill="${C.hi}" fill-opacity=".6"/>`;
    if(h==="upback")hi+=`<path d="${smooth([[x-19,y-T+8],[x+19,y-T+8],[x+14,y-T+26],[x-14,y-T+26]])}" fill="${C.hi}" fill-opacity=".6"/>`;
    if(h==="lats")hi+=`<path d="${smooth([[x-21,y-50],[x-15,y-30],[x-12,y-24],[x-14,y-44]])}" fill="${C.hi}" fill-opacity=".6"/><path d="${smooth([[x+21,y-50],[x+15,y-30],[x+12,y-24],[x+14,y-44]])}" fill="${C.hi}" fill-opacity=".6"/>`;
    if(h==="obliques")hi+=`<path d="${smooth([[x-18,y-40],[x-17,y-14],[x-11,y-14],[x-12,y-38]])}" fill="${C.hi}" fill-opacity=".6"/>`;
  }
  return{J,body:s,hi}}

/* ---------- skeleton + angles ---------- */
function bones(J,col){let s="";const B=(a,b,o=1)=>`<g opacity="${o}">`+capsule(a,b,2.3,2.3,col)+circ(a,3.6,col)+circ(b,3.6,col)+"</g>";
  const ring=(c,rx,ry,rot)=>`<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(rx)}" ry="${f(ry)}" transform="rotate(${f(rot)} ${f(c[0])} ${f(c[1])})" fill="none" stroke="${col}" stroke-width="2.2"/>`;
  s+=B(J.H,J.N)+`<circle cx="${f(J.head[0])}" cy="${f(J.head[1])}" r="11" fill="none" stroke="${col}" stroke-width="2.4"/>`;
  if(!J.front){const ang=Math.atan2(J.u[1],J.u[0])*180/Math.PI;
    s+=ring(add(add(J.H,J.u,.74*SEG.torso),J.n,1),13.5,11,ang)+ring(J.H,9,8,ang);
    s+=B(J.Hp2,J.K2,.4)+B(J.K2,J.A2,.4)+B(J.S,J.E2,.4)+B(J.E2,J.Hd2,.4);
    s+=B(J.Hp1,J.K1)+B(J.K1,J.A1)+B(J.A1,add(J.A1,J.F1,16))+B(J.S,J.E1)+B(J.E1,J.Hd1)}
  else{s+=ring(add(J.H,[0,-.7*SEG.torso],1),17,14,90)+ring(J.H,14,8,0);
    for(const k of["1","2"])s+=B(J.N,J["S"+k])+B(J["S"+k],J["E"+k])+B(J["E"+k],J["Hd"+k])+B(J.H,J["Hp"+k])+B(J["Hp"+k],J["K"+k])+B(J["K"+k],J["A"+k])}
  return s}
const ANG={
  knee:{c:"#1f6feb",lab:"Knee",pts:J=>[J.K1,J.Hp1,J.A1]},
  hip:{c:"#0f766e",lab:"Hip",pts:J=>[J.H,J.N,J.K1]},
  elbow:{c:"#9333ea",lab:"Elbow",pts:J=>[J.E1,J.S,J.Hd1]},
  shoulder:{c:"#c2410c",lab:"Arm",pts:J=>[J.S,J.H,J.E1]},
  ankle:{c:"#0e7490",lab:"Ankle",pts:J=>[J.A1,J.K1,add(J.A1,J.F1,16)]},
  armF:{c:"#c2410c",lab:"Arm",pts:J=>[J.S1,[J.S1[0],J.S1[1]+30],J.E1]},
  elbowF:{c:"#9333ea",lab:"Elbow",pts:J=>[J.E1,J.S1,J.Hd1]}
};
function angleTags(J,list,off){let s="";
  for(const k of list||[]){const a=ANG[k];if(!a)continue;const[at,p1,p2]=a.pts(J),v1=sub(p1,at),v2=sub(p2,at);
    const d=Math.round(Math.acos(Math.max(-1,Math.min(1,(v1[0]*v2[0]+v1[1]*v2[1])/(len(v1)*len(v2)))))*180/Math.PI);
    const o=(off&&off[k])||[10,-22],x=at[0]+o[0],y=at[1]+o[1],t=`${a.lab} ${d}°`,w=t.length*6.1+12;
    s+=`<line x1="${f(at[0])}" y1="${f(at[1])}" x2="${f(x+w/2)}" y2="${f(y+8)}" stroke="${a.c}" stroke-width="1.2" stroke-dasharray="2 2"/><rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="16" rx="8" fill="${a.c}"/><text x="${f(x+w/2)}" y="${f(y+11.5)}" text-anchor="middle" font-size="10" font-weight="700" fill="#fff" font-family="Inter,system-ui,sans-serif">${t}</text>`}
  return s}

/* ---------- timeline ---------- */
const ease=t=>.5-Math.cos(Math.PI*t)/2;
function lerp(a,b,t){if(typeof a==="number")return a+(b-a)*t;if(Array.isArray(a))return a.map((v,i)=>lerp(v,b[i],t));return t<.5?a:b}
function duration(ex){return ex.cycle?ex.cycle*(ex.reps||2):ex.tm.reduce((a,b)=>a+b,0)}
function poseAt(ex,time){
  if(ex.cycle)return{p:ex.P((time/ex.cycle)%1),lab:typeof ex.lab==="function"?ex.lab(time):ex.lab[0],ph:0};
  const[a,h,b,h2]=ex.tm,T=a+h+b+h2,t=((time%T)+T)%T,B=Object.assign({},ex.A,ex.B);
  const L=(x,y,k)=>{const o={};for(const key in x)o[key]=(key in y)?lerp(x[key],y[key],k):x[key];return o};
  if(t<a)return{p:L(ex.A,B,ease(t/a)),lab:ex.lab[0],ph:0};if(t<a+h)return{p:B,lab:ex.lab[1]||ex.lab[0],ph:1};
  if(t<a+h+b)return{p:L(B,ex.A,ease((t-a-h)/b)),lab:ex.lab[2],ph:2};return{p:ex.A,lab:ex.lab[3]||ex.lab[2],ph:3}}
const pill=(x,y,txt,bg,fg,anchorRight)=>{const w=txt.length*6.6+22,xx=anchorRight?x-w:x;
  return`<rect x="${f(xx)}" y="${y}" width="${f(w)}" height="22" rx="11" fill="${bg}"/><text x="${f(xx+w/2)}" y="${y+15}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${fg}" font-family="Inter,system-ui,sans-serif">${txt}</text>`};
/* mode: "form" (skeleton + angles, default) or "body" (character only) */
function render(ex,time,mode){const{p,lab,ph}=poseAt(ex,time),view=ex.view||"side";
  const r=view==="side"?drawSide(p,ex):drawFront(p,ex),J=r.J;
  const form=mode!=="body";
  let fig=form?`<g opacity=".38">${r.body}</g>${r.hi}${bones(J,C.bone)}`:r.body+r.hi;
  if(form&&view!=="top"&&!p.rot)fig+=angleTags(J,ex.angles,ex.tagOff);
  const pf=(l)=>ex.props?ex.props(J,l,ph):"";
  if(view==="top")fig=`<g transform="rotate(-90 ${p.x} ${p.y})">${fig}${pf("front")}</g>`;
  else if(p.rot)fig=`<g transform="rotate(${f(p.rot)} ${p.x} 229)">${fig}</g>`;
  const bg=view==="top"?`<rect width="400" height="260" fill="#e9edf0"/>`:`<rect width="400" height="260" fill="#f3f5f8"/><rect y="230" width="400" height="30" fill="#e3e8ed"/><line x1="0" y1="230" x2="400" y2="230" stroke="#cbd3db" stroke-width="1.5"/>`;
  const cue=ex.cues&&ex.cues[ph]?pill(388,12,ex.cues[ph],"#ffffff","#1f2a37",true).replace('fill="#ffffff"','fill="#ffffff" fill-opacity=".95"'):"";
  return bg+(ex.floor||"")+pf("back")+fig+(view==="top"?"":pf("front"))+pill(12,12,lab.toUpperCase(),"#1f2a37","#fff")+cue}
window.FLAT={render,duration,capsule,circ,add,smooth};
})();
