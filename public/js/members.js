"use strict";
/* ---- v2.27.0 members, friends + projects together ----
   Members = signed-up accounts only (public codingProfiles with a uid).
   Guests and the labelled Lucy examples are never listed.
   Friends live in codingFriends/{pairId}; shared drafts in
   codingCollabs/{id}. Until the updated Firestore rules are published
   the UI keeps a device-only local copy and says so honestly. */
function isSignedUpMember(p){
  if(!p||p.example)return false;
  const name=String(p.username||"").trim();
  if(!/^[A-Za-z0-9_-]{2,30}$/.test(name))return false;
  if(!String(p.uid||"").trim())return false; /* guests have no account uid */
  const low=name.toLowerCase();
  if(low==="guest"||low.indexOf("guest")===0||low.indexOf("example")>=0)return false;
  if(p.banned)return false;
  return true;
}
function filterSignedUpMembers(profiles){
  const seen={},out=[];
  (profiles||[]).forEach(function(p){
    if(!isSignedUpMember(p))return;
    const key=String(p.username).toLowerCase();
    if(seen[key])return;
    seen[key]=true;out.push(p);
  });
  out.sort(function(a,b){return (b.xp||0)-(a.xp||0)||String(a.username).localeCompare(String(b.username));});
  return out;
}
function memberProjects(member,projects){
  if(!member)return [];
  const name=String(member.username||"").toLowerCase(),uid=String(member.uid||"");
  return (projects||[]).filter(function(p){
    if(!p||p.example||p.deleted)return false;
    return (uid&&(p.authorUid===uid||p.coAuthorUid===uid))
      ||String(p.author||"").toLowerCase()===name
      ||String(p.coAuthor||"").toLowerCase()===name;
  });
}
function friendPairId(uidA,uidB){
  return [String(uidA||""),String(uidB||"")].sort().join("__");
}
function friendOther(f,myUid){
  if(!f)return null;
  if(f.fromUid===myUid)return {uid:f.toUid,username:f.toUsername};
  if(f.toUid===myUid)return {uid:f.fromUid,username:f.fromUsername};
  return null;
}
/* status of my relationship with otherUid: none|outgoing|incoming|friends|declined */
function friendStatusFor(friends,myUid,otherUid){
  const f=(friends||[]).find(function(x){
    return x&&((x.fromUid===myUid&&x.toUid===otherUid)||(x.fromUid===otherUid&&x.toUid===myUid));
  });
  if(!f)return "none";
  if(f.status==="accepted")return "friends";
  if(f.status==="declined")return "declined";
  return f.fromUid===myUid?"outgoing":"incoming";
}
function encodeCodingFriend(f){
  function s(v){return {stringValue:String(v==null?"":v)};}
  return {fields:{fromUid:s(f.fromUid),toUid:s(f.toUid),
    fromUsername:s(f.fromUsername),toUsername:s(f.toUsername),
    status:s(f.status||"pending"),
    createdAt:{integerValue:String(f.createdAt||Date.now())},
    updatedAt:{integerValue:String(f.updatedAt||Date.now())}}};
}
function decodeCodingFriend(doc){
  if(!doc||!doc.fields)return null;
  const f=doc.fields;
  function s(k){return f[k]&&f[k].stringValue!=null?f[k].stringValue:"";}
  function n(k){return f[k]?Number(f[k].integerValue||f[k].doubleValue||0):0;}
  const id=String(doc.name||"").split("/").pop();
  const out={id:id,fromUid:s("fromUid"),toUid:s("toUid"),
    fromUsername:s("fromUsername"),toUsername:s("toUsername"),
    status:["pending","accepted","declined"].indexOf(s("status"))>=0?s("status"):"pending",
    createdAt:n("createdAt"),updatedAt:n("updatedAt")};
  return out.fromUid&&out.toUid?out:null;
}
function collabStarter(type){
  if(type==="python")return "# Our project together\nprint('Hello from our team!')\n";
  if(type==="game")return "// Our game together\nlet score = 0;\n";
  if(type==="chess")return "// Our chess project together\n";
  if(type==="3d")return "// Our 3D project together\nloop(() => {\n  ground3d(30, '#22c55e');\n  box3d(0, 1, 6, 1, 1.6, 1, '#38bdf8');\n  camera3d(0, 4.5, -4, 0, 0.3);\n  render3d();\n});\n";
  return "<h1>Our project together</h1>\n<p>We are building this together!</p>\n";
}
function validateCollab(input){
  input=input||{};
  const clean={title:String(input.title||"").trim(),
    description:String(input.description||"").trim(),
    type:String(input.type||"web"),code:String(input.code||"")};
  const errors=[];
  if(clean.title.length<1||clean.title.length>80)errors.push("Title must be 1-80 characters.");
  if(clean.description.length>300)errors.push("Description must be 300 characters or less.");
  if(PROJECT_TYPES.indexOf(clean.type)<0)errors.push("Pick a project type: web, python, game, chess or 3d.");
  if(clean.code.length<1)errors.push("Add some code first.");
  if(clean.code.length>50000)errors.push("Code is too big (50,000 characters max).");
  moderateFields({title:clean.title,description:clean.description}).errors.forEach(function(e){errors.push(e);});
  return {ok:errors.length===0,errors:errors,clean:clean};
}
function encodeCodingCollab(c){
  function s(v){return {stringValue:String(v==null?"":v)};}
  function arr(v){return {arrayValue:{values:(v||[]).map(s)}};}
  return {fields:{title:s(c.title),description:s(c.description),type:s(c.type||"web"),
    code:s(c.code),memberUids:arr(c.memberUids),memberUsernames:arr(c.memberUsernames),
    createdBy:s(c.createdBy),updatedBy:s(c.updatedBy||c.createdBy),
    hostedProjectId:s(c.hostedProjectId||""),
    version:{integerValue:String(c.version||1)},
    createdAt:{integerValue:String(c.createdAt||Date.now())},
    updatedAt:{integerValue:String(c.updatedAt||Date.now())}}};
}
function decodeCodingCollab(doc){
  if(!doc||!doc.fields)return null;
  const f=doc.fields;
  function s(k){return f[k]&&f[k].stringValue!=null?f[k].stringValue:"";}
  function n(k){return f[k]?Number(f[k].integerValue||f[k].doubleValue||0):0;}
  function arr(k){
    const v=f[k]&&f[k].arrayValue&&f[k].arrayValue.values;
    return Array.isArray(v)?v.map(function(x){return x.stringValue||"";}).filter(Boolean):[];
  }
  const id=String(doc.name||"").split("/").pop();
  const out={id:id,title:s("title"),description:s("description"),
    type:PROJECT_TYPES.indexOf(s("type"))>=0?s("type"):"web",code:s("code"),
    memberUids:arr("memberUids"),memberUsernames:arr("memberUsernames"),
    createdBy:s("createdBy"),updatedBy:s("updatedBy"),
    hostedProjectId:s("hostedProjectId"),version:n("version")||1,
    createdAt:n("createdAt"),updatedAt:n("updatedAt")};
  return out.memberUids.length===2?out:null;
}
function collabPartner(c,myUid){
  if(!c)return null;
  const i=(c.memberUids||[]).indexOf(myUid);
  if(i<0)return null;
  const j=i===0?1:0;
  return {uid:c.memberUids[j],username:(c.memberUsernames||[])[j]||"Friend"};
}
function coAuthorText(p){
  if(!p)return "";
  return p.coAuthor?String(p.author||"Coder")+" & "+String(p.coAuthor):String(p.author||"Coder");
}
