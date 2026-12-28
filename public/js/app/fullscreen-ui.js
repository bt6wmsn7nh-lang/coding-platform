"use strict";
/* Coding Platform app/fullscreen-ui.js - classic script, shared scope, load order matters (see public/index.html) */
  /* ================= Fullscreen ================= */
  let fsToastTimer=null;
  function isFullscreen(){return !!(document.fullscreenElement||document.webkitFullscreenElement);}
  let fsFillTarget=null,fsPendingLandscape=false,fsWakeLock=null;
  function isFillScreen(){return !!(document.body&&document.body.classList&&document.body.classList.contains("fs-fill"));}
  function fsActive(){return isFullscreen()||isFillScreen();}
  function isStandalone(){return isStandaloneDisplay(navigator,window.matchMedia?window.matchMedia.bind(window):null);}
  function showFsToast(msg){
    const toast=document.getElementById("fs-toast");
    if(!toast)return;
    toast.textContent=msg;toast.hidden=false;
    if(fsToastTimer)clearTimeout(fsToastTimer);
    fsToastTimer=setTimeout(function(){toast.hidden=true;},6000);
  }
  function fsFallbackMessage(){
    if(isIosLike(navigator.userAgent,navigator.platform,navigator.maxTouchPoints))
      return "Apple blocks true fullscreen for webpages in iPhone/iPad Safari, so this is fill-screen instead. For REAL fullscreen: tap Share, then Add to Home Screen, and open Coding Platform from your home screen - it runs standalone with no Safari bars.";
    return "This browser blocked true fullscreen, so this is fill-screen instead. Try Chrome, Edge, Firefox or Safari on a computer, or your browser's own fullscreen (F11).";
  }
  function syncFsButtons(){
    const on=fsActive();
    if(document.querySelectorAll)document.querySelectorAll("[data-fs-btn]").forEach(function(b){
      b.innerHTML=on?"&#10005; Exit fullscreen":"&#9974; Fullscreen";
      b.setAttribute("aria-pressed",on?"true":"false");
    });
    if(document.body&&document.body.classList)document.body.classList.toggle("fs-on",isFullscreen());
  }
  function unlockOrientation(){try{if(screen.orientation&&screen.orientation.unlock)screen.orientation.unlock();}catch(e){}}
  function lockLandscape(){
    try{
      if(screen.orientation&&screen.orientation.lock){
        const r=screen.orientation.lock("landscape");
        if(r&&r.catch)r.catch(function(){});
      }
    }catch(e){}
  }
  function acquireWakeLock(){
    try{
      if(navigator.wakeLock&&navigator.wakeLock.request){
        navigator.wakeLock.request("screen").then(function(w){fsWakeLock=w;}).catch(function(){});
      }
    }catch(e){}
  }
  function releaseWakeLock(){try{if(fsWakeLock&&fsWakeLock.release)fsWakeLock.release();}catch(e){}fsWakeLock=null;}
  function exitFillScreen(){
    if(fsFillTarget&&fsFillTarget.classList)fsFillTarget.classList.remove("fs-fill-target");
    fsFillTarget=null;
    if(document.body&&document.body.classList)document.body.classList.remove("fs-fill");
    unlockOrientation();releaseWakeLock();syncFsButtons();
  }
  function enterFillScreen(target){
    fsFillTarget=target||null;
    if(fsFillTarget&&fsFillTarget.classList)fsFillTarget.classList.add("fs-fill-target");
    if(document.body&&document.body.classList)document.body.classList.add("fs-fill");
    if(fsPendingLandscape)lockLandscape();
    acquireWakeLock();syncFsButtons();
  }
  function exitFullscreen(){
    if(isFillScreen()){exitFillScreen();return;}
    unlockOrientation();releaseWakeLock();
    try{
      const r=document.exitFullscreen?document.exitFullscreen():(document.webkitExitFullscreen&&document.webkitExitFullscreen());
      if(r&&r.catch)r.catch(function(){});
    }catch(e){}
    setTimeout(syncFsButtons,60);
  }
  function onRealFullscreen(){
    syncFsButtons();
    if(fsPendingLandscape)lockLandscape();
    acquireWakeLock();
  }
  function enterFullscreen(target,landscape){
    fsPendingLandscape=!!landscape||!!(target&&shouldLockLandscape(target.id));
    if(isStandalone()){
      enterFillScreen(target);
      showFsToast("Already running as a fullscreen app from your home screen - no browser bars. Esc or Exit fullscreen leaves fill-screen.");
      return true;
    }
    const mode=fullscreenMode(document);
    if(mode==="none"){enterFillScreen(target);showFsToast(fsFallbackMessage());return false;}
    /* REAL fullscreen: whole document, browser navigation hidden where supported. */
    const el=document.documentElement;
    function plainRequest(){
      if(typeof el.requestFullscreen==="function")return el.requestFullscreen();
      if(typeof el.webkitRequestFullscreen==="function")return el.webkitRequestFullscreen();
      throw new Error("no fullscreen API");
    }
    function fail(){enterFillScreen(target);showFsToast(fsFallbackMessage());}
    try{
      let r;
      if(typeof el.requestFullscreen==="function"){
        try{r=el.requestFullscreen({navigationUI:"hide"});}
        catch(e1){r=plainRequest();}
      }else r=plainRequest();
      if(r&&typeof r.then==="function"){
        r.then(onRealFullscreen).catch(function(){
          /* navigationUI options rejected by some browsers: retry plain once. */
          try{
            const r2=plainRequest();
            if(r2&&typeof r2.then==="function")r2.then(onRealFullscreen).catch(fail);
            else onRealFullscreen();
          }catch(e2){fail();}
        });
      }else setTimeout(onRealFullscreen,60);
      return true;
    }catch(e){fail();return false;}
  }
  function toggleFullscreen(target,landscape){
    if(fsActive())exitFullscreen();
    else if(target&&target.id==="proj-work")enterFullscreen(target,landscape);
    else return; /* v2.15.0: fullscreen only on projects */
    setTimeout(syncFsButtons,80);
  }
  /* Runtime PWA manifest (blob) so Add to Home Screen / install opens
     standalone; single-file page, so installability varies by
     browser - iOS uses the apple-mobile-web-app metas above either way. */
  if(typeof document!=="undefined"){(function installManifest(){
    try{
      const start=location.href.split("#")[0];
      const blob=new Blob([JSON.stringify(fsManifest(start))],{type:"application/manifest+json"});
      const link=document.getElementById("pwa-manifest");
      if(link&&window.URL&&URL.createObjectURL)link.href=URL.createObjectURL(blob);
    }catch(e){}
    try{
      const c=document.createElement("canvas");c.width=180;c.height=180;
      const x=c.getContext("2d");
      x.fillStyle="#0b1220";x.fillRect(0,0,180,180);
      x.lineCap="round";x.lineJoin="round";x.lineWidth=18;
      x.strokeStyle="#38bdf8";x.beginPath();x.moveTo(67,52);x.lineTo(36,90);x.lineTo(67,128);x.stroke();
      x.strokeStyle="#facc15";x.beginPath();x.moveTo(103,45);x.lineTo(77,135);x.stroke();
      x.strokeStyle="#34d399";x.beginPath();x.moveTo(113,52);x.lineTo(144,90);x.lineTo(113,128);x.stroke();
      const icon=document.createElement("link");icon.rel="apple-touch-icon";icon.href=c.toDataURL("image/png");
      document.head.appendChild(icon);
    }catch(e){}
  })();}
  if(typeof document!=="undefined"&&document.addEventListener)document.addEventListener("click",function(e){
    const btn=e.target&&e.target.closest?e.target.closest("[data-fs-btn]"):null;
    if(!btn)return;
    const sel=btn.getAttribute("data-fs-target");
    if(btn.id!=="fs-exit"&&sel!=="#proj-work")return; /* projects only */
    toggleFullscreen(sel?document.querySelector(sel):null,btn.getAttribute("data-fs-landscape")==="1");
  });
  function onFsChange(){
    if(isFullscreen())onRealFullscreen();
    else{unlockOrientation();releaseWakeLock();syncFsButtons();}
  }
  if(typeof document!=="undefined"&&document.addEventListener)document.addEventListener("fullscreenchange",onFsChange);
  if(typeof document!=="undefined"&&document.addEventListener)document.addEventListener("webkitfullscreenchange",onFsChange);
  if(typeof document!=="undefined"&&document.addEventListener)document.addEventListener("keydown",function(e){
    if(e.key==="Escape"&&fsActive())exitFullscreen();
  });
