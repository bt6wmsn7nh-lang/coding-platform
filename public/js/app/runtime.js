"use strict";
/* Coding Platform app/runtime.js - classic script, shared scope, load order matters (see public/index.html) */
  /* shared input */
  const keys={},mouse={x:0,y:0,down:false};
  let rafId=null,clickHandler=null,canvasDrawn=false,lastOutput="";
  if(typeof window!=="undefined")window.addEventListener("keydown",function(e){keys[e.key]=true;if(e.key.length===1)keys[e.key.toLowerCase()]=true;if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," "].indexOf(e.key)>=0&&document.activeElement&&document.activeElement.tagName==="CANVAS")e.preventDefault();});
  if(typeof window!=="undefined")window.addEventListener("keyup",function(e){keys[e.key]=false;if(e.key.length===1)keys[e.key.toLowerCase()]=false;});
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
