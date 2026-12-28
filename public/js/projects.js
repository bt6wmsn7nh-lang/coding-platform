"use strict";
function canHostProjects(authLike,userLike){
  if(isBanned(authLike)||isBanned(userLike))return false;
  return !!(authLike&&authLike.uid&&authLike.emailVerified===true);
}
function publishGateText(authLike,userLike){
  if(isBanned(authLike)||isBanned(userLike))
    return "Your account is banned for breaking the rules, so you cannot host projects. Lessons still work. If you think this is a mistake, appeal in the CodeQuest Discord support channel (https://discord.gg/VFmaDu8hnv).";
  if(authLike&&authLike.uid&&authLike.emailVerified!==true)
    return "Verify your email to host projects. We sent a verification link to your email - click it, then come back and tap Check verified. Only clicking that link proves the email really works. Your draft is saved.";
  return "You need a free account with a verified email to host projects. Sign up or log in, then publish - your draft is saved. Lessons, Playground and Files still work as a guest and save on this device.";
}
function encodeFirestoreProject(p){
  return {fields:{
    title:{stringValue:p.title},author:{stringValue:p.author},authorUid:{stringValue:p.authorUid||""},
    coAuthor:{stringValue:p.coAuthor||""},coAuthorUid:{stringValue:p.coAuthorUid||""},
    description:{stringValue:p.description||""},type:{stringValue:p.type},
    code:{stringValue:p.code},createdAt:{integerValue:String(Math.floor(p.createdAt||Date.now()))},
    likes:{integerValue:"0"},views:{integerValue:"0"},
    deleted:{booleanValue:false},reports:{integerValue:"0"}
  }};
}
function decodeFirestoreDoc(doc){
  if(!doc||!doc.fields)return null;
  const f=doc.fields;
  function str(k){return f[k]&&typeof f[k].stringValue==="string"?f[k].stringValue:"";}
  function num(k){return f[k]?Number(f[k].integerValue||f[k].doubleValue||0):0;}
  const name=String(doc.name||"");
  return {
    id:name.split("/").pop(),title:str("title"),author:str("author"),authorUid:str("authorUid"),
    coAuthor:str("coAuthor"),coAuthorUid:str("coAuthorUid"),
    description:str("description"),type:PROJECT_TYPES.indexOf(str("type"))>=0?str("type"):"web",
    code:str("code"),createdAt:num("createdAt"),likes:num("likes"),views:num("views"),
    reports:num("reports"),deleted:!!(f.deleted&&f.deleted.booleanValue),hosted:true
  };
}
function filterProjects(list,query,type){
  const q=String(query||"").trim().toLowerCase();
  return (list||[]).filter(function(p){
    if(p.deleted)return false;
    if(type&&type!=="all"&&p.type!==type)return false;
    if(!q)return true;
    return (p.title+" "+p.author+" "+p.description+" "+p.type).toLowerCase().indexOf(q)>=0;
  });
}
function sortProjects(list,mode){
  const out=(list||[]).slice();
  if(mode==="liked")out.sort(function(a,b){return (b.likes-a.likes)||(b.createdAt-a.createdAt);});
  else if(mode==="views")out.sort(function(a,b){return (b.views-a.views)||(b.createdAt-a.createdAt);});
  else out.sort(function(a,b){return b.createdAt-a.createdAt;});
  return out;
}

/* ================= Fullscreen pure helper ================= */
