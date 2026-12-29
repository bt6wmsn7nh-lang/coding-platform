"use strict";
/* Coding Platform app/routing.js - classic script, shared scope, load order matters (see public/index.html) */
  function routeFromHash(){
    const route=parseRouteHash(typeof location!=="undefined"?location.hash:"");
    if(!route)return false;
    if(route.name==="project")return openProjectFromHash();
    if(route.name==="adminpanel"){
      /* Canonical address is exactly /#/adminpanelcodequest (root index.html) -
         legacy variants are rewritten in place, no #404 suffix needed. */
      if(typeof location!=="undefined"&&!isExactAdminPanelHash(location.hash)){
        try{history.replaceState(null,"",adminPanelHash());}
        catch(e){location.hash=adminPanelHash();}
      }
      showAdminPanel();return true;}
    if(route.name==="user"){showProfile(route.username);return true;}
    if(route.name==="account-recovery"){showAccountRecovery();return true;}
    if(route.name==="members"){showMembers();return true;}
    if(route.name==="collab"){showCollab(route.id);return true;}
    if(route.name==="world"){
      if(route.world>highestUnlockedWorld(state.xp)){showNotFound();return true;}
      state.world=normalizeWorld(route.world,state.xp);save();showHome();return true;}
    goNav(route.name,true);
    return true;
  }

