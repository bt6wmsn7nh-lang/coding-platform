"use strict";
/* Coding Platform app/admin-ui.js - classic script, shared scope, load order matters (see public/index.html) */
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
    /* Already-known owner/admin goes straight to the PIN gate. */
    if(canAccessAdminPanel(!!auth,myUsername(),isAdminUser)){
      if(adminPinOk){renderAdminPanel();return;}
      renderAdminPin();
      pullProgress();checkAdmin();
      return;
    }
    const settle=function(p){return Promise.resolve(p).catch(function(){return false;});};
    const checks=Promise.all([settle(pullProgress()),settle(checkAdmin())]);
    let adminGateSettled=false;
    function decide(results){
      if(adminGateSettled||!isAdminPanelHash(location.hash))return;
      adminGateSettled=true;
      const admin=!!(results&&results[1])||isAdminUser;
      if(!canAccessAdminPanel(!!auth,myUsername(),admin)){showNotFound();return;}
      if(adminPinOk){renderAdminPanel();return;}
      renderAdminPin();
    }
    /* A slow check must never 404 the owner: on timeout keep waiting
       for the real result instead of deciding on missing identity. */
    setTimeout(function(){
      if(adminGateSettled||!isAdminPanelHash(location.hash))return;
      if(canAccessAdminPanel(!!auth,myUsername(),isAdminUser)){decide(null);return;}
      const el=document.getElementById("admin-checking");
      if(el)el.textContent="Still checking your account...";
    },8000);
    checks.then(decide).catch(function(){decide(null);});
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

  let adminThemeSaved=null,adminThemePreview=null;
  function adminThemeHtml(){
    if(!isOwnerUsername(myUsername()))
      return '<section class="card" style="margin-top:16px"><h2>Site theme</h2>'
        +'<p class="muted">Only the owner (Codequest) can change the site theme.</p></section>';
    adminThemeSaved=currentSiteTheme;adminThemePreview=null;
    const groups=["Default","Season","Holiday"];
    let h='<section class="card" style="margin-top:16px"><h2>Site theme</h2>'
      +'<p class="muted">Pick a holiday or season theme for the whole site. '
      +'Clicking one previews it right away - then Apply to keep it for everyone, '
      +'or Cancel to go back. The theme you apply stays until you change it - '
      +'it never expires or switches by itself. Normal turns decorations off. '
      +'Preview shows the real thing: holiday topper on top of the logo (like a Santa hat), theme chip, '
      +'garland/lights under the header, corners, card icons and falling decorations - '
      +'in every World too.</p>';
    groups.forEach(function(g){
      h+='<h3>'+g+(g==="Default"?"":"s")+'</h3><div class="theme-grid">'
        +SITE_THEMES.filter(function(t){return t.group===g;}).map(function(t){
          const vars=t.dark||{bg:"#0b1220",accent:"#38bdf8",accent2:"#2563eb"};
          return '<button type="button" class="theme-pick" data-theme-pick="'+t.id+'" '
            +'aria-pressed="'+(currentSiteTheme===t.id)+'">'
            +'<span class="theme-icon" aria-hidden="true">'+themeIconSvg(t.icon,30)+'</span>'
            +'<span class="theme-name">'+esc(t.name)+'</span>'
            +(t.look?'<span class="theme-look">'+esc(t.look)+'</span>':"")
            +'<span class="theme-swatches" aria-hidden="true"><i style="background:'+vars.bg
            +'"></i><i style="background:'+vars.accent+'"></i><i style="background:'
            +vars.accent2+'"></i></span>'
            +(currentSiteTheme===t.id?'<span class="theme-current">&#10003; current</span>':"")
            +'</button>';
        }).join("")+'</div>';
    });
    h+='<div class="row"><button type="button" class="primary" id="theme-apply" disabled>'
      +'Apply theme for everyone</button>'
      +'<button type="button" id="theme-cancel" disabled>Cancel preview</button></div>'
      +'<p id="theme-msg" aria-live="polite"></p></section>';
    return h;
  }
  function wireAdminTheme(){
    const applyBtn=document.getElementById("theme-apply");
    if(!applyBtn)return;
    const cancelBtn=document.getElementById("theme-cancel");
    const msg=document.getElementById("theme-msg");
    app.querySelectorAll("[data-theme-pick]").forEach(function(b){
      b.addEventListener("click",function(){
        adminThemePreview=b.getAttribute("data-theme-pick");
        applySiteTheme(adminThemePreview,false);
        app.querySelectorAll("[data-theme-pick]").forEach(function(x){
          x.setAttribute("aria-pressed",String(x===b));});
        applyBtn.disabled=false;cancelBtn.disabled=false;
        msg.textContent="Previewing "+siteThemeById(adminThemePreview).name
          +" - look at the topper on top of the logo, garland/lights and cards. "
          +"Apply to keep it, or Cancel to go back.";
      });
    });
    cancelBtn.addEventListener("click",function(){
      applySiteTheme(adminThemeSaved||"normal",false);
      adminThemePreview=null;renderAdminPanel();
    });
    applyBtn.addEventListener("click",function(){
      const id=adminThemePreview||currentSiteTheme;
      const now=Date.now();
      /* pending until the cloud confirms; stays on this device either way */
      applySiteTheme(id,true,now,true);
      adminThemeSaved=id;adminThemePreview=null;
      applyBtn.disabled=true;cancelBtn.disabled=true;
      msg.textContent="Saving "+siteThemeById(id).name+" for everyone...";
      cloudFetch("/codingStatus/public?updateMask.fieldPaths=siteTheme"
          +"&updateMask.fieldPaths=themeUpdatedAt",
          {method:"PATCH",headers:{"Content-Type":"application/json"},
           body:JSON.stringify(encodeSiteThemeDoc(id,now))})
        .then(function(){
          saveSiteTheme(id,null,now,false);
          msg.textContent=siteThemeById(id).name
            +" theme is live for everyone and stays until you change it. "
            +"Visitors get it on their next page load.";
        })
        .catch(function(e){
          msg.textContent=siteThemeById(id).name+" theme is applied and stays "
            +"on this device until you change it, but the server save failed ("
            +((e&&e.message)||e)+"). Other visitors will not see it yet - it "
            +"retries by itself next time you visit signed in, or publish the "
            +"updated Firestore rules / check your codingAdmins doc, then Apply again.";
        });
    });
  }
  /* v2.49.0: if the owner's last theme change never reached the cloud,
     push it again (owner signed in only). Until then it stays applied
     locally and no stale cloud copy can revert it. */
  function pushPendingSiteTheme(){
    const rec=typeof loadSiteThemeRecord==="function"?loadSiteThemeRecord():null;
    if(!rec||!rec.pending||!auth||!isOwnerUsername(myUsername()))
      return Promise.resolve(false);
    return cloudFetch("/codingStatus/public?updateMask.fieldPaths=siteTheme"
        +"&updateMask.fieldPaths=themeUpdatedAt",
        {method:"PATCH",headers:{"Content-Type":"application/json"},
         body:JSON.stringify(encodeSiteThemeDoc(rec.id,rec.updatedAt||Date.now()))})
      .then(function(){saveSiteTheme(rec.id,null,rec.updatedAt,false);return true;})
      .catch(function(){return false;});
  }
  /* ---- Admin AI: owner tells it, safe changes with preview/confirm/undo ---- */
  let adminAiPending=null;
  function adminAiHtml(){
    if(!isOwnerUsername(myUsername()))
      return '<section class="card" style="margin-top:16px"><h2>Admin AI</h2>'
        +'<p class="muted">Only the owner (Codequest) can use the Admin AI.</p></section>';
    return '<section class="card" style="margin-top:16px"><h2>🤖 Admin AI</h2>'
      +'<p class="muted">Tell it what to change and it makes the site better: themes, announcement banner, '
      +'maintenance mode, featured track, hero text. It previews first and nothing applies until you tap Confirm. '
      +'Undo reverses the last change. Safe settings only - it cannot deploy code or edit lessons.</p>'
      +'<div id="admin-ai-msgs" aria-live="polite"></div>'
      +'<div class="row" id="admin-ai-chips"></div>'
      +'<form id="admin-ai-form" class="row"><input type="text" id="admin-ai-input" maxlength="300" '
      +'placeholder="e.g. Make it Christmas and banner: New lessons!" aria-label="Tell the Admin AI what to change" style="flex:1;min-width:200px">'
      +'<button type="submit" class="primary">Tell it</button>'
      +'<button type="button" id="admin-ai-undo">Undo last change</button></form>'
      +'<div id="admin-ai-preview"></div></section>';
  }
  function adminAiSavedState(){
    return {config:normalizeSiteConfig(currentSiteConfig),theme:currentSiteTheme};
  }
  function adminAiApplyState(state,persist,now,pending){
    applySiteTheme(state.theme,persist,now,pending);
    applySiteConfig(state.config,persist);
  }
  function adminAiPersist(state,msgEl){
    const now=Date.now();
    adminAiApplyState(state,true,now,true);
    const fields=["siteTheme","themeUpdatedAt","bannerOn","bannerText","maintenanceOn",
      "maintenanceText","featuredTrack","heroText","configUpdatedAt"];
    const qs=fields.map(function(f){return "updateMask.fieldPaths="+f;}).join("&");
    return cloudFetch("/codingStatus/public?"+qs,
        {method:"PATCH",headers:{"Content-Type":"application/json"},
         body:JSON.stringify(encodeSiteConfigDoc(state.config,state.theme,now))})
      .then(function(){
        saveSiteTheme(state.theme,null,now,false);
        if(msgEl)msgEl.textContent="Saved for everyone. The theme stays until you change it. Visitors get it on their next page load.";
        return true;
      }).catch(function(e){
        if(msgEl)msgEl.textContent="Applied on this device and stays until you change it, but the server save failed ("
          +((e&&e.message)||e)+"). Other visitors will not see it yet - it retries by itself next time you visit signed in, or publish the updated "
          +"Firestore rules and make sure your codingAdmins doc exists, then apply again.";
        return false;
      });
  }
  function wireAdminAi(){
    const form=document.getElementById("admin-ai-form");
    if(!form)return;
    const msgs=document.getElementById("admin-ai-msgs"),
      input=document.getElementById("admin-ai-input"),
      preview=document.getElementById("admin-ai-preview"),
      chips=document.getElementById("admin-ai-chips");
    function say(text,who){
      const d=document.createElement("div");
      d.className="support-msg "+(who||"bot");
      d.textContent=text;msgs.appendChild(d);
      msgs.scrollTop=msgs.scrollHeight;return d;
    }
    say("Hi Jeffery. "+adminAiStatusText(currentSiteConfig,currentSiteTheme)
      +" Tell me a change, or tap an example.");
    ADMIN_AI_EXAMPLES.forEach(function(ex){
      const b=document.createElement("button");b.type="button";
      b.className="support-chip";b.textContent=ex;
      b.addEventListener("click",function(){input.value=ex;handle();});
      chips.appendChild(b);
    });
    function undoStack(){
      try{return JSON.parse(localStorage.getItem("codingAdminAiUndo")||"[]");}catch(e){return [];}
    }
    function pushUndo(state){
      try{
        const stack=undoStack();stack.push(state);
        localStorage.setItem("codingAdminAiUndo",JSON.stringify(stack.slice(-10)));
      }catch(e){}
    }
    function doUndo(){
      const stack=undoStack();
      if(!stack.length){say("Nothing to undo yet.");return;}
      const prev=stack.pop();
      try{localStorage.setItem("codingAdminAiUndo",JSON.stringify(stack));}catch(e){}
      adminAiPending=null;preview.innerHTML="";
      const note=say("Undoing the last change...");
      adminAiPersist(prev,note).then(function(){
        say(adminAiStatusText(currentSiteConfig,currentSiteTheme));
      });
    }
    document.getElementById("admin-ai-undo").addEventListener("click",doUndo);
    function handle(){
      const text=input.value.trim();if(!text)return;
      say(text,"me");input.value="";
      const parsed=parseAdminAiCommand(text);
      if(!parsed.ok){say(parsed.error);return;}
      if(parsed.action==="help"){say(ADMIN_AI_HELP);return;}
      if(parsed.action==="status"){
        say(adminAiStatusText(currentSiteConfig,currentSiteTheme));return;}
      if(parsed.action==="undo"){doUndo();return;}
      const before=adminAiSavedState();
      const next=applyAdminAiChanges(before.config,before.theme,parsed.changes);
      adminAiPending={before:before,next:next};
      adminAiApplyState(next,false); /* live preview, not saved */
      preview.innerHTML='<div class="review-issue tip"><strong>Preview - not applied yet</strong>'
        +parsed.descriptions.map(function(d){return "<p>"+esc(d)+"</p>";}).join("")
        +'<p class="muted">Look around: the site is showing the preview now. Confirm to keep it for everyone, or Cancel to go back.</p>'
        +'<div class="row"><button type="button" class="primary" id="admin-ai-confirm">Confirm - apply for everyone</button>'
        +'<button type="button" id="admin-ai-cancel">Cancel</button></div>'
        +'<p class="muted" id="admin-ai-msg" aria-live="polite"></p></div>';
      document.getElementById("admin-ai-cancel").addEventListener("click",function(){
        adminAiApplyState(before,false);
        adminAiPending=null;preview.innerHTML="";
        say("Cancelled. Nothing changed.");
      });
      document.getElementById("admin-ai-confirm").addEventListener("click",function(){
        pushUndo(before);
        const note=document.getElementById("admin-ai-msg");
        if(note)note.textContent="Applying...";
        adminAiPersist(next,note).then(function(){
          adminAiPending=null;preview.innerHTML="";
          say("Done. "+adminAiStatusText(currentSiteConfig,currentSiteTheme)
            +" Tap Undo last change any time to reverse it.");
        });
      });
    }
    form.addEventListener("submit",function(e){e.preventDefault();handle();});
  }
  function renderAdminPanel(){
    document.title="Admin - Coding Platform";
    app.innerHTML='<h1>Admin panel</h1>'
      +'<p class="muted">Hidden page, owner/admin only. The hidden link and PIN are extra locks - '
      +'real protection is your account + server rules.</p>'
      +adminAiHtml()
      +adminThemeHtml()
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
    wireAdminTheme();
    wireAdminAi();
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

