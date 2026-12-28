"use strict";
/* Coding Platform app/code-access.js - private code requests + notifications */
  let codeRequestsCache=[],codeRequestsLoadedFor="";
  function ensureCodeState(){
    if(!Array.isArray(state.codeRequestsLocal))state.codeRequestsLocal=[];
  }
  function canSeeCode(p){
    ensureCodeState();
    return canSeeProjectCode(p,typeof auth!=="undefined"?auth:null,
      codeRequestsCache.concat(state.codeRequestsLocal),state.projectOwners||{});
  }
  function myCodeRequestStatus(p){
    if(!auth||!auth.uid)return "none";
    ensureCodeState();
    return codeRequestStatusFor(codeRequestsCache.concat(state.codeRequestsLocal),p.id,auth.uid);
  }
  function loadCodeRequests(force){
    ensureCodeState();
    if(!auth||!auth.uid){codeRequestsCache=[];return Promise.resolve([]);}
    if(!force&&codeRequestsLoadedFor===auth.uid)return Promise.resolve(codeRequestsCache);
    return Promise.all([
      cloudQuery("codingCodeRequests.ownerUid","EQUAL",auth.uid),
      cloudQuery("codingCodeRequests.requesterUid","EQUAL",auth.uid)
    ]).then(function(parts){
      const seen={},out=[];
      parts.flat().map(decodeCodingCodeRequest).filter(Boolean).forEach(function(r){
        if(!seen[r.id]){seen[r.id]=true;out.push(r);}});
      codeRequestsCache=out;codeRequestsLoadedFor=auth.uid;
      return out;
    }).catch(function(){
      codeRequestsCache=[];codeRequestsLoadedFor=auth.uid;
      return [];
    });
  }
  function codeAccessButtonsHtml(p){
    if(canSeeCode(p))
      return '<button type="button" data-proj-copy="'+esc(p.id)+'">Copy code</button>'
        +'<button type="button" data-proj-remix="'+esc(p.id)+'">Remix to Files</button>';
    const st=myCodeRequestStatus(p);
    if(st==="pending")
      return '<span class="badge">&#128274; Code private</span>'
        +'<button type="button" disabled>Request sent - waiting for creator</button>';
    if(st==="denied")
      return '<span class="badge">&#128274; Code private</span>'
        +'<button type="button" data-code-request="'+esc(p.id)+'">Creator said no - ask again</button>';
    return '<span class="badge">&#128274; Code private</span>'
      +'<button type="button" data-code-request="'+esc(p.id)+'">Request to see code</button>';
  }
  function codePaneHtml(p){
    if(canSeeCode(p))
      return '<div><strong>Code</strong><pre class="snippet">'+esc(p.code)+'</pre></div>';
    const st=myCodeRequestStatus(p);
    return '<div><strong>Code</strong><div class="profile-empty">'
      +'<p style="font-size:34px;margin:0">&#128274;</p>'
      +'<p><strong>This code is private.</strong></p>'
      +'<p class="muted">Only '+esc(coAuthorText(p))+' and people they approve can see, copy or remix it. '
      +'You can still run and play the project.</p>'
      +(st==="pending"?'<p>Request sent - waiting for the creator to approve in their notifications.</p>'
        :'<div class="row" style="justify-content:center">'
          +'<button class="primary" type="button" data-code-request="'+esc(p.id)+'">'
          +(st==="denied"?"Ask again to see code":"Request to see code")+'</button></div>')
      +'</div></div>';
  }
  function saveLocalCodeRequest(r){
    ensureCodeState();
    state.codeRequestsLocal=state.codeRequestsLocal.filter(function(x){return x.id!==r.id;});
    state.codeRequestsLocal.push(r);save();
  }
  function wireCodeRequestButtons(root,rerender){
    if(!root||!root.querySelectorAll)return;
    root.querySelectorAll("[data-code-request]").forEach(function(b){
      b.addEventListener("click",function(){
        const p=projectCache[b.getAttribute("data-code-request")];
        if(!p)return;
        const msgEl=document.querySelector('[data-proj-msg="'+p.id+'"]');
        if(!auth||!auth.uid){
          if(msgEl)msgEl.textContent="Log in first, then request to see the code.";
          showAccount();return;
        }
        const r={id:codeRequestId(p.id,auth.uid),projectId:p.id,projectTitle:p.title,
          ownerUid:p.authorUid||"",ownerUsername:p.author||"",
          requesterUid:auth.uid,requesterUsername:myUsername(),
          status:"pending",createdAt:Date.now(),updatedAt:Date.now()};
        b.disabled=true;
        const existing=myCodeRequestStatus(p);
        const call=existing==="denied"
          ?cloudFetch("/codingCodeRequests/"+encodeURIComponent(r.id)
            +"?updateMask.fieldPaths=status&updateMask.fieldPaths=updatedAt",
            {method:"PATCH",headers:{"Content-Type":"application/json"},
             body:JSON.stringify({fields:{status:{stringValue:"pending"},
               updatedAt:{integerValue:String(r.updatedAt)}}})})
          :cloudFetch("/codingCodeRequests?documentId="+encodeURIComponent(r.id),
            {method:"POST",headers:{"Content-Type":"application/json"},
             body:JSON.stringify(encodeCodingCodeRequest(r))});
        call.then(function(){
          codeRequestsLoadedFor="";
          return loadCodeRequests(true);
        }).then(function(){
          if(msgEl)msgEl.textContent="Request sent. "+(p.author||"The creator")
            +" can approve it in their Account notifications.";
          if(rerender)rerender();
        }).catch(function(){
          saveLocalCodeRequest(r);
          if(msgEl)msgEl.textContent="Saved on this device only - the creator sees your request "
            +"once the updated server rules are published.";
          if(rerender)rerender();
        });
      });
    });
  }
  /* ---- creator notifications in Account ---- */
  function renderCodeNotifications(){
    const el=document.getElementById("code-notifications");
    if(!el||!auth)return;
    el.innerHTML='<h2>Notifications</h2><p class="muted">Loading code requests...</p>';
    loadCodeRequests(true).then(function(){
      ensureCodeState();
      const all=mergeById(codeRequestsCache,state.codeRequestsLocal);
      const incoming=all.filter(function(r){return r.ownerUid===auth.uid;})
        .sort(function(a,b){return (b.updatedAt||0)-(a.updatedAt||0);});
      const mine=all.filter(function(r){return r.requesterUid===auth.uid;})
        .sort(function(a,b){return (b.updatedAt||0)-(a.updatedAt||0);});
      const pending=incoming.filter(function(r){return r.status==="pending";});
      el.innerHTML='<h2>Notifications'
        +(pending.length?' <span class="badge hosted">'+pending.length+' code request'
          +(pending.length===1?"":"s")+'</span>':"")+'</h2>'
        +'<h3>Requests to see your code</h3>'
        +(incoming.length?incoming.map(function(r){
            return '<div class="member-row"><div class="member-row-main">'
              +'<strong>'+usernameHtml(r.requesterUsername)+'</strong> wants to see the code for '
              +'<a href="'+projectHash(r.projectId)+'">'+esc(r.projectTitle)+'</a>'
              +' <span class="muted">- '+esc(r.status)+(r.localOnly?" (this device only)":"")+'</span></div>'
              +(r.status==="pending"
                ?'<div class="row"><button class="primary" type="button" data-code-approve="'+esc(r.id)+'">Approve</button>'
                  +'<button type="button" data-code-deny="'+esc(r.id)+'">Deny</button></div>'
                :'<div class="row"><button type="button" data-code-'
                  +(r.status==="approved"?"deny":"approve")+'="'+esc(r.id)+'">'
                  +(r.status==="approved"?"Remove access":"Approve")+'</button></div>')
              +'</div>';
          }).join("")
          :'<p class="muted">Nobody has asked to see your code yet. Your code is private by default.</p>')
        +'<h3>Your requests</h3>'
        +(mine.length?mine.map(function(r){
            return '<p>'+esc(r.projectTitle)+' by '+usernameHtml(r.ownerUsername)
              +' - <strong>'+esc(r.status)+'</strong>'
              +(r.status==="approved"?' <a href="'+projectHash(r.projectId)+'">Open project</a>':"")
              +(r.localOnly?' <span class="muted">(this device only)</span>':"")+'</p>';
          }).join("")
          :'<p class="muted">You have not requested anyone\'s code.</p>')
        +'<p id="code-notif-msg" aria-live="polite"></p>';
      el.querySelectorAll("[data-code-approve],[data-code-deny]").forEach(function(b){
        b.addEventListener("click",function(){
          const id=b.getAttribute("data-code-approve")||b.getAttribute("data-code-deny");
          const approve=b.hasAttribute("data-code-approve");
          const r=all.find(function(x){return x.id===id;});
          if(!r)return;
          const next=Object.assign({},r,{status:approve?"approved":"denied",updatedAt:Date.now()});
          b.disabled=true;
          cloudFetch("/codingCodeRequests/"+encodeURIComponent(id)
            +"?updateMask.fieldPaths=status&updateMask.fieldPaths=updatedAt",
            {method:"PATCH",headers:{"Content-Type":"application/json"},
             body:JSON.stringify({fields:{status:{stringValue:next.status},
               updatedAt:{integerValue:String(next.updatedAt)}}})})
            .then(function(){
              ensureCodeState();
              state.codeRequestsLocal=state.codeRequestsLocal.filter(function(x){return x.id!==id;});
              save();codeRequestsLoadedFor="";
              renderCodeNotifications();
            })
            .catch(function(){
              saveLocalCodeRequest(next);
              renderCodeNotifications();
              const m=document.getElementById("code-notif-msg");
              if(m)m.textContent="Saved on this device only - it applies for them once the updated server rules are published.";
            });
        });
      });
    });
  }
