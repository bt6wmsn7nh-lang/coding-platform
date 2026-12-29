"use strict";
/* Coding Platform site-theme.js - owner-chosen holiday/season theme.
   Chosen in the hidden admin panel (owner only), saved in this browser and
   to Firestore codingStatus/public.siteTheme so every visitor sees it once
   the rules allow admin writes there. Loaded in <head> after device.js so
   the saved theme applies before first paint; the server copy is fetched
   after load and wins over the local cache. */
const SITE_THEME_KEY = "codingSiteTheme";
const SITE_THEMES = [
  {id:"normal",name:"Normal",group:"Default",icon:"</>",decor:"",
   dark:null,light:null},
  {id:"spring",name:"Spring",group:"Season",icon:"🌸",decor:"🌸🌷🦋",topper:"🌸",lights:["#f9a8d4", "#4ade80", "#fde047", "#f472b6", "#86efac"],look:"Blossom topper sitting on top of the logo, flower garland with pink/green lights, falling petals",
   dark:{bg:"#0d1a14",panel:"#14261c",panel2:"#1b3325",text:"#eaf7ee",muted:"#a7c9b2",accent:"#f9a8d4",accent2:"#16a34a",border:"#2c4a36"},
   light:{bg:"#f2fbf0",panel:"#ffffff",panel2:"#e3f5df",text:"#17301f",muted:"#4c6b55",accent:"#db2777",accent2:"#16a34a",border:"#bfe3c2"}},
  {id:"summer",name:"Summer",group:"Season",icon:"☀️",decor:"☀️🌊🐚",topper:"☀️",lights:["#fbbf24", "#38bdf8", "#fb923c", "#fde047", "#22d3ee"],look:"Sun topper sitting on top of the logo, beach garland with sunny lights, falling suns and waves",
   dark:{bg:"#0a1a26",panel:"#102635",panel2:"#17364a",text:"#eaf6ff",muted:"#a5c8de",accent:"#fbbf24",accent2:"#0284c7",border:"#24506b"},
   light:{bg:"#fff8e6",panel:"#ffffff",panel2:"#e0f2fe",text:"#12303f",muted:"#4a6b7d",accent:"#d97706",accent2:"#0284c7",border:"#bae0f5"}},
  {id:"fall",name:"Fall / Autumn",group:"Season",icon:"🍂",decor:"🍂🍁🌰",topper:"🍂",lights:["#fb923c", "#b45309", "#facc15", "#dc2626", "#f59e0b"],look:"Leaf topper sitting on top of the logo, autumn garland with orange lights, falling leaves",
   dark:{bg:"#1d1208",panel:"#2a1a0d",panel2:"#3a2412",text:"#fdf0e0",muted:"#d3ab84",accent:"#fb923c",accent2:"#b45309",border:"#5c3a1a"},
   light:{bg:"#fdf3e3",panel:"#ffffff",panel2:"#fde8cd",text:"#3a2410",muted:"#7d5a38",accent:"#c2410c",accent2:"#b45309",border:"#f0d3a8"}},
  {id:"winter",name:"Winter",group:"Season",icon:"❄️",decor:"❄️☃️✦",topper:"⛄",lights:["#7dd3fc", "#e0f2fe", "#60a5fa", "#bae6fd", "#ffffff"],look:"Snowman topper sitting on top of the logo, icy garland with blue/white lights, falling snow",
   dark:{bg:"#0a1626",panel:"#12233c",panel2:"#1a3050",text:"#eaf4ff",muted:"#a9c4e2",accent:"#7dd3fc",accent2:"#2563eb",border:"#2a4a73"},
   light:{bg:"#eef6ff",panel:"#ffffff",panel2:"#dbeafe",text:"#12283f",muted:"#4c6a8a",accent:"#0369a1",accent2:"#2563eb",border:"#bcd7f5"}},
  {id:"newyear",name:"New Year",group:"Holiday",icon:"🎆",decor:"🎆✨🎉",topper:"🥳",lights:["#facc15", "#a78bfa", "#f472b6", "#38bdf8", "#fde047"],look:"Party topper sitting on top of the logo, party garland with gold lights, falling confetti sparks",
   dark:{bg:"#120e24",panel:"#1c1738",panel2:"#282052",text:"#f1edff",muted:"#bdb2e8",accent:"#facc15",accent2:"#7c3aed",border:"#3d2f78"},
   light:{bg:"#f4f1ff",panel:"#ffffff",panel2:"#e9e2ff",text:"#241a4a",muted:"#5f548c",accent:"#b45309",accent2:"#7c3aed",border:"#d3c6f5"}},
  {id:"valentines",name:"Valentine's Day",group:"Holiday",icon:"💖",decor:"💖♥💕",topper:"💖",lights:["#f472b6", "#ef4444", "#f9a8d4", "#ec4899", "#fda4af"],look:"Heart topper sitting on top of the logo, heart garland with pink/red lights, falling hearts",
   dark:{bg:"#220d18",panel:"#331222",panel2:"#471a30",text:"#ffeef5",muted:"#e3a9c0",accent:"#f472b6",accent2:"#db2777",border:"#66264a"},
   light:{bg:"#fff0f5",panel:"#ffffff",panel2:"#ffe0ec",text:"#43152a",muted:"#8a4c68",accent:"#be185d",accent2:"#db2777",border:"#f5c2d8"}},
  {id:"stpatricks",name:"St. Patrick's Day",group:"Holiday",icon:"☘️",decor:"☘️🍀✦",topper:"☘️",lights:["#4ade80", "#16a34a", "#facc15", "#86efac", "#22c55e"],look:"Shamrock topper sitting on top of the logo, clover garland with green/gold lights, falling clovers",
   dark:{bg:"#081a0e",panel:"#0f2a17",panel2:"#173d21",text:"#eaffef",muted:"#a3d1ae",accent:"#4ade80",accent2:"#15803d",border:"#245c33"},
   light:{bg:"#eefbf0",panel:"#ffffff",panel2:"#dcf5e0",text:"#12351c",muted:"#4c7355",accent:"#15803d",accent2:"#16a34a",border:"#b9e4c2"}},
  {id:"easter",name:"Easter",group:"Holiday",icon:"🐣",decor:"🐣🌷🥚",topper:"🐰",lights:["#f9a8d4", "#c4b5fd", "#fde68a", "#86efac", "#fbcfe8"],look:"Bunny topper sitting on top of the logo, pastel egg garland with soft lights, falling eggs and tulips",
   dark:{bg:"#171326",panel:"#221b3a",panel2:"#2f2650",text:"#f5f0ff",muted:"#c2b5e8",accent:"#f9a8d4",accent2:"#8b5cf6",border:"#463a73"},
   light:{bg:"#fdf4ff",panel:"#ffffff",panel2:"#f3e8ff",text:"#31204a",muted:"#6d5a8c",accent:"#c026d3",accent2:"#8b5cf6",border:"#e3cdf5"}},
  {id:"earthday",name:"Earth Day",group:"Holiday",icon:"🌍",decor:"🌍🌱♻️",topper:"🌍",lights:["#34d399", "#38bdf8", "#4ade80", "#facc15", "#2dd4bf"],look:"Earth topper sitting on top of the logo, leaf garland with green/blue lights, falling leaves",
   dark:{bg:"#0a1c16",panel:"#112b20",panel2:"#183c2c",text:"#eafff3",muted:"#a5d3ba",accent:"#34d399",accent2:"#059669",border:"#265c43"},
   light:{bg:"#effcf4",panel:"#ffffff",panel2:"#dcf5e6",text:"#123528",muted:"#4c7561",accent:"#047857",accent2:"#059669",border:"#b9e6cd"}},
  {id:"july4",name:"July 4th",group:"Holiday",icon:"🎇",decor:"🎇⭐🎆",topper:"🎆",lights:["#ef4444", "#ffffff", "#3b82f6", "#f87171", "#93c5fd"],look:"Fireworks topper sitting on top of the logo, red/white/blue star garland and lights, falling stars",
   dark:{bg:"#0d1226",panel:"#161d3d",panel2:"#202a56",text:"#eef1ff",muted:"#aeb9e8",accent:"#f87171",accent2:"#2563eb",border:"#33428a"},
   light:{bg:"#f0f3ff",panel:"#ffffff",panel2:"#e0e7ff",text:"#1c2450",muted:"#55609c",accent:"#dc2626",accent2:"#2563eb",border:"#c3cdf5"}},
  {id:"backtoschool",name:"Back to School",group:"Holiday",icon:"🎒",decor:"✏️📚🍎",topper:"🎓",lights:["#facc15", "#65a30d", "#ef4444", "#38bdf8", "#fb923c"],look:"Graduation-cap topper sitting on top of the logo, pencil/book garland with bright lights, falling school items",
   dark:{bg:"#141a10",panel:"#1f2817",panel2:"#2c3a20",text:"#f4fbe9",muted:"#bccfa3",accent:"#facc15",accent2:"#65a30d",border:"#43582c"},
   light:{bg:"#fbfce9",panel:"#ffffff",panel2:"#eef5d8",text:"#2c3a14",muted:"#65754c",accent:"#a16207",accent2:"#65a30d",border:"#dbe8b9"}},
  {id:"halloween",name:"Halloween",group:"Holiday",icon:"🎃",decor:"🎃🦇👻",topper:"🎃",lights:["#fb923c", "#a855f7", "#4ade80", "#facc15", "#7c3aed"],look:"Pumpkin topper sitting on top of the logo, pumpkin/bat garland with orange/purple lights, falling ghosts",
   dark:{bg:"#150d1f",panel:"#211331",panel2:"#2e1b45",text:"#f7edff",muted:"#c4a8e3",accent:"#fb923c",accent2:"#7c3aed",border:"#472a6b"},
   light:{bg:"#faf0ff",panel:"#ffffff",panel2:"#f0e0ff",text:"#33154a",muted:"#73548c",accent:"#c2410c",accent2:"#7c3aed",border:"#ddc2f5"}},
  {id:"thanksgiving",name:"Thanksgiving",group:"Holiday",icon:"🦃",decor:"🦃🍂🥧",topper:"🦃",lights:["#f59e0b", "#b45309", "#dc2626", "#facc15", "#92400e"],look:"Turkey topper sitting on top of the logo, harvest garland with amber lights, falling leaves and pies",
   dark:{bg:"#1f130a",panel:"#2e1d10",panel2:"#402916",text:"#fdf1e0",muted:"#dcb48c",accent:"#f59e0b",accent2:"#b45309",border:"#633f1d"},
   light:{bg:"#fdf6e9",panel:"#ffffff",panel2:"#faecd2",text:"#402a12",muted:"#82603c",accent:"#b45309",accent2:"#d97706",border:"#eed9ae"}},
  {id:"christmas",name:"Christmas",group:"Holiday",icon:"🎄",decor:"❄️🎄⭐",topper:"🎅",lights:["#ef4444", "#22c55e", "#facc15", "#38bdf8", "#ffffff"],look:"Santa topper sitting on top of the logo like a Santa hat, Christmas lights garland (red/green/gold/blue/white bulbs) with trees and stars, falling snow",
   dark:{bg:"#0c1a12",panel:"#13271a",panel2:"#1b3825",text:"#effff2",muted:"#a9d3b4",accent:"#f87171",accent2:"#16a34a",border:"#2c5c3a"},
   light:{bg:"#f0fdf2",panel:"#ffffff",panel2:"#dcf5e0",text:"#17301e",muted:"#4c7355",accent:"#dc2626",accent2:"#16a34a",border:"#b9e4c2"}},
  {id:"birthday",name:"Birthday",group:"Holiday",icon:"🎂",decor:"🎂🎈🎉",topper:"🎂",lights:["#f472b6", "#a855f7", "#38bdf8", "#facc15", "#4ade80"],look:"Cake topper sitting on top of the logo, balloon garland with rainbow lights, falling balloons and confetti",
   dark:{bg:"#1c1026",panel:"#2a183d",panel2:"#3a2256",text:"#fbeeff",muted:"#d3aee8",accent:"#f472b6",accent2:"#9333ea",border:"#55307d"},
   light:{bg:"#fdf2ff",panel:"#ffffff",panel2:"#f5e0ff",text:"#3a1a4a",muted:"#7d548c",accent:"#c026d3",accent2:"#9333ea",border:"#e8c2f5"}}
];
function siteThemeById(id){
  for(let i=0;i<SITE_THEMES.length;i++)if(SITE_THEMES[i].id===id)return SITE_THEMES[i];
  return SITE_THEMES[0];
}
function normalizeSiteTheme(id){
  return SITE_THEMES.some(function(t){return t.id===id;})?id:"normal";
}
function encodeSiteThemeDoc(themeId,now){
  return {fields:{
    siteTheme:{stringValue:normalizeSiteTheme(themeId)},
    themeUpdatedAt:{integerValue:String(typeof now==="number"?now:Date.now())}
  }};
}
function decodeSiteThemeDoc(doc){
  const f=doc&&doc.fields;
  if(!f||!f.siteTheme||f.siteTheme.stringValue==null)return null;
  return normalizeSiteTheme(f.siteTheme.stringValue);
}
let currentSiteTheme="normal";
function loadSiteTheme(storage){
  try{
    const s=storage||(typeof localStorage!=="undefined"?localStorage:null);
    return normalizeSiteTheme(s?s.getItem(SITE_THEME_KEY):null);
  }catch(e){return "normal";}
}
function saveSiteTheme(themeId,storage){
  const clean=normalizeSiteTheme(themeId);
  try{
    const s=storage||(typeof localStorage!=="undefined"?localStorage:null);
    if(s)s.setItem(SITE_THEME_KEY,clean);
  }catch(e){}
  return clean;
}
/* v2.43.0: holiday topper sits ON TOP of the logo like a Santa hat
   (centered over the logo's top edge, tilted - not a corner badge),
   plus a named theme chip, a garland/lights strip under the header,
   corner clusters and (via CSS) a small icon on cards. Pure overlay:
   it sits on top of every World's own look, so World 2-100 keep their
   colors/glitch while the holiday decorations stay visible. */
