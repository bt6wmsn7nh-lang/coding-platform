"use strict";
/* Coding Platform js/effects.js - v2.32.0 lots of effects.
   Pure helpers (exported for tests) + browser wiring: subtle particles,
   confetti celebrations, button ripple, page transitions, XP pop.
   Reduce-motion (Settings or OS), Save-Data and weak devices turn the
   heavy parts off. Lesson workspace is skipped for page/ripple effects. */
const FX_CONFETTI_COLORS=["#38bdf8","#8b5cf6","#ec4899","#facc15","#34d399","#fb923c"];
function fxConfettiCount(kind,opts){
  opts=opts||{};
  if(opts.reduced)return 0;
  const base=kind==="levelup"?90:kind==="publish"?70:kind==="friend"?50:40;
  let n=base;
  if(opts.phone)n=Math.round(n*0.55);
  if(opts.saveData)n=Math.round(n*0.4);
  return n;
}
function fxParticleCount(opts){
  opts=opts||{};
  if(opts.reduced||opts.saveData)return 0;
  const w=Number(opts.width)||0;
  let n=w<=700?22:w<=1100?34:48;
  if((Number(opts.cores)||8)<=2)n=Math.round(n/2);
  return n;
}
function fxEffectsEnabled(opts){
  opts=opts||{};
  return !opts.reduced;
}
function fxReducedMotion(){
  if(typeof document!=="undefined"&&document.body&&
     document.body.classList.contains("reduce-motion"))return true;
  return typeof window!=="undefined"&&window.matchMedia&&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
function fxSaveData(){
  return typeof navigator!=="undefined"&&!!(navigator.connection&&navigator.connection.saveData);
}
function fxIsPhone(){
  return typeof document!=="undefined"&&document.body&&
    document.body.classList.contains("layout-phone");
}
/* Confetti burst overlay. kind: levelup | publish | friend */
function celebrateFx(kind){
  if(typeof document==="undefined"||!document.body)return 0;
  const n=fxConfettiCount(kind,{reduced:fxReducedMotion(),phone:fxIsPhone(),saveData:fxSaveData()});
  if(!n)return 0;
  let box=document.getElementById("fx-confetti");
  if(box)box.remove();
  box=document.createElement("div");box.id="fx-confetti";box.setAttribute("aria-hidden","true");
  for(let i=0;i<n;i++){
    const p=document.createElement("span");
    p.className="fx-confetti-piece"+(i%4===0?" round":"");
    const size=6+((i*13)%8);
    p.style.left=((i*37)%100)+"%";
    p.style.width=size+"px";p.style.height=(i%4===0?size:size*1.7)+"px";
    p.style.background=FX_CONFETTI_COLORS[i%FX_CONFETTI_COLORS.length];
    p.style.animationDuration=(1.7+((i*29)%110)/100)+"s";
    p.style.animationDelay=((i%12)*0.045)+"s";
    p.style.setProperty("--fx-drift",(((i*53)%160)-80)+"px");
    p.style.setProperty("--fx-spin",(360+((i*71)%540))+"deg");
    box.appendChild(p);
  }
  document.body.appendChild(box);
  setTimeout(function(){if(box.parentNode)box.remove();},3400);
  return n;
}
function fxPageTransition(){
  if(typeof document==="undefined")return;
  const main=document.getElementById("app");
  if(!main||fxReducedMotion())return;
  if(main.querySelector&&main.querySelector("#lesson-work"))return; /* lesson page untouched */
  main.classList.remove("fx-page-in");
  void main.offsetWidth; /* restart animation */
  main.classList.add("fx-page-in");
}
function initEffects(){
  if(typeof document==="undefined"||!document.body)return;
  if(document.body.dataset.fxInit)return;
  document.body.dataset.fxInit="1";
  const reduced=fxReducedMotion();
  /* ---- subtle rising particles (canvas, paused when tab hidden) ---- */
  const count=fxParticleCount({reduced:reduced,saveData:fxSaveData(),
    width:typeof window!=="undefined"?window.innerWidth:0,
    cores:typeof navigator!=="undefined"?navigator.hardwareConcurrency:8});
  if(count&&typeof window!=="undefined"&&window.requestAnimationFrame){
    const canvas=document.createElement("canvas");
    canvas.id="fx-particles";canvas.setAttribute("aria-hidden","true");
    document.body.appendChild(canvas);
    const ctx=canvas.getContext&&canvas.getContext("2d");
    if(ctx){
      let W=0,H=0,raf=0,last=0;
      const dots=[];
      function size(){W=canvas.width=window.innerWidth;H=canvas.height=window.innerHeight;}
      size();
      for(let i=0;i<count;i++)dots.push({
        x:Math.random(),y:Math.random(),r:1+Math.random()*2.2,
        s:0.008+Math.random()*0.02,drift:(Math.random()-0.5)*0.01,
        c:FX_CONFETTI_COLORS[i%FX_CONFETTI_COLORS.length],a:0.25+Math.random()*0.5});
      function frame(t){
        raf=requestAnimationFrame(frame);
        if(document.hidden)return;
        if(t-last<33)return; /* ~30fps is plenty for background dots */
        last=t;
        ctx.clearRect(0,0,W,H);
        for(const d of dots){
          d.y-=d.s/10;d.x+=d.drift/10;
          if(d.y<-0.02){d.y=1.02;d.x=Math.random();}
          if(d.x<-0.02)d.x=1.02;if(d.x>1.02)d.x=-0.02;
          ctx.globalAlpha=d.a;ctx.fillStyle=d.c;
          ctx.beginPath();ctx.arc(d.x*W,d.y*H,d.r,0,6.2832);ctx.fill();
        }
        ctx.globalAlpha=1;
      }
      raf=requestAnimationFrame(frame);
      let resizeTimer=0;
      window.addEventListener("resize",function(){
        clearTimeout(resizeTimer);resizeTimer=setTimeout(size,200);});
      document.addEventListener("visibilitychange",function(){
        if(document.hidden){cancelAnimationFrame(raf);}
        else{last=0;raf=requestAnimationFrame(frame);}});
    }
  }
  if(reduced)return;
  /* ---- button press ripple (not inside the lesson workspace) ---- */
  document.addEventListener("pointerdown",function(e){
    const b=e.target&&e.target.closest?e.target.closest("button"):null;
    if(!b||b.disabled)return;
    if(b.closest&&b.closest("#lesson-work"))return;
    const rect=b.getBoundingClientRect();
    if(!rect.width)return;
    if(getComputedStyle(b).position==="static")b.style.position="relative";
    b.style.overflow="hidden";
    const r=document.createElement("span");r.className="fx-ripple";
    const size=Math.max(rect.width,rect.height)*2;
    r.style.width=r.style.height=size+"px";
    r.style.left=(e.clientX-rect.left)+"px";r.style.top=(e.clientY-rect.top)+"px";
    b.appendChild(r);
    setTimeout(function(){if(r.parentNode)r.remove();},600);
  },true);
  /* ---- page transition when the page heading/route changes ---- */
  const main=document.getElementById("app");
  if(main&&typeof MutationObserver!=="undefined"){
    let lastKey="",timer=0;
    const obs=new MutationObserver(function(){
      clearTimeout(timer);
      timer=setTimeout(function(){
        const head=main.querySelector("h1,h2");
        const key=(typeof location!=="undefined"?location.hash:"")+"|"+
          (head?head.textContent.slice(0,60):"");
        if(key!==lastKey){lastKey=key;fxPageTransition();}
      },30);
    });
    obs.observe(main,{childList:true});
  }
  /* ---- XP pop when the bar width changes ---- */
  const bar=document.getElementById("xp-bar");
  if(bar&&typeof MutationObserver!=="undefined"){
    let lastW=bar.style.width;
    new MutationObserver(function(){
      if(bar.style.width===lastW)return;
      lastW=bar.style.width;
      const box=bar.closest?bar.closest(".xpbox"):null;
      if(!box)return;
      box.classList.remove("fx-xp-pop");void box.offsetWidth;
      box.classList.add("fx-xp-pop");
    }).observe(bar,{attributes:true,attributeFilter:["style"]});
  }
}
