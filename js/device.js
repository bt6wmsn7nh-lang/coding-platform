"use strict";
/* ---- v2.19.0 device detection: phone / tablet / computer ---- */
function detectDevice(info){
  info=info||{};
  const width=Number(info.width)||0,height=Number(info.height)||0;
  const ua=String(info.userAgent||"");
  const platform=String(info.platform||"");
  const touchPoints=Number(info.maxTouchPoints)||0;
  const touch=!!info.touch||touchPoints>0;
  const coarse=!!info.pointerCoarse;
  const uaMobile=info.uaMobile===true;
  const shortSide=Math.min(width||9999,height||9999);
  const longSide=Math.max(width,height);
  let type=null;
  if(/iPad|Tablet|PlayBook|Silk/i.test(ua))type="tablet";
  else if(/iPhone|iPod/i.test(ua))type="phone";
  else if(/Android/i.test(ua))type=/Mobile/i.test(ua)?"phone":"tablet";
  else if(platform==="MacIntel"&&touchPoints>1)type="tablet"; /* iPad desktop UA */
  else if(uaMobile)type=shortSide>=600?"tablet":"phone";
  if(!type){
    if(touch&&shortSide<=540&&longSide<=1024)type="phone";
    else if(touch&&shortSide>=600&&shortSide<=1100)type="tablet";
    else if(touch&&coarse&&width>0&&width<=700)type="phone";
    else type="computer";
  }
  /* Layout follows the usable size too, so a narrow computer window gets the
     compact layout and a phone in landscape keeps the phone layout. */
  let layout;
  if(type==="phone")layout="phone";
  else if(width>0&&width<=700)layout="phone";
  else if(type==="tablet")layout="tablet";
  else if(width>0&&width<=1100&&(touch||coarse))layout="tablet";
  else if(width>0&&width<=900)layout="tablet";
  else layout="computer";
  const labels={phone:"Phone",tablet:"Tablet",computer:"Computer"};
  return {type:type,layout:layout,touch:touch,width:width,height:height,
    orientation:height>=width?"portrait":"landscape",
    label:labels[type],layoutLabel:labels[layout]};
}
function deviceInfoFromBrowser(win,nav){
  win=win||(typeof window!=="undefined"?window:{});
  nav=nav||(typeof navigator!=="undefined"?navigator:{});
  let coarse=false;
  try{coarse=!!(win.matchMedia&&win.matchMedia("(pointer: coarse)").matches);}catch(e){}
  const uaData=nav.userAgentData||{};
  return {width:win.innerWidth||0,height:win.innerHeight||0,
    userAgent:nav.userAgent||"",platform:nav.platform||"",
    maxTouchPoints:nav.maxTouchPoints||0,
    touch:("ontouchstart" in win)||(nav.maxTouchPoints||0)>0,
    pointerCoarse:coarse,uaMobile:uaData.mobile};
}
const SETTINGS_KEY="codingPlatformSettings";
const DEFAULT_SETTINGS={theme:"system",textSize:"normal",reduceMotion:false,sound:true,deviceLayout:"auto"};
function normalizeSettings(raw){
  raw=raw&&typeof raw==="object"?raw:{};
  return {
    theme:["light","dark","system"].indexOf(raw.theme)>=0?raw.theme:"system",
    textSize:["small","normal","large"].indexOf(raw.textSize)>=0?raw.textSize:"normal",
    reduceMotion:!!raw.reduceMotion,
    sound:raw.sound!==false,
    deviceLayout:["auto","phone","tablet","computer"].indexOf(raw.deviceLayout)>=0?raw.deviceLayout:"auto"
  };
}
function loadSettings(storage){
  try{
    const s=storage||(typeof localStorage!=="undefined"?localStorage:null);
    return normalizeSettings(s?JSON.parse(s.getItem(SETTINGS_KEY)||"null"):null);
  }catch(e){return normalizeSettings(null);}
}
function saveSettings(settings,storage){
  const clean=normalizeSettings(settings);
  try{
    const s=storage||(typeof localStorage!=="undefined"?localStorage:null);
    if(s)s.setItem(SETTINGS_KEY,JSON.stringify(clean));
  }catch(e){}
  return clean;
}
function resolveTheme(theme,prefersDark){
  if(theme==="light"||theme==="dark")return theme;
  return prefersDark?"dark":"light";
}
let currentDevice=detectDevice(typeof window!=="undefined"?deviceInfoFromBrowser():{});
let currentSettings=loadSettings();
function applyDeviceAndSettings(){
  if(typeof document==="undefined"||!document.documentElement)return currentDevice;
  currentSettings=loadSettings();
  const detected=detectDevice(deviceInfoFromBrowser());
  const layout=currentSettings.deviceLayout==="auto"?detected.layout:currentSettings.deviceLayout;
  currentDevice=Object.assign({},detected,{layout:layout,
    layoutLabel:{phone:"Phone",tablet:"Tablet",computer:"Computer"}[layout],
    override:currentSettings.deviceLayout!=="auto"});
  let prefersDark=true;
  try{prefersDark=!!(window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches);}catch(e){}
  const theme=resolveTheme(currentSettings.theme,prefersDark);
  const root=document.documentElement;
  [root,document.body].forEach(function(el){
    if(!el||!el.classList)return;
    ["phone","tablet","computer"].forEach(function(k){
      el.classList.toggle("device-"+k,currentDevice.type===k);
      el.classList.toggle("layout-"+k,layout===k);
    });
    el.classList.toggle("is-touch",currentDevice.touch);
    el.classList.toggle("reduce-motion",currentSettings.reduceMotion);
    el.classList.toggle("text-small",currentSettings.textSize==="small");
    el.classList.toggle("text-large",currentSettings.textSize==="large");
    if(el.dataset){
      el.dataset.device=currentDevice.type;
      el.dataset.layout=layout;
      el.dataset.theme=theme;
    }
  });
  if(root.dataset)root.dataset.theme=theme;
  const meta=document.querySelector?document.querySelector('meta[name="theme-color"]'):null;
  if(meta)meta.setAttribute("content",theme==="light"?"#eef4ff":"#0b1220");
  (document.querySelectorAll?document.querySelectorAll("[data-device-label]"):[]).forEach(function(el){
    el.textContent=currentDevice.label+" layout: "+currentDevice.layoutLabel
      +(currentDevice.override?" (set in Settings)":" (auto)")
      +" - "+currentDevice.width+"x"+currentDevice.height+" "+currentDevice.orientation;
  });
  return currentDevice;
}
function playUiSound(kind){
  if(!currentSettings.sound||typeof window==="undefined")return false;
  try{
    const AC=window.AudioContext||window.webkitAudioContext;
    if(!AC)return false;
    const ctx=playUiSound._ctx||(playUiSound._ctx=new AC());
    if(ctx.state==="suspended"&&ctx.resume)ctx.resume();
    const notes=kind==="levelup"?[523,659,784,1047]:[660];
    notes.forEach(function(freq,i){
      const osc=ctx.createOscillator(),gain=ctx.createGain();
      osc.type="sine";osc.frequency.value=freq;
      gain.gain.setValueAtTime(0.08,ctx.currentTime+i*0.09);
      gain.gain.exponentialRampToValueAtTime(0.001,ctx.currentTime+i*0.09+0.22);
      osc.connect(gain);gain.connect(ctx.destination);
      osc.start(ctx.currentTime+i*0.09);osc.stop(ctx.currentTime+i*0.09+0.24);
    });
    return true;
  }catch(e){return false;}
}
if(typeof document!=="undefined"){
  applyDeviceAndSettings();
  if(document.addEventListener)document.addEventListener("DOMContentLoaded",applyDeviceAndSettings);
  if(typeof window!=="undefined"&&window.addEventListener){
    let deviceTimer=null;
    const reapply=function(){clearTimeout(deviceTimer);deviceTimer=setTimeout(applyDeviceAndSettings,80);};
    window.addEventListener("resize",reapply);
    window.addEventListener("orientationchange",reapply);
    try{
      const mq=window.matchMedia("(prefers-color-scheme: dark)");
      if(mq&&mq.addEventListener)mq.addEventListener("change",applyDeviceAndSettings);
    }catch(e){}
  }
}
