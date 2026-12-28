"use strict";
function fullscreenMode(docLike){
  if(!docLike||!docLike.documentElement)return "none";
  const el=docLike.documentElement;
  if(typeof el.requestFullscreen==="function")return "standard";
  if(typeof el.webkitRequestFullscreen==="function")return "webkit";
  return "none";
}
function isIosLike(ua,platform,maxTouchPoints){
  ua=String(ua||"");platform=String(platform||"");
  if(/iPad|iPhone|iPod/.test(ua))return true;
  return platform==="MacIntel"&&(maxTouchPoints||0)>1;
}
function isStandaloneDisplay(nav,matchMediaFn){
  if(nav&&nav.standalone===true)return true;
  if(typeof matchMediaFn==="function"){
    try{return !!(matchMediaFn("(display-mode: fullscreen)").matches||matchMediaFn("(display-mode: standalone)").matches);}catch(e){return false;}
  }
  return false;
}
function shouldLockLandscape(id){return id==="proj-work";}
