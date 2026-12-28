"use strict";
function usernameImpersonation(username){
  const raw=String(username||"").trim();
  if(isOwnerUsername(raw))return false; /* exact Codequest is the owner claim */
  const n=normalizeModerationText(raw);
  let col=n.collapsed;
  ["downer","falstaff"].forEach(function(w){col=col.split(w).join("");});
  for(let i=0;i<MOD_IMPERSONATION.length;i++)
    if(col.indexOf(collapseRepeats(MOD_IMPERSONATION[i]))>=0)return true;
  if(n.words.indexOf("mod")>=0)return true;
  if(/^(the|real|im|xx|x|head|lead)?mod(team|squad|staff|official)?$/.test(col))return true;
  if(/^(modteam|modstaff|modofficial|teammod|headmod|leadmod)/.test(col))return true;
  return false;
}
function collapseRepeats(t){return String(t||"").replace(/(.)\1+/g,"$1");}
function normalizeModerationText(text){
  let t=String(text||"").toLowerCase();
  try{t=t.normalize("NFKD").replace(/[\u0300-\u036f]/g,"");}catch(e){}
  const leet={"0":"o","1":"i","3":"e","4":"a","5":"s","7":"t","8":"b","@":"a","$":"s","!":"i","+":"t"};
  t=t.split("").map(function(c){return leet[c]||c;}).join("");
  const words=t.split(/[^a-z]+/).filter(Boolean);
  // join runs of single letters: "f u c k" / "f.u.c.k" -> "fuck"
  const joined=[];let run="";
  words.forEach(function(w){
    if(w.length===1){run+=w;}
    else{if(run){joined.push(run);run="";}joined.push(w);}
  });
  if(run)joined.push(run);
  let squashed=t.replace(/[^a-z]/g,"");
  MOD_SAFE.forEach(function(w){squashed=squashed.split(w).join("");});
  return {words:joined,squashed:squashed,collapsed:collapseRepeats(squashed)};
}
function moderateText(text,field){
  field=field||"text";
  const n=normalizeModerationText(text);
  function bad(category){
    return {ok:false,category:category,
      message:"That "+field+" breaks the rules (inappropriate language). Pick something kind and clean - repeated rule-breaking can get your account banned. If you think this is a mistake, appeal in the CodeQuest Discord support channel."};
  }
  if(field==="username"&&usernameImpersonation(text))
    return {ok:false,category:"impersonation",
      message:"Usernames cannot pretend to be staff or the owner (admin, owner, moderator, staff, official, support, CodeQuest lookalikes and similar are not allowed). Pick a different username."};
  for(let i=0;i<MOD_PHRASES.length;i++)
    if(n.collapsed.indexOf(collapseRepeats(MOD_PHRASES[i]))>=0)return bad("inappropriate");
  for(let i=0;i<MOD_STRONG.length;i++)
    if(n.collapsed.indexOf(collapseRepeats(MOD_STRONG[i]))>=0)return bad("inappropriate");
  for(let i=0;i<MOD_WORDS.length;i++)
    if(n.words.indexOf(MOD_WORDS[i])>=0)return bad("inappropriate");
  return {ok:true,category:"",message:""};
}
function moderateFields(fields){
  const errors=[];
  Object.keys(fields||{}).forEach(function(k){
    const m=moderateText(fields[k],k);
    if(!m.ok)errors.push(m.message);
  });
  return {ok:errors.length===0,errors:errors};
}
function isBanned(user){return !!(user&&user.banned===true);}
function applyStrike(user,reason,now){
  const u=Object.assign({},user||{});
  u.strikes=(u.strikes||0)+1;
  if(u.strikes>=BAN_STRIKE_LIMIT&&!u.banned){
    u.banned=true;u.banReason=String(reason||"Repeated rule-breaking").slice(0,200);
    u.bannedAt=now||Date.now();
  }
  return u;
}
function encodeModerationReport(r){
  function s(v){return {stringValue:String(v==null?"":v)};}
  return {fields:{reporterUid:s(r.reporterUid),targetType:s(r.targetType),
    targetId:s(r.targetId),targetUsername:s(r.targetUsername),
    reason:s(String(r.reason||"Reported from the site").slice(0,300)),
    createdAt:{integerValue:String(Math.floor(r.createdAt||Date.now()))}}};
}
