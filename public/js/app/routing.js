"use strict";
/* Coding Platform app/routing.js - classic script, shared scope, load order matters (see public/index.html) */
  function routeFromHash(){
    const route=parseRouteHash(typeof location!=="undefined"?location.hash:"");
    if(!route)return false;
    if(route.name==="project")return openProjectFromHash();
    if(route.name==="adminpanel"){showAdminPanel();return true;}
    if(route.name==="user"){showProfile(route.username);return true;}
    if(route.name==="account-recovery"){showAccountRecovery();return true;}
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

