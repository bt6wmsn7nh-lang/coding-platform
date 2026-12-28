"use strict";
if (typeof document !== "undefined" && document.getElementById("app")) {
  const app=document.getElementById("app");
  let state={xp:0,glitchXp:0,world:1,world2Seen:false,goal:null,done:{},code:{},quiz:{},help:{},playground:{},files:null,projectsLocal:[],projectOwners:{},likedProjects:{},reportedProjects:{},reportedProfiles:{},authorName:""};
  try{const saved=JSON.parse(localStorage.getItem("codingPlatformV1")||"null");if(saved&&typeof saved==="object")state=Object.assign(state,saved);}catch(e){}
  function save(){try{localStorage.setItem("codingPlatformV1",JSON.stringify(state));}catch(e){} if(typeof queueCloudSync==="function")queueCloudSync();}
  function esc(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
  function copyText(text,msgEl){
    function done(){if(msgEl)msgEl.textContent="Copied.";}
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(text).then(done,function(){if(msgEl)msgEl.textContent="Copy failed - select the text manually.";});
    else if(msgEl)msgEl.textContent="Select the text and copy manually.";
  }
  function ensureFiles(){
    if(!Array.isArray(state.files)){
      state.files=[
        makeFile("welcome.txt","","Welcome to your Files!\nCreate, upload, edit, download and export your code files here.\nThey save only in this browser."),
        makeFile("my-3d-game.js","games",PLAYGROUND_STARTERS["3d"]),
        makeFile("my-page.html","web",PLAYGROUND_STARTERS.web)
      ];
      save();
    }
    return state.files;
  }
  function saveCodeToFiles(name,code,msgEl){
    ensureFiles();
    const file=makeFile(name,"",code);
    state.files=addFile(state.files,file);save();
    const saved=state.files[state.files.length-1];
    if(msgEl)msgEl.textContent="Saved to Files as "+saved.name+". Open the Files tab to edit or download it.";
    return saved;
  }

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
  (function installManifest(){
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
  })();
  if(document.addEventListener)document.addEventListener("click",function(e){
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
  if(document.addEventListener)document.addEventListener("fullscreenchange",onFsChange);
  if(document.addEventListener)document.addEventListener("webkitfullscreenchange",onFsChange);
  if(document.addEventListener)document.addEventListener("keydown",function(e){
    if(e.key==="Escape"&&fsActive())exitFullscreen();
  });
  function currentWorld(){return normalizeWorld(state.world,state.xp);}
  let worldTransforming=false;
  function playWorldTransform(done){
    if(worldTransforming)return;
    worldTransforming=true;
    const overlay=document.getElementById("world-transform");
    const reduced=(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      ||(typeof loadSettings==="function"&&loadSettings().reduceMotion);
    if(document.body&&document.body.classList)document.body.classList.add("world-transforming");
    if(overlay)overlay.hidden=false;
    playUiSound("levelup");
    setTimeout(function(){
      state.world=2;state.world2Seen=true;save();
      if(document.body&&document.body.classList)document.body.classList.remove("world-transforming");
      if(overlay)overlay.hidden=true;
      worldTransforming=false;
      showHome();
      if(done)done();
    },reduced?350:2400);
  }
  function maybeTransformWorld(){
    if(worldUnlocked(state.xp)&&!state.world2Seen&&!worldTransforming)playWorldTransform();
  }
  function setWorld(world){
    if(!worldUnlocked(state.xp))return;
    state.world=normalizeWorld(world,state.xp);save();
    pushHash("#/world/"+state.world);
    showHome();window.scrollTo(0,0);
  }
  function renderHeader(){
    document.getElementById("xp-label").textContent=state.xp.toLocaleString()+" / 30,000 XP";
    document.getElementById("level-label").textContent="Level "+levelForXp(state.xp)
      +(worldUnlocked(state.xp)?" \u00b7 "+worldName(currentWorld()):"");
    const into=xpIntoLevel(state.xp);
    document.getElementById("xp-bar").style.width=(into/XP_PER_LEVEL*100)+"%";
    if(document.body&&document.body.classList){
      document.body.classList.toggle("glitch-mode",currentWorld()===2);
      document.body.classList.toggle("world-2",currentWorld()===2);}
    const ws=document.getElementById("world-switcher");
    if(ws){ws.hidden=!worldUnlocked(state.xp);
      (ws.querySelectorAll?ws.querySelectorAll("[data-world]"):[]).forEach(function(b){
        const on=Number(b.getAttribute("data-world"))===currentWorld();
        b.classList.toggle("world-active",on);b.setAttribute("aria-pressed",on?"true":"false");});}
    document.getElementById("xp-bar-wrap").setAttribute("aria-valuenow",into);
    document.getElementById("version-label").textContent=VERSION;
    syncFsButtons();
  }
  function setActiveNav(name){
    ["home","lessons","projects","files","playground","cheats","account"].forEach(function(n){
      const el=document.getElementById("nav-"+n);
      if(el&&el.classList)el.classList.toggle("nav-active",n===name);
      const bn=document.getElementById("bn-"+n);
      if(bn&&bn.classList){bn.classList.toggle("nav-active",n===name);bn.setAttribute("aria-current",n===name?"page":"false");}
    });
  }
  /* shared input */
  const keys={},mouse={x:0,y:0,down:false};
  let rafId=null,clickHandler=null,canvasDrawn=false,lastOutput="";
  window.addEventListener("keydown",function(e){keys[e.key]=true;if(e.key.length===1)keys[e.key.toLowerCase()]=true;if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," "].indexOf(e.key)>=0&&document.activeElement&&document.activeElement.tagName==="CANVAS")e.preventDefault();});
  window.addEventListener("keyup",function(e){keys[e.key]=false;if(e.key.length===1)keys[e.key.toLowerCase()]=false;});
  function stopLoop(){if(rafId!==null){cancelAnimationFrame(rafId);rafId=null;}clickHandler=null;}
  function makeHelpers(canvas,outEl){
    const ctx=canvas.getContext("2d"),W=480,H=320;
    function print(){const msg=Array.prototype.map.call(arguments,String).join(" ");lastOutput+=(lastOutput?"\n":"")+msg;if(outEl)outEl.textContent=lastOutput;}
    const helpers={
      canvas:canvas,ctx:ctx,W:W,H:H,keys:keys,mouse:mouse,PIECES:PIECES,pieceSvg:pieceSvg,print:print,log:print,
      clear:function(color){canvasDrawn=true;ctx.fillStyle=color||"#111827";ctx.fillRect(0,0,W,H);},
      rect:function(x,y,w,h,color){canvasDrawn=true;ctx.fillStyle=color||"white";ctx.fillRect(x,y,w,h);},
      circle:function(x,y,r,color){canvasDrawn=true;ctx.fillStyle=color||"white";ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();},
      text:function(str,x,y,color,size){canvasDrawn=true;ctx.fillStyle=color||"white";ctx.font=(size||16)+"px system-ui,sans-serif";ctx.fillText(String(str),x,y);},
      rand:function(a,b){return Math.floor(a+Math.random()*(b-a+1));},
      loop:function(fn){stopLoopKeepClick();const step=function(){try{fn();if(helpers.__render3d)helpers.__render3d();}catch(e){print("Error: "+e.message);return;}rafId=requestAnimationFrame(step);};rafId=requestAnimationFrame(step);},
      onFrame:function(fn){helpers.loop(fn);},
      onClick:function(fn){clickHandler=fn;},
      squareFromClick:function(x,y){const c=Math.floor(x/40),r=Math.floor(y/40);return(r>=0&&r<8&&c>=0&&c<8)?{r:r,c:c}:null;},
      renderBoard:function(board,highlights,selected){
        canvasDrawn=true;
        ctx.fillStyle="#111827";ctx.fillRect(0,0,W,H);
        highlights=highlights||[];
        for(let r=0;r<8;r++)for(let c=0;c<8;c++){
          ctx.fillStyle=(r+c)%2===0?"#f0d9b5":"#b58863";
          ctx.fillRect(c*40,r*40,40,40);
          if(selected&&selected.r===r&&selected.c===c){ctx.strokeStyle="#2563eb";ctx.lineWidth=4;ctx.strokeRect(c*40+2,r*40+2,36,36);}
        }
        highlights.forEach(function(m){
          ctx.fillStyle="rgba(37,99,235,.55)";
          ctx.beginPath();ctx.arc(m.c*40+20,m.r*40+20,board[m.r][m.c]?17:8,0,Math.PI*2);ctx.fill();
        });
        ctx.textAlign="center";ctx.textBaseline="middle";
        for(let r=0;r<8;r++)for(let c=0;c<8;c++){
          const p=board[r][c];if(!p)continue;
          drawChessPiece(ctx,p,c*40+3,r*40+3,34);
        }
        /* coordinates: files a-h along rank 1 (bottom, White side),
           ranks 8-1 down the a-file (8 = Black side at top) */
        ctx.font="bold 9px system-ui,sans-serif";
        for(let c=0;c<8;c++){
          ctx.fillStyle=(7+c)%2===0?"#b58863":"#f0d9b5";
          ctx.fillText("abcdefgh"[c],c*40+34,7*40+35);
        }
        for(let r=0;r<8;r++){
          ctx.fillStyle=(r+0)%2===0?"#b58863":"#f0d9b5";
          ctx.fillText(String(8-r),6,r*40+9);
        }
        ctx.textAlign="left";ctx.textBaseline="alphabetic";
      }
    };
    /* ---- 3D renderer: self-contained canvas 3D, no CDN, works offline ---- */
    let scene3d=[],hud3d=[],sky3d="#87ceeb",cam3d={x:0,y:3,z:-9,yaw:0,pitch:0.18};
    function shade3d(hex,f){
      const m=/^#([0-9a-f]{6})$/i.exec(hex||"");if(!m)return hex||"white";
      const n=parseInt(m[1],16);let r=(n>>16)&255,g=(n>>8)&255,b=n&255;
      r=Math.min(255,Math.round(r*f));g=Math.min(255,Math.round(g*f));b=Math.min(255,Math.round(b*f));
      return "rgb("+r+","+g+","+b+")";
    }
    function proj3d(x,y,z){
      const dx=x-cam3d.x,dy=y-cam3d.y,dz=z-cam3d.z;
      const sy=Math.sin(cam3d.yaw),cy=Math.cos(cam3d.yaw);
      const rx=dx*cy-dz*sy,rz=dx*sy+dz*cy;
      const sp=Math.sin(cam3d.pitch),cp=Math.cos(cam3d.pitch);
      const ry=dy*cp+rz*sp,depth=-dy*sp+rz*cp;
      if(depth<0.15)return null;
      const scale=340/depth;
      return{x:240+rx*scale,y:160-ry*scale,scale:scale,depth:depth};
    }
    function poly3d(pts,color){
      const projected=pts.map(function(p){return proj3d(p[0],p[1],p[2]);});
      if(projected.some(function(p){return!p;}))return;
      const depth=projected.reduce(function(a,p){return a+p.depth;},0)/projected.length;
      scene3d.push({kind:"poly",pts:projected,color:color,depth:depth});
    }
    helpers.camera3d=function(x,y,z,yaw,pitch){cam3d={x:x||0,y:y===undefined?3:y,z:z===undefined?-9:z,yaw:yaw||0,pitch:pitch===undefined?0.18:pitch};};
    helpers.clear3d=function(color){scene3d=[];hud3d=[];sky3d=color||"#87ceeb";};
    helpers.ground3d=function(size,color){
      size=size||30;const half=size/2,step=2;
      for(let gx=-half;gx<half;gx+=step)for(let gz=-half;gz<half;gz+=step){
        const alt=((gx/step+gz/step)%2===0);
        poly3d([[gx,0,gz],[gx+step,0,gz],[gx+step,0,gz+step],[gx,0,gz+step]],shade3d(color||"#22c55e",alt?1:0.88));
      }
    };
    helpers.box3d=function(x,y,z,w,h,d,color){
      const x0=x-w/2,x1=x+w/2,y0=y,y1=y+h,z0=z-d/2,z1=z+d/2;
      poly3d([[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]],shade3d(color,1.18));
      poly3d([[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0]],shade3d(color,0.82));
      poly3d([[x1,y0,z1],[x0,y0,z1],[x0,y1,z1],[x1,y1,z1]],shade3d(color,0.58));
      poly3d([[x0,y0,z1],[x0,y0,z0],[x0,y1,z0],[x0,y1,z1]],shade3d(color,0.7));
      poly3d([[x1,y0,z0],[x1,y0,z1],[x1,y1,z1],[x1,y1,z0]],shade3d(color,0.96));
    };
    helpers.ball3d=function(x,y,z,r,color){
      const p=proj3d(x,y,z);if(!p)return;
      scene3d.push({kind:"ball",x:p.x,y:p.y,r:Math.max(1,r*p.scale),color:color||"white",depth:p.depth});
    };
    helpers.coin3d=function(x,y,z){
      const p=proj3d(x,y,z);if(!p)return;
      scene3d.push({kind:"coin",x:p.x,y:p.y,r:Math.max(2,0.45*p.scale),color:"#facc15",depth:p.depth});
    };
    helpers.bot3d=function(x,z,color){
      helpers.box3d(x-0.22,0,z,0.34,0.8,0.4,"#1f2937");
      helpers.box3d(x+0.22,0,z,0.34,0.8,0.4,"#1f2937");
      helpers.box3d(x,0.8,z,0.95,0.95,0.55,color||"#dc2626");
      helpers.ball3d(x,2.05,z,0.34,"#fbbf24");
      const p=proj3d(x,2.75,z);
      if(p)scene3d.push({kind:"label",x:p.x,y:p.y,text:"BOT",depth:p.depth});
    };
    helpers.hud3d=function(str){hud3d.push(String(str));};
    helpers.render3d=function(){
      if(!scene3d.length&&!hud3d.length)return;
      canvasDrawn=true;
      ctx.fillStyle=sky3d;ctx.fillRect(0,0,W,H);
      scene3d.slice().sort(function(a,b){return b.depth-a.depth;}).forEach(function(s){
        if(s.kind==="poly"){
          ctx.fillStyle=s.color;ctx.beginPath();
          s.pts.forEach(function(p,i){if(i===0)ctx.moveTo(p.x,p.y);else ctx.lineTo(p.x,p.y);});
          ctx.closePath();ctx.fill();
          ctx.strokeStyle="rgba(0,0,0,.18)";ctx.lineWidth=1;ctx.stroke();
        }else if(s.kind==="ball"||s.kind==="coin"){
          ctx.fillStyle=s.color;ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,Math.PI*2);ctx.fill();
          ctx.fillStyle="rgba(255,255,255,.45)";ctx.beginPath();
          ctx.arc(s.x-s.r*0.35,s.y-s.r*0.35,Math.max(1,s.r*0.28),0,Math.PI*2);ctx.fill();
          if(s.kind==="coin"){
            ctx.strokeStyle="#a16207";ctx.lineWidth=Math.max(1,s.r*0.14);
            ctx.beginPath();ctx.arc(s.x,s.y,s.r*0.72,0,Math.PI*2);ctx.stroke();
            ctx.fillStyle="#854d0e";ctx.font="bold "+Math.max(8,s.r)+"px system-ui,sans-serif";
            ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText("$",s.x,s.y+1);
            ctx.textAlign="left";ctx.textBaseline="alphabetic";
          }
        }else if(s.kind==="label"){
          ctx.font="bold 12px system-ui,sans-serif";ctx.textAlign="center";
          ctx.fillStyle="rgba(0,0,0,.65)";const w=ctx.measureText(s.text).width+10;
          ctx.fillRect(s.x-w/2,s.y-10,w,16);
          ctx.fillStyle="#fca5a5";ctx.fillText(s.text,s.x,s.y+2);
          ctx.textAlign="left";
        }
      });
      if(hud3d.length){
        ctx.font="bold 14px system-ui,sans-serif";
        const w=Math.max.apply(null,hud3d.map(function(t){return ctx.measureText(t).width;}))+20;
        ctx.fillStyle="rgba(2,6,23,.62)";ctx.fillRect(8,8,w,hud3d.length*20+12);
        ctx.fillStyle="#ffffff";
        hud3d.forEach(function(t,i){ctx.fillText(t,18,30+i*20);});
      }
      scene3d=[];hud3d=[];
    };
    helpers.__render3d=helpers.render3d;
    function stopLoopKeepClick(){if(rafId!==null){cancelAnimationFrame(rafId);rafId=null;}}
    canvas.onclick=function(e){
      const rectBox=canvas.getBoundingClientRect();
      mouse.x=Math.round((e.clientX-rectBox.left)*W/rectBox.width);
      mouse.y=Math.round((e.clientY-rectBox.top)*H/rectBox.height);
      mouse.down=true;
      if(clickHandler){try{clickHandler();}catch(err){print("Error: "+err.message);}}
      mouse.down=false;
    };
    canvas.onmousemove=function(e){
      const rectBox=canvas.getBoundingClientRect();
      mouse.x=Math.round((e.clientX-rectBox.left)*W/rectBox.width);
      mouse.y=Math.round((e.clientY-rectBox.top)*H/rectBox.height);
    };
    return helpers;
  }
  function runCode(track,code,els){
    stopLoop();canvasDrawn=false;lastOutput="";
    if(els.output)els.output.textContent="";
    if(track==="web"){
      lastOutput=code;
      els.frame.srcdoc=/<html/i.test(code)?code:"<!DOCTYPE html><html><head><meta charset=\"utf-8\"><style>body{font-family:system-ui,sans-serif;margin:16px}</style></head><body>"+code+"</body></html>";
      return;
    }
    if(track==="python"){
      const res=runPython(code);
      lastOutput=res.output;
      els.output.textContent=(res.output||"(no output)")+(res.error?"\n\nError: "+res.error:"");
      if(res.error)lastOutput=res.output;
      return;
    }
    const helpers=makeHelpers(els.canvas,els.output);
    const names=Object.keys(helpers);
    try{
      const fn=new Function(names.join(","),code);
      fn.apply(null,names.map(function(n){return helpers[n];}));
      if(track==="3d"&&helpers.render3d)helpers.render3d();
      if(!canvasDrawn&&els.output&&!lastOutput)els.output.textContent="(ran - nothing drawn yet)";
    }catch(e){
      lastOutput="Error: "+e.message;
      if(els.output)els.output.textContent=lastOutput;
    }
  }
  function editorHtml(id,label){
    return '<label for="'+id+'"><strong>'+esc(label)+'</strong></label><textarea class="editor" id="'+id+'" spellcheck="false" aria-label="'+esc(label)+'"></textarea>';
  }
  function wireTab(ta){
    ta.addEventListener("keydown",function(e){
      if(e.key==="Tab"){e.preventDefault();const s=ta.selectionStart;ta.setRangeText("  ",s,ta.selectionEnd,"end");}
    });
  }
  function previewHtml(track){
    let h="";
    if(track==="web")h='<iframe class="preview" id="preview-frame" title="Website preview" sandbox="allow-scripts"></iframe>';
    else if(track==="python")h='<pre class="output" id="output" aria-live="polite">Press Run to see output.</pre>';
    else{
      h='<canvas class="game" id="game-canvas" width="480" height="320" tabindex="0" aria-label="'+(track==="chess"?"Chess board - click or tap a piece, then a highlighted square":"Game canvas")+'"></canvas>'
        +'<pre class="output" id="output" aria-live="polite"></pre>';
      if(track==="game"||track==="3d")h+='<div class="touch" aria-label="Touch controls"><div class="dpad">'
        +'<span></span><button type="button" data-key="ArrowUp" aria-label="Up">&#8593;</button><span></span>'
        +'<button type="button" data-key="ArrowLeft" aria-label="Left">&#8592;</button><span></span><button type="button" data-key="ArrowRight" aria-label="Right">&#8594;</button>'
        +'<span></span><button type="button" data-key="ArrowDown" aria-label="Down">&#8595;</button><span></span></div>'
        +'<button type="button" class="jumpbtn" data-key="'+(track==="3d"?" ":"ArrowUp")+'">JUMP</button></div>'
        +'<p class="muted">'+(track==="3d"?"3D: WASD / D-pad moves, Space / JUMP jumps. Click the preview first so keys work.":"Touch: D-pad moves, JUMP jumps. Keyboard: arrows / WASD / Space.")+'</p>';
      if(track==="chess")h+='<p class="muted">Tap or click a white piece, then a highlighted square. The BOT replies.</p>';
    }
    return h;
  }
  function wireTouch(){
    app.querySelectorAll("[data-key]").forEach(function(btn){
      const k=btn.getAttribute("data-key");
      const on=function(e){e.preventDefault();keys[k]=true;};
      const off=function(e){e.preventDefault();keys[k]=false;};
      btn.addEventListener("pointerdown",on);btn.addEventListener("pointerup",off);
      btn.addEventListener("pointerleave",off);btn.addEventListener("pointercancel",off);
    });
  }
  function getEls(){
    return{frame:document.getElementById("preview-frame"),output:document.getElementById("output"),canvas:document.getElementById("game-canvas")};
  }
  let homeQuery="",homeTrack="all",openTracks={web:true};
  function tierName(num){return num<=8?"Beginner":num<=26?"Intermediate":num<=44?"Advanced":num<=62?"Expert":"Master";}
  function goalHomeHtml(){
    const g=state.goal?validateGoal(state.goal).goal:null;
    let h='<section class="card" id="goal-section"><h2>What do you want to create?</h2>'
      +'<p class="muted">Fill in this form and the lessons turn into a path that helps you build it, step by step, '
      +'until you publish your own site/project.</p>'
      +'<form class="goal-form" id="goal-form">'
      +'<label>What do you want to learn and create?<select id="goal-type">'
      +GOAL_TYPES.map(function(t){return '<option value="'+t.id+'"'+(g&&g.type===t.id?" selected":"")+'>'+esc(t.name)+'</option>';}).join("")
      +'</select></label>'
      +'<label>If it is a site, what kind?<select id="goal-purpose">'
      +GOAL_PURPOSES.map(function(x){return '<option'+(g&&g.purpose===x?" selected":"")+'>'+esc(x)+'</option>';}).join("")
      +'</select></label>'
      +'<label>Your experience<select id="goal-experience">'
      +'<option value="beginner"'+(g&&g.experience==="beginner"?" selected":"")+'>Beginner - start from the start</option>'
      +'<option value="some"'+(g&&g.experience==="some"?" selected":"")+'>Some coding already</option>'
      +'<option value="advanced"'+(g&&g.experience==="advanced"?" selected":"")+'>Advanced - skip to harder lessons</option>'
      +'</select></label>'
      +'<label>Your goal in your words<input id="goal-text" type="text" maxlength="200" '
      +'placeholder="e.g. a fan site with games and a leaderboard" value="'+esc(g?g.text:"")+'"></label>'
      +'<button class="primary" type="submit">'+(g?"Update my path":"Make my lesson path")+'</button></form>';
    if(g){
      const path=buildGoalPath(g),prog=goalPathProgress(path,state.done);
      h+='<h3>Your path to '+esc(path.build)+'</h3>'
        +'<p class="muted">'+prog.done+' / '+prog.total+' path lessons done ('+prog.percent+'%)'
        +(prog.next?' &middot; next: <strong>'+esc(prog.next.title)+'</strong>':' &middot; path finished - publish it!')+'</p>'
        +'<div class="bar" role="progressbar" aria-label="Goal path progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+prog.percent+'"><div style="width:'+prog.percent+'%"></div></div>'
        +'<ul class="lesson-list">'
        +path.steps.map(function(step,i){
          if(step.publish)return '<li><button type="button" class="goal-step" data-goal-publish="1"><span>'
            +(i+1)+'. &#9733; '+esc(step.title)+'<br><span class="muted">'+esc(step.why)+'</span></span></button></li>';
          return '<li><button type="button" class="goal-step" data-goal-lesson="'+step.lessonId+'"><span>'
            +(i+1)+'. '+esc(step.title)+'<br><span class="muted">'+esc(step.why)+'</span></span><span>'
            +(state.done[step.lessonId]?'<span class="done">&#10003; done</span>':'200 XP')+'</span></button></li>';
        }).join("")+'</ul>';
    }
    return h+'</section>';
  }
  function wireGoalHome(){
    const form=document.getElementById("goal-form");
    if(form)form.addEventListener("submit",function(e){
      e.preventDefault();
      state.goal=validateGoal({type:document.getElementById("goal-type").value,
        purpose:document.getElementById("goal-purpose").value,
        experience:document.getElementById("goal-experience").value,
        text:document.getElementById("goal-text").value}).goal;
      save();showHome();
      const el=document.getElementById("goal-section");
      if(el&&el.scrollIntoView)el.scrollIntoView();
    });
    app.querySelectorAll("[data-goal-lesson]").forEach(function(b){
      b.addEventListener("click",function(){showLesson(b.getAttribute("data-goal-lesson"));});});
    app.querySelectorAll("[data-goal-publish]").forEach(function(b){
      b.addEventListener("click",function(){goNav("projects");});});
  }
  function glitchHomeHtml(){
    if(currentWorld()!==2)return "";
    const done=GLITCH_LESSONS.filter(function(l){return state.done[l.id];}).length;
    let h='<section class="card glitch-card" id="world2-section"><h2 class="glitch-title">WORLD 2</h2>';
    h+='<p>200 new lessons appeared here. '+done+' / 200 done &middot; '
      +(state.glitchXp||0).toLocaleString()+' Glitch XP.</p>'
      +'<div class="grid">'+TRACKS.map(function(t){
        const lessons=GLITCH_LESSONS.filter(function(l){return l.track===t.id;});
        const d=lessons.filter(function(l){return state.done[l.id];}).length;
        return '<section class="card"><h3>'+esc(t.name)+' World 2</h3><p class="muted">'+d+' / 40 done</p>'
          +'<ul class="lesson-list">'+lessons.map(function(l,i){
            return '<li><button type="button" data-glitch-lesson="'+l.id+'"><span>'+(i+1)+'. '+esc(l.title)
              +'</span><span>'+(state.done[l.id]?'<span class="done">&#10003; done</span>':'200 XP')+'</span></button></li>';
          }).join("")+'</ul></section>';
      }).join("")+'</div></section>';
    return h;
  }
  function wireGlitchHome(){
    app.querySelectorAll("[data-glitch-lesson]").forEach(function(b){
      b.addEventListener("click",function(){showLesson(b.getAttribute("data-glitch-lesson"));});});
  }
  function showLevelUp(info){
    if(info.world2&&!state.world2Seen){
      playWorldTransform(function(){showLevelUp(Object.assign({},info,{world2:false,glitch:true}));});
      return;
    }
    playUiSound("levelup");
    const overlay=document.getElementById("levelup-overlay");
    if(!overlay)return;
    const reduced=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    overlay.classList.toggle("glitch",!!info.glitch);
    document.getElementById("levelup-badge").innerHTML=info.glitch?"&#128126;":"&#11088;";
    document.getElementById("levelup-title").textContent=info.glitch&&info.to>=100
      ?"LEVEL 100 - WORLD 2!":"Level "+info.to+"!";
    document.getElementById("levelup-text").textContent="You leveled up from Level "+info.from
      +" to Level "+info.to+". "+xpIntoLevel(state.xp).toLocaleString()+" / 30,000 XP into this level."
      +(info.glitch?" The site glitched into World 2 - 200 new lessons are here. Use the World 1 / World 2 switcher up top to go back.":"");
    const card=document.getElementById("levelup-card");
    card.querySelectorAll(".confetti").forEach(function(c){c.remove();});
    if(!reduced){
      const colors=["#38bdf8","#facc15","#34d399","#f472b6","#a78bfa"];
      for(let i=0;i<28;i++){
        const c=document.createElement("span");c.className="confetti";
        c.style.left=(4+((i*37)%92))+"%";c.style.background=colors[i%colors.length];
        c.style.animationDelay=((i%9)*0.09)+"s";card.appendChild(c);
      }
    }
    overlay.hidden=false;
    const close=document.getElementById("levelup-close");
    if(close&&close.focus)close.focus();
  }
  function hideLevelUp(){
    const overlay=document.getElementById("levelup-overlay");
    if(overlay)overlay.hidden=true;
  }
  function showHome(){
    stopLoop();renderHeader();setActiveNav("home");
    const totalXp=LESSONS.reduce(function(a,l){return a+l.xp;},0);
    const next=(currentWorld()===2?GLITCH_LESSONS:LESSONS).find(function(l){return!state.done[l.id];});
    let h='<div class="home-hero">'+logoSvg()+'<div><h1>'+(currentWorld()===2?'World 2':'Learn to code')+'</h1><p class="muted" style="margin:4px 0 0">'+(currentWorld()===2?GLITCH_LESSONS.length:LESSONS.length)+' lessons in '+TRACKS.length+' tracks. Edit real code, run it, pass the checks, earn XP. Free for everyone. Log in to save progress on the server and keep it on any device.</p></div></div>'
      +'<p class="card"><strong>Level 100 goal:</strong> each lesson is <strong>200 XP</strong> and each level is <strong>30,000 XP</strong> ('
      +xpIntoLevel(state.xp).toLocaleString()+' / 30,000 XP into Level '+levelForXp(state.xp)+'). '
      +'All 400 lessons = '+totalXp.toLocaleString()+' XP; Level 100 needs 2,970,000 XP. '
      +'Replay finished lessons for practice XP (+200 each) - it is a long grind, honestly.</p>';
    if(next)h+='<p><button class="primary" id="continue-btn" type="button">Continue: '+esc(next.title)+' ('+next.xp+' XP)</button></p>';
    else h+='<p class="done">All '+LESSONS.length+' lessons finished. Nice work - try the Playground.</p>';
    h+=currentWorld()===2?glitchHomeHtml():goalHomeHtml();
    h+='<h2 class="section-head">Start here</h2><div class="quick-grid">'
      +'<section class="quick-card"><h3>1. Learn</h3><p class="muted">400 step-by-step lessons in 5 tracks, code in every lesson.</p><button type="button" data-nav-go="lessons">Go to Lessons</button></section>'
      +'<section class="quick-card"><h3>2. Build</h3><p class="muted">Free-code in the Playground, or use the VS Code-style Files workspace.</p><button type="button" data-nav-go="playground">Playground</button> <button type="button" data-nav-go="files">Files</button></section>'
      +'<section class="quick-card"><h3>3. Host &amp; share</h3><p class="muted">Publish a project you made so everyone can open, run and remix it. You need a free account to host.</p><button type="button" data-nav-go="projects">&#9733; Projects</button> <a href="https://discord.gg/VFmaDu8hnv" target="_blank" rel="noopener"><button type="button">CodeQuest Discord</button></a></section>'
      +'<section class="quick-card"><h3>4. Play</h3><p class="muted">Latest projects people have made.</p><div id="latest-projects">'+latestProjectsHtml()+'</div></section>'
      +'</div>';
    if(currentWorld()===1){h+='<h2 class="section-head" id="lessons-heading">Lessons</h2>';
    h+='<div class="lesson-search"><input type="search" id="lesson-search" placeholder="Search 400 lessons..." aria-label="Search lessons" value="'+esc(homeQuery)+'">'
      +'<select id="lesson-track-filter" aria-label="Filter by track"><option value="all">All tracks</option>'
      +TRACKS.map(function(t){return '<option value="'+t.id+'"'+(homeTrack===t.id?" selected":"")+'>'+esc(t.name)+'</option>';}).join("")+'</select></div>'
      +'<div class="grid">';
    TRACKS.forEach(function(t){
      if(homeTrack!=="all"&&homeTrack!==t.id)return;
      const lessons=LESSONS.filter(function(l){return l.track===t.id;});
      const q=homeQuery.trim().toLowerCase();
      const visible=lessons.filter(function(l){return !q||(l.title+" "+l.teach).toLowerCase().indexOf(q)>=0;});
      if(q&&!visible.length)return;
      const done=lessons.filter(function(l){return state.done[l.id];}).length;
      const open=!!openTracks[t.id]||!!q;
      h+='<section class="card"><h2>'+esc(t.name)+'</h2><p class="muted">'+esc(t.blurb)+'</p>'
        +'<div class="bar" role="progressbar" aria-label="'+esc(t.name)+' progress" aria-valuemin="0" aria-valuemax="'+lessons.length+'" aria-valuenow="'+done+'"><div style="width:'+(done/lessons.length*100)+'%\"></div></div>'
        +'<p class="muted">'+done+' / '+lessons.length+' lessons done</p>'
        +'<button type="button" data-track-toggle="'+t.id+'" aria-expanded="'+open+'">'+(open?"Hide lessons":"Show "+visible.length+" lessons")+'</button>';
      if(open){
        let lastTier="";
        h+='<ul class="lesson-list">';
        visible.forEach(function(l){
          const num=lessons.indexOf(l)+1,tier=tierName(num);
          if(tier!==lastTier){lastTier=tier;h+='<li class="tier-head">'+tier+'</li>';}
          h+='<li><button type="button" data-lesson="'+l.id+'"><span>'+num+'. '+esc(l.title)+'</span><span>'+(state.done[l.id]?'<span class="done">&#10003; done</span>':l.xp+' XP')+'</span></button></li>';
        });
        h+='</ul>';
      }
      h+='</section>';
    });
    h+='</div>';}
    app.innerHTML=h;
    const cb=document.getElementById("continue-btn");
    if(cb)cb.addEventListener("click",function(){showLesson(next.id);});
    app.querySelectorAll("[data-nav-go]").forEach(function(b){
      b.addEventListener("click",function(){goNav(b.getAttribute("data-nav-go"));});
    });
    wireGoalHome();wireGlitchHome();
    wireProjectCards(app);
    fetchHostedProjects().then(function(res){
      const el=document.getElementById("latest-projects");
      if(el&&res.hosted.length){el.innerHTML=latestProjectsHtml(res.hosted);wireProjectCards(el);}
    }).catch(function(){});
    const search=document.getElementById("lesson-search");
    if(search)search.addEventListener("input",function(e){
      homeQuery=e.target.value;showHome();
      const again=document.getElementById("lesson-search");
      if(again&&again.focus){again.focus();if(again.setSelectionRange)again.setSelectionRange(again.value.length,again.value.length);}
    });
    const filter=document.getElementById("lesson-track-filter");
    if(filter)filter.addEventListener("change",function(e){homeTrack=e.target.value;showHome();});
    app.querySelectorAll("[data-track-toggle]").forEach(function(b){
      b.addEventListener("click",function(){openTracks[b.getAttribute("data-track-toggle")]=!openTracks[b.getAttribute("data-track-toggle")];showHome();});
    });
    app.querySelectorAll("[data-lesson]").forEach(function(b){b.addEventListener("click",function(){showLesson(b.getAttribute("data-lesson"));});});
  }
  function showLesson(id){
    stopLoop();renderHeader();setActiveNav("lessons");
    const lesson=findAnyLesson(id);
    if(!lesson){showHome();return;}
    if(lesson.glitch&&!worldUnlocked(state.xp)){showNotFound();return;}
    if(lesson.glitch&&currentWorld()!==2){state.world=2;save();renderHeader();}
    const idx=LESSONS.indexOf(lesson);
    const track=TRACKS.find(function(t){return t.id===lesson.track;});
    const inTrack=(lesson.glitch?GLITCH_LESSONS:LESSONS).filter(function(l){return l.track===lesson.track;});
    const num=inTrack.indexOf(lesson)+1;
    app.innerHTML=
      '<p><button type="button" id="back-btn">&larr; All tracks</button></p>'
      +'<h1'+(lesson.glitch?' class="glitch-title"':'')+'>'+esc(track.name)+' '+num+': '+esc(lesson.title)+'</h1>'
      +'<p class="muted">'+lesson.xp+' XP'+(state.done[lesson.id]?' &middot; <span class="done">&#10003; finished</span>':' &middot; hints are free, viewing the solution first earns half XP')+'</p>'
      +'<div class="teach">'+esc(lesson.teach)+'</div>'
      +'<div class="split" id="lesson-work" style="margin-top:16px"><div>'
      +editorHtml("code-editor","Your code")
      +'<div class="row"><button class="primary" id="run-btn" type="button">Run</button>'
      +'<button id="check-btn" type="button">Check</button>'
      +'<button id="hint-btn" type="button">&#128161; Hint 1</button>'
      +'<button id="solution-btn" type="button">Show solution</button>'
      +'<button id="copy-code-btn" type="button">Copy code</button>'
      +'<button id="save-file-btn" type="button">Save to Files</button>'
      +'<button id="publish-lesson-btn" type="button">&#9733; Publish project</button>'
      +'</div>'
      +'<p id="lesson-file-msg" aria-live="polite"></p>'
      +'<div id="hint-box" hidden></div>'
      +'<div id="solution-box" hidden><h3>Solution</h3><p class="xp-note muted" id="solution-xp-note"></p><pre class="snippet" id="solution-pre"></pre>'
      +'<p id="solution-explain"></p>'
      +'<div class="row"><button id="copy-solution-btn" type="button">Copy solution</button>'
      +'<button id="load-solution-btn" type="button">Try it in editor</button>'
      +'<button id="hide-solution-btn" type="button">Hide solution</button></div></div>'
      +'<div id="check-box" aria-live="polite"></div>'
      +'</div><div><strong>Preview / output</strong><div style="margin-top:8px">'+previewHtml(lesson.track)+'</div></div></div>'
      +'<section class="card" style="margin-top:16px"><h2>Quick quiz</h2><p>'+esc(lesson.quiz.q)+'</p><div id="quiz-box">'
      +lesson.quiz.options.map(function(o,i){return '<button type="button" class="quiz-opt" data-quiz="'+i+'">'+esc(o)+'</button>';}).join("")
      +'</div><p id="quiz-feedback" aria-live="polite"></p></section>'
      +'<div class="row" style="margin-top:16px"><button class="good" id="finish-btn" type="button">'
      +(state.done[lesson.id]?"Practice again (+200 XP)":"Finish lesson")+'</button>'
      +(state.done[lesson.id]?'<button id="next-lesson-btn" type="button">Next lesson</button>':"")
      +'<span id="finish-feedback" aria-live="polite"></span></div>';
    const ta=document.getElementById("code-editor");
    ta.value=state.code[lesson.id]!==undefined?state.code[lesson.id]:lesson.starter;
    wireTab(ta);wireTouch();
    ta.addEventListener("input",function(){state.code[lesson.id]=ta.value;save();});
    document.getElementById("back-btn").addEventListener("click",showHome);
    function doRun(){state.code[lesson.id]=ta.value;save();runCode(lesson.track,ta.value,getEls());}
    function doCheck(){
      doRun();
      const results=checkLesson(lesson,ta.value,lastOutput);
      const passed=results.filter(function(r){return r.ok;}).length;
      document.getElementById("check-box").innerHTML='<h3>Checks: '+passed+' / '+results.length+' passed</h3><ul>'
        +results.map(function(r){return '<li class="'+(r.ok?"check-pass":"check-fail")+'">'+(r.ok?"&#10003;":"&#10007;")+' '+esc(r.label)+(r.ok?"":" - not yet, check the hint")+'</li>';}).join("")
        +'</ul>'+(passed===results.length?'<p class="check-pass">All checks pass. Hit Finish to earn '+xpForLesson(lesson,(state.help||{})[lesson.id],!!state.done[lesson.id])+' XP.</p>':"");
      return passed===results.length;
    }
    document.getElementById("run-btn").addEventListener("click",doRun);
    document.getElementById("check-btn").addEventListener("click",doCheck);
    const hints=lessonHints(lesson);
    function renderHints(){
      const used=((state.help||{})[lesson.id]||{}).hints||0;
      const box=document.getElementById("hint-box");
      const btn=document.getElementById("hint-btn");
      if(!used){box.hidden=true;btn.innerHTML="&#128161; Hint 1";return;}
      box.hidden=false;
      box.innerHTML=hints.slice(0,used).map(function(h){return '<h3>'+esc(h.title)+'</h3><p class="hint-text">'+esc(h.text)+'</p>';}).join("")
        +'<p class="xp-note muted">Hints never cost XP. '+(used<2?'Tap Hint 2 if you are still stuck.':'That is every hint - the solution is there if you need it (half XP).')+'</p>';
      btn.innerHTML=used<2?"&#128161; Hint 2":"&#128161; Hints shown";
      btn.disabled=used>=2;
    }
    document.getElementById("hint-btn").addEventListener("click",function(){
      state.help=recordHelp(state.help,lesson.id,"hint");save();renderHints();
    });
    renderHints();
    document.getElementById("solution-btn").addEventListener("click",function(){
      const box=document.getElementById("solution-box");
      if(!box.hidden){box.hidden=true;return;}
      const firstView=!(((state.help||{})[lesson.id]||{}).solution);
      state.help=recordHelp(state.help,lesson.id,"solution");save();
      box.hidden=false;
      document.getElementById("solution-pre").textContent=lesson.solution;
      document.getElementById("solution-explain").textContent=solutionExplanation(lesson);
      document.getElementById("solution-xp-note").textContent=state.done[lesson.id]
        ?"You already finished this lesson, so looking costs nothing."
        :"You viewed the solution before finishing, so this lesson earns half XP ("+xpForLesson(lesson,state.help[lesson.id],false)+" of "+lesson.xp+"). Read why it works, then type it yourself.";
      document.getElementById("solution-btn").textContent="Hide solution";
    });
    document.getElementById("hide-solution-btn").addEventListener("click",function(){
      document.getElementById("solution-box").hidden=true;
      document.getElementById("solution-btn").textContent="Show solution";
    });
    document.getElementById("copy-solution-btn").addEventListener("click",function(){
      copyText(lesson.solution,document.getElementById("lesson-file-msg"));
    });
    document.getElementById("copy-code-btn").addEventListener("click",function(){
      copyText(ta.value,document.getElementById("lesson-file-msg"));
    });
    document.getElementById("save-file-btn").addEventListener("click",function(){
      const ext={web:"html",python:"py",game:"js",chess:"js","3d":"js"}[lesson.track]||"txt";
      saveCodeToFiles(lesson.id+"."+ext,ta.value,document.getElementById("lesson-file-msg"));
    });
    document.getElementById("publish-lesson-btn").addEventListener("click",function(){
      openPublish({title:lesson.title,description:"Made in the "+track.name+" track.",type:lesson.track,code:ta.value});
    });
    document.getElementById("load-solution-btn").addEventListener("click",function(){
      state.help=recordHelp(state.help,lesson.id,"solution");
      ta.value=lesson.solution;state.code[lesson.id]=ta.value;save();doRun();
      document.getElementById("lesson-file-msg").textContent="Solution loaded - now change something in it and Run again to make it yours.";
    });
    app.querySelectorAll("[data-quiz]").forEach(function(btn){
      btn.addEventListener("click",function(){
        const pick=Number(btn.getAttribute("data-quiz"));
        const fb=document.getElementById("quiz-feedback");
        if(pick===lesson.quiz.answer){fb.innerHTML='<span class="check-pass">&#10003; Correct.</span> '+esc(lesson.quiz.explain);state.quiz[lesson.id]=true;save();}
        else fb.innerHTML='<span class="check-fail">&#10007; Not quite.</span> '+esc(lesson.quiz.explain)+" Try again.";
      });
    });
    function goNextLesson(){
      const list=lesson.glitch?GLITCH_LESSONS:LESSONS;
      const nextLesson=list[list.indexOf(lesson)+1];
      if(nextLesson)showLesson(nextLesson.id);else showHome();
    }
    const nextBtn=document.getElementById("next-lesson-btn");
    if(nextBtn)nextBtn.addEventListener("click",goNextLesson);
    document.getElementById("finish-btn").addEventListener("click",function(){
      if(!doCheck()){
        document.getElementById("finish-feedback").innerHTML='<span class="check-fail">Pass all the checks first - see the list above.</span>';
        return;
      }
      const wasDone=!!state.done[lesson.id];
      const earned=wasDone?200:xpForLesson(lesson,(state.help||{})[lesson.id],false);
      const oldXp=state.xp;
      state.done[lesson.id]=true;
      if(lesson.glitch)state.glitchXp=(state.glitchXp||0)+earned;
      state.xp+=earned;save();renderHeader();
      document.getElementById("finish-feedback").innerHTML='<span class="check-pass">+'+earned
        +" XP"+(wasDone?" practice":"")+'</span>';
      const info=levelUpInfo(oldXp,state.xp);
      if(info.leveledUp)showLevelUp(info);
      else if(!wasDone)goNextLesson();
    });
    doRun();
    window.scrollTo(0,0);
  }
  function showPlayground(){
    stopLoop();renderHeader();setActiveNav("playground");
    let current="web";
    app.innerHTML='<h1>Playground</h1><p class="muted">Free coding - nothing here affects XP. Code saves in this browser.</p>'
      +'<div class="tabs" role="tablist">'+TRACKS.map(function(t){return '<button type="button" role="tab" data-tab="'+t.id+'" aria-selected="'+(t.id===current)+'">'+esc(t.name)+'</button>';}).join("")+'</div>'
      +'<div class="split" id="pg-work"><div>'+editorHtml("pg-editor","Playground code")
      +'<div class="row"><button class="primary" id="pg-run" type="button">Run</button>'
      +'<button id="pg-copy" type="button">Copy code</button>'
      +'<button id="pg-save-file" type="button">Save to Files</button>'
      +'<button id="pg-publish" type="button">&#9733; Publish project</button>'
      +'</div>'
      +'<p id="pg-file-msg" aria-live="polite"></p></div>'
      +'<div><strong>Preview / output</strong><div id="pg-preview" style="margin-top:8px"></div></div></div>';
    const ta=document.getElementById("pg-editor");wireTab(ta);
    function setTab(id){
      current=id;stopLoop();
      app.querySelectorAll("[data-tab]").forEach(function(b){b.setAttribute("aria-selected",b.getAttribute("data-tab")===id?"true":"false");});
      ta.value=state.playground[id]!==undefined?state.playground[id]:PLAYGROUND_STARTERS[id];
      document.getElementById("pg-preview").innerHTML=previewHtml(id);
      wireTouch();
      runCode(id,ta.value,getEls());
    }
    ta.addEventListener("input",function(){state.playground[current]=ta.value;save();});
    app.querySelectorAll("[data-tab]").forEach(function(b){b.addEventListener("click",function(){setTab(b.getAttribute("data-tab"));});});
    document.getElementById("pg-run").addEventListener("click",function(){state.playground[current]=ta.value;save();runCode(current,ta.value,getEls());});
    document.getElementById("pg-copy").addEventListener("click",function(){copyText(ta.value,document.getElementById("pg-file-msg"));});
    document.getElementById("pg-save-file").addEventListener("click",function(){
      const ext={web:"html",python:"py",game:"js",chess:"js","3d":"js"}[current]||"txt";
      saveCodeToFiles("playground-"+current+"."+ext,ta.value,document.getElementById("pg-file-msg"));
    });
    document.getElementById("pg-publish").addEventListener("click",function(){
      openPublish({title:"My "+current+" project",description:"",type:current,code:ta.value});
    });
    setTab("web");
    window.scrollTo(0,0);
  }

  function downloadBlob(blob,name){
    const url=URL.createObjectURL(blob);
    const a=document.createElement("a");a.href=url;a.download=name;
    document.body.appendChild(a);a.click();a.remove();
    setTimeout(function(){URL.revokeObjectURL(url);},2000);
  }
  let openTabs=[],activeFileId=null,dirtyFiles={},collapsedFolders={},explorerOpen=(typeof currentDevice!=="undefined"?currentDevice.layout!=="phone":!isCompactMobile(typeof window!=="undefined"?window.innerWidth:0)),quickOpen=false;
  function showFiles(selectedId,query){
    stopLoop();renderHeader();setActiveNav("files");ensureFiles();
    query=query||"";
    const files=state.files.slice().sort(function(a,b){
      return (a.folder+"/"+a.name).localeCompare(b.folder+"/"+b.name);
    });
    if(selectedId&&files.some(function(f){return f.id===selectedId;}))activeFileId=selectedId;
    if(!activeFileId||!files.some(function(f){return f.id===activeFileId;}))activeFileId=files.length?files[0].id:null;
    if(activeFileId&&openTabs.indexOf(activeFileId)<0)openTabs.push(activeFileId);
    openTabs=openTabs.filter(function(id){return files.some(function(f){return f.id===id;});});
    const selected=files.find(function(f){return f.id===activeFileId;})||null;
    const visible=files.filter(function(f){
      return !query||(f.folder+"/"+f.name).toLowerCase().indexOf(query.toLowerCase())>=0;
    });
    // Explorer tree grouped by folder
    const folders=[];
    visible.forEach(function(f){if(folders.indexOf(f.folder)<0)folders.push(f.folder);});
    let treeHtml="";
    folders.forEach(function(folder){
      const collapsed=!!collapsedFolders[folder]&&!query;
      treeHtml+='<li><button type="button" class="vs-folder" data-folder-toggle="'+esc(folder)+'">'+(collapsed?"&#9656;":"&#9662;")+' '+esc(folder?folder+"/":"(root)")+'</button></li>';
      if(!collapsed)visible.filter(function(f){return f.folder===folder;}).forEach(function(f){
        treeHtml+='<li><button type="button" class="vs-file" data-file="'+f.id+'" data-file-menu="'+f.id+'" aria-current="'+(selected&&f.id===selected.id)+'">'
          +'<span class="vs-icon">'+esc(fileIcon(f.name))+'</span><span>'+esc(f.name)+(dirtyFiles[f.id]?" &#9679;":"")+'</span></button></li>';
      });
    });
    if(!visible.length)treeHtml='<li class="muted">No files match. Create or upload one.</li>';
    const tabsHtml=openTabs.map(function(id){
      const f=files.find(function(x){return x.id===id;});
      if(!f)return "";
      return '<span class="vs-tab" role="tab" aria-selected="'+(id===activeFileId)+'">'
        +'<button type="button" data-tab-file="'+id+'" style="border:none;background:none;padding:4px 2px">'
        +'<span class="vs-icon">'+esc(fileIcon(f.name))+'</span> '+esc(f.name)+(dirtyFiles[id]?' <span aria-label="unsaved changes">&#9679;</span>':"")+'</button>'
        +'<button type="button" class="close" data-close-tab="'+id+'" aria-label="Close '+esc(f.name)+'">&#10005;</button></span>';
    }).join("");
    const runTrack=selected?({html:"web",css:"web",js:"3d",py:"python",txt:"web",json:"web",md:"web"}[fileExt(selected.name)]||"web"):"web";
    const lineCount=selected?selected.content.split("\n").length:0;
    const gutter=selected?Array.from({length:lineCount},function(_,i){return i+1;}).join("\n"):"";
    app.innerHTML='<h1>Files</h1><p class="muted">VS Code-style workspace: Explorer, editor tabs, line numbers, syntax highlighting, quick open (Ctrl+P), save (Ctrl+S). Right-click or long-press a file for rename, duplicate, download and delete. Files save only in this browser.</p>'
      +'<p><button type="button" id="toggle-explorer">'+(explorerOpen?"Hide Explorer":"Show Explorer")+'</button> '
      +'<button type="button" id="quick-open-btn">Quick Open (Ctrl+P)</button> '
      +'</p>'
      +'<div class="vscode" id="files-work">'
      +'<aside class="vs-explorer'+(explorerOpen?"":" vs-hidden")+'" aria-label="Explorer"><h2>EXPLORER</h2>'
      +'<div class="vs-toolbar"><button type="button" id="new-file-btn" title="New file">New File</button>'
      +'<button type="button" id="new-folder-btn" title="New folder">New Folder</button>'
      +'<label class="muted">Upload <input type="file" id="upload-files" multiple aria-label="Upload files"></label>'
      +'<button type="button" id="export-zip-btn">Export all (.zip)</button></div>'
      +'<div class="row"><input type="text" id="new-file-name" placeholder="my-game" aria-label="New file name" style="flex:1;min-width:90px">'
      +'<select id="new-file-type" aria-label="File type">'+FILE_TYPES.map(function(t){return '<option value="'+t+'">.'+t+'</option>';}).join("")+'</select>'
      +'<input type="text" id="new-file-folder" placeholder="folder" aria-label="Folder (optional)" style="flex:1;min-width:70px">'
      +'<button class="primary" id="create-file-btn" type="button">Create file</button></div>'
      +'<input type="search" id="file-search" placeholder="Search files" aria-label="Search files" value="'+esc(query)+'" style="width:100%">'
      +'<ul class="vs-tree">'+treeHtml+'</ul>'
      +'<p id="files-msg" aria-live="polite"></p></aside>'
      +'<section class="vs-main" aria-label="Editor">'
      +'<div class="vs-tabs" role="tablist">'+(tabsHtml||'<span class="muted" style="padding:8px">No open files</span>')+'</div>'
      +(selected
        ? '<div class="vs-crumb">'+esc(selected.folder?selected.folder+" / ":"")+esc(selected.name)
          +' &middot; <label>Run as <select id="file-run-track" aria-label="Run as">'
          +TRACKS.map(function(t){return '<option value="'+t.id+'"'+(t.id===runTrack?" selected":"")+'>'+esc(t.name)+'</option>';}).join("")
          +'</select></label> <button type="button" id="file-run" class="primary">Run</button>'
          +' <button type="button" id="file-save">Save (Ctrl+S)</button>'
          +' <button type="button" id="file-publish">&#9733; Publish project</button>'
          +' <span id="file-msg" aria-live="polite"></span></div>'
          +'<div class="vs-editor-wrap"><div class="vs-gutter" id="vs-gutter" aria-hidden="true">'+gutter+'</div>'
          +'<div class="vs-code"><pre class="vs-highlight" id="vs-highlight" aria-hidden="true">'+highlightCode(selected.content)+'</pre>'
          +'<textarea id="file-editor" spellcheck="false" aria-label="File contents: '+esc(selected.name)+'"></textarea></div></div>'
          +'<div class="vs-run"><strong>Run / preview panel</strong><div id="file-preview" style="margin-top:8px"><p class="muted">Press Run to preview this file here.</p></div></div>'
          +'<div class="vs-status"><span>Coding Platform</span><span>'+esc(fileExt(selected.name).toUpperCase())+'</span>'
          +'<span id="vs-lines">'+lineCount+' lines</span><span id="vs-saved">'+(dirtyFiles[selected.id]?"Unsaved changes":"Saved")+'</span>'
          +'<span>Ctrl+S save &middot; Ctrl+P quick open</span></div>'
        : '<p class="muted" style="padding:16px">No file selected. Create or upload one in the Explorer.</p>')
      +'</section></div>'
      +(quickOpen?'<div class="vs-quick" id="vs-quick"><div class="vs-quick-box"><h2>Quick Open</h2>'
        +'<input type="search" id="quick-open-input" placeholder="Type a file name..." aria-label="Quick open file" style="width:100%">'
        +'<div id="quick-open-list">'+files.map(function(f){
            return '<button type="button" data-quick-file="'+f.id+'"><span class="vs-icon">'+esc(fileIcon(f.name))+'</span> '+esc((f.folder?f.folder+"/":"")+f.name)+'</button>';
          }).join("")+'</div>'
        +'<button type="button" id="quick-close">Close (Esc)</button></div></div>':"");
    const msg=document.getElementById("files-msg");
    function createFromInputs(folderOnly){
      const base=(document.getElementById("new-file-name").value.trim()||"untitled");
      const type=document.getElementById("new-file-type").value;
      let folder=document.getElementById("new-file-folder").value;
      if(folderOnly&&!folder)folder=base;
      const starter=type==="html"?PLAYGROUND_STARTERS.web:type==="py"?PLAYGROUND_STARTERS.python:type==="js"?PLAYGROUND_STARTERS["3d"]:"";
      const file=makeFile(base.replace(/\.[a-z0-9]+$/i,"")+"."+type,folder,starter);
      state.files=addFile(state.files,file);save();
      showFiles(state.files[state.files.length-1].id,query);
    }
    document.getElementById("create-file-btn").addEventListener("click",function(){createFromInputs(false);});
    document.getElementById("new-file-btn").addEventListener("click",function(){document.getElementById("new-file-name").focus();});
    document.getElementById("new-folder-btn").addEventListener("click",function(){createFromInputs(true);});
    document.getElementById("toggle-explorer").addEventListener("click",function(){explorerOpen=!explorerOpen;showFiles(activeFileId,query);});
    document.getElementById("quick-open-btn").addEventListener("click",function(){quickOpen=true;showFiles(activeFileId,query);});
    document.getElementById("upload-files").addEventListener("change",function(e){
      const chosen=Array.prototype.slice.call(e.target.files||[]);
      if(!chosen.length)return;
      let pending=chosen.length,lastId=null;
      chosen.forEach(function(chosenFile){
        const reader=new FileReader();
        reader.onload=function(){
          state.files=addFile(state.files,makeFile(chosenFile.name,"",String(reader.result||"")));
          lastId=state.files[state.files.length-1].id;save();
          if(--pending===0)showFiles(lastId,query);
        };
        reader.onerror=function(){if(--pending===0)showFiles(lastId,query);};
        reader.readAsText(chosenFile);
      });
    });
    document.getElementById("export-zip-btn").addEventListener("click",function(){
      downloadBlob(new Blob([zipBytes(state.files)],{type:"application/zip"}),"coding-platform-files.zip");
      if(msg)msg.textContent="Exported "+state.files.length+" files as coding-platform-files.zip";
    });
    const searchEl=document.getElementById("file-search");
    searchEl.addEventListener("input",function(e){
      showFiles(activeFileId,e.target.value);
      const again=document.getElementById("file-search");
      again.focus();again.setSelectionRange(again.value.length,again.value.length);
    });
    app.querySelectorAll("[data-folder-toggle]").forEach(function(b){
      b.addEventListener("click",function(){
        const folder=b.getAttribute("data-folder-toggle");
        collapsedFolders[folder]=!collapsedFolders[folder];showFiles(activeFileId,query);
      });
    });
    function openFile(id){activeFileId=id;if(openTabs.indexOf(id)<0)openTabs.push(id);quickOpen=false;showFiles(id,query);}
    app.querySelectorAll("[data-file]").forEach(function(b){
      b.addEventListener("click",function(){openFile(b.getAttribute("data-file"));});
      b.addEventListener("contextmenu",function(e){e.preventDefault();showFileMenu(b.getAttribute("data-file"),e.clientX,e.clientY);});
      let pressTimer=null;
      b.addEventListener("pointerdown",function(e){pressTimer=setTimeout(function(){showFileMenu(b.getAttribute("data-file"),e.clientX,e.clientY);},600);});
      b.addEventListener("pointerup",function(){clearTimeout(pressTimer);});
      b.addEventListener("pointerleave",function(){clearTimeout(pressTimer);});
    });
    app.querySelectorAll("[data-tab-file]").forEach(function(b){
      b.addEventListener("click",function(){openFile(b.getAttribute("data-tab-file"));});
    });
    app.querySelectorAll("[data-close-tab]").forEach(function(b){
      b.addEventListener("click",function(){
        const id=b.getAttribute("data-close-tab");
        if(dirtyFiles[id]&&!window.confirm("Close with unsaved changes?"))return;
        openTabs=openTabs.filter(function(x){return x!==id;});
        if(activeFileId===id)activeFileId=openTabs[openTabs.length-1]||null;
        showFiles(activeFileId,query);
      });
    });
    function showFileMenu(id,x,y){
      const old=document.getElementById("vs-context-menu");if(old)old.remove();
      const f=state.files.find(function(v){return v.id===id;});if(!f)return;
      const menu=document.createElement("div");
      menu.id="vs-context-menu";menu.className="vs-menu";
      menu.style.left=Math.min(x,window.innerWidth-190)+"px";menu.style.top=y+"px";
      menu.innerHTML='<button type="button" data-menu="open">Open</button>'
        +'<button type="button" data-menu="rename">Rename / move...</button>'
        +'<button type="button" data-menu="duplicate">Duplicate</button>'
        +'<button type="button" data-menu="download">Download</button>'
        +'<button type="button" data-menu="copy">Copy code</button>'
        +'<button type="button" data-menu="delete">Delete</button>';
      document.body.appendChild(menu);
      menu.querySelectorAll("[data-menu]").forEach(function(btn){
        btn.addEventListener("click",function(){
          const action=btn.getAttribute("data-menu");menu.remove();
          if(action==="open")openFile(id);
          else if(action==="rename"){
            const name=window.prompt("File name",f.name);if(name===null)return;
            const folder=window.prompt("Folder (blank for root)",f.folder);if(folder===null)return;
            state.files=renameFile(state.files,id,name,folder);save();showFiles(id,query);
          }
          else if(action==="duplicate"){
            state.files=duplicateFile(state.files,id);save();
            showFiles(state.files[state.files.length-1].id,query);
          }
          else if(action==="download")downloadBlob(new Blob([f.content],{type:"text/plain;charset=utf-8"}),f.name);
          else if(action==="copy")copyText(f.content,msg);
          else if(action==="delete"){
            if(!window.confirm("Delete "+f.name+"? This cannot be undone."))return;
            state.files=deleteFile(state.files,id);
            openTabs=openTabs.filter(function(v){return v!==id;});
            if(activeFileId===id)activeFileId=openTabs[openTabs.length-1]||null;
            save();showFiles(activeFileId,query);
          }
        });
      });
      setTimeout(function(){
        document.addEventListener("click",function closeMenu(){menu.remove();document.removeEventListener("click",closeMenu);});
      },0);
    }
    if(quickOpen){
      const input=document.getElementById("quick-open-input");
      if(input){input.focus();
        input.addEventListener("input",function(){
          const q=input.value.toLowerCase();
          app.querySelectorAll("[data-quick-file]").forEach(function(b){
            b.style.display=b.textContent.toLowerCase().indexOf(q)>=0?"":"none";
          });
        });
        input.addEventListener("keydown",function(e){
          if(e.key==="Enter"){
            const first=Array.prototype.find.call(app.querySelectorAll("[data-quick-file]"),function(b){return b.style.display!=="none";});
            if(first)openFile(first.getAttribute("data-quick-file"));
          }
        });
      }
      document.getElementById("quick-close").addEventListener("click",function(){quickOpen=false;showFiles(activeFileId,query);});
      app.querySelectorAll("[data-quick-file]").forEach(function(b){
        b.addEventListener("click",function(){openFile(b.getAttribute("data-quick-file"));});
      });
    }
    if(selected){
      const ta=document.getElementById("file-editor");
      ta.value=selected.content;wireTab(ta);
      const fileMsg=document.getElementById("file-msg");
      const highlight=document.getElementById("vs-highlight");
      const gutterEl=document.getElementById("vs-gutter");
      function syncEditor(){
        highlight.innerHTML=highlightCode(ta.value);
        highlight.scrollTop=ta.scrollTop;highlight.scrollLeft=ta.scrollLeft;
        const lines=ta.value.split("\n").length;
        gutterEl.textContent=Array.from({length:lines},function(_,i){return i+1;}).join("\n");
        gutterEl.scrollTop=ta.scrollTop;
        document.getElementById("vs-lines").textContent=lines+" lines";
      }
      ta.addEventListener("scroll",syncEditor);
      ta.addEventListener("input",function(){
        dirtyFiles[selected.id]=true;
        document.getElementById("vs-saved").textContent="Unsaved changes";
        syncEditor();
      });
      function persist(){
        state.files=state.files.map(function(f){
          return f.id===selected.id?Object.assign({},f,{content:ta.value,updated:Date.now()}):f;
        });
        delete dirtyFiles[selected.id];
        save();
        document.getElementById("vs-saved").textContent="Saved";
      }
      document.getElementById("file-save").addEventListener("click",function(){persist();fileMsg.textContent="Saved "+selected.name+".";showFiles(selected.id,query);});
      document.getElementById("file-publish").addEventListener("click",function(){
        persist();
        openPublish({title:selected.name.replace(/\.[a-z0-9]+$/i,"").replace(/[-_]+/g," "),description:"",type:document.getElementById("file-run-track").value,code:ta.value});
      });
      document.getElementById("file-run").addEventListener("click",function(){
        persist();
        const track=document.getElementById("file-run-track").value;
        document.getElementById("file-preview").innerHTML=previewHtml(track);
        wireTouch();
        runCode(track,ta.value,getEls());
      });
      document.onkeydown=function(e){
        if(!document.getElementById("file-editor"))return;
        if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="s"){
          e.preventDefault();persist();fileMsg.textContent="Saved "+selected.name+".";showFiles(selected.id,query);
        }
        if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="p"){
          e.preventDefault();quickOpen=true;showFiles(activeFileId,query);
        }
        if(e.key==="Escape"&&quickOpen){quickOpen=false;showFiles(activeFileId,query);}
      };
      syncEditor();
    }
  }

  /* ================= Projects: host + list ================= */
  const FIRESTORE_BASE="https://firestore.googleapis.com/v1/projects/blox-b273c/databases/(default)/documents";
  let hostedProjects=[],hostingStatus="unknown",publishDraft=null,projectCache={};
  let projQuery="",projType="all",projSort="newest";
  const viewedProjects={};
  let suppressHashRoute=false;
  function pushHash(hash){
    if(typeof location==="undefined")return;
    if(location.hash===hash)return;
    try{history.pushState(null,"",hash);return;}catch(e){}
    suppressHashRoute=true;location.hash=hash;
    setTimeout(function(){suppressHashRoute=false;},0);
  }
  function clearHash(){
    if(typeof location==="undefined"||!location.hash)return;
    try{history.pushState(null,"",location.pathname+location.search);return;}catch(e){}
    suppressHashRoute=true;location.hash="";
    setTimeout(function(){suppressHashRoute=false;},0);
  }
  function goHome(){clearHash();showHome();}
  function goNav(name,skipHash){
    if(!skipHash)pushHash(name==="home"?"#/":"#/"+name);
    if(name==="home")showHome();
    else if(name==="lessons"){showHome();setActiveNav("lessons");
      const el=document.getElementById(currentWorld()===2?"world2-section":"lessons-heading");
      if(el&&el.scrollIntoView)el.scrollIntoView();}
    else if(name==="projects")showProjects();
    else if(name==="files")showFiles();
    else if(name==="playground")showPlayground();
    else if(name==="cheats")showCheats();
    else if(name==="account")showAccount();
    else if(name==="recover")showRecover();
    else if(name==="status")showStatus();
    else if(name==="settings")showSettings();
    else if(name==="goal"){showHome();
      const el=document.getElementById("goal-section");
      if(el&&el.scrollIntoView)el.scrollIntoView();}
    else if(name==="privacy")showLegal("privacy");
    else if(name==="terms")showLegal("terms");
  }
  function allProjects(extraHosted){
    const hosted=extraHosted||hostedProjects;
    const list=hosted.concat(state.projectsLocal||[],EXAMPLE_PROJECTS);
    list.forEach(function(p){projectCache[p.id]=p;});
    return list;
  }
  function authorLinkHtml(author,example){
    const name=String(author||"Coder");
    if(example||!/^[A-Za-z0-9_-]{2,30}$/.test(name))return usernameHtml(name);
    return '<a class="author-link" href="'+profileHash(name)+'" data-user-link="'+esc(name)+'">'+usernameHtml(name)+'</a>';
  }
  function projectDate(p){
    const d=new Date(p.createdAt||0);
    return isNaN(d.getTime())?"":d.toLocaleDateString();
  }
  function projectBadge(p){
    if(p.example)return '<span class="badge">Example</span>';
    if(p.hosted)return '<span class="badge hosted">Hosted</span>';
    return '<span class="badge local">On this device only</span>';
  }
  function projectCardHtml(p){
    return '<article class="proj-card"><h3><a href="'+projectHash(p.id)+'" data-proj-link="'+esc(p.id)+'">'+esc(p.title)+'</a></h3>'
      +'<div><span class="badge">'+esc(PROJECT_TYPE_NAMES[p.type]||p.type)+'</span> '+projectBadge(p)+'</div>'
      +'<p class="muted">'+esc(p.description||"No description.")+'</p>'
      +'<p class="proj-meta">by '+authorLinkHtml(p.author,p.example)+(projectDate(p)?" &middot; "+esc(projectDate(p)):"")
      +' &middot; &#10084; '+(p.likes||0)+' &middot; &#128065; '+(p.views||0)+'</p>'
      +'<div class="row"><button class="primary" type="button" data-proj-open="'+esc(p.id)+'">Open / Run</button>'
      +'<button type="button" data-proj-copy="'+esc(p.id)+'">Copy code</button>'
      +'<button type="button" data-proj-remix="'+esc(p.id)+'">Remix to Files</button>'
      +'<button type="button" data-proj-like="'+esc(p.id)+'">Like</button>'
      +'<button type="button" data-proj-share="'+esc(p.id)+'">Copy link</button>'
      +'<button type="button" data-proj-report="'+esc(p.id)+'">Report</button>'
      +((!p.example&&(state.projectOwners[p.id]||!p.hosted||(typeof auth!=="undefined"&&auth&&p.authorUid&&p.authorUid===auth.uid)))?'<button type="button" data-proj-delete="'+esc(p.id)+'">Delete</button>':"")
      +'</div><p class="proj-msg" data-proj-msg="'+esc(p.id)+'" aria-live="polite"></p></article>';
  }
  function latestProjectsHtml(extraHosted){
    const latest=sortProjects(allProjects(extraHosted),"newest").slice(0,3);
    if(!latest.length)return '<p class="muted">No projects yet - publish the first one.</p>';
    return latest.map(function(p){
      return '<p><button type="button" data-proj-open="'+esc(p.id)+'">'+esc(p.title)+'</button> '
        +'<span class="proj-meta">by '+authorLinkHtml(p.author,p.example)+'</span></p>';
    }).join("");
  }
  function shareUrl(id){
    const base=(typeof location!=="undefined"&&location.href)?location.href.split("#")[0]:"";
    return base+projectHash(id);
  }
  function randomToken(){
    let out="";
    try{
      const arr=new Uint8Array(16);crypto.getRandomValues(arr);
      arr.forEach(function(b){out+=("0"+b.toString(16)).slice(-2);});
    }catch(e){while(out.length<32)out+=Math.floor(Math.random()*16).toString(16);}
    return out;
  }
  function fsFetch(path,opts){
    if(typeof fetch==="undefined")return Promise.reject(new Error("offline"));
    return fetch(FIRESTORE_BASE+path,opts||{}).then(function(res){
      if(!res.ok){const err=new Error("HTTP "+res.status);err.status=res.status;throw err;}
      return res.json().catch(function(){return {};});
    });
  }
  function fetchHostedProjects(){
    return fsFetch("/codingProjects?pageSize=100").then(function(data){
      hostedProjects=(data.documents||[]).map(decodeFirestoreDoc).filter(function(p){return p&&!p.deleted;});
      hostingStatus="on";
      return {hosted:hostedProjects,status:"on"};
    }).catch(function(err){
      hostingStatus=err&&err.status===403?"pending":"offline";
      return {hosted:[],status:hostingStatus};
    });
  }
  function patchCounter(p,field){
    if(!p.hosted)return Promise.resolve();
    const fields={};fields[field]={integerValue:String((p[field]||0))};
    return fsFetch("/codingProjects/"+encodeURIComponent(p.id)+"?updateMask.fieldPaths="+field,{
      method:"PATCH",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({fields:fields})
    }).catch(function(){});
  }
  function saveLocalProject(p){
    state.projectsLocal=state.projectsLocal||[];
    state.projectsLocal.push(p);save();
  }
  function openPublish(draft){
    publishDraft=draft||{};
    showProjects(true);
  }
  function currentUsername(){return (typeof cloudUser!=="undefined"&&cloudUser&&cloudUser.username)||state.authorName||"Coder";}
  function wireProjectCards(root){
    if(!root||!root.querySelectorAll)return;
    function msg(id,text){
      const el=root.querySelector('[data-proj-msg="'+id+'"]')||document.querySelector('[data-proj-msg="'+id+'"]');
      if(el)el.textContent=text;
    }
    root.querySelectorAll("[data-proj-open]").forEach(function(b){
      b.addEventListener("click",function(){
        const p=projectCache[b.getAttribute("data-proj-open")];
        if(p)showProject(p);
      });
    });
    root.querySelectorAll("[data-proj-copy]").forEach(function(b){
      b.addEventListener("click",function(){
        const p=projectCache[b.getAttribute("data-proj-copy")];
        if(p)copyText(p.code,null),msg(p.id,"Code copied.");
      });
    });
    root.querySelectorAll("[data-proj-remix]").forEach(function(b){
      b.addEventListener("click",function(){
        const p=projectCache[b.getAttribute("data-proj-remix")];
        if(!p)return;
        const ext={web:"html",python:"py",game:"js",chess:"js","3d":"js"}[p.type]||"txt";
        const name=p.title.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"")||"project";
        saveCodeToFiles(name+"."+ext,p.code,null);
        msg(p.id,"Remixed into Files - open the Files tab to edit it.");
      });
    });
    root.querySelectorAll("[data-proj-like]").forEach(function(b){
      b.addEventListener("click",function(){
        const p=projectCache[b.getAttribute("data-proj-like")];
        if(!p)return;
        if(state.likedProjects[p.id]){msg(p.id,"You already liked this project.");return;}
        state.likedProjects[p.id]=true;p.likes=(p.likes||0)+1;save();
        patchCounter(p,"likes");
        msg(p.id,"Liked. Likes: "+p.likes);
      });
    });
    root.querySelectorAll("[data-proj-share]").forEach(function(b){
      b.addEventListener("click",function(){
        const p=projectCache[b.getAttribute("data-proj-share")];
        if(!p)return;
        copyText(shareUrl(p.id),null);
        msg(p.id,p.hosted?"Project link copied: "+shareUrl(p.id):"Link copied, but this project is on this device only, so the link only works here.");
      });
    });
    root.querySelectorAll("[data-proj-report]").forEach(function(b){
      b.addEventListener("click",function(){
        const p=projectCache[b.getAttribute("data-proj-report")];
        if(!p)return;
        if(state.reportedProjects[p.id]){msg(p.id,"Already reported from this device.");return;}
        state.reportedProjects[p.id]=true;p.reports=(p.reports||0)+1;save();
        patchCounter(p,"reports");
        if(typeof auth!=="undefined"&&auth&&auth.uid&&typeof cloudFetch==="function"){
          cloudFetch("/codingReports",{method:"POST",headers:{"Content-Type":"application/json"},
            body:JSON.stringify(encodeModerationReport({reporterUid:auth.uid,targetType:"project",
              targetId:p.id,targetUsername:p.author||"",reason:"Project reported from the site"}))}).catch(function(){});
        }
        msg(p.id,"Reported. Thanks for flagging it - reports are checked and rule-breaking accounts get banned.");
      });
    });
    root.querySelectorAll("[data-proj-delete]").forEach(function(b){
      b.addEventListener("click",function(){
        const p=projectCache[b.getAttribute("data-proj-delete")];
        if(!p||!window.confirm("Delete project \""+p.title+"\"?"))return;
        if(!p.hosted){
          state.projectsLocal=(state.projectsLocal||[]).filter(function(x){return x.id!==p.id;});
          delete state.projectOwners[p.id];save();showProjects();
          return;
        }
        const token=state.projectOwners[p.id];
        fsFetch("/codingProjects/"+encodeURIComponent(p.id)+"?updateMask.fieldPaths=deleted&updateMask.fieldPaths=deleteProof",{
          method:"PATCH",headers:{"Content-Type":"application/json"},
          body:JSON.stringify({fields:{deleted:{booleanValue:true},deleteProof:{stringValue:token||""}}})
        }).then(function(){
          hostedProjects=hostedProjects.filter(function(x){return x.id!==p.id;});
          delete state.projectOwners[p.id];save();showProjects();
        }).catch(function(err){
          msg(p.id,"Delete failed ("+(err&&err.status?err.status:"offline")+"). It may already be deleted - refresh the list.");
        });
      });
    });
  }
  function showProjects(focusPublish){
    stopLoop();renderHeader();setActiveNav("projects");
    const draft=publishDraft||{};
    app.innerHTML='<h1>&#9733; Projects</h1>'
      +'<p class="muted">Projects people have made. Open one to run it, copy the code, or remix it into your Files. Publish your own below.</p>'
      +'<p id="hosting-status" aria-live="polite"></p>'
      +(canHostProjects(typeof auth!=="undefined"?auth:null,typeof cloudUser!=="undefined"?cloudUser:null)
        ?'<section class="card"><h2>Publish your project</h2><p class="muted">Hosting as <strong>'+usernameHtml(currentUsername())+'</strong></p>'
        :'<section class="card"><h2>Publish your project</h2><p>'+esc(publishGateText(typeof auth!=="undefined"?auth:null,typeof cloudUser!=="undefined"?cloudUser:null))+'</p><div class="row">'
          +((typeof auth!=="undefined"&&auth&&auth.uid)
            ?'<button class="primary" type="button" id="pub-resend-verify">Resend verification email</button><button type="button" id="pub-check-verify">I verified - check again</button>'
            :'<button class="primary" type="button" id="pub-signup">Sign up / Log in to host</button>')
          +'</div><p class="muted" id="pub-verify-msg" aria-live="polite">Your draft below is saved while you sign up.</p>')
      +'<div class="publish-form">'
      +'<label>Title <input type="text" id="pub-title" maxlength="80" value="'+esc(draft.title||"")+'" placeholder="My awesome game"></label>'
      +'<label>Author (your username) <input type="text" id="pub-author" maxlength="40" readonly value="'+esc(canHostProjects(typeof auth!=="undefined"?auth:null,typeof cloudUser!=="undefined"?cloudUser:null)?currentUsername():"Log in to host")+'"></label>'
      +'<label>Description <input type="text" id="pub-desc" maxlength="300" value="'+esc(draft.description||"")+'" placeholder="What does it do?"></label>'
      +'<label>Type <select id="pub-type">'+PROJECT_TYPES.map(function(t){
          return '<option value="'+t+'"'+(draft.type===t?" selected":"")+'>'+esc(PROJECT_TYPE_NAMES[t])+'</option>';
        }).join("")+'</select></label>'
      +'<label>Code <textarea class="editor" id="pub-code" spellcheck="false" placeholder="Paste or write your code here">'+esc(draft.code||"")+'</textarea></label>'
      +'<div class="row"><button class="primary" id="pub-btn" type="button">'+(canHostProjects(typeof auth!=="undefined"?auth:null,typeof cloudUser!=="undefined"?cloudUser:null)?"&#9733; Publish project":((typeof auth!=="undefined"&&auth&&auth.uid)?"Verify email to host":"Sign up / Log in to host"))+'</button></div>'
      +'<p id="pub-msg" aria-live="polite"></p></div></section>'
      +'<h2 class="section-head">What people have made</h2>'
      +'<div class="lesson-search"><input type="search" id="proj-search" placeholder="Search projects..." aria-label="Search projects" value="'+esc(projQuery)+'">'
      +'<select id="proj-type-filter" aria-label="Filter by type"><option value="all">All types</option>'
      +PROJECT_TYPES.map(function(t){return '<option value="'+t+'"'+(projType===t?" selected":"")+'>'+esc(PROJECT_TYPE_NAMES[t])+'</option>';}).join("")
      +'</select><select id="proj-sort" aria-label="Sort projects">'
      +'<option value="newest"'+(projSort==="newest"?" selected":"")+'>Newest</option>'
      +'<option value="liked"'+(projSort==="liked"?" selected":"")+'>Most liked</option>'
      +'<option value="views"'+(projSort==="views"?" selected":"")+'>Most viewed</option></select></div>'
      +'<div id="projects-list"></div>';
    function renderList(){
      const list=sortProjects(filterProjects(allProjects(),projQuery,projType),projSort);
      const el=document.getElementById("projects-list");
      el.innerHTML=list.length?'<div class="proj-grid">'+list.map(projectCardHtml).join("")+'</div>'
        :'<p class="muted">No projects match. Publish the first one above.</p>';
      wireProjectCards(el);
    }
    function renderStatus(){
      const el=document.getElementById("hosting-status");
      if(!el)return;
      if(hostingStatus==="on")el.innerHTML='<span class="badge hosted">Hosting on</span> <span class="muted">Published projects are hosted for everyone.</span>';
      else if(hostingStatus==="pending")el.innerHTML='<span class="badge local">Hosting pending</span> <span class="muted">Project hosting is not switched on yet, so publishing saves on this device only for now.</span>';
      else if(hostingStatus==="offline")el.innerHTML='<span class="badge local">Offline</span> <span class="muted">Could not reach project hosting, so publishing saves on this device only for now.</span>';
      else el.textContent="Checking project hosting...";
    }
    renderList();renderStatus();
    fetchHostedProjects().then(function(){renderStatus();renderList();});
    document.getElementById("proj-search").addEventListener("input",function(e){projQuery=e.target.value;renderList();});
    document.getElementById("proj-type-filter").addEventListener("change",function(e){projType=e.target.value;renderList();});
    document.getElementById("proj-sort").addEventListener("change",function(e){projSort=e.target.value;renderList();});
    const resendBtn=document.getElementById("pub-resend-verify");
    if(resendBtn)resendBtn.addEventListener("click",function(){sendVerificationEmail(document.getElementById("pub-verify-msg"));});
    const checkBtn=document.getElementById("pub-check-verify");
    if(checkBtn)checkBtn.addEventListener("click",function(){
      checkEmailVerified().then(function(ok){
        if(ok)showProjects(true);
        else{const m=document.getElementById("pub-verify-msg");if(m)m.textContent="Not verified yet - open the link in your email (check spam), then tap check again.";}
      });});
    const gateBtn=document.getElementById("pub-signup");
    if(gateBtn)gateBtn.addEventListener("click",function(){
      publishDraft={title:document.getElementById("pub-title").value,description:document.getElementById("pub-desc").value,
        type:document.getElementById("pub-type").value,code:document.getElementById("pub-code").value};
      showAccount();
    });
    document.getElementById("pub-btn").addEventListener("click",function(){
      const msg=document.getElementById("pub-msg");
      if(!canHostProjects(auth,cloudUser)){
        publishDraft={title:document.getElementById("pub-title").value,description:document.getElementById("pub-desc").value,
          type:document.getElementById("pub-type").value,code:document.getElementById("pub-code").value};
        msg.innerHTML='<span class="check-fail">'+esc(publishGateText(auth,cloudUser))+'</span>';
        if(!isBanned(cloudUser))showAccount();
        return;
      }
      const input={
        title:document.getElementById("pub-title").value,
        author:currentUsername(),
        description:document.getElementById("pub-desc").value,
        type:document.getElementById("pub-type").value,
        code:document.getElementById("pub-code").value
      };
      const checked=validateProjectInput(input);
      if(!checked.ok){
        let extra="";
        if(!moderateFields({title:input.title,description:input.description}).ok&&auth){
          cloudUser=applyStrike(cloudUser||{username:currentUsername()},"Inappropriate project title/description");
          extra=" Strike "+cloudUser.strikes+" of "+BAN_STRIKE_LIMIT+".";
          if(cloudUser.banned)extra+=" Your account is now banned from hosting. Appeal in the CodeQuest Discord support channel.";
          syncProgress();
        }
        msg.innerHTML='<span class="check-fail">'+esc(checked.errors.join(" ")+extra)+'</span>';return;
      }
      state.authorName=checked.clean.author;save();
      const project=Object.assign({},checked.clean,{
        id:"p"+Date.now().toString(36)+randomToken().slice(0,6),
        createdAt:Date.now(),likes:0,views:0,reports:0,deleted:false,hosted:true,authorUid:auth.uid
      });
      const token=randomToken();
      msg.textContent="Publishing...";
      cloudFetch("/codingProjectOwners?documentId="+encodeURIComponent(project.id),{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({fields:{token:{stringValue:token},authorUid:{stringValue:auth.uid},createdAt:{integerValue:String(project.createdAt)}}})
      }).then(function(){
        return cloudFetch("/codingProjects?documentId="+encodeURIComponent(project.id),{
          method:"POST",headers:{"Content-Type":"application/json"},
          body:JSON.stringify(encodeFirestoreProject(project))
        });
      }).then(function(){
        state.projectOwners[project.id]=token;save();
        hostedProjects.unshift(project);hostingStatus="on";publishDraft=null;
        renderStatus();renderList();
        msg.innerHTML='<span class="check-pass">&#10003; Hosted!</span> Everyone can open it here: '+esc(shareUrl(project.id));
      }).catch(function(err){
        project.id="local-"+project.id;project.hosted=false;
        state.projectOwners[project.id]=token;
        saveLocalProject(project);publishDraft=null;
        hostingStatus=err&&err.status===403?"pending":"offline";
        renderStatus();renderList();
        msg.innerHTML='<span class="check-fail">Saved on this device only</span> - project hosting is '+(hostingStatus==="pending"?"not switched on yet":"unreachable right now")+', so other people cannot see it yet. It is in your list below.';
      });
    });
    if(focusPublish){
      const t=document.getElementById("pub-title");
      if(t&&t.focus)t.focus();
    }
    window.scrollTo(0,0);
  }
  function showProject(p,opts){
    stopLoop();renderHeader();setActiveNav("projects");
    if(!opts||!opts.skipHash)pushHash(projectHash(p.id));
    projectCache[p.id]=p;
    if(!viewedProjects[p.id]){
      viewedProjects[p.id]=true;p.views=(p.views||0)+1;
      if(p.hosted)patchCounter(p,"views");
      if(!p.hosted&&!p.example)save();
    }
    app.innerHTML='<p><button type="button" id="back-projects">&larr; All projects</button></p>'
      +'<h1>'+esc(p.title)+'</h1>'
      +'<p class="proj-meta">by '+authorLinkHtml(p.author,p.example)+' &middot; '+esc(PROJECT_TYPE_NAMES[p.type]||p.type)
      +(projectDate(p)?" &middot; "+esc(projectDate(p)):"")+' &middot; &#10084; '+(p.likes||0)+' &middot; &#128065; '+(p.views||0)+'</p>'
      +'<p>'+projectBadge(p)+'</p><p class="muted">'+esc(p.description||"No description.")+'</p>'
      +'<p class="proj-link">Project link: <a href="'+projectHash(p.id)+'">'+esc(shareUrl(p.id))+'</a></p>'
      +'<div class="split" id="proj-work"><div><strong>Preview / output</strong><div style="margin-top:8px">'+previewHtml(p.type)+'</div>'
      +'<div class="row"><button class="primary" id="proj-run" type="button">Run again</button>'
      +'<button type="button" data-proj-copy="'+esc(p.id)+'">Copy code</button>'
      +'<button type="button" data-proj-remix="'+esc(p.id)+'">Remix to Files</button>'
      +'<button type="button" data-proj-like="'+esc(p.id)+'">Like</button>'
      +'<button type="button" data-proj-share="'+esc(p.id)+'">Copy link</button>'
      +'<button type="button" data-proj-report="'+esc(p.id)+'">Report</button>'
      +'<button type="button" id="proj-fs-btn" class="fs-btn" data-fs-btn data-fs-target="#proj-work" data-fs-landscape="1" aria-pressed="false" title="Fullscreen project (Esc to exit)">&#9974; Fullscreen</button></div>'
      +'<p data-proj-msg="'+esc(p.id)+'" aria-live="polite"></p></div>'
      +'<div><strong>Code</strong><pre class="snippet">'+esc(p.code)+'</pre></div>'
      +'<button type="button" id="proj-home-logo" title="Coding Platform home" aria-label="Coding Platform home">'+logoSvg()+'</button></div>';
    wireTouch();wireProjectCards(app);
    document.getElementById("back-projects").addEventListener("click",function(){pushHash("#/projects");showProjects();});
    document.getElementById("proj-home-logo").addEventListener("click",function(){
      if(fsActive())exitFullscreen();
      goHome();
    });
    document.getElementById("proj-run").addEventListener("click",function(){runCode(p.type,p.code,getEls());});
    runCode(p.type,p.code,getEls());
    window.scrollTo(0,0);
  }
  function openProjectFromHash(){
    if(typeof location==="undefined"||!location.hash)return false;
    const id=parseProjectHash(location.hash);
    if(id===null)return false;
    const known=allProjects().find(function(p){return p.id===id;});
    if(known){showProject(known,{skipHash:true});return true;}
    showProjects();
    fsFetch("/codingProjects/"+encodeURIComponent(id)).then(function(doc){
      const p=decodeFirestoreDoc(doc);
      if(p&&!p.deleted&&parseProjectHash(location.hash)===id){hostedProjects.unshift(p);showProject(p,{skipHash:true});}
      else if(parseProjectHash(location.hash)===id)projectNotFound(id);
    }).catch(function(){if(parseProjectHash(location.hash)===id)projectNotFound(id);});
    return true;
  }
  function projectNotFound(id){
    const el=document.getElementById("hosting-status");
    if(el)el.innerHTML='<span class="badge local">Project not found</span> <span class="muted">No hosted project with link #/project/'+esc(id)+' yet - it may be on another device only, deleted, or hosting is not switched on.</span>';
  }
  function routeFromHash(){
    const route=parseRouteHash(typeof location!=="undefined"?location.hash:"");
    if(!route)return false;
    if(route.name==="project")return openProjectFromHash();
    if(route.name==="adminpanel"){showAdminPanel();return true;}
    if(route.name==="user"){showProfile(route.username);return true;}
    if(route.name==="world"){
      if(route.world===2&&!worldUnlocked(state.xp)){showNotFound();return true;}
      state.world=normalizeWorld(route.world,state.xp);save();showHome();return true;}
    if(route.name==="world"){
      if(route.world===2&&!worldUnlocked(state.xp)){showNotFound();return true;}
      state.world=normalizeWorld(route.world,state.xp);save();showHome();return true;}
    if(route.name==="home"){showHome();return true;}
    goNav(route.name,true);
    return true;
  }

  /* ================= Account / server sync / status / legal ================= */
  let auth=null,cloudUser=null,syncTimer=null,syncMsg="";
  try{auth=JSON.parse(localStorage.getItem("codingPlatformAuth")||"null");}catch(e){}
  function saveAuth(){try{if(auth)localStorage.setItem("codingPlatformAuth",JSON.stringify(auth));else localStorage.removeItem("codingPlatformAuth");}catch(e){}}
  function authErrorText(err){
    const code=String(err&&err.message||err||"");
    if(code.indexOf("EMAIL_EXISTS")>=0)return "That email already has an account. Log in instead.";
    if(code.indexOf("INVALID_LOGIN_CREDENTIALS")>=0||code.indexOf("INVALID_PASSWORD")>=0||code.indexOf("EMAIL_NOT_FOUND")>=0)return "Email or password is wrong.";
    if(code.indexOf("WEAK_PASSWORD")>=0)return "Password must be at least 6 characters.";
    if(code.indexOf("OPERATION_NOT_ALLOWED")>=0)return "Email/password login is not switched on yet on the server. Progress still saves in this browser.";
    if(code.indexOf("TOO_MANY_ATTEMPTS")>=0)return "Too many tries. Wait a bit and try again.";
    return "Could not reach the server ("+code+"). Progress still saves in this browser.";
  }
  function authFetch(action,body){
    return fetch(AUTH_BASE+action+"?key="+FIREBASE_API_KEY,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)})
      .then(function(res){return res.json().then(function(data){
        if(!res.ok)throw new Error(data&&data.error&&data.error.message||("HTTP "+res.status));
        return data;});});
  }
  function refreshAuth(){
    if(!auth||!auth.refreshToken)return Promise.reject(new Error("not logged in"));
    if(auth.expiresAt&&Date.now()<auth.expiresAt-60000)return Promise.resolve(auth);
    return fetch("https://securetoken.googleapis.com/v1/token?key="+FIREBASE_API_KEY,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({grant_type:"refresh_token",refresh_token:auth.refreshToken})})
      .then(function(res){return res.json();}).then(function(d){
        if(!d.id_token)throw new Error("session expired");
        auth.idToken=d.id_token;auth.refreshToken=d.refresh_token||auth.refreshToken;
        auth.expiresAt=Date.now()+Number(d.expires_in||3600)*1000;saveAuth();return auth;});
  }
  function cloudFetch(path,opts){
    return refreshAuth().then(function(a){
      opts=opts||{};opts.headers=Object.assign({"Content-Type":"application/json","Authorization":"Bearer "+a.idToken},opts.headers||{});
      return fsFetch(path,opts);});
  }
  function progressSnapshot(){
    return {username:(cloudUser&&cloudUser.username)||state.authorName||"",email:auth?auth.email:"",
      fullName:(cloudUser&&cloudUser.fullName)||"",birthday:(cloudUser&&cloudUser.birthday)||"",
      bio:(cloudUser&&cloudUser.bio)||"",color:(cloudUser&&cloudUser.color)||avatarColor((cloudUser&&cloudUser.username)||state.authorName),
      emailVerified:!!(auth&&auth.emailVerified),
      xp:state.xp||0,done:state.done||{},code:state.code||{},quiz:state.quiz||{},help:state.help||{},playground:state.playground||{},
      files:state.files||[],projectsCount:Object.keys(state.projectOwners||{}).length,
      strikes:(cloudUser&&cloudUser.strikes)||0,banned:!!(cloudUser&&cloudUser.banned),
      banReason:(cloudUser&&cloudUser.banReason)||"",bannedAt:(cloudUser&&cloudUser.bannedAt)||0,
      agreedAt:(cloudUser&&cloudUser.agreedAt)||0,termsVersion:(cloudUser&&cloudUser.termsVersion)||TERMS_VERSION,
      createdAt:(cloudUser&&cloudUser.createdAt)||Date.now(),updatedAt:Date.now()};
  }
  function queueCloudSync(){
    if(!auth)return;
    if(syncTimer)clearTimeout(syncTimer);
    syncTimer=setTimeout(function(){syncProgress();},2500);
  }
  function syncProfile(){
    if(!auth)return Promise.resolve(false);
    const snap=progressSnapshot();
    if(!snap.username)return Promise.resolve(false);
    return cloudFetch("/codingProfiles/"+encodeURIComponent(snap.username.toLowerCase()),{method:"PATCH",
      body:JSON.stringify(encodeCodingProfile({username:snap.username,uid:auth.uid,bio:snap.bio,color:snap.color,
        xp:snap.xp,lessonsDone:Object.keys(state.done||{}).length,projectsCount:snap.projectsCount,
        emailVerified:snap.emailVerified,banned:snap.banned,joinedAt:snap.createdAt,updatedAt:Date.now()}))})
      .then(function(){return true;}).catch(function(){return false;});
  }
  function syncProgress(){
    if(!auth)return Promise.resolve(false);
    return cloudFetch("/codingUsers/"+encodeURIComponent(auth.uid),{method:"PATCH",body:JSON.stringify(encodeCodingUser(progressSnapshot()))})
      .then(function(){syncMsg="Saved to server "+new Date().toLocaleTimeString();return syncProfile().then(function(){return true;});})
      .catch(function(){syncMsg="Offline - saved in this browser, will sync when the server is reachable.";return false;});
  }
  function sendVerificationEmail(msgEl){
    if(!auth){if(msgEl)msgEl.textContent="Log in first.";return Promise.resolve(false);}
    return refreshAuth().then(function(a){
      return authFetch("sendOobCode",{requestType:"VERIFY_EMAIL",idToken:a.idToken});
    }).then(function(){
      if(msgEl)msgEl.textContent="Verification email sent to "+auth.email+". Open it and click the link (check spam), then tap Check verified.";
      return true;
    }).catch(function(e){
      if(msgEl)msgEl.textContent=authErrorText(e);return false;});
  }
  function checkEmailVerified(){
    if(!auth)return Promise.resolve(false);
    return refreshAuth().then(function(a){
      return authFetch("lookup",{idToken:a.idToken});
    }).then(function(d){
      const u=d&&d.users&&d.users[0];
      auth.emailVerified=!!(u&&u.emailVerified);
      if(u&&u.email)auth.email=u.email;
      saveAuth();updateAccountNav();
      if(auth.emailVerified)syncProgress();
      return auth.emailVerified;
    }).catch(function(){return !!(auth&&auth.emailVerified);});
  }
  function pullProgress(){
    if(!auth)return Promise.resolve(false);
    return cloudFetch("/codingUsers/"+encodeURIComponent(auth.uid)).then(function(doc){
      const pendingPrivate=cloudUser&&cloudUser.fullName?{fullName:cloudUser.fullName,birthday:cloudUser.birthday,createdAt:cloudUser.createdAt}:null;
      cloudUser=decodeCodingUser(doc);
      if(cloudUser&&pendingPrivate&&!cloudUser.fullName){cloudUser.fullName=pendingPrivate.fullName;cloudUser.birthday=pendingPrivate.birthday;}
      if(cloudUser&&pendingPrivate&&pendingPrivate.createdAt&&!cloudUser.createdAt)cloudUser.createdAt=pendingPrivate.createdAt;
      if(cloudUser){
        const merged=mergeProgress(state,cloudUser);
        state.xp=merged.xp;state.done=merged.done;state.code=merged.code;state.quiz=merged.quiz;state.help=merged.help||state.help||{};
        state.playground=merged.playground;if(merged.files.length)state.files=merged.files;
        if(cloudUser.username){state.authorName=cloudUser.username;if(auth&&auth.username!==cloudUser.username){auth.username=cloudUser.username;saveAuth();}}
        try{localStorage.setItem("codingPlatformV1",JSON.stringify(state));}catch(e){}
        renderHeader();
      }
      return syncProgress();
    }).catch(function(err){
      if(err&&err.status===404)return syncProgress();
      syncMsg="Could not load server progress - using this browser's saved progress.";
      return false;});
  }
  function setSession(data,username,agreedAt,privateInfo){
    auth={uid:data.localId,email:data.email,username:username||"",idToken:data.idToken,refreshToken:data.refreshToken,
      emailVerified:data.emailVerified===true,
      expiresAt:Date.now()+Number(data.expiresIn||3600)*1000};
    saveAuth();
    if(username||agreedAt)cloudUser={username:username||"",fullName:(privateInfo&&privateInfo.fullName)||"",birthday:(privateInfo&&privateInfo.birthday)||"",agreedAt:agreedAt||0,termsVersion:TERMS_VERSION,createdAt:Date.now()};
    updateAccountNav();
    return pullProgress();
  }
  function myUsername(){return (cloudUser&&cloudUser.username)||(auth&&auth.username)||state.authorName||"";}
  let isAdminUser=false;
  function checkAdmin(){
    if(!auth)return Promise.resolve(false);
    return cloudFetch("/codingAdmins/"+encodeURIComponent(auth.uid))
      .then(function(){isAdminUser=true;return true;})
      .catch(function(){isAdminUser=false;return false;});
  }
  function adminSetBan(username,ban){
    return fsFetch("/codingProfiles/"+encodeURIComponent(String(username).toLowerCase())).then(function(doc){
      const prof=decodeCodingProfile(doc);
      if(!prof||!prof.uid)throw new Error("profile not found");
      const fields={banned:{booleanValue:ban},banReason:{stringValue:ban?"Banned by admin for breaking the rules":""},
        bannedAt:{integerValue:String(ban?Date.now():0)}};
      if(ban)fields.strikes={integerValue:String(BAN_STRIKE_LIMIT)};
      else fields.strikes={integerValue:"0"};
      return cloudFetch("/codingUsers/"+encodeURIComponent(prof.uid)
        +"?updateMask.fieldPaths=strikes&updateMask.fieldPaths=banned&updateMask.fieldPaths=banReason&updateMask.fieldPaths=bannedAt",
        {method:"PATCH",body:JSON.stringify({fields:fields})}).then(function(){
        return cloudFetch("/codingProfiles/"+encodeURIComponent(String(username).toLowerCase())
          +"?updateMask.fieldPaths=banned",
          {method:"PATCH",body:JSON.stringify({fields:{banned:{booleanValue:ban}}})});
      }).then(function(){return prof;});
    });
  }
  function adminResetStrikes(username){
    return fsFetch("/codingProfiles/"+encodeURIComponent(String(username).toLowerCase())).then(function(doc){
      const prof=decodeCodingProfile(doc);
      if(!prof||!prof.uid)throw new Error("profile not found");
      return cloudFetch("/codingUsers/"+encodeURIComponent(prof.uid)
        +"?updateMask.fieldPaths=strikes",
        {method:"PATCH",body:JSON.stringify({fields:{strikes:{integerValue:"0"}}})});
    });
  }
  function adminDeleteProject(id){
    return cloudFetch("/codingProjects/"+encodeURIComponent(id)
      +"?updateMask.fieldPaths=deleted&updateMask.fieldPaths=deleteProof",
      {method:"PATCH",body:JSON.stringify({fields:{deleted:{booleanValue:true},
        deleteProof:{stringValue:"admin"}}})}).then(function(){
      hostedProjects=hostedProjects.filter(function(x){return x.id!==id;});});
  }
  function updateAccountNav(){
    const name=auth?(myUsername()||"Account"):"Log in";
    const el=document.getElementById("nav-account");
    if(el){el.innerHTML=auth?usernameHtml(name):esc(name);el.title=auth?"Your profile":"Log in / Sign up";}
    const bn=document.getElementById("bn-account");
    if(bn)bn.innerHTML='<span class="bn-icon" aria-hidden="true">&#128100;</span>'+(auth?usernameHtml(myUsername()||"Account"):"Account");
    const mu=document.getElementById("menu-user");
    if(mu)mu.innerHTML=auth?usernameHtml(myUsername()||"Account")+'<span class="muted">'+esc(auth.email||"")+'</span>'
      :'Guest<span class="muted">Log in to save progress everywhere</span>';
    const ml=document.getElementById("menu-login"),mo=document.getElementById("menu-logout");
    if(ml)ml.hidden=!!auth; if(mo)mo.hidden=!auth;
  }
  function openMyProfileOrAccount(){
    if(auth&&myUsername()){pushHash(profileHash(myUsername()));showProfile(myUsername());}
    else goNav("account");
  }
  function initAuth(){updateAccountNav();if(auth)checkEmailVerified().then(function(){return pullProgress();}).then(function(){return checkAdmin();}).then(updateAccountNav);}
  function showAccount(){
    stopLoop();renderHeader();setActiveNav("account");
    if(auth){
      const done=Object.keys(state.done||{}).length;
      const myName=(cloudUser&&cloudUser.username)||state.authorName||"Coder";
      app.innerHTML='<h1>Your account</h1>'
        +(isBanned(cloudUser)
          ?'<div class="ban-banner"><strong>Your account is banned</strong> for breaking the rules'+((cloudUser&&cloudUser.banReason)?' ('+esc(cloudUser.banReason)+')':'')+'. You cannot host projects. Lessons still work. Appeal in the <a href="https://discord.gg/VFmaDu8hnv" target="_blank" rel="noopener">CodeQuest Discord</a> support channel if you think this is a mistake.</div>'
          :((cloudUser&&cloudUser.strikes)?'<div class="verify-banner"><strong>Warning:</strong> '+cloudUser.strikes+' of '+BAN_STRIKE_LIMIT+' strikes for rule-breaking. At '+BAN_STRIKE_LIMIT+' strikes your account gets banned from hosting.</div>':""))
        +(auth.emailVerified
          ?'<p><span class="badge hosted">Email verified</span> <span class="muted">You can host projects.</span></p>'
          :'<div class="verify-banner"><strong>Verify your email to host projects.</strong><p class="muted">We sent a link to '+esc(auth.email)+'. Only clicking that link proves the email really works - no fake emails. Check spam too.</p>'
            +'<div class="row"><button class="primary" type="button" id="acct-resend-verify">Resend verification email</button>'
            +'<button type="button" id="acct-check-verify">I verified - check again</button></div>'
            +'<p id="verify-msg" aria-live="polite"></p></div>')
        +'<section class="card">'
        +'<p>'+authorLinkHtml(myName,false)+' &middot; '+esc(auth.email)+'</p>'
        +'<p class="muted">Level '+levelForXp(state.xp)+' &middot; '+state.xp+' XP &middot; '+done+' lessons done. Progress saves to the server and follows you to any device.</p>'
        +'<p>Account created: <strong>'+esc(formatAccountDate((cloudUser&&cloudUser.createdAt)||Date.now()))+'</strong> <span class="muted">(remember this date - account recovery asks for it)</span></p>'
        +((cloudUser&&cloudUser.fullName)?'':'<div class="verify-banner"><strong>Add your recovery info.</strong><p class="muted">Full name and birthday are private (never on your profile) and are used only to recover your account.</p></div>')
        +'<label>Full name (private, recovery only) <input type="text" id="acct-fullname" maxlength="80" autocomplete="name" value="'+esc((cloudUser&&cloudUser.fullName)||"")+'"></label>'
        +'<label>Birthday (private, recovery only) <input type="date" id="acct-birthday" value="'+esc((cloudUser&&cloudUser.birthday)||"")+'"></label>'
        +'<p><a class="author-link" href="'+profileHash(myName)+'">View your profile: '+esc(profileHash(myName))+'</a></p>'
        +'<p id="sync-msg" aria-live="polite">'+esc(syncMsg)+'</p>'
        +'<label>Username <input type="text" id="acct-username" maxlength="30" value="'+esc(myName==="Coder"?"":myName)+'"></label>'
        +'<label>Bio (public, 200 chars) <textarea id="acct-bio" maxlength="200" rows="3" placeholder="Hi! I make games...">'+esc((cloudUser&&cloudUser.bio)||"")+'</textarea></label>'
        +'<label>Profile color <select id="acct-color">'
        +PROFILE_COLORS.map(function(c){return '<option value="'+c+'"'+(((cloudUser&&cloudUser.color)||avatarColor(myName))===c?" selected":"")+'>'+c+'</option>';}).join("")
        +'</select></label>'
        +'<div class="row"><button class="primary" type="button" id="acct-save">Save profile + sync now</button>'
        +'<button type="button" id="acct-logout">Log out</button></div>'
        +'<p class="muted"><a href="#/privacy">Privacy Policy</a> &middot; <a href="#/terms">Terms</a></p></section>';
      const rv=document.getElementById("acct-resend-verify");
      if(rv)rv.addEventListener("click",function(){sendVerificationEmail(document.getElementById("verify-msg"));});
      const cv=document.getElementById("acct-check-verify");
      if(cv)cv.addEventListener("click",function(){
        checkEmailVerified().then(function(ok){
          if(ok)showAccount();
          else document.getElementById("verify-msg").textContent="Not verified yet - click the link in your email first.";});});
      document.getElementById("acct-save").addEventListener("click",function(){
        const name=document.getElementById("acct-username").value.trim();
        if(!cloudUser)cloudUser={};
        const bioCheck=validateBio(document.getElementById("acct-bio").value);
        const nameCheck=moderateText(name,"username");
        if(!bioCheck.ok||!nameCheck.ok){
          document.getElementById("sync-msg").innerHTML='<span class="check-fail">'
            +esc([nameCheck.ok?"":nameCheck.message,bioCheck.ok?"":bioCheck.error].filter(Boolean).join(" "))+'</span>';
          return;
        }
        const fnCheck=validateFullName(document.getElementById("acct-fullname").value);
        const bdCheck=validateBirthday(document.getElementById("acct-birthday").value);
        if(!fnCheck.ok||!bdCheck.ok){
          document.getElementById("sync-msg").innerHTML='<span class="check-fail">'
            +esc([fnCheck.ok?"":fnCheck.error,bdCheck.ok?"":bdCheck.error].filter(Boolean).join(" "))+'</span>';
          return;
        }
        cloudUser.fullName=fnCheck.clean;cloudUser.birthday=bdCheck.clean;
        if(/^[A-Za-z0-9_-]{2,30}$/.test(name)){state.authorName=name;cloudUser.username=name;}
        cloudUser.bio=bioCheck.clean;
        cloudUser.color=document.getElementById("acct-color").value;
        save();syncProgress().then(function(){updateAccountNav();showAccount();});
      });
      document.getElementById("acct-logout").addEventListener("click",function(){
        auth=null;cloudUser=null;saveAuth();updateAccountNav();showAccount();});
      window.scrollTo(0,0);return;
    }
    app.innerHTML='<h1>Log in / Sign up</h1>'
      +'<p class="muted">Free account. Your XP, lessons, code and files save on the server so you keep them on any device. No account? Everything still works and saves in this browser.</p>'
      +'<section class="card"><h2>Sign up</h2><div class="publish-form">'
      +'<label>Username <input type="text" id="su-username" maxlength="30" autocomplete="username"></label>'
      +'<label>Email (required, must be real) <input type="email" id="su-email" autocomplete="email" required placeholder="you@gmail.com"></label>'
      +'<p class="muted">No fake emails: we send a verification link and you must click it before you can host projects. Your profile will be #/user/your-username.</p>'
      +'<label>Full name (private) <input type="text" id="su-fullname" maxlength="80" autocomplete="name"></label>'
      +'<label>Birthday (private) <input type="date" id="su-birthday" autocomplete="bday"></label>'
      +'<p class="muted">Your full name and birthday are private information: they are never shown on your profile, projects or status. They are only used to recover your account if you get locked out.</p>'
      +'<label>Password <input type="password" id="su-password" autocomplete="new-password"></label>'
      +'<label><input type="checkbox" id="su-agree"> I agree to the <a href="#/terms" target="_blank" rel="noopener">Terms</a> and <a href="#/privacy" target="_blank" rel="noopener">Privacy Policy</a></label>'
      +'<div class="row"><button class="primary" type="button" id="su-btn">Create free account</button></div>'
      +'<p id="su-msg" aria-live="polite"></p></div></section>'
      +'<section class="card" style="margin-top:16px"><h2>Log in</h2><div class="publish-form">'
      +'<label>Email <input type="email" id="li-email" autocomplete="email"></label>'
      +'<label>Password <input type="password" id="li-password" autocomplete="current-password"></label>'
      +'<div class="row"><button class="primary" type="button" id="li-btn">Log in</button>'
      +'<button type="button" id="reset-btn">Forgot password</button></div>'
      +'<p id="li-msg" aria-live="polite"></p></div></section>';
    document.getElementById("su-btn").addEventListener("click",function(){
      const msg=document.getElementById("su-msg");
      const v=validateSignup(document.getElementById("su-username").value,
        document.getElementById("su-email").value,document.getElementById("su-password").value,
        document.getElementById("su-agree").checked,
        document.getElementById("su-fullname").value,document.getElementById("su-birthday").value);
      if(!v.ok){msg.innerHTML='<span class="check-fail">'+esc(v.errors.join(" "))+'</span>';return;}
      msg.textContent="Creating account...";
      authFetch("signUp",{email:v.clean.email,password:document.getElementById("su-password").value,returnSecureToken:true})
        .then(function(d){state.authorName=v.clean.username;save();return setSession(d,v.clean.username,Date.now(),{fullName:v.clean.fullName,birthday:v.clean.birthday});})
        .then(function(){return sendVerificationEmail(msg);})
        .then(function(){if(publishDraft&&(publishDraft.code||publishDraft.title)){showProjects(true);}else showAccount();})
        .catch(function(e){msg.innerHTML='<span class="check-fail">'+esc(authErrorText(e))+'</span>';});
    });
    document.getElementById("li-btn").addEventListener("click",function(){
      const msg=document.getElementById("li-msg");
      msg.textContent="Logging in...";
      authFetch("signInWithPassword",{email:document.getElementById("li-email").value.trim(),
        password:document.getElementById("li-password").value,returnSecureToken:true})
        .then(function(d){return setSession(d);})
        .then(function(){return checkEmailVerified();})
        .then(function(){if(publishDraft&&(publishDraft.code||publishDraft.title)){showProjects(true);}else showAccount();})
        .catch(function(e){msg.innerHTML='<span class="check-fail">'+esc(authErrorText(e))+'</span>';});
    });
    document.getElementById("reset-btn").addEventListener("click",function(){
      pushHash("#/recover");showRecover();
    });
    window.scrollTo(0,0);
  }
  function profileHtml(profile,projects,isMe){
    const name=profile.username||"Coder";
    const color=PROFILE_COLORS.indexOf(profile.color)>=0?profile.color:avatarColor(name);
    const badges=profileBadges(profile);
    const joined=profile.joinedAt?new Date(profile.joinedAt).toLocaleDateString():"";
    return '<section class="card"><div class="profile-head">'
      +'<div class="profile-avatar" style="background:'+esc(color)+'" aria-hidden="true">'+esc(name.charAt(0).toUpperCase())+'</div>'
      +'<div><h1 style="margin:0">'+usernameHtml(name)+'</h1>'
      +'<p class="muted" style="margin:4px 0">Level '+levelForXp(profile.xp||0)+' &middot; '+(profile.xp||0)+' XP &middot; '
      +(profile.lessonsDone||0)+' lessons done'+(joined?' &middot; joined '+esc(joined):"")+'</p>'
      +(profile.banned?'<p><span class="badge banned">Banned</span></p><p class="muted">This account is banned for breaking the rules.</p>'
        :(profile.bio?'<p>'+esc(profile.bio)+'</p>':'<p class="muted">No bio yet.</p>'))
      +(badges.length?'<p>'+badges.map(function(b){return '<span class="badge">'+esc(b)+'</span>';}).join(" ")+'</p>':"")
      +'<p class="proj-link">Profile link: <a href="'+profileHash(name)+'">'+esc((typeof location!=="undefined"?location.href.split("#")[0]:"")+profileHash(name))+'</a></p>'
      +(isMe?'<div class="row"><button type="button" id="profile-edit">Edit profile / account</button>'
             +'<button type="button" id="profile-copy">Copy profile link</button></div>'
             :'<div class="row"><button type="button" id="profile-report">Report profile</button>'
             +(isAdminUser?'<button type="button" id="profile-ban">'+(profile.banned?"Unban account (admin)":"Ban account (admin)")+'</button>':"")
             +'</div>')
      +'<p id="profile-msg" aria-live="polite"></p>'
      +'</div></div></section>'
      +'<h2 class="section-head">Projects by '+usernameHtml(name)+'</h2>'
      +(projects.length?'<div class="proj-grid">'+projects.map(projectCardHtml).join("")+'</div>'
                        :'<p class="muted">No hosted projects yet.</p>');
  }
  function showProfile(username){
    stopLoop();renderHeader();setActiveNav("account");
    const wanted=String(username||"").trim();
    const isMe=!!(auth&&myUsername()&&myUsername().toLowerCase()===wanted.toLowerCase());
    app.innerHTML='<h1>Profile</h1><p class="muted">Loading '+esc(wanted)+'...</p>';
    function finish(profile){
      const mine=profile.banned?[]:allProjects().filter(function(p){
        return !p.example&&((profile.uid&&p.authorUid===profile.uid)||
          String(p.author||"").toLowerCase()===String(profile.username||"").toLowerCase());});
      app.innerHTML=profileHtml(profile,sortProjects(mine,"newest"),isMe);
      wireProjectCards(app);
      const ed=document.getElementById("profile-edit");
      if(ed)ed.addEventListener("click",function(){pushHash("#/account");showAccount();});
      const rp=document.getElementById("profile-report");
      if(rp)rp.addEventListener("click",function(){
        const m=document.getElementById("profile-msg");
        const key=String(profile.username||"").toLowerCase();
        state.reportedProfiles=state.reportedProfiles||{};
        if(state.reportedProfiles[key]){m.textContent="Already reported from this device.";return;}
        state.reportedProfiles[key]=true;save();
        if(auth&&auth.uid){
          cloudFetch("/codingReports",{method:"POST",headers:{"Content-Type":"application/json"},
            body:JSON.stringify(encodeModerationReport({reporterUid:auth.uid,targetType:"profile",
              targetId:key,targetUsername:profile.username||"",reason:"Profile reported from the site"}))})
            .then(function(){m.textContent="Reported. Thanks - reports are checked and rule-breaking accounts get banned.";})
            .catch(function(){m.textContent="Reported on this device. Log in so the report reaches the server, or tell us in the CodeQuest Discord support channel.";});
        }else m.textContent="Reported on this device. Log in so the report reaches the server, or tell us in the CodeQuest Discord support channel.";
      });
      const bp=document.getElementById("profile-ban");
      if(bp)bp.addEventListener("click",function(){
        const m=document.getElementById("profile-msg");
        if(!window.confirm((profile.banned?"Unban ":"Ban ")+profile.username+"?"))return;
        m.textContent="Working...";
        adminSetBan(profile.username,!profile.banned)
          .then(function(){m.textContent=profile.banned?"Unbanned.":"Banned. They can no longer host projects.";showProfile(profile.username);})
          .catch(function(e){m.textContent="Failed ("+(e&&e.message||e)+"). Admin needs a codingAdmins doc + published rules.";});
      });
      const cp=document.getElementById("profile-copy");
      if(cp)cp.addEventListener("click",function(){
        copyText((typeof location!=="undefined"?location.href.split("#")[0]:"")+profileHash(profile.username),
                 document.getElementById("profile-msg"));});
      window.scrollTo(0,0);
    }
    fetchHostedProjects().then(function(){
      if(isMe){
        const snap=progressSnapshot();
        finish({username:myUsername(),uid:auth.uid,bio:snap.bio,color:snap.color,xp:state.xp||0,
          lessonsDone:Object.keys(state.done||{}).length,
          projectsCount:Object.keys(state.projectOwners||{}).length,
          emailVerified:!!auth.emailVerified,banned:!!snap.banned,joinedAt:snap.createdAt});
        syncProfile();
        return;
      }
      fsFetch("/codingProfiles/"+encodeURIComponent(wanted.toLowerCase())).then(function(doc){
        const prof=decodeCodingProfile(doc);
        if(prof&&prof.username)finish(prof);
        else profileNotFound(wanted);
      }).catch(function(){
        const local=allProjects().filter(function(p){return !p.example&&String(p.author||"").toLowerCase()===wanted.toLowerCase();});
        if(local.length)finish({username:local[0].author,uid:local[0].authorUid||"",bio:"",color:avatarColor(wanted),
          xp:0,lessonsDone:0,projectsCount:local.length,emailVerified:false,joinedAt:0});
        else profileNotFound(wanted);
      });
    });
  }
  function profileNotFound(name){
    app.innerHTML='<h1>Profile not found</h1><section class="card"><p>No coder profile for <strong>'+esc(name)+'</strong> yet.</p>'
      +'<p class="muted">Profiles appear after someone signs up with a verified email and syncs. Sign up to get your own profile at #/user/your-username.</p>'
      +'<div class="row"><button class="primary" type="button" id="profile-signup">Sign up / Log in</button></div></section>';
    document.getElementById("profile-signup").addEventListener("click",function(){pushHash("#/account");showAccount();});
    window.scrollTo(0,0);
  }
  function showRecover(){
    stopLoop();renderHeader();setActiveNav("account");
    app.innerHTML='<h1>Recover your account</h1>'
      +'<p class="muted">Enter the email, the date you set up the account, your full name and your birthday. Name and birthday are private information - they are never shown on your profile. If an account matches that email, a password reset email is sent. For safety, this page never says whether an account exists.</p>'
      +'<section class="card"><div class="publish-form">'
      +'<label>Email <input type="email" id="rc-email" autocomplete="email" placeholder="you@gmail.com"></label>'
      +'<label>Date you set up the account <input type="date" id="rc-created"></label>'
      +'<p class="muted">Not sure? It is shown in Account when you are logged in, and your verification email was sent that day.</p>'
      +'<label>Full name (private) <input type="text" id="rc-fullname" maxlength="80" autocomplete="name"></label>'
      +'<label>Birthday (private) <input type="date" id="rc-birthday" autocomplete="bday"></label>'
      +'<div class="row"><button class="primary" type="button" id="rc-btn">Send recovery email</button>'
      +'<a href="#/account">Back to log in</a></div>'
      +'<p id="rc-msg" aria-live="polite"></p></div></section>'
      +'<p class="muted">Still stuck? Ask in the <a href="https://discord.gg/VFmaDu8hnv" target="_blank" rel="noopener">CodeQuest Discord</a> support channel - support can verify these details. Never share your password with anyone.</p>';
    document.getElementById("rc-btn").addEventListener("click",function(){
      const msg=document.getElementById("rc-msg");
      const v=validateRecovery({email:document.getElementById("rc-email").value,
        createdDate:document.getElementById("rc-created").value,
        fullName:document.getElementById("rc-fullname").value,
        birthday:document.getElementById("rc-birthday").value});
      if(!v.ok){msg.innerHTML='<span class="check-fail">'+esc(v.errors.join(" "))+'</span>';return;}
      let last=0;try{last=Number(localStorage.getItem("codingRecoveryLast")||0);}catch(e){}
      const rl=recoveryRateLimit(last);
      if(!rl.ok){msg.textContent="Please wait "+rl.waitSeconds+" seconds before trying recovery again (rate limit).";return;}
      try{localStorage.setItem("codingRecoveryLast",String(Date.now()));}catch(e){}
      msg.textContent="Working...";
      // Logged in as this account? Then (and only then) the private doc is
      // readable, so the details can be checked right here.
      const ownCheck=(auth&&cloudUser&&String(auth.email||"").toLowerCase()===v.clean.email)
        ?(matchRecoveryDetails(Object.assign({},cloudUser,{email:auth.email}),v.clean)
          ?" Your recovery details match this account."
          :" Note: those details do not match the account you are logged in as - check the creation date in Account.")
        :"";
      authFetch("sendOobCode",{requestType:"PASSWORD_RESET",email:v.clean.email})
        .then(function(){msg.textContent=recoveryGenericMessage()+ownCheck;})
        .catch(function(){msg.textContent=recoveryGenericMessage()+ownCheck;});
    });
    window.scrollTo(0,0);
  }
  function showNotFound(){
    stopLoop();renderHeader();setActiveNav("");
    document.title="404 - Coding Platform";
    app.innerHTML='<h1>404</h1><p class="muted">That page does not exist.</p>'
      +'<p><a href="#/">Go to the homepage</a></p>';
    window.scrollTo(0,0);
  }
  let adminPinOk=false;
  function showAdminPanel(){
    stopLoop();renderHeader();setActiveNav("");
    /* Neutral checking state first: 404 is only for guests/non-admins AFTER
       the auth check. Painting 404 up front left the owner stuck on 404
       whenever the async username/admin check raced or failed. */
    document.title="Coding Platform";
    app.innerHTML='<p class="muted" id="admin-checking">Checking...</p>';
    window.scrollTo(0,0);
    if(!auth){showNotFound();return;}
    const settle=function(p){return Promise.resolve(p).catch(function(){return false;});};
    const checks=Promise.all([settle(pullProgress()),settle(checkAdmin())]);
    const timeout=new Promise(function(res){setTimeout(function(){res(null);},8000);});
    Promise.race([checks,timeout]).then(function(results){
      if(!isAdminPanelHash(location.hash))return;
      const admin=!!(results&&results[1])||isAdminUser;
      if(!canAccessAdminPanel(!!auth,myUsername(),admin)){showNotFound();return;}
      if(adminPinOk){renderAdminPanel();return;}
      renderAdminPin();
    }).catch(function(){
      if(!isAdminPanelHash(location.hash))return;
      if(canAccessAdminPanel(!!auth,myUsername(),isAdminUser))renderAdminPin();
      else showNotFound();
    });
  }
  function renderAdminPin(){
    document.title="Admin - Coding Platform";
    let tries=0,lockedUntil=0;
    try{tries=Number(localStorage.getItem("codingAdminPinTries")||0);
      lockedUntil=Number(localStorage.getItem("codingAdminPinLockedUntil")||0);}catch(e){}
    const lock=adminPinLockout(tries,lockedUntil);
    if(!lock.locked&&lockedUntil){tries=0;
      try{localStorage.setItem("codingAdminPinTries","0");
        localStorage.removeItem("codingAdminPinLockedUntil");}catch(e){}}
    app.innerHTML='<h1>Admin panel</h1>'
      +'<section class="card"><h2>Enter admin PIN</h2>'
      +'<p class="muted">Owner/admin account confirmed. One more check.</p>'
      +'<div class="publish-form"><label>Admin PIN '
      +'<input type="password" id="admin-pin" inputmode="numeric" autocomplete="off" maxlength="12"></label>'
      +'<div class="row"><button type="button" class="primary" id="admin-pin-go"'
      +(lock.locked?" disabled":"")+'>Unlock</button></div>'
      +'<p id="admin-pin-msg" aria-live="polite">'
      +(lock.locked?"Too many wrong tries. Try again in "+lock.waitSeconds+" seconds.":"")
      +'</p></div></section>';
    const input=document.getElementById("admin-pin");
    if(input&&input.focus)input.focus();
    function attempt(){
      const msg=document.getElementById("admin-pin-msg");
      const pin=input?input.value:"";
      if(!pin){msg.textContent="Type the PIN first.";return;}
      checkAdminPin(pin).then(function(ok){
        if(ok){adminPinOk=true;
          try{localStorage.setItem("codingAdminPinTries","0");
            localStorage.removeItem("codingAdminPinLockedUntil");}catch(e){}
          renderAdminPanel();return;}
        const after=adminPinAfterWrong(tries);
        tries=after.tries;
        try{localStorage.setItem("codingAdminPinTries",String(after.tries));
          if(after.lockedUntil)localStorage.setItem("codingAdminPinLockedUntil",String(after.lockedUntil));}catch(e){}
        if(input)input.value="";
        msg.textContent=after.locked
          ?"Too many wrong tries. Locked for 5 minutes."
          :"Wrong PIN. "+(ADMIN_PIN_MAX_TRIES-after.tries)+" tries left.";
        if(after.locked)renderAdminPin();
      }).catch(function(){msg.textContent="PIN check is not available in this browser.";});
    }
    document.getElementById("admin-pin-go").addEventListener("click",attempt);
    if(input)input.addEventListener("keydown",function(e){if(e.key==="Enter")attempt();});
  }
  function renderAdminPanel(){
    document.title="Admin - Coding Platform";
    app.innerHTML='<h1>Admin panel</h1>'
      +'<p class="muted">Hidden page, owner/admin only. The hidden link and PIN are extra locks - '
      +'real protection is your account + server rules.</p>'
      +'<div class="quick-grid" id="admin-counts"><section class="quick-card"><h3>Loading</h3><p>...</p></section></div>'
      +'<section class="card" style="margin-top:16px"><h2>Users</h2>'
      +'<div class="publish-form"><label>Search username '
      +'<input type="search" id="admin-user-search" maxlength="30" placeholder="Type a username"></label></div>'
      +'<div id="admin-users"><p class="muted">Loading users...</p></div>'
      +'<p id="admin-user-msg" aria-live="polite"></p></section>'
      +'<section class="card" style="margin-top:16px"><h2>Reports</h2>'
      +'<div id="admin-reports-list"><p class="muted">Loading reports...</p></div></section>'
      +'<section class="card" style="margin-top:16px"><h2>Hosted projects</h2>'
      +'<div id="admin-projects"><p class="muted">Loading projects...</p></div>'
      +'<p id="admin-proj-msg" aria-live="polite"></p></section>';
    let profiles=[],reports=[];
    function counts(registered){
      const s=adminPanelSummary({registeredUsers:registered,
        projectsHosted:hostingStatus==="on"?hostedProjects.length:null,
        reports:reports.length,profiles:profiles.length,
        banned:profiles.filter(function(u){return u.banned;}).length,
        lessons:LESSONS.length});
      const el=document.getElementById("admin-counts");if(!el)return;
      function card(t,v){return '<section class="quick-card"><h3>'+t+'</h3><p><strong>'
        +(v===null?"Not available yet":v.toLocaleString())+'</strong></p></section>';}
      el.innerHTML=card("Registered users",s.registeredUsers)
        +card("Profiles",s.profiles)+card("Projects hosted",s.projectsHosted)
        +card("Reports",s.reports)+card("Banned",s.banned)+card("Lessons",s.lessons);
    }
    function userRow(u){
      return '<div class="row" style="align-items:center"><span>'+usernameHtml(u.username)
        +' <span class="muted">'+(u.xp||0).toLocaleString()+' XP'
        +(u.banned?' &middot; <strong>BANNED</strong>':"")+'</span></span>'
        +'<button type="button" data-admin-ban="'+esc(u.username)+'">Ban</button>'
        +'<button type="button" data-admin-unban="'+esc(u.username)+'">Unban</button>'
        +'<button type="button" data-admin-strikes="'+esc(u.username)+'">Reset strikes</button></div>';
    }
    function drawUsers(){
      const el=document.getElementById("admin-users");if(!el)return;
      const q=document.getElementById("admin-user-search");
      const list=adminSearchUsers(profiles,q?q.value:"");
      el.innerHTML=list.length?list.map(userRow).join("")
        :'<p class="muted">No users match.</p>';
      function wire(attr,fn,label){
        el.querySelectorAll("["+attr+"]").forEach(function(b){
          b.addEventListener("click",function(){
            const name=b.getAttribute(attr);
            const m=document.getElementById("admin-user-msg");
            if(!window.confirm(label+" "+name+"?"))return;
            m.textContent="Working...";
            fn(name).then(function(){m.textContent=name+": done. Reloading...";renderAdminPanel();})
              .catch(function(e){m.textContent="Failed ("+(e&&e.message||e)+"). Check rules are published + codingAdmins doc exists.";});
          });});
      }
      wire("data-admin-ban",function(n){return adminSetBan(n,true);},"Ban");
      wire("data-admin-unban",function(n){return adminSetBan(n,false);},"Unban");
      wire("data-admin-strikes",adminResetStrikes,"Reset strikes for");
    }
    function drawReports(){
      const el=document.getElementById("admin-reports-list");if(!el)return;
      el.innerHTML=reports.length?reports.map(function(r){
        return '<p><strong>'+esc(r.targetType)+'</strong> '+esc(r.targetUsername||r.targetId)
          +' <span class="muted">'+esc(r.reason)
          +(r.createdAt?" &middot; "+esc(new Date(r.createdAt).toLocaleString()):"")+'</span></p>';
      }).join(""):'<p class="muted">No reports.</p>';
    }
    function drawProjects(){
      const el=document.getElementById("admin-projects");if(!el)return;
      el.innerHTML=hostedProjects.length?hostedProjects.map(function(pr){
        return '<div class="row" style="align-items:center"><span><strong>'+esc(pr.title)
          +'</strong> <span class="muted">by '+usernameHtml(pr.author)+'</span></span>'
          +'<button type="button" data-admin-del-proj="'+esc(pr.id)+'">Delete project</button></div>';
      }).join(""):'<p class="muted">No hosted projects loaded.</p>';
      el.querySelectorAll("[data-admin-del-proj]").forEach(function(b){
        b.addEventListener("click",function(){
          const id=b.getAttribute("data-admin-del-proj");
          const m=document.getElementById("admin-proj-msg");
          if(!window.confirm("Delete this project?"))return;
          m.textContent="Working...";
          adminDeleteProject(id).then(function(){m.textContent="Deleted.";drawProjects();counts(null);})
            .catch(function(e){m.textContent="Failed ("+(e&&e.message||e)+"). Admin project delete needs the rules update published.";});
        });});
    }
    const search=document.getElementById("admin-user-search");
    if(search)search.addEventListener("input",drawUsers);
    const aggP=fsFetch("/codingStatus/public").then(function(doc){
      const f=doc.fields||{};
      return f.registeredUsers?Number(f.registeredUsers.integerValue||f.registeredUsers.doubleValue||0):null;
    }).catch(function(){return null;});
    const profP=fsFetch("/codingProfiles?pageSize=100").then(function(d){
      profiles=(d.documents||[]).map(decodeCodingProfile).filter(Boolean);
    }).catch(function(){profiles=[];});
    const repP=cloudFetch("/codingReports?pageSize=100").then(function(d){
      reports=(d.documents||[]).map(decodeModerationReport).filter(Boolean);
    }).catch(function(){reports=[];});
    Promise.all([aggP,profP,repP,fetchHostedProjects()]).then(function(vals){
      counts(vals[0]);drawUsers();drawReports();drawProjects();});
    window.scrollTo(0,0);
  }

  function showSettings(){
    stopLoop();renderHeader();setActiveNav("");
    const s=loadSettings();
    function sel(id,label,opts,val){
      return '<div class="settings-row"><label for="'+id+'">'+label+'</label><select id="'+id+'">'
        +opts.map(function(o){return '<option value="'+o[0]+'"'+(o[0]===val?" selected":"")+'>'+o[1]+'</option>';}).join("")
        +'</select></div>';
    }
    app.innerHTML='<h1>Settings</h1>'
      +'<p class="muted">Settings control how Coding Platform looks and feels on this device. Your profile (username, bio, color) is edited in <a href="#/account">Account</a>.</p>'
      +'<section class="card settings-grid">'
      +sel("set-theme","Appearance",[["system","System (match device)"],["dark","Dark"],["light","Light"]],s.theme)
      +sel("set-text","Text size",[["small","Small"],["normal","Normal"],["large","Large"]],s.textSize)
      +sel("set-device","Device layout",[["auto","Auto (detect phone / tablet / computer)"],["phone","Phone"],["tablet","Tablet"],["computer","Computer"]],s.deviceLayout)
      +'<p class="muted" data-device-label>Detecting device...</p>'
      +'<label class="settings-check"><input type="checkbox" id="set-motion"'+(s.reduceMotion?" checked":"")+'> Reduce animations</label>'
      +'<label class="settings-check"><input type="checkbox" id="set-sound"'+(s.sound?" checked":"")+'> Sound effects (level-up)</label>'
      +'<p id="settings-msg" aria-live="polite" class="muted">Changes save automatically in this browser.</p>'
      +'</section>';
    applyDeviceAndSettings();
    function changed(){
      const next=saveSettings({
        theme:document.getElementById("set-theme").value,
        textSize:document.getElementById("set-text").value,
        deviceLayout:document.getElementById("set-device").value,
        reduceMotion:document.getElementById("set-motion").checked,
        sound:document.getElementById("set-sound").checked
      });
      currentSettings=next;
      applyDeviceAndSettings();
      document.getElementById("settings-msg").textContent="Saved. Theme: "+next.theme+", text: "+next.textSize+", layout: "+next.deviceLayout+".";
      if(next.sound)playUiSound("click");
    }
    ["set-theme","set-text","set-device","set-motion","set-sound"].forEach(function(id){
      document.getElementById(id).addEventListener("change",changed);
    });
    window.scrollTo(0,0);
  }
  function showStatus(){
    stopLoop();renderHeader();setActiveNav("");
    app.innerHTML='<h1>Status</h1><p class="muted">Real numbers only, straight from the server. If a number is not available yet, it says so.</p>'
      +'<div class="quick-grid" id="status-grid"><section class="quick-card"><h3>Server</h3><p>Checking...</p></section></div>'
      +'<section class="card" style="margin-top:16px"><h2>Safety</h2><p>Built-in detection blocks inappropriate usernames, bios and project titles/descriptions (including leetspeak tricks). Blocked publish attempts add a strike; '+BAN_STRIKE_LIMIT+' strikes or serious rule-breaking = banned from hosting. It is built into the page, not a hosted AI, and not perfect - appeal mistakes in the <a href="https://discord.gg/VFmaDu8hnv" target="_blank" rel="noopener">CodeQuest Discord</a> support channel. See the <a href="#/terms">Terms</a>.</p></section>'
      +'<div id="admin-panel"></div>'
      +'<section class="card" style="margin-top:16px"><h2>This device</h2><p data-device-label>Detecting device...</p>'
      +'<p class="muted">Layout adjusts for phone, tablet and computer automatically. Change it in <a href="#/settings">Settings</a>.</p></section>'
      +'<p class="muted">Coding Platform '+VERSION+' &middot; '+LESSONS.length+' lessons &middot; free for everyone.</p>';
    applyDeviceAndSettings();
    checkAdmin().then(function(admin){
      const el=document.getElementById("admin-panel");if(!el||!admin)return;
      el.innerHTML='<section class="card" style="margin-top:16px"><h2>Admin: ban / unban</h2>'
        +'<p class="muted">Owner only (codingAdmins). Banned accounts cannot host projects.</p>'
        +'<div class="publish-form"><label>Username <input type="text" id="admin-username" maxlength="30"></label>'
        +'<div class="row"><button type="button" id="admin-ban">Ban account</button>'
        +'<button type="button" id="admin-unban">Unban account</button></div>'
        +'<p id="admin-msg" aria-live="polite"></p><p id="admin-reports" class="muted"></p></div></section>';
      function wire(id,ban){
        document.getElementById(id).addEventListener("click",function(){
          const name=document.getElementById("admin-username").value.trim();
          const m=document.getElementById("admin-msg");
          if(!name){m.textContent="Type a username first.";return;}
          if(!window.confirm((ban?"Ban ":"Unban ")+name+"?"))return;
          m.textContent="Working...";
          adminSetBan(name,ban).then(function(){m.textContent=name+(ban?" banned.":" unbanned.");})
            .catch(function(e){m.textContent="Failed ("+(e&&e.message||e)+"). Check the username and that rules are published.";});
        });
      }
      wire("admin-ban",true);wire("admin-unban",false);
      cloudFetch("/codingReports?pageSize=100").then(function(d){
        const r=document.getElementById("admin-reports");
        if(r)r.textContent="Open reports on the server: "+((d.documents||[]).length);
      }).catch(function(){});
    });
    const aggP=fsFetch("/codingStatus/public").then(function(doc){
      const f=doc.fields||{};
      function n(k){return f[k]?Number(f[k].integerValue||f[k].doubleValue||0):null;}
      return {registeredUsers:n("registeredUsers")};
    }).catch(function(){return null;});
    const projP=fetchHostedProjects().then(function(r){
      return hostingStatus==="on"?r.hosted.length:null;});
    Promise.all([aggP,projP]).then(function(vals){
      const s=statusSummary(vals[0],vals[1],LESSONS.length);
      const el=document.getElementById("status-grid");if(!el)return;
      function card(t,v){return '<section class="quick-card"><h3>'+t+'</h3><p><strong>'+v+'</strong></p></section>';}
      el.innerHTML=card("Server",s.server==="online"?"Online":"Not available yet")
        +card("Registered users",s.registeredUsers===null?"Not available yet":s.registeredUsers.toLocaleString())
        +card("Projects hosted",s.projectsHosted===null?"Not available yet":s.projectsHosted.toLocaleString())
        +card("Lessons",s.lessons.toLocaleString());
    });
    window.scrollTo(0,0);
  }
  function showLegal(which){
    stopLoop();renderHeader();setActiveNav("");
    const privacy='<h1>Privacy Policy</h1><p class="muted">Last updated '+TERMS_VERSION+'. Plain language.</p>'
      +'<section class="card"><h2>What we save</h2><p>Without an account: your progress, code and files save only in your browser on your device. With a free account: your username, email, XP, finished lessons, code, files and project count save on our server (Google Firebase) so they follow you between devices. Projects you publish are public: title, your chosen name, description and code can be seen and remixed by anyone. Your public profile (#/user/your-username) shows your username, bio, level/XP, lessons done, badges and hosted projects - never your email. At signup we also ask your full name and birthday for account recovery: that is private information, saved only in your private account record, never shown on your profile, projects or the status page, and only used to verify you during recovery/support.</p>'
      +'<h2>What we never do</h2><p>No selling your data. No ads. No tracking you around the web. We never see or store your password - Firebase Auth handles passwords. Never put passwords, addresses or other private info in a project or username. Safety: our built-in detection checks usernames, bios and project titles/descriptions on your device/in the page and blocks inappropriate text; strikes, bans and reports you send are saved with your account so rule-breaking can be enforced and appealed.</p>'
      +'<h2>Kids</h2><p>If you are under 13, only make an account with a parent or guardian\'s permission. Parents can ask us to delete a child\'s account and data.</p>'
      +'<h2>Deleting</h2><p>You can delete your published projects any time. To delete your account and server data, contact the site owner from your account email. Browser-only data clears when you clear site data in your browser.</p></section>';
    const terms='<h1>Terms</h1><p class="muted">Last updated '+TERMS_VERSION+'. Plain language.</p>'
      +'<section class="card"><h2>The deal</h2><p>Coding Platform is free for everyone: all lessons, projects, files and accounts. By signing up you agree to these Terms and the Privacy Policy.</p>'
      +'<h2>Your account</h2><p>Use a real working email you control and verify it by clicking the link we send (fake/disposable emails are not allowed, and hosting projects requires a verified email), keep your password secret, and do not use someone else\'s account. If you are under 13, a parent or guardian must agree to these Terms for you.</p>'
      +'<h2>Your projects</h2><p>You own the code you write. Publishing a project lets everyone open, run and remix it here. Do not publish anything illegal, harmful, hateful, or copied from someone else without permission, and do not publish private information. We may remove projects or accounts that break these rules.</p>'
       +'<h2>Rules, detection and bans</h2><p>Be kind. No inappropriate, hateful, sexual or harassing usernames, bios, project titles, descriptions or code; no impersonating staff or the owner - usernames that pretend to be admin, owner, moderator, staff, official, support or CodeQuest (including leetspeak, spaced-out and lookalike versions like codequest123) are blocked and can get your account banned; the real owner is the exact username Codequest with a gold shield badge; no spam, scams, or sharing private information. Our built-in detection system checks usernames, bios and project titles/descriptions automatically - including leetspeak and spaced-out tricks - and blocks anything inappropriate. It is built into the site (not a hosted AI) and it is not perfect. Breaking the rules gets you warnings and strikes: blocked publish attempts add a strike, and 3 strikes - or serious rule-breaking even once - gets your account banned, which means you cannot host projects (lessons still work). We may also remove projects and profiles that break these rules. Anyone can report a project or profile; reports are checked. If you think detection or a ban was a mistake (false positive), appeal in the CodeQuest Discord support channel at https://discord.gg/VFmaDu8hnv - tell us your username and what happened. Trying to evade a ban with a new account can get the new account banned too.</p>'
      +'<h2>Fair use</h2><p>Do not attack, spam or try to break the site or other people\'s accounts. The site is provided as-is; lessons are for learning and may contain mistakes. We may update these Terms - the version you agreed to is saved with your account.</p>'
      +'<h2>Account recovery</h2><p>Give your real full name and birthday at signup and remember the date you set up the account (shown in Account). To recover a locked-out account, use the recovery page (#/recover) with your email, account creation date, name and birthday; a password reset email is sent if the email matches an account, and for safety we never say whether an account exists. Name and birthday stay private and are only used to verify you. Keep them private too - never post them in projects, bios or chat, and never share your password.</p></section>';
    app.innerHTML=which==="privacy"?privacy:terms;
    window.scrollTo(0,0);
  }
  function showCheats(){
    stopLoop();renderHeader();setActiveNav("cheats");
    app.innerHTML='<h1>Cheat Sheets</h1><p class="muted">Copy a snippet, paste it into a lesson or the Playground, make it yours.</p>'
      +CHEATS.map(function(c,i){
        return '<section class="card" style="margin-bottom:16px"><h2>'+esc(c.title)+'</h2><pre class="snippet">'+esc(c.code)+'</pre>'
          +'<button type="button" data-copy="'+i+'">Copy snippet</button> <span data-copy-msg="'+i+'" aria-live="polite"></span></section>';
      }).join("");
    app.querySelectorAll("[data-copy]").forEach(function(btn){
      btn.addEventListener("click",function(){
        const i=Number(btn.getAttribute("data-copy"));
        const msg=app.querySelector('[data-copy-msg="'+i+'"]');
        function done(){msg.textContent="Copied.";}
        if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(CHEATS[i].code).then(done,function(){msg.textContent="Copy failed - select the text manually.";});
        else msg.textContent="Select the text and copy manually.";
      });
    });
    window.scrollTo(0,0);
  }

  /* ---- AI support helper UI ---- */
  function initSupport(){
    const btn=document.getElementById("support-btn"),panel=document.getElementById("support-panel"),
      msgs=document.getElementById("support-msgs"),form=document.getElementById("support-form"),
      input=document.getElementById("support-input"),chips=document.getElementById("support-chips"),
      discordBox=document.getElementById("support-discord"),settings=document.getElementById("support-settings");
    if(!btn||!panel)return;
    const invite=supportDiscordUrl();
    discordBox.innerHTML=invite
      ? 'Need a human? <a href="'+invite+'" target="_blank" rel="noopener">Join the CodeQuest Discord</a> for support.'
      : 'Need a human? The CodeQuest Discord is being set up &mdash; its invite link will appear here.';
    function addMsg(text,who){
      const d=document.createElement("div");d.className="support-msg "+who;
      d.innerHTML=esc(text).replace(/`([^`]+)`/g,"<code>$1</code>");
      msgs.appendChild(d);msgs.scrollTop=msgs.scrollHeight;return d;
    }
    function addActions(ans){
      if(!ans||(!ans.lessonId&&!ans.nav&&!ans.discord))return;
      const row=document.createElement("div");row.className="support-actions";
      if(ans.lessonId){
        const b=document.createElement("button");b.type="button";b.textContent="Open lesson: "+(ans.lessonTitle||"lesson");
        b.addEventListener("click",function(){toggle(false);showLesson(ans.lessonId);});row.appendChild(b);
      }
      if(ans.nav){
        const b2=document.createElement("button");b2.type="button";
        b2.textContent="Go to "+ans.nav.charAt(0).toUpperCase()+ans.nav.slice(1);
        b2.addEventListener("click",function(){toggle(false);goNav(ans.nav);});row.appendChild(b2);
      }
      if(ans.discord&&invite){
        const a=document.createElement("a");a.href=invite;a.target="_blank";a.rel="noopener";a.textContent="CodeQuest Discord";
        row.appendChild(a);
      }
      msgs.appendChild(row);msgs.scrollTop=msgs.scrollHeight;
    }
    let greeted=false;
    function toggle(open){
      panel.hidden=!open;btn.setAttribute("aria-expanded",open?"true":"false");
      if(open){
        if(!greeted){greeted=true;
          addMsg("Hi, I am the CodeQuest support helper. Ask me about code, lessons, errors, your account, or publishing a project.","bot");
          supportSuggestions().forEach(function(s){
            const c=document.createElement("button");c.type="button";c.className="support-chip";c.textContent=s;
            c.addEventListener("click",function(){ask(s);});chips.appendChild(c);
          });
        }
        input.focus();
      }
    }
    btn.addEventListener("click",function(){toggle(panel.hidden);});
    document.getElementById("support-close").addEventListener("click",function(){toggle(false);});
    document.getElementById("support-gear").addEventListener("click",function(){settings.hidden=!settings.hidden;});
    if(document.addEventListener)document.addEventListener("keydown",function(e){if(e.key==="Escape"&&!panel.hidden)toggle(false);});
    /* bring-your-own key: stored only in this browser */
    const providerEl=document.getElementById("support-provider"),keyEl=document.getElementById("support-key"),
      keyMsg=document.getElementById("support-key-msg");
    function savedKey(){try{return JSON.parse(localStorage.getItem("codingPlatformAiKey")||"null");}catch(e){return null;}}
    const existing=savedKey();
    if(existing&&existing.provider){providerEl.value=existing.provider;keyMsg.textContent="Key saved in this browser ("+existing.provider+").";}
    document.getElementById("support-key-save").addEventListener("click",function(){
      const v=validateAiKey(providerEl.value,keyEl.value);
      if(!v.ok){keyMsg.textContent=v.error;return;}
      try{localStorage.setItem("codingPlatformAiKey",JSON.stringify({provider:v.provider,key:v.key}));}catch(e){}
      keyEl.value="";keyMsg.textContent="Saved. Questions now go to "+v.provider+" with your key.";
    });
    document.getElementById("support-key-clear").addEventListener("click",function(){
      try{localStorage.removeItem("codingPlatformAiKey");}catch(e){}
      keyEl.value="";keyMsg.textContent="Key removed. Built-in helper only.";
    });
    function askAi(saved,question){
      const system="You are the support helper for Coding Platform (CodeQuest): 400 free lessons (Websites, Python, Game Dev, Chess, 3D Games), projects with own links, login saves progress, /status page, everything free. Answer coding and site questions briefly and kindly for a beginner. Never ask for passwords or API keys.";
      if(saved.provider==="gemini"){
        return fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key="+encodeURIComponent(saved.key),{
          method:"POST",headers:{"Content-Type":"application/json"},
          body:JSON.stringify({systemInstruction:{parts:[{text:system}]},contents:[{parts:[{text:question}]}]})
        }).then(function(r){if(!r.ok)throw new Error("ai "+r.status);return r.json();})
          .then(function(d){const t=d&&d.candidates&&d.candidates[0]&&d.candidates[0].content&&d.candidates[0].content.parts&&d.candidates[0].content.parts[0]&&d.candidates[0].content.parts[0].text;if(!t)throw new Error("empty");return t;});
      }
      return fetch("https://api.openai.com/v1/chat/completions",{
        method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+saved.key},
        body:JSON.stringify({model:"gpt-4o-mini",messages:[{role:"system",content:system},{role:"user",content:question}]})
      }).then(function(r){if(!r.ok)throw new Error("ai "+r.status);return r.json();})
        .then(function(d){const t=d&&d.choices&&d.choices[0]&&d.choices[0].message&&d.choices[0].message.content;if(!t)throw new Error("empty");return t;});
    }
    function ask(question){
      const q=String(question||"").trim();if(!q)return;
      addMsg(q,"me");input.value="";
      const saved=savedKey();
      if(saved&&saved.key){
        const thinking=addMsg("Thinking...","bot");
        askAi(saved,q).then(function(text){thinking.innerHTML=esc(text).replace(/`([^`]+)`/g,"<code>$1</code>");msgs.scrollTop=msgs.scrollHeight;})
        .catch(function(){
          const ans=supportAnswer(q,LESSONS);
          thinking.innerHTML=esc("Your AI key did not work just now, so here is the built-in helper:\n"+ans.text).replace(/`([^`]+)`/g,"<code>$1</code>");
          addActions(ans);msgs.scrollTop=msgs.scrollHeight;
        });
        return;
      }
      const ans=supportAnswer(q,LESSONS);
      addMsg(ans.text,"bot");addActions(ans);
    }
    form.addEventListener("submit",function(e){e.preventDefault();ask(input.value);});
  }
  /* ---- v2.16.0 hamburger (3-line) menu ---- */
  function initMenu(){
    const btn=document.getElementById("menu-btn"),drawer=document.getElementById("menu-drawer"),
      backdrop=document.getElementById("menu-backdrop");
    if(!btn||!drawer||!backdrop)return;
    function setMenu(open){
      drawer.hidden=!open;backdrop.hidden=!open;
      btn.setAttribute("aria-expanded",open?"true":"false");
      if(open){updateAccountNav();
        const first=drawer.querySelector(".menu-item:not([hidden])");
        if(first&&first.focus)first.focus();}
    }
    btn.addEventListener("click",function(){setMenu(drawer.hidden);});
    backdrop.addEventListener("click",function(){setMenu(false);});
    document.getElementById("menu-close").addEventListener("click",function(){setMenu(false);btn.focus();});
    if(document.addEventListener)document.addEventListener("keydown",function(e){
      if(e.key==="Escape"&&!drawer.hidden){setMenu(false);btn.focus();}});
    drawer.querySelectorAll("[data-menu-item]").forEach(function(item){
      item.addEventListener("click",function(){
        const action=item.getAttribute("data-menu-item");
        setMenu(false);
        if(action==="profile")openMyProfileOrAccount();
        else if(action==="settings")goNav("settings");
        else if(action==="login")goNav("account");
        else if(action==="status")goNav("status");
        else if(action==="terms")goNav("terms");
        else if(action==="privacy")goNav("privacy");
        else if(action==="discord"){const u=supportDiscordUrl();
          if(u&&window.open)window.open(u,"_blank","noopener");}
        else if(action==="support"){const sb=document.getElementById("support-btn");
          const sp=document.getElementById("support-panel");
          if(sb&&sp&&sp.hidden)sb.click();}
        else if(action==="logout"){auth=null;cloudUser=null;saveAuth();
          updateAccountNav();showAccount();}
        window.scrollTo(0,0);
      });
    });
  }
  initMenu();
  (document.querySelectorAll?document.querySelectorAll("[data-world]"):[]).forEach(function(b){
    b.addEventListener("click",function(){setWorld(Number(b.getAttribute("data-world")));});});
  (document.querySelectorAll?document.querySelectorAll("[data-world]"):[]).forEach(function(b){
    b.addEventListener("click",function(){setWorld(Number(b.getAttribute("data-world")));});});
  const luClose=document.getElementById("levelup-close");
  if(luClose)luClose.addEventListener("click",hideLevelUp);
  const luOverlay=document.getElementById("levelup-overlay");
  if(luOverlay)luOverlay.addEventListener("click",function(e){if(e.target===luOverlay)hideLevelUp();});
  initSupport();
  document.getElementById("brand-home").addEventListener("click",function(){goHome();});
  document.getElementById("nav-home").addEventListener("click",function(){goNav("home");});
  document.getElementById("nav-lessons").addEventListener("click",function(){goNav("lessons");});
  document.getElementById("nav-projects").addEventListener("click",function(){goNav("projects");});
  document.getElementById("nav-files").addEventListener("click",function(){goNav("files");});
  document.getElementById("nav-playground").addEventListener("click",function(){goNav("playground");});
  document.getElementById("nav-cheats").addEventListener("click",function(){goNav("cheats");});
  document.getElementById("nav-account").addEventListener("click",function(){openMyProfileOrAccount();});
  ["home","lessons","projects","playground","files","account"].forEach(function(n){
    const bn=document.getElementById("bn-"+n);
    if(bn)bn.addEventListener("click",function(){
      if(n==="account")openMyProfileOrAccount();else goNav(n);
      window.scrollTo(0,0);});
  });
  initAuth();
  if(window.addEventListener)window.addEventListener("hashchange",function(){
    if(suppressHashRoute)return;
    if(!routeFromHash())showNotFound();
  });
  if(!routeFromHash())showHome();
  maybeTransformWorld();
  maybeTransformWorld();
}
if (typeof window !== "undefined") window.CodingPlatform={VERSION:VERSION,LESSONS:LESSONS,TRACKS:TRACKS,runPython:runPython,checkLesson:checkLesson,levelForXp:levelForXp,makeFile:makeFile,addFile:addFile,renameFile:renameFile,duplicateFile:duplicateFile,deleteFile:deleteFile,zipBytes:zipBytes,crc32:crc32,fileIcon:fileIcon,highlightCode:highlightCode,validateProjectInput:validateProjectInput,encodeFirestoreProject:encodeFirestoreProject,decodeFirestoreDoc:decodeFirestoreDoc,filterProjects:filterProjects,sortProjects:sortProjects,EXAMPLE_PROJECTS:EXAMPLE_PROJECTS,PROJECT_TYPES:PROJECT_TYPES,fullscreenMode:fullscreenMode,isIosLike:isIosLike,isStandaloneDisplay:isStandaloneDisplay,shouldLockLandscape:shouldLockLandscape,fsManifest:fsManifest,LOGO_SVG:LOGO_SVG,logoSvg:logoSvg,projectHash:projectHash,parseProjectHash:parseProjectHash,parseRouteHash:parseRouteHash,validateSignup:validateSignup,mergeProgress:mergeProgress,encodeCodingUser:encodeCodingUser,decodeCodingUser:decodeCodingUser,statusSummary:statusSummary,TERMS_VERSION:TERMS_VERSION,supportAnswer:supportAnswer,supportSuggestions:supportSuggestions,supportDiscordUrl:supportDiscordUrl,validateAiKey:validateAiKey,SUPPORT_DISCORD_INVITE:SUPPORT_DISCORD_INVITE,canHostProjects:canHostProjects,publishGateText:publishGateText,validateEmail:validateEmail,isDisposableEmail:isDisposableEmail,DISPOSABLE_EMAIL_DOMAINS:DISPOSABLE_EMAIL_DOMAINS,profileHash:profileHash,parseProfileHash:parseProfileHash,avatarColor:avatarColor,PROFILE_COLORS:PROFILE_COLORS,validateBio:validateBio,profileBadges:profileBadges,encodeCodingProfile:encodeCodingProfile,decodeCodingProfile:decodeCodingProfile,isCompactMobile:isCompactMobile,lessonHints:lessonHints,solutionExplanation:solutionExplanation,xpForLesson:xpForLesson,recordHelp:recordHelp,mergeHelp:mergeHelp,PIECES:PIECES,CHESS_START_FEN:CHESS_START_FEN,chessStartBoard:chessStartBoard,boardToFen:boardToFen,pieceSvg:pieceSvg,drawChessPiece:drawChessPiece,PIECE_PATHS:PIECE_PATHS,pieceColors:pieceColors,moderateText:moderateText,moderateFields:moderateFields,normalizeModerationText:normalizeModerationText,isBanned:isBanned,applyStrike:applyStrike,BAN_STRIKE_LIMIT:BAN_STRIKE_LIMIT,encodeModerationReport:encodeModerationReport,validateFullName:validateFullName,validateBirthday:validateBirthday,validateRecovery:validateRecovery,matchRecoveryDetails:matchRecoveryDetails,recoveryRateLimit:recoveryRateLimit,recoveryGenericMessage:recoveryGenericMessage,formatAccountDate:formatAccountDate,RECOVERY_COOLDOWN_MS:RECOVERY_COOLDOWN_MS,isOwnerUsername:isOwnerUsername,ownerBadgeHtml:ownerBadgeHtml,usernameHtml:usernameHtml,usernameImpersonation:usernameImpersonation,OWNER_USERNAME:OWNER_USERNAME,hamburgerMenuItems:hamburgerMenuItems,XP_PER_LESSON:XP_PER_LESSON,XP_PER_LEVEL:XP_PER_LEVEL,xpIntoLevel:xpIntoLevel,levelUpInfo:levelUpInfo,GOAL_TYPES:GOAL_TYPES,GOAL_PURPOSES:GOAL_PURPOSES,validateGoal:validateGoal,buildGoalPath:buildGoalPath,goalPathProgress:goalPathProgress,GLITCH_LESSONS:GLITCH_LESSONS,GLITCH_TOPICS:GLITCH_TOPICS,glitchUnlocked:glitchUnlocked,worldUnlocked:worldUnlocked,normalizeWorld:normalizeWorld,worldName:worldName,worldUnlocked:worldUnlocked,normalizeWorld:normalizeWorld,worldName:worldName,findAnyLesson:findAnyLesson,adminPanelHash:adminPanelHash,isAdminPanelHash:isAdminPanelHash,canAccessAdminPanel:canAccessAdminPanel,decodeModerationReport:decodeModerationReport,adminSearchUsers:adminSearchUsers,adminPanelSummary:adminPanelSummary,adminPinLockout:adminPinLockout,adminPinAfterWrong:adminPinAfterWrong,ADMIN_PIN_MAX_TRIES:ADMIN_PIN_MAX_TRIES,ADMIN_PIN_LOCKOUT_MS:ADMIN_PIN_LOCKOUT_MS,detectDevice:detectDevice,deviceInfoFromBrowser:deviceInfoFromBrowser,normalizeSettings:normalizeSettings,loadSettings:loadSettings,saveSettings:saveSettings,resolveTheme:resolveTheme,DEFAULT_SETTINGS:DEFAULT_SETTINGS,SETTINGS_KEY:SETTINGS_KEY};
if (typeof module !== "undefined" && module.exports) module.exports={VERSION:VERSION,LESSONS:LESSONS,TRACKS:TRACKS,runPython:runPython,checkLesson:checkLesson,levelForXp:levelForXp,makeFile:makeFile,addFile:addFile,renameFile:renameFile,duplicateFile:duplicateFile,deleteFile:deleteFile,zipBytes:zipBytes,crc32:crc32,FILE_TYPES:FILE_TYPES,fileIcon:fileIcon,highlightCode:highlightCode,validateProjectInput:validateProjectInput,encodeFirestoreProject:encodeFirestoreProject,decodeFirestoreDoc:decodeFirestoreDoc,filterProjects:filterProjects,sortProjects:sortProjects,EXAMPLE_PROJECTS:EXAMPLE_PROJECTS,PROJECT_TYPES:PROJECT_TYPES,fullscreenMode:fullscreenMode,isIosLike:isIosLike,isStandaloneDisplay:isStandaloneDisplay,shouldLockLandscape:shouldLockLandscape,fsManifest:fsManifest,LOGO_SVG:LOGO_SVG,logoSvg:logoSvg,projectHash:projectHash,parseProjectHash:parseProjectHash,parseRouteHash:parseRouteHash,validateSignup:validateSignup,mergeProgress:mergeProgress,encodeCodingUser:encodeCodingUser,decodeCodingUser:decodeCodingUser,statusSummary:statusSummary,TERMS_VERSION:TERMS_VERSION,supportAnswer:supportAnswer,supportSuggestions:supportSuggestions,supportDiscordUrl:supportDiscordUrl,validateAiKey:validateAiKey,SUPPORT_DISCORD_INVITE:SUPPORT_DISCORD_INVITE,canHostProjects:canHostProjects,publishGateText:publishGateText,validateEmail:validateEmail,isDisposableEmail:isDisposableEmail,DISPOSABLE_EMAIL_DOMAINS:DISPOSABLE_EMAIL_DOMAINS,profileHash:profileHash,parseProfileHash:parseProfileHash,avatarColor:avatarColor,PROFILE_COLORS:PROFILE_COLORS,validateBio:validateBio,profileBadges:profileBadges,encodeCodingProfile:encodeCodingProfile,decodeCodingProfile:decodeCodingProfile,isCompactMobile:isCompactMobile,lessonHints:lessonHints,solutionExplanation:solutionExplanation,xpForLesson:xpForLesson,recordHelp:recordHelp,mergeHelp:mergeHelp,PIECES:PIECES,CHESS_START_FEN:CHESS_START_FEN,chessStartBoard:chessStartBoard,boardToFen:boardToFen,pieceSvg:pieceSvg,drawChessPiece:drawChessPiece,PIECE_PATHS:PIECE_PATHS,pieceColors:pieceColors,moderateText:moderateText,moderateFields:moderateFields,normalizeModerationText:normalizeModerationText,isBanned:isBanned,applyStrike:applyStrike,BAN_STRIKE_LIMIT:BAN_STRIKE_LIMIT,encodeModerationReport:encodeModerationReport,validateFullName:validateFullName,validateBirthday:validateBirthday,validateRecovery:validateRecovery,matchRecoveryDetails:matchRecoveryDetails,recoveryRateLimit:recoveryRateLimit,recoveryGenericMessage:recoveryGenericMessage,formatAccountDate:formatAccountDate,RECOVERY_COOLDOWN_MS:RECOVERY_COOLDOWN_MS,isOwnerUsername:isOwnerUsername,ownerBadgeHtml:ownerBadgeHtml,usernameHtml:usernameHtml,usernameImpersonation:usernameImpersonation,OWNER_USERNAME:OWNER_USERNAME,hamburgerMenuItems:hamburgerMenuItems,XP_PER_LESSON:XP_PER_LESSON,XP_PER_LEVEL:XP_PER_LEVEL,xpIntoLevel:xpIntoLevel,levelUpInfo:levelUpInfo,GOAL_TYPES:GOAL_TYPES,GOAL_PURPOSES:GOAL_PURPOSES,validateGoal:validateGoal,buildGoalPath:buildGoalPath,goalPathProgress:goalPathProgress,GLITCH_LESSONS:GLITCH_LESSONS,GLITCH_TOPICS:GLITCH_TOPICS,glitchUnlocked:glitchUnlocked,worldUnlocked:worldUnlocked,normalizeWorld:normalizeWorld,worldName:worldName,worldUnlocked:worldUnlocked,normalizeWorld:normalizeWorld,worldName:worldName,findAnyLesson:findAnyLesson,adminPanelHash:adminPanelHash,isAdminPanelHash:isAdminPanelHash,canAccessAdminPanel:canAccessAdminPanel,decodeModerationReport:decodeModerationReport,adminSearchUsers:adminSearchUsers,adminPanelSummary:adminPanelSummary,adminPinLockout:adminPinLockout,adminPinAfterWrong:adminPinAfterWrong,ADMIN_PIN_MAX_TRIES:ADMIN_PIN_MAX_TRIES,ADMIN_PIN_LOCKOUT_MS:ADMIN_PIN_LOCKOUT_MS,detectDevice:detectDevice,deviceInfoFromBrowser:deviceInfoFromBrowser,normalizeSettings:normalizeSettings,loadSettings:loadSettings,saveSettings:saveSettings,resolveTheme:resolveTheme,DEFAULT_SETTINGS:DEFAULT_SETTINGS,SETTINGS_KEY:SETTINGS_KEY};
