"use strict";
const ADMIN_PANEL_HASH="#/adminpanelcodequest";
function adminPanelHash(){return ADMIN_PANEL_HASH;}
function isAdminPanelHash(hash){
  return /^#\/?adminpanelcodequest(\/|#404)?$/.test(String(hash||"").trim().toLowerCase());
}
function isExactAdminPanelHash(hash){return String(hash||"")===ADMIN_PANEL_HASH;}
function canonicalAdminPanelHash(hash){
  return isAdminPanelHash(hash)?ADMIN_PANEL_HASH:null;
}
function canAccessAdminPanel(loggedIn,username,isAdmin){
  return !!(loggedIn&&(isAdmin||isOwnerUsername(username)));
}
function decodeModerationReport(doc){
  if(!doc||!doc.fields)return null;
  const f=doc.fields;
  function s(k){return f[k]&&f[k].stringValue!=null?f[k].stringValue:"";}
  function n(k){return f[k]?Number(f[k].integerValue||f[k].doubleValue||0):0;}
  const name=String(doc.name||"");
  return {id:name?name.split("/").pop():"",reporterUid:s("reporterUid"),
    targetType:s("targetType"),targetId:s("targetId"),
    targetUsername:s("targetUsername"),reason:s("reason"),createdAt:n("createdAt")};
}
function adminSearchUsers(profiles,query){
  const q=String(query||"").trim().toLowerCase();
  const list=(profiles||[]).filter(Boolean);
  if(!q)return list.slice();
  return list.filter(function(u){
    return String(u.username||"").toLowerCase().indexOf(q)>=0;});
}
function adminPanelSummary(counts){
  counts=counts||{};
  function n(k){return typeof counts[k]==="number"?counts[k]:null;}
  return {registeredUsers:n("registeredUsers"),projectsHosted:n("projectsHosted"),
    reports:n("reports"),profiles:n("profiles"),banned:n("banned"),
    lessons:counts.lessons||0};
}
/* Salted SHA-256 of the admin PIN. The PIN itself is never in the code. */
const ADMIN_PIN_HASH="73800ccb00279d901db22df41e578783bf84e7eff8ef92809a4861b7b9d9214d";
const ADMIN_PIN_MAX_TRIES=5;
const ADMIN_PIN_LOCKOUT_MS=5*60*1000;
function adminPinLockout(tries,lockedUntil,now){
  now=typeof now==="number"?now:Date.now();
  if(lockedUntil&&now<lockedUntil)
    return {locked:true,waitSeconds:Math.ceil((lockedUntil-now)/1000),tries:tries||0};
  return {locked:false,waitSeconds:0,tries:(lockedUntil&&now>=lockedUntil)?0:(tries||0)};
}
function adminPinAfterWrong(tries,now){
  now=typeof now==="number"?now:Date.now();
  const t=(tries||0)+1;
  if(t>=ADMIN_PIN_MAX_TRIES)return {tries:t,lockedUntil:now+ADMIN_PIN_LOCKOUT_MS,locked:true};
  return {tries:t,lockedUntil:0,locked:false};
}
function sha256Hex(text){
  const data=new TextEncoder().encode(text);
  return crypto.subtle.digest("SHA-256",data).then(function(buf){
    return Array.prototype.map.call(new Uint8Array(buf),function(b){
      return ("0"+b.toString(16)).slice(-2);}).join("");
  });
}
function checkAdminPin(pin){
  return sha256Hex("codequest-admin:"+String(pin||"")).then(function(h){
    return h===ADMIN_PIN_HASH;});
}
