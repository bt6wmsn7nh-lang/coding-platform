"use strict";
/* Coding Platform app/members.js - Members (hamburger only), friends,
   and projects together. Signed-up members only: no guests, no examples. */
  let membersCache=[],friendsCache=[],collabsCache=[],membersCloudOk=null,memberQuery="";
  function ensureSocialState(){
    if(!Array.isArray(state.friendsLocal))state.friendsLocal=[];
    if(!Array.isArray(state.collabsLocal))state.collabsLocal=[];
  }
  function memberAvatarHtml(m,size){
    const av=validateAvatarDataUrl(m&&m.avatar).clean;
    if(av)return '<img class="member-avatar" src="'+av+'" alt="">';
    return '<div class="member-avatar" style="background:'+esc((m&&m.color)||avatarColor(m&&m.username))
      +'" aria-hidden="true">'+esc(String((m&&m.username)||"C").charAt(0).toUpperCase())+'</div>';
  }
  function cloudQuery(field,op,value){
    /* Firestore structured query, constrained so participant-only rules pass. */
    const body={structuredQuery:{from:[{collectionId:field.split(".")[0]}],
      where:{fieldFilter:{field:{fieldPath:field.split(".")[1]},op:op,value:{stringValue:value}}},
      limit:100}};
    return cloudFetch(":runQuery",{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify(body)}).then(function(rows){
      return (Array.isArray(rows)?rows:[]).map(function(r){return r&&r.document;}).filter(Boolean);
    });
  }
  function mergeById(cloud,local){
    const by={};
    (local||[]).forEach(function(x){if(x&&x.id)by[x.id]=Object.assign({},x,{localOnly:true});});
    (cloud||[]).forEach(function(x){if(x&&x.id)by[x.id]=Object.assign({},x,{localOnly:false});});
    return Object.keys(by).map(function(k){return by[k];});
  }
  function loadSocial(){
    ensureSocialState();
    const profilesP=fsFetch("/codingProfiles?pageSize=100")
      .then(function(d){return filterSignedUpMembers((d.documents||[]).map(decodeCodingProfile));})
      .catch(function(){return [];});
    const projectsP=fetchHostedProjects().then(function(){return hostedProjects;}).catch(function(){return [];});
    let friendsP=Promise.resolve(null),collabsP=Promise.resolve(null);
    if(auth&&auth.uid){
      friendsP=Promise.all([cloudQuery("codingFriends.fromUid","EQUAL",auth.uid),
                            cloudQuery("codingFriends.toUid","EQUAL",auth.uid)])
        .then(function(parts){
          const seen={},out=[];
          parts.flat().map(decodeCodingFriend).filter(Boolean).forEach(function(f){
            if(!seen[f.id]){seen[f.id]=true;out.push(f);}});
          return out;
        }).catch(function(){return null;});
      collabsP=cloudQuery("codingCollabs.memberUids","ARRAY_CONTAINS",auth.uid)
        .then(function(docs){return docs.map(decodeCodingCollab).filter(Boolean);})
        .catch(function(){return null;});
    }
    return Promise.all([profilesP,projectsP,friendsP,collabsP]).then(function(r){
      membersCache=r[0];
      membersCloudOk=r[2]!==null&&r[3]!==null;
      friendsCache=mergeById(r[2]||[],state.friendsLocal);
      collabsCache=mergeById(r[3]||[],state.collabsLocal)
        .sort(function(a,b){return (b.updatedAt||0)-(a.updatedAt||0);});
      return {members:membersCache,projects:r[1],friends:friendsCache,collabs:collabsCache};
    });
  }
  function saveLocalFriend(f){
    ensureSocialState();
    state.friendsLocal=state.friendsLocal.filter(function(x){return x.id!==f.id;});
    state.friendsLocal.push(f);save();
  }
  function dropLocalFriend(id){
    ensureSocialState();
    state.friendsLocal=state.friendsLocal.filter(function(x){return x.id!==id;});save();
  }
  function saveLocalCollab(c){
    ensureSocialState();
    state.collabsLocal=state.collabsLocal.filter(function(x){return x.id!==c.id;});
    state.collabsLocal.push(c);save();
  }
  function friendActionButtons(m){
    if(!auth||!auth.uid)return "";
    if(m.uid===auth.uid)return '<span class="badge hosted">You</span>';
    const st=friendStatusFor(friendsCache,auth.uid,m.uid);
    if(st==="friends")return '<span class="badge hosted">&#10003; Friends</span>'
      +'<button class="primary" type="button" data-start-collab="'+esc(m.uid)+'">Start a project together</button>'
      +'<button type="button" data-remove-friend="'+esc(m.uid)+'">Remove friend</button>';
    if(st==="outgoing")return '<span class="badge">Request sent</span>'
      +'<button type="button" data-remove-friend="'+esc(m.uid)+'">Cancel request</button>';
    if(st==="incoming")return '<button class="primary" type="button" data-accept-friend="'+esc(m.uid)+'">Accept friend request</button>'
      +'<button type="button" data-decline-friend="'+esc(m.uid)+'">Decline</button>';
    return '<button class="primary" type="button" data-add-friend="'+esc(m.uid)+'">Add friend</button>';
  }
  function memberCardHtml(m,projects){
    const mine=memberProjects(m,projects);
    return '<article class="member-card"><div class="member-head">'+memberAvatarHtml(m)
      +'<div><h3><a href="'+profileHash(m.username)+'" data-user-link="'+esc(m.username)+'">'
      +usernameHtml(m.username)+'</a></h3>'
      +'<p class="proj-meta">Level '+displayLevelFor(m.username,m.xp||0).toLocaleString()+(displayLevelFor(m.username,m.xp||0)>=MAX_LEVEL?' MAX':'')+' &middot; '+(m.xp||0).toLocaleString()
      +' XP &middot; '+(m.lessonsDone||0)+' lessons'
      +(m.emailVerified?' &middot; <span class="verified-pill">Verified</span>':"")+'</p></div></div>'
      +(m.bio?'<p class="muted">'+esc(m.bio)+'</p>':"")
      +'<div class="member-projects"><strong>Projects ('+mine.length+')</strong>'
      +(mine.length?mine.slice(0,4).map(function(p){
          return '<p><a href="'+projectHash(p.id)+'" data-proj-link="'+esc(p.id)+'">'+esc(p.title)+'</a>'
            +' <span class="proj-meta">by '+esc(coAuthorText(p))+'</span></p>';}).join("")
        :'<p class="muted">No hosted projects yet.</p>')
      +'</div><div class="row member-actions">'+friendActionButtons(m)
      +'<a class="button-link" href="'+profileHash(m.username)+'">View profile</a></div>'
      +'<p class="proj-msg" data-member-msg="'+esc(m.uid)+'" aria-live="polite"></p></article>';
  }
  function showMembers(){
    stopLoop();renderHeader();setActiveNav("members");
    pushHash("#/members");
    if(!auth||!auth.uid){
      app.innerHTML='<h1>&#128101; Members</h1><section class="card">'
        +'<p>Members are people who signed up - guests and examples are not listed.</p>'
        +'<p class="muted">Log in to see members, add friends and start a project together.</p>'
        +'<div class="row"><button class="primary" type="button" id="members-login">Log in / Sign up</button></div></section>';
      document.getElementById("members-login").addEventListener("click",function(){goNav("account");});
      window.scrollTo(0,0);return;
    }
    app.innerHTML='<h1>&#128101; Members</h1>'
      +'<p class="muted">Everyone here signed up - no guests, no examples. Add a friend, then start a project together and host it with both your names on it.</p>'
      +'<p id="members-status" aria-live="polite">Loading members...</p>'
      +'<div id="members-body"></div>';
    loadSocial().then(function(data){renderMembers(data);});
    window.scrollTo(0,0);
  }
  function renderMembers(data){
    const body=document.getElementById("members-body");
    const status=document.getElementById("members-status");
    if(!body)return;
    if(status)status.innerHTML=membersCloudOk
      ?'<span class="badge hosted">Friends + shared drafts save to the server</span>'
      :'<span class="badge local">On this device only for now</span> <span class="muted">Friend requests and shared drafts save in this browser until the updated server rules are published - your friend will not see them yet.</span>';
    const incoming=friendsCache.filter(function(f){return f.status==="pending"&&f.toUid===auth.uid;});
    const outgoing=friendsCache.filter(function(f){return f.status==="pending"&&f.fromUid===auth.uid;});
    const friends=friendsCache.filter(function(f){return f.status==="accepted";});
    function personRow(f,label){
      const other=friendOther(f,auth.uid);
      const m=membersCache.find(function(x){return x.uid===other.uid;})
        ||{uid:other.uid,username:other.username,xp:0,lessonsDone:0};
      return '<div class="member-row">'+memberAvatarHtml(m)
        +'<div class="member-row-main"><strong>'+usernameHtml(other.username)+'</strong>'
        +' <span class="muted">'+label+(f.localOnly?" (this device only)":"")+'</span></div>'
        +'<div class="row">'+friendActionButtons(m)+'</div>'
        +'<p class="proj-msg" data-member-msg="'+esc(other.uid)+'" aria-live="polite"></p></div>';
    }
    const q=memberQuery.trim().toLowerCase();
    const shown=membersCache.filter(function(m){
      return !q||m.username.toLowerCase().indexOf(q)>=0;});
    body.innerHTML=
      (incoming.length?'<section class="card"><h2>Friend requests for you</h2>'
        +incoming.map(function(f){return personRow(f,"wants to be your friend");}).join("")+'</section>':"")
      +(outgoing.length?'<section class="card"><h2>Requests you sent</h2>'
        +outgoing.map(function(f){return personRow(f,"waiting for them to accept");}).join("")+'</section>':"")
      +'<section class="card"><h2>Your friends ('+friends.length+')</h2>'
      +(friends.length?friends.map(function(f){return personRow(f,"friend");}).join("")
        :'<p class="muted">No friends yet. Add someone from the members below.</p>')+'</section>'
      +'<section class="card"><h2>Projects together</h2>'
      +(collabsCache.length?collabsCache.map(function(c){
          const partner=collabPartner(c,auth.uid);
          return '<div class="member-row"><div class="member-row-main"><strong>'+esc(c.title)+'</strong>'
            +' <span class="muted">with '+usernameHtml(partner?partner.username:"Friend")
            +(c.hostedProjectId?" &middot; hosted":" &middot; shared draft")
            +(c.localOnly?" &middot; this device only":"")+'</span></div>'
            +'<button class="primary" type="button" data-open-collab="'+esc(c.id)+'">Open together</button></div>';
        }).join("")
        :'<p class="muted">No shared projects yet. Start one with a friend above.</p>')+'</section>'
      +'<h2 class="section-head">All members ('+membersCache.length+')</h2>'
      +'<div class="lesson-search"><input type="search" id="member-search" placeholder="Search members..." '
      +'aria-label="Search members" value="'+esc(memberQuery)+'"></div>'
      +(shown.length?'<div class="member-grid">'
          +shown.map(function(m){return memberCardHtml(m,data.projects);}).join("")+'</div>'
        :'<p class="muted">'+(membersCache.length?"No members match that search."
          :"No signed-up members found yet. When people sign up and save their profile, they show here - guests never do.")+'</p>');
    const search=document.getElementById("member-search");
    if(search)search.addEventListener("input",function(e){
      memberQuery=e.target.value;
      const pos=search.selectionStart;
      renderMembers(data);
      const s2=document.getElementById("member-search");
      if(s2){s2.focus();try{s2.setSelectionRange(pos,pos);}catch(err){}}
    });
    wireMemberActions(data);
  }
  function memberMsg(uid,text){
    document.querySelectorAll('[data-member-msg="'+uid+'"]').forEach(function(el){el.textContent=text;});
  }
  function refreshMembers(data){
    return loadSocial().then(function(fresh){renderMembers(fresh);return fresh;});
  }
  function wireMemberActions(data){
    function memberByUid(uid){return membersCache.find(function(m){return m.uid===uid;});}
    document.querySelectorAll("[data-add-friend]").forEach(function(b){
      b.addEventListener("click",function(){
        const m=memberByUid(b.getAttribute("data-add-friend"));if(!m)return;
        const f={id:friendPairId(auth.uid,m.uid),fromUid:auth.uid,toUid:m.uid,
          fromUsername:myUsername(),toUsername:m.username,status:"pending",
          createdAt:Date.now(),updatedAt:Date.now()};
        b.disabled=true;memberMsg(m.uid,"Sending request...");
        cloudFetch("/codingFriends?documentId="+encodeURIComponent(f.id),
          {method:"POST",headers:{"Content-Type":"application/json"},
           body:JSON.stringify(encodeCodingFriend(f))})
          .then(function(){memberMsg(m.uid,"Friend request sent to "+m.username+".");return refreshMembers(data);})
          .catch(function(){
            saveLocalFriend(f);
            memberMsg(m.uid,"Saved on this device only - friend requests reach "+m.username
              +" once the updated server rules are published.");
            return refreshMembers(data);
          });
      });
    });
    document.querySelectorAll("[data-accept-friend],[data-decline-friend]").forEach(function(b){
      b.addEventListener("click",function(){
        const uid=b.getAttribute("data-accept-friend")||b.getAttribute("data-decline-friend");
        const accept=b.hasAttribute("data-accept-friend");
        const f=friendsCache.find(function(x){return x.id===friendPairId(auth.uid,uid);});
        if(!f)return;
        const next=Object.assign({},f,{status:accept?"accepted":"declined",updatedAt:Date.now()});
        b.disabled=true;
        cloudFetch("/codingFriends/"+encodeURIComponent(f.id)
          +"?updateMask.fieldPaths=status&updateMask.fieldPaths=updatedAt",
          {method:"PATCH",headers:{"Content-Type":"application/json"},
           body:JSON.stringify({fields:{status:{stringValue:next.status},
             updatedAt:{integerValue:String(next.updatedAt)}}})})
          .then(function(){dropLocalFriend(f.id);
            if(accept&&typeof celebrateFx==="function")celebrateFx("friend");
            return refreshMembers(data);})
          .catch(function(){saveLocalFriend(next);
            if(accept&&typeof celebrateFx==="function")celebrateFx("friend");
            return refreshMembers(data);});
      });
    });
    document.querySelectorAll("[data-remove-friend]").forEach(function(b){
      b.addEventListener("click",function(){
        const uid=b.getAttribute("data-remove-friend");
        const id=friendPairId(auth.uid,uid);
        b.disabled=true;
        cloudFetch("/codingFriends/"+encodeURIComponent(id),{method:"DELETE"})
          .catch(function(){}).then(function(){dropLocalFriend(id);return refreshMembers(data);});
      });
    });
    document.querySelectorAll("[data-start-collab]").forEach(function(b){
      b.addEventListener("click",function(){
        const m=memberByUid(b.getAttribute("data-start-collab"));if(!m)return;
        startCollabWith(m,b);
      });
    });
    document.querySelectorAll("[data-open-collab]").forEach(function(b){
      b.addEventListener("click",function(){showCollab(b.getAttribute("data-open-collab"));});
    });
  }
  function startCollabWith(m,btn){
    const c={id:"c"+Date.now().toString(36)+randomToken().slice(0,6),
      title:"Our project",description:"Made together by "+myUsername()+" and "+m.username,
      type:"web",code:collabStarter("web"),
      memberUids:[auth.uid,m.uid],memberUsernames:[myUsername(),m.username],
      createdBy:auth.uid,updatedBy:auth.uid,hostedProjectId:"",
      version:1,createdAt:Date.now(),updatedAt:Date.now()};
    if(btn)btn.disabled=true;
    cloudFetch("/codingCollabs?documentId="+encodeURIComponent(c.id),
      {method:"POST",headers:{"Content-Type":"application/json"},
       body:JSON.stringify(encodeCodingCollab(c))})
      .then(function(){showCollab(c.id,c);})
      .catch(function(){
        saveLocalCollab(c);
        showCollab(c.id,Object.assign({},c,{localOnly:true}));
      });
  }
  function collabHash(id){return "#/collab/"+encodeURIComponent(id);}
  function showCollab(id,known){
    stopLoop();renderHeader();setActiveNav("members");
    pushHash(collabHash(id));
    if(!auth||!auth.uid){
      app.innerHTML='<h1>Project together</h1><section class="card"><p>Log in to open this shared project.</p>'
        +'<div class="row"><button class="primary" type="button" id="collab-login">Log in / Sign up</button></div></section>';
      document.getElementById("collab-login").addEventListener("click",function(){goNav("account");});
      return;
    }
    app.innerHTML='<h1>Project together</h1><p class="muted" id="collab-loading">Loading shared draft...</p>';
    const local=(state.collabsLocal||[]).find(function(c){return c.id===id;});
    const load=known?Promise.resolve(known)
      :cloudFetch("/codingCollabs/"+encodeURIComponent(id)).then(decodeCodingCollab)
        .catch(function(){return local?Object.assign({},local,{localOnly:true}):null;});
    load.then(function(c){
      if(!c||(c.memberUids||[]).indexOf(auth.uid)<0){
        app.innerHTML='<h1>Project together</h1><section class="card">'
          +'<p>This shared draft was not found, or you are not one of its two makers.</p>'
          +'<div class="row"><button type="button" id="collab-back">Back to Members</button></div></section>';
        document.getElementById("collab-back").addEventListener("click",showMembers);
        return;
      }
      renderCollab(c);
    });
    window.scrollTo(0,0);
  }
  function renderCollab(c){
    const partner=collabPartner(c,auth.uid);
    app.innerHTML='<p><button type="button" id="collab-back">&larr; Members</button></p>'
      +'<h1>Project together</h1>'
      +'<p class="muted">You and <strong>'+usernameHtml(partner?partner.username:"Friend")+'</strong> '
      +'share this draft. Save, and your friend taps Refresh to see your newest code - '
      +'it is a shared draft, not live typing at the same second.</p>'
      +(c.localOnly?'<p><span class="badge local">On this device only for now</span> '
        +'<span class="muted">Shared drafts reach your friend once the updated server rules are published.</span></p>':"")
      +(c.hostedProjectId?'<p><span class="badge hosted">Hosted together</span> '
        +'<a href="'+projectHash(c.hostedProjectId)+'">Open the hosted project</a></p>':"")
      +'<section class="card"><div class="publish-form">'
      +'<label>Title <input type="text" id="collab-title" maxlength="80" value="'+esc(c.title)+'"></label>'
      +'<label>Description <input type="text" id="collab-desc" maxlength="300" value="'+esc(c.description||"")+'"></label>'
      +'<label>Type <select id="collab-type">'+PROJECT_TYPES.map(function(t){
          return '<option value="'+t+'"'+(c.type===t?" selected":"")+'>'+esc(PROJECT_TYPE_NAMES[t])+'</option>';
        }).join("")+'</select></label>'
      +'<label>Code (both of you can edit) <textarea class="editor" id="collab-code" spellcheck="false">'
      +esc(c.code)+'</textarea></label>'
      +'<div class="row"><button class="primary" type="button" id="collab-save">Save shared draft</button>'
      +'<button type="button" id="collab-refresh">Refresh (get friend\'s newest)</button>'
      +'<button class="primary" type="button" id="collab-host">&#9733; Host it together</button></div>'
      +'<p id="collab-msg" aria-live="polite"></p>'
      +'<p class="muted">Last saved by '+esc(usernameForUid(c,c.updatedBy))+' &middot; version '+(c.version||1)+'</p>'
      +'</div></section>';
    document.getElementById("collab-back").addEventListener("click",showMembers);
    function readDraft(){
      return Object.assign({},c,{
        title:document.getElementById("collab-title").value,
        description:document.getElementById("collab-desc").value,
        type:document.getElementById("collab-type").value,
        code:document.getElementById("collab-code").value,
        updatedBy:auth.uid,updatedAt:Date.now(),version:(c.version||1)+1});
    }
    function saveDraft(next,msg){
      const checked=validateCollab(next);
      if(!checked.ok){msg.innerHTML='<span class="check-fail">'+esc(checked.errors.join(" "))+'</span>';
        return Promise.resolve(null);}
      Object.assign(next,checked.clean);
      msg.textContent="Saving shared draft...";
      const allFields=encodeCodingCollab(next).fields;
      const maskKeys=["title","description","type","code","updatedBy","hostedProjectId","version","updatedAt"];
      const fields={};maskKeys.forEach(function(k){fields[k]=allFields[k];});
      const mask=maskKeys.map(function(k){return "updateMask.fieldPaths="+k;}).join("&");
      return cloudFetch("/codingCollabs/"+encodeURIComponent(next.id)+"?"+mask,
        {method:"PATCH",headers:{"Content-Type":"application/json"},
         body:JSON.stringify({fields:fields})})
        .then(function(){next.localOnly=false;return next;})
        .catch(function(){
          next.localOnly=true;saveLocalCollab(next);return next;
        });
    }
    document.getElementById("collab-save").addEventListener("click",function(){
      const msg=document.getElementById("collab-msg");
      saveDraft(readDraft(),msg).then(function(saved){
        if(!saved)return;
        msg.innerHTML=saved.localOnly
          ?'<span class="check-fail">Saved on this device only</span> - your friend sees it once the updated server rules are published.'
          :'<span class="check-pass">&#10003; Saved.</span> Your friend taps Refresh to get version '+saved.version+'.';
        c=saved;
      });
    });
    document.getElementById("collab-refresh").addEventListener("click",function(){
      showCollab(c.id);
    });
    document.getElementById("collab-host").addEventListener("click",function(){
      const msg=document.getElementById("collab-msg");
      if(!canHostProjects(auth,cloudUser)){
        msg.innerHTML='<span class="check-fail">'+esc(publishGateText(auth,cloudUser))+'</span>';
        return;
      }
      saveDraft(readDraft(),msg).then(function(saved){
        if(!saved)return;
        c=saved;hostCollab(c,partner,msg);
      });
    });
  }
  function usernameForUid(c,uid){
    const i=(c.memberUids||[]).indexOf(uid);
    return i>=0?((c.memberUsernames||[])[i]||"Coder"):"Coder";
  }
  function hostCollab(c,partner,msg){
    const project={id:"p"+Date.now().toString(36)+randomToken().slice(0,6),
      title:c.title,author:myUsername(),authorUid:auth.uid,
      coAuthor:partner?partner.username:"",coAuthorUid:partner?partner.uid:"",
      description:c.description,type:c.type,code:c.code,
      createdAt:Date.now(),likes:0,views:0,reports:0,deleted:false,hosted:true};
    const token=randomToken();
    msg.textContent="Hosting together...";
    cloudFetch("/codingProjectOwners?documentId="+encodeURIComponent(project.id),
      {method:"POST",headers:{"Content-Type":"application/json"},
       body:JSON.stringify({fields:{token:{stringValue:token},
         authorUid:{stringValue:auth.uid},
         createdAt:{integerValue:String(project.createdAt)}}})})
      .then(function(){
        return cloudFetch("/codingProjects?documentId="+encodeURIComponent(project.id),
          {method:"POST",headers:{"Content-Type":"application/json"},
           body:JSON.stringify(encodeFirestoreProject(project))});
      })
      .then(function(){
        state.projectOwners[project.id]=token;save();
        hostedProjects.unshift(project);hostingStatus="on";
        c.hostedProjectId=project.id;
        return cloudFetch("/codingCollabs/"+encodeURIComponent(c.id)
          +"?updateMask.fieldPaths=hostedProjectId",
          {method:"PATCH",headers:{"Content-Type":"application/json"},
           body:JSON.stringify({fields:{hostedProjectId:{stringValue:project.id}}})})
          .catch(function(){saveLocalCollab(c);});
      })
      .then(function(){
        if(typeof celebrateFx==="function")celebrateFx("publish");
        msg.innerHTML='<span class="check-pass">&#10003; Hosted together!</span> '
          +'Credited to '+esc(coAuthorText(project))+'. Open it: '
          +'<a href="'+projectHash(project.id)+'">'+esc(shareUrl(project.id))+'</a>';
      })
      .catch(function(err){
        project.id="local-"+project.id;project.hosted=false;
        state.projectOwners[project.id]=token;
        saveLocalProject(project);
        msg.innerHTML='<span class="check-fail">Saved on this device only</span> - hosting is '
          +(err&&err.status===403?"not switched on yet":"unreachable right now")
          +', so other people cannot see it yet. It is credited to '+esc(coAuthorText(project))+' in your Projects list.';
      });
  }
