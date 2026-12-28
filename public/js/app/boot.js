"use strict";
/* Coding Platform app/boot.js - classic script, shared scope, load order matters (see public/index.html) */
if(typeof document!=="undefined"&&app){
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
