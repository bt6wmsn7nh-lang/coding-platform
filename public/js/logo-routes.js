"use strict";
const LOGO_SVG='<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Coding Platform logo"><rect x="4" y="4" width="92" height="92" rx="22" fill="#0b1220" stroke="#24365c" stroke-width="3"/><path d="M37 29 L20 50 L37 71" fill="none" stroke="#38bdf8" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/><path d="M57 25 L43 75" fill="none" stroke="#facc15" stroke-width="10" stroke-linecap="round"/><path d="M63 29 L80 50 L63 71" fill="none" stroke="#34d399" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const LOGO_PNG=(typeof location!=="undefined"&&/\/public(\/|$)/.test(location.pathname)?"assets/":"public/assets/")+"coding-platform-logo.png?v=2.47"; /* exact CodeQuest Discord server icon */
function logoSvg(cls){
  return '<img class="cp-logo'+(cls?" "+cls:"")+'" src="'+LOGO_PNG+'" alt="Coding Platform logo" width="96" height="96">';
}
function projectHash(id){return "#/project/"+encodeURIComponent(id);}
function parseProjectHash(hash){
  const m=/^#\/?project\/(.+)$/.exec(String(hash||""));
  if(!m)return null;
  try{return decodeURIComponent(m[1]);}catch(e){return m[1];}
}
function profileHash(username){return "#/user/"+encodeURIComponent(String(username||"").trim());}
function parseProfileHash(hash){
  const m=/^#\/user\/(.+)$/.exec(String(hash||""));
  if(!m)return null;
  try{return decodeURIComponent(m[1]);}catch(e){return m[1];}
}
function parseRouteHash(hash){
  if(isAdminPanelHash(hash))return {name:"adminpanel"};
  const pid=parseProjectHash(hash);
  if(pid!==null)return {name:"project",id:pid};
  const uname=parseProfileHash(hash);
  if(uname!==null)return {name:"user",username:uname};
  const wm=/^#\/world\/(\d+)\/?$/.exec(String(hash||""));
  if(wm)return {name:"world",world:Number(wm[1])};
  if(/^#\/account\/recovery\/?$/.test(String(hash||"")))return {name:"account-recovery"};
  const cm=/^#\/collab\/(.+)$/.exec(String(hash||""));
  if(cm){try{return {name:"collab",id:decodeURIComponent(cm[1])};}catch(e){return {name:"collab",id:cm[1]};}}
  const m=/^#\/(home|lessons|projects|files|playground|cheats|account|recover|status|privacy|terms|goal|settings|members)\/?$/.exec(String(hash||""));
  if(m)return {name:m[1]==="home"?"lessons":m[1]};
  if(!hash||hash==="#"||hash==="#/")return {name:"lessons"};
  return null;
}

/* ================= Server accounts (Firebase, free) ================= */
