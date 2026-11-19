/* Exercise animations for the form-check animator (flat-engine.js).
   A = start pose, B = changes at the end pose, tm = [A->B, hold, B->A, hold] seconds.
   Side view: x,y = hip, t = torso direction (deg, -90 = upright), f = ankle target, h = hand target,
   a/l = absolute [upper, lower] limb angles, kb/eb = knee/elbow bend side, cv = spine curve, hd = head tilt.
   Front/top view: a/l angles mirror for the left side, rot = whole-body lean. */
(function(){
const{capsule,circ}=FLAT;
const MAT=(x1,x2)=>`<rect x="${x1}" y="225" width="${x2-x1}" height="5" rx="2" fill="#7fb59a"/>`;
const DOOR='<rect x="325" y="20" width="75" height="210" fill="#e9e4dc"/><rect x="311" y="20" width="16" height="210" fill="#b98c5f"/><rect x="311" y="20" width="4" height="210" fill="#a77b50"/>';
const COUNTER='<rect x="300" y="126" width="100" height="104" fill="#ddd7cf"/><rect x="296" y="119" width="104" height="8" rx="2" fill="#8a7d6d"/>';
const CHAIR='<rect x="140" y="108" width="6" height="72" rx="2" fill="#6b5b4b"/><rect x="140" y="174" width="64" height="7" rx="3" fill="#6b5b4b"/><rect x="144" y="181" width="5" height="49" fill="#5a4a3b"/><rect x="196" y="181" width="5" height="49" fill="#5a4a3b"/>';
const BENCH='<rect x="252" y="176" width="86" height="8" rx="3" fill="#2f3540"/><rect x="258" y="184" width="5" height="46" fill="#6f7780"/><rect x="327" y="184" width="5" height="46" fill="#6f7780"/>';
const TOPMAT='<rect x="58" y="34" width="276" height="192" rx="10" fill="#9ccbb2"/>';
const ARROW=(x,y,dx,col="#ff6a3d")=>`<path d="M${x} ${y}h${dx}" stroke="${col}" stroke-width="3" stroke-linecap="round"/><path d="M${x+dx} ${y}l${-Math.sign(dx)*6} -5M${x+dx} ${y}l${-Math.sign(dx)*6} 5" stroke="${col}" stroke-width="3" stroke-linecap="round"/>`;
const RINGS=(J,ph)=>ph===1?["1","2"].map(k=>circ(J["Hd"+k],9,"none",'stroke="#ff6a3d" stroke-width="2.4"')+circ(J["Hd"+k],15,"none",'stroke="#ff6a3d" stroke-width="1.6" stroke-opacity=".55"')).join(""):"";
const CIRC_ARROW=(c,r)=>`<circle cx="${c[0]}" cy="${c[1]}" r="${r}" fill="none" stroke="#ff6a3d" stroke-width="2.4" stroke-dasharray="5 4"/><path d="M${c[0]+r-4} ${c[1]-5}l4 6l5-5" fill="none" stroke="#ff6a3d" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`;

window.EXS={
/* ---------------- home: back ---------------- */
doorRow:{tm:[1.1,1.2,2,.6],lab:["Pull","Squeeze","Lower 2 s","Arms straight"],hi:["lats","upback"],angles:["elbow","hip"],tagOff:{hip:[-74,-6]},
  cues:["Pull chest to frame","Shoulder blades together","Body stays straight","Plank-straight body"],
  props:(J,l)=>l==="back"?DOOR:"",
  A:{x:266.5,y:129.9,t:-110,f1:[300,222],kb:-1,h1:[309,98],eb:1},B:{x:289.8,y:124.5,t:-96}},
singleDoorRow:{tm:[1.1,1.2,2,.6],lab:["Row elbow to hip","Squeeze","Lower 2 s","Arm straight"],hi:["lats"],angles:["elbow","hip"],tagOff:{hip:[-74,-6]},
  cues:["Elbow back toward your hip","Body square, no twist","Control it","Lean back, body straight"],
  props:(J,l)=>l==="back"?DOOR:"",
  A:{x:269,y:129,t:-108,f1:[300,222],kb:-1,h1:[309,100],eb:1,a2:[100,96]},B:{x:290,y:124.5,t:-96}},
proneLat:{view:"top",tm:[1.3,2,1.8,.6],lab:["Pull elbows down","Squeeze 2 s","Reach back slowly","Arms long"],hi:["lats","upback"],
  cues:["Elbows to your ribs","Chest and forehead stay down","Slow","Arms just off the floor"],floor:TOPMAT,
  A:{x:200,y:130,a1:[-92,-92],l1:[90,90]},B:{a1:[62,-48]}},
proneY:{view:"top",tm:[.9,2,1.2,.8],lab:["Lift arms","Hold 2 s","Lower slowly","Relax"],hi:["traps","upback"],
  cues:["Thumbs up, arms in a Y","Lift a few cm only","Chest stays down","Forehead on the floor"],floor:TOPMAT,
  props:(J,l,ph)=>l==="front"?RINGS(J,ph):"",
  A:{x:200,y:130,a1:[-58,-58],l1:[90,90]},B:{a1:[-62,-62]}},
proneT:{view:"top",tm:[.9,2,1.2,.8],lab:["Lift arms","Hold 2 s","Lower slowly","Relax"],hi:["upback","delts"],
  cues:["Arms out like a T","Squeeze shoulder blades","Chest stays down","Thumbs up"],floor:TOPMAT,
  props:(J,l,ph)=>l==="front"?RINGS(J,ph):"",
  A:{x:200,y:130,a1:[2,2],l1:[90,90]},B:{a1:[-1,-1]}},
/* ---------------- home: side delts ---------------- */
wallLatPress:{view:"front",tm:[.8,4,.8,1.2],lab:["Press out","Hold 20–30 s","Relax","Switch arms"],hi:["delts"],hiSide:["1"],angles:["armF"],tagOff:{armF:[8,-24]},
  cues:["Wrist presses into the wall","Breathe, shoulder down","Ease off slowly","Other arm next"],
  props:(J,l,ph)=>l==="back"?'<rect x="284" y="0" width="116" height="230" fill="#e9e4dc"/><rect x="284" y="0" width="5" height="230" fill="#d6cfc4"/>':(ph<=1?ARROW(258,J.Hd1[1]+18,22):""),
  A:{x:236,y:126,a1:[70,70],a2:[86,86],l1:[90,90]},B:{a1:[65,65]}},
armsOutHold:{view:"front",tm:[1.2,3,1.4,.6],lab:["Raise to shoulder height","Hold 20–40 s","Lower slowly","Reset"],hi:["delts"],angles:["armF"],tagOff:{armF:[12,-40]},
  cues:["Palms down, arms straight","Shoulders down, breathe","Control it","Last set: add small pulses"],
  A:{x:200,y:126,a1:[82,82],l1:[90,90]},B:{a1:[1,1]}},
doorLatPress:{view:"front",tm:[.8,4,.8,1.2],lab:["Press out","Hold 20–30 s","Relax","Reset"],hi:["delts"],angles:["armF"],tagOff:{armF:[10,-30]},
  cues:["Both wrists press into the frame","Breathe, shoulders down","Step out, shake loose","Stand tall"],
  props:(J,l,ph)=>l==="back"?'<rect x="0" y="12" width="150" height="218" fill="#e9e4dc"/><rect x="250" y="12" width="150" height="218" fill="#e9e4dc"/><rect x="143" y="12" width="14" height="218" fill="#b98c5f"/><rect x="243" y="12" width="14" height="218" fill="#b98c5f"/>':(ph<=1?ARROW(232,J.Hd1[1]+16,18)+ARROW(168,J.Hd1[1]+16,-18):""),
  A:{x:200,y:126,a1:[75,75],l1:[90,90]},B:{a1:[71,71]}},
/* ---------------- home: shoulders and pushing ---------------- */
wallSlide:{view:"front",tm:[1.6,2,1.8,.6],lab:["Slide up","Lift off 2 s","Slide down","Reset"],hi:["delts","traps"],angles:["elbowF"],tagOff:{elbowF:[12,6]},
  cues:["Back and head on the wall","Hands lift a few cm","Slow and smooth","Ribs down"],
  props:(J,l)=>l==="back"?'<rect x="110" y="0" width="180" height="230" fill="#e9e4dc"/>':"",
  A:{x:200,y:126,a1:[0,-90],l1:[90,90]},B:{a1:[-60,-72]}},
counterPush:{tm:[2,.4,1.2,.5],lab:["Lower slowly","Fist above the edge","Push up","Body straight"],hi:["chest","triceps"],angles:["elbow","hip"],tagOff:{elbow:[12,10],hip:[-84,-4]},
  cues:["Elbows about 45°","Stop a fist from the counter","Squeeze glutes","Head in line with body"],
  props:(J,l)=>l==="back"?COUNTER:"",
  A:{x:206.9,y:142.2,t:-54.5,f1:[150,222],kb:1,fd:62,h1:[301,119],eb:1},B:{x:222.8,y:156.4,t:-42}},
closePush:{tm:[2,.4,1.2,.5],lab:["Lower slowly","Fist above the edge","Push up","Body straight"],hi:["triceps","chest"],angles:["elbow","hip"],tagOff:{elbow:[12,10],hip:[-84,-4]},
  cues:["Elbows close to your sides","Stop a fist from the counter","Squeeze glutes","Hands shoulder-width"],
  props:(J,l)=>l==="back"?COUNTER:"",
  A:{x:206.9,y:142.2,t:-54.5,f1:[150,222],kb:1,fd:62,h1:[301,119],eb:1},B:{x:222.8,y:156.4,t:-42}},
selfCurl:{tm:[3,.5,3,.5],lab:["Curl up 3 s","Squeeze","Resist down 3 s","Elbow at 90°"],hi:["biceps"],angles:["elbow"],tagOff:{elbow:[14,-6]},
  cues:["Top hand pushes down hard","Elbow stays by your side","Fight the top hand","Then switch arms"],
  A:{x:230,y:124,t:-90,f1:[236,222],f2:[222,222],a1:[92,2],h2r:[25,30],eb2:1},B:{a1:[92,-78],h2r:[3,0]}},
/* ---------------- home: legs and core ---------------- */
chairSquat:{tm:[2,.6,1.2,.6],lab:["Sit back slowly","Touch, don't drop","Stand up","Stand tall"],hi:["quads","glutes"],angles:["knee","hip"],tagOff:{knee:[12,-26],hip:[-66,-10]},
  cues:["Hips back, chest up","Light touch on the seat","Push through whole foot","Knees over toes"],
  props:(J,l)=>l==="back"?CHAIR:"",
  A:{x:214,y:124,t:-90,f1:[226,222],kb:-1,a1:[0,0]},B:{x:202,y:166,t:-62,a1:[8,8]}},
bridge:{tm:[1.2,2,2,.6],lab:["Lift hips","Squeeze 2 s","Lower slowly","Reset"],hi:["glutes"],angles:["hip","knee"],tagOff:{hip:[-34,-44],knee:[10,-30]},floor:MAT(110,330),
  cues:["Push through heels","Ribs down, don't arch","Control it","Feet flat"],
  A:{x:230,y:216,t:180,hd:0,f1:[284,222],kb:-1,h1:[238,226],eb:1},B:{x:221,y:191,t:153.2,hd:26.8}},
heelBridge:{tm:[1.2,1,2,.6],lab:["Dig heels, lift","Hold 1 s","Lower slowly","Reset"],hi:["hams","glutes"],angles:["hip","knee"],tagOff:{hip:[-34,-44],knee:[10,-30]},floor:MAT(110,340),
  cues:["Heels far from your hips","Feel the back of the thigh","Control it","Knees only slightly bent"],
  A:{x:230,y:216,t:180,hd:0,f1:[308,222],kb:-1,h1:[238,226],eb:1},B:{x:243,y:189,t:151.1,hd:28.9}},
calfRaise:{tm:[.9,1,1.6,.4],lab:["Rise up","Pause 1 s","Lower slowly","Heels down"],hi:["calves"],angles:["ankle"],tagOff:{ankle:[-78,-30]},
  cues:["High on the balls of your feet","Knees straight, not locked","Slow","Hand on the wall"],
  props:(J,l)=>l==="back"?'<rect x="300" y="8" width="100" height="222" fill="#e9e4dc"/>':"",
  A:{x:240,y:124,t:-90,f1:[246,222],f2:[238,222],kb:-1,fd:0,h1:[298,96],eb:1},B:{y:116,f1:[246,214],f2:[238,214],fd:38}},
deadBug:{tm:[1.6,.6,1.6,.6],lab:["Reach out slowly","Back flat","Return","Switch sides"],hi:["core"],angles:[],floor:MAT(100,320),
  cues:["Lower back pressed down","Only as far as your back stays flat","Slow","Arms up, knees over hips"],
  A:{x:232,y:217,t:180,a1:[-90,-90],a2:[-90,-90],l1:[-90,0],l2:[-90,0]},B:{a1:[192,192],l2:[-6,-4]}},
wallSidePlank:{view:"front",tm:[1.4,4,1.4,.6],lab:["Lean in","Hold 20–30 s","Come back up","Switch sides"],hi:["obliques"],
  cues:["Body in one straight line","Hips don't sag to the wall","Step back in","Feet together"],
  props:(J,l)=>l==="back"?'<rect x="0" y="0" width="122" height="230" fill="#e9e4dc"/><rect x="117" y="0" width="5" height="230" fill="#d6cfc4"/>':"",
  A:{x:244,y:126,a1:[60,150],a2:[2,-90],l1:[92,90],rot:-6},B:{rot:-22}},
walk:{cycle:1.1,reps:3,lab:["Brisk walk"],hi:[],angles:[],
  cues:["Talk, but not sing"],
  P:ph=>{const s=Math.sin(2*Math.PI*ph),c=Math.cos(2*Math.PI*ph);
    return{x:200,y:125+1.5*Math.abs(c),t:-91,l1:[90-24*s,90-24*s+6+22*Math.max(0,-c)],l2:[90+24*s,90+24*s+6+22*Math.max(0,c)],a1:[90+20*s,72+20*s],a2:[90-20*s,72-20*s]}}},
/* ---------------- warm-up ---------------- */
armCircles:{view:"front",cycle:1.0,reps:2,lab:["Small circles"],hi:["delts"],angles:[],
  cues:["10 forward, then 10 back"],
  props:(J,l)=>l==="front"?CIRC_ARROW([287,71],11)+CIRC_ARROW([113,71],11):"",
  P:ph=>{const a=11*Math.sin(2*Math.PI*ph);return{x:200,y:126,a1:[a,a],l1:[90,90]}}},
facePull:{tm:[1,1,1.8,.5],lab:["Pull to face","Squeeze","Return slowly","Arms long"],hi:["delts","upback"],angles:["elbow"],tagOff:{elbow:[-70,-10]},
  cues:["Elbows high and wide","Shoulder blades back","Light weight, smooth","Stand tall, ribs down"],
  props:(J,l)=>l==="back"?'<rect x="332" y="8" width="14" height="222" fill="#5d6773"/><circle cx="332" cy="46" r="5" fill="#3d4650"/>':`<line x1="332" y1="46" x2="${J.Hd1[0].toFixed(1)}" y2="${J.Hd1[1].toFixed(1)}" stroke="#2b3038" stroke-width="1.6"/>`,
  A:{x:228,y:125,t:-92,f1:[238,222],f2:[216,222],kb:-1,h1:[292,50],eb:-1},B:{h1:[240,42]}},
catCow:{tm:[1.5,1.2,1.5,1.2],lab:["Round up (cat)","Hold 2 s","Arch gently (cow)","Hold 2 s"],hi:[],angles:["hip"],tagOff:{hip:[-70,-30]},
  cues:["Tuck chin, round up","Breathe out","Chest forward, eyes ahead","Breathe in"],
  props:(J,l)=>l==="back"?BENCH:"",
  A:{x:180,y:126,t:-6,cv:7,hd:-14,f1:[192,222],kb:-1,h1:[270,174],eb:1},B:{cv:-10,hd:22}}
};
/* page exercise id -> animation(s) */
window.ANIM_FOR={bwDoorRow:"doorRow",bwSingleDoorRow:"singleDoorRow",bwProneLat:"proneLat",bwProneY:"proneY",bwProneT:"proneT",
  bwLatRaise:"wallLatPress",bwLatRaiseDrop:"armsOutHold",bwLeanLat:"doorLatPress",bwWallSlide:"wallSlide",bwClosePush:"closePush",
  bwCurl:"selfCurl",bwArmsSuperset:[["Curl","selfCurl"],["Push-up","closePush"]],bwChairSquat:"chairSquat",bwBridge:"bridge",bwHeelBridge:"heelBridge",
  bwCalf:"calfRaise",bwWallSidePlank:"wallSidePlank",bwWalk:"walk",inclinePushup:"counterPush",deadBug:"deadBug"};
window.WARMUP_ANIM={"Arm circles":"armCircles","face pull":"facePull","cat-cow":"catCow","Glute bridge":"bridge","wall slide":"wallSlide"};
})();
