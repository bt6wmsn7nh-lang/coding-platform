"use strict";
/* Coding Platform app/projects.js - classic script, shared scope, load order matters (see public/index.html) */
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
  function goHome(){goNav("lessons");}
  function goNav(name,skipHash){
    if(name==="home")name="lessons";
    if(!skipHash)pushHash("#/"+name);
    if(name==="lessons"){showHome();setActiveNav("lessons");
      const el=document.getElementById(currentWorld()===2?"world2-section":"lessons-heading");
      if(el&&el.scrollIntoView)el.scrollIntoView();}
    else if(name==="projects")showProjects();
    else if(name==="files")showFiles();
    else if(name==="playground")showPlayground();
    else if(name==="cheats")showCheats();
    else if(name==="account")showAccount();
    else if(name==="account-recovery")showAccountRecovery();
    else if(name==="members")showMembers();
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
      +'<p class="proj-meta">by '+authorLinkHtml(p.author,p.example)+(p.coAuthor?' &amp; '+authorLinkHtml(p.coAuthor,p.example):"")+(projectDate(p)?" &middot; "+esc(projectDate(p)):"")
      +' &middot; &#10084; '+(p.likes||0)+' &middot; &#128065; '+(p.views||0)+'</p>'
      +'<div class="row"><button class="primary" type="button" data-proj-open="'+esc(p.id)+'">Open / Run</button>'
      +codeAccessButtonsHtml(p)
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
  function currentUsername(){return canonicalUsername([(typeof cloudUser!=="undefined"&&cloudUser&&cloudUser.username),
      (typeof auth!=="undefined"&&auth&&auth.username),
      (typeof auth!=="undefined"&&auth&&auth.displayName),state.authorName])||"Coder";}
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
    wireCodeRequestButtons(root);
    root.querySelectorAll("[data-proj-copy]").forEach(function(b){
      b.addEventListener("click",function(){
        const p=projectCache[b.getAttribute("data-proj-copy")];
        if(p&&canSeeCode(p))copyText(p.code,null),msg(p.id,"Code copied.");
        else if(p)msg(p.id,"This code is private - request to see it first.");
      });
    });
    root.querySelectorAll("[data-proj-remix]").forEach(function(b){
      b.addEventListener("click",function(){
        const p=projectCache[b.getAttribute("data-proj-remix")];
        if(!p)return;
        if(!canSeeCode(p)){msg(p.id,"This code is private - request to see it first.");return;}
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
      +'<section class="card featured-game"><h2>Featured game: Bug Castle Break-In</h2>'
      +'<p class="muted">A 2D game right here under Projects: break into the castle, fight the bugs with code bolts, then debug the Bug King. Move with WASD / arrows / D-pad, shoot with Space, click or tap.</p>'
      +'<div class="row"><button class="primary" type="button" id="featured-castle-btn">Play Bug Castle Break-In</button></div></section>'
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
    document.getElementById("featured-castle-btn").addEventListener("click",function(){
      const g=EXAMPLE_PROJECTS.find(function(p){return p.id==="example-castle-bugs";});
      if(g)showProject(g);
    });
    fetchHostedProjects().then(function(){renderStatus();renderList();});
    loadCodeRequests().then(function(){renderList();});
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
        if(typeof celebrateFx==="function")celebrateFx("publish");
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
      +'<p class="proj-meta">by '+authorLinkHtml(p.author,p.example)+(p.coAuthor?' &amp; '+authorLinkHtml(p.coAuthor,p.example):"")+' &middot; '+esc(PROJECT_TYPE_NAMES[p.type]||p.type)
      +(projectDate(p)?" &middot; "+esc(projectDate(p)):"")+' &middot; &#10084; '+(p.likes||0)+' &middot; &#128065; '+(p.views||0)+'</p>'
      +'<p>'+projectBadge(p)+'</p><p class="muted">'+esc(p.description||"No description.")+'</p>'
      +'<div class="split" id="proj-work"><div><strong>Preview / output</strong><div style="margin-top:8px">'+previewHtml(p.type)+'</div>'
      +'<div class="row"><button class="primary" id="proj-run" type="button">Run again</button>'
      +codeAccessButtonsHtml(p)
      +'<button type="button" data-proj-like="'+esc(p.id)+'">Like</button>'
      +'<button type="button" data-proj-share="'+esc(p.id)+'">Copy link</button>'
      +'<button type="button" data-proj-report="'+esc(p.id)+'">Report</button>'
      +'<button type="button" id="proj-fs-btn" class="fs-btn" data-fs-btn data-fs-target="#proj-work" data-fs-landscape="1" aria-pressed="false" title="Fullscreen project (Esc to exit)">&#9974; Fullscreen</button></div>'
      +'<p data-proj-msg="'+esc(p.id)+'" aria-live="polite"></p></div>'
      +codePaneHtml(p)
      +'<button type="button" id="proj-home-logo" title="Coding Platform lessons" aria-label="Coding Platform lessons">'+logoSvg()+'</button></div>';
    wireTouch();wireProjectCards(app);
    document.getElementById("back-projects").addEventListener("click",function(){pushHash("#/projects");showProjects();});
    document.getElementById("proj-home-logo").addEventListener("click",function(){
      if(fsActive())exitFullscreen();
      goHome();
    });
    document.getElementById("proj-run").addEventListener("click",function(){runCode(p.type,p.code,getEls());});
    runCode(p.type,p.code,getEls());
    if(!canSeeCode(p))loadCodeRequests().then(function(){
      if(canSeeCode(p)&&parseProjectHash(location.hash)===p.id)showProject(p,{skipHash:true});});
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