function themeDecorHtml42(theme){
  const chars=Array.from(theme.decor||theme.icon||"");
  let h='<span class="garland-wire" aria-hidden="true"></span>';
  for(let i=0;i<28;i++){
    const drop=Math.round(8*Math.abs(Math.sin(i/27*Math.PI*3)));
    if(i%4===2)h+='<span class="g-item" aria-hidden="true" style="margin-top:'
      +(2+drop)+'px">'+chars[(i>>2)%chars.length]+'</span>';
    else h+='<i class="bulb c'+(i%5)+'" aria-hidden="true" style="margin-top:'
      +(3+drop)+'px"></i>';
  }
  return h;
}
function renderThemeDecor42(theme){
  if(typeof document==="undefined"||!document.body)return;
  const ids=["theme-logo-topper","theme-logo-badge","theme-chip","theme-garland",
             "theme-garland-footer","theme-hang-l","theme-hang-r",
             "theme-corner-l","theme-corner-r"];
  if(!theme.decor){
    ids.forEach(function(id){
      const el=document.getElementById(id);if(el)el.remove();});
    return;
  }
  const brand=document.querySelector?document.querySelector("header .brand"):null;
  const oldBadge=document.getElementById("theme-logo-badge");
  if(oldBadge)oldBadge.remove();
  if(brand&&!document.getElementById("theme-logo-topper")){
    const topper=document.createElement("span");
    topper.id="theme-logo-topper";topper.setAttribute("aria-hidden","true");
    brand.appendChild(topper);
  }
  const topper=document.getElementById("theme-logo-topper");
  if(topper){topper.textContent=theme.topper||theme.icon;
    topper.title=theme.name+" theme";}
  const header=document.querySelector?document.querySelector("header"):null;
  if(header&&brand&&!document.getElementById("theme-chip")){
    const chip=document.createElement("span");
    chip.id="theme-chip";chip.setAttribute("aria-hidden","true");
    header.insertBefore(chip,brand.nextSibling);
  }
  const chip=document.getElementById("theme-chip");
  if(chip)chip.textContent=theme.icon+" "+theme.name;
  if(header&&!document.getElementById("theme-garland")){
    const g=document.createElement("div");
    g.id="theme-garland";g.setAttribute("aria-hidden","true");
    header.appendChild(g);
  }
  const garland=document.getElementById("theme-garland");
  if(garland&&garland.getAttribute("data-theme")!==theme.id){
    garland.innerHTML=themeDecorHtml42(theme);
    garland.setAttribute("data-theme",theme.id);
  }
  const footer=document.querySelector?document.querySelector("footer"):null;
  if(footer&&!document.getElementById("theme-garland-footer")){
    const fg=document.createElement("div");
    fg.id="theme-garland-footer";fg.setAttribute("aria-hidden","true");
    footer.insertBefore(fg,footer.firstChild);
  }
  const fgarland=document.getElementById("theme-garland-footer");
  if(fgarland&&fgarland.getAttribute("data-theme")!==theme.id){
    fgarland.innerHTML=themeDecorHtml42(theme);
    fgarland.setAttribute("data-theme",theme.id);
  }
  [["theme-hang-l",0],["theme-hang-r",1]].forEach(function(pair){
    let el=document.getElementById(pair[0]);
    if(!el){el=document.createElement("div");el.id=pair[0];
      el.setAttribute("aria-hidden","true");document.body.appendChild(el);}
    el.textContent=pair[1]?(theme.topper||theme.icon):theme.icon;
  });
  [["theme-corner-l",0],["theme-corner-r",1]].forEach(function(pair){
    let el=document.getElementById(pair[0]);
    if(!el){el=document.createElement("div");el.id=pair[0];
      el.setAttribute("aria-hidden","true");document.body.appendChild(el);}
    const chars=Array.from(theme.decor);
    el.textContent=chars[pair[1]%chars.length]+" "+theme.icon+" "
      +chars[(pair[1]+2)%chars.length];
  });
}
function applySiteTheme(themeId,persist){
  const theme=siteThemeById(normalizeSiteTheme(themeId));
  currentSiteTheme=theme.id;
  if(persist)saveSiteTheme(theme.id);
  if(typeof document==="undefined"||!document.documentElement)return theme;
  const root=document.documentElement;
  if(root.dataset)root.dataset.siteTheme=theme.id;
  const light=root.dataset&&root.dataset.theme==="light";
  const vars=light?theme.light:theme.dark;
  const names={bg:"--bg",panel:"--panel",panel2:"--panel2",text:"--text",
    muted:"--muted",accent:"--accent",accent2:"--accent2",border:"--border"};
  Object.keys(names).forEach(function(k){
    if(vars&&vars[k])root.style.setProperty(names[k],vars[k]);
    else root.style.removeProperty(names[k]);
  });
  if(theme.decor){
    root.style.setProperty("--theme-icon",'"'+theme.icon+'"');
    root.style.setProperty("--theme-topper",'"'+(theme.topper||theme.icon)+'"');
    (theme.lights||[]).forEach(function(c,i){
      root.style.setProperty("--g"+(i+1),c);});
  }else{
    root.style.removeProperty("--theme-icon");
    root.style.removeProperty("--theme-topper");
    for(let i=1;i<=5;i++)root.style.removeProperty("--g"+i);
  }
  const meta=document.querySelector?document.querySelector('meta[name="theme-color"]'):null;
  if(meta&&vars)meta.setAttribute("content",vars.bg);
  /* falling decorations (pure CSS animation, pointer-events none) */
  let decor=document.getElementById?document.getElementById("site-decor"):null;
  if(!theme.decor){if(decor)decor.remove();renderThemeDecor42(theme);return theme;}
  if(!document.body)return theme;
  renderThemeDecor42(theme);
  if(!decor){
    decor=document.createElement("div");
    decor.id="site-decor";decor.setAttribute("aria-hidden","true");
    document.body.appendChild(decor);
  }
  const chars=Array.from(theme.decor);
  let h="";
  for(let i=0;i<24;i++){
    const left=((i*41)%97)+1,delay=((i*7)%12),dur=9+((i*3)%8),size=13+((i*5)%14);
    h+='<span class="decor-d'+(i%3)+'" style="left:'+left
      +'%;animation-delay:-'+delay+'s;animation-duration:'+(dur+(i%3)*4)
      +'s;font-size:'+size+'px;--sway:'+((i%2?1:-1)*(18+(i%4)*10))
      +'px">'+chars[i%chars.length]+'</span>';
  }
  decor.innerHTML=h;
  return theme;
}
function fetchSiteTheme(){
  if(typeof fetch==="undefined")return Promise.resolve(null);
  return fetch("https://firestore.googleapis.com/v1/projects/blox-b273c/databases/(default)/documents/codingStatus/public")
    .then(function(res){if(!res.ok)throw new Error("HTTP "+res.status);return res.json();})
    .then(function(doc){
      const id=decodeSiteThemeDoc(doc);
      if(id&&id!==currentSiteTheme)applySiteTheme(id,true);
      return id;
    }).catch(function(){return null;});
}
if(typeof document!=="undefined"&&document.documentElement){
  applySiteTheme(loadSiteTheme(),false);
  if(document.addEventListener)
    document.addEventListener("DOMContentLoaded",function(){
      applySiteTheme(currentSiteTheme,false);fetchSiteTheme();});
  /* light/dark setting flips data-theme: re-apply the matching variant */
  try{
    if(typeof MutationObserver!=="undefined")
      new MutationObserver(function(){applySiteTheme(currentSiteTheme,false);})
        .observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});
  }catch(e){}
}
