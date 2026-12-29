"use strict";
/* Coding Platform app/account-ui.js - classic script, shared scope, load order matters (see public/index.html) */
  /* ================= Account / server sync / status / legal ================= */
  let auth=null,cloudUser=null,syncTimer=null,syncMsg="";
  try{auth=JSON.parse(localStorage.getItem("codingPlatformAuth")||"null");}catch(e){}
  function saveAuth(){try{if(auth)localStorage.setItem("codingPlatformAuth",JSON.stringify(auth));else localStorage.removeItem("codingPlatformAuth");}catch(e){}}
  function authErrorText(err){
    const code=String(err&&err.message||err||"");
    if(code.indexOf("EMAIL_EXISTS")>=0)return "That email already has an account. Log in instead.";
    if(code.indexOf("INVALID_LOGIN_CREDENTIALS")>=0||code.indexOf("INVALID_PASSWORD")>=0||code.indexOf("EMAIL_NOT_FOUND")>=0)return "Email or password is wrong.";
    if(code.indexOf("WEAK_PASSWORD")>=0)return "Password must be at least 6 characters.";
    if(code.indexOf("OPERATION_NOT_ALLOWED")>=0)return "Email/password login is not switched on yet on the server. Progress still saves in this browser.";
    if(code.indexOf("TOO_MANY_ATTEMPTS")>=0)return "Too many tries. Wait a bit and try again.";
    return "Could not reach the server ("+code+"). Progress still saves in this browser.";
  }
  function authFetch(action,body){
    return fetch(AUTH_BASE+action+"?key="+FIREBASE_API_KEY,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)})
      .then(function(res){return res.json().then(function(data){
        if(!res.ok)throw new Error(data&&data.error&&data.error.message||("HTTP "+res.status));
        return data;});});
  }
  function refreshAuth(){
    if(!auth||!auth.refreshToken)return Promise.reject(new Error("not logged in"));
    if(auth.expiresAt&&Date.now()<auth.expiresAt-60000)return Promise.resolve(auth);
    return fetch("https://securetoken.googleapis.com/v1/token?key="+FIREBASE_API_KEY,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({grant_type:"refresh_token",refresh_token:auth.refreshToken})})
      .then(function(res){return res.json();}).then(function(d){
        if(!d.id_token)throw new Error("session expired");
        auth.idToken=d.id_token;auth.refreshToken=d.refresh_token||auth.refreshToken;
        auth.expiresAt=Date.now()+Number(d.expires_in||3600)*1000;saveAuth();return auth;});
  }
  function cloudFetch(path,opts){
    return refreshAuth().then(function(a){
      opts=opts||{};opts.headers=Object.assign({"Content-Type":"application/json","Authorization":"Bearer "+a.idToken},opts.headers||{});
      return fsFetch(path,opts);});
  }
  function progressSnapshot(){
    return {username:myUsername(),email:auth?auth.email:"",
      fullName:(cloudUser&&cloudUser.fullName)||"",birthday:(cloudUser&&cloudUser.birthday)||"",
      bio:(cloudUser&&cloudUser.bio)||"",color:(cloudUser&&cloudUser.color)||avatarColor(myUsername()),
      avatar:state.avatar||"",avatarUpdatedAt:state.avatarUpdatedAt||0,
      emailVerified:!!(auth&&auth.emailVerified),
      xp:state.xp||0,done:state.done||{},code:state.code||{},quiz:state.quiz||{},help:state.help||{},playground:state.playground||{},
      files:state.files||[],projectsCount:Object.keys(state.projectOwners||{}).length,
      strikes:(cloudUser&&cloudUser.strikes)||0,banned:!!(cloudUser&&cloudUser.banned),
      banReason:(cloudUser&&cloudUser.banReason)||"",bannedAt:(cloudUser&&cloudUser.bannedAt)||0,
      agreedAt:(cloudUser&&cloudUser.agreedAt)||0,termsVersion:(cloudUser&&cloudUser.termsVersion)||TERMS_VERSION,
      createdAt:(cloudUser&&cloudUser.createdAt)||Date.now(),updatedAt:Date.now()};
  }
  function queueCloudSync(){
    if(!auth)return;
    if(syncTimer)clearTimeout(syncTimer);
    syncTimer=setTimeout(function(){syncProgress();},2500);
  }
  function syncProfile(){
    if(!auth)return Promise.resolve(false);
    const snap=progressSnapshot();
    if(!snap.username)return Promise.resolve(false);
    return cloudFetch("/codingProfiles/"+encodeURIComponent(snap.username.toLowerCase()),{method:"PATCH",
      body:JSON.stringify(encodeCodingProfile({username:snap.username,uid:auth.uid,bio:snap.bio,color:snap.color,
        avatar:snap.avatar,avatarUpdatedAt:snap.avatarUpdatedAt,
        xp:snap.xp,lessonsDone:Object.keys(state.done||{}).length,projectsCount:snap.projectsCount,
        emailVerified:snap.emailVerified,banned:snap.banned,joinedAt:snap.createdAt,updatedAt:Date.now()}))})
      .then(function(){return true;}).catch(function(){return false;});
  }
  function syncProgress(){
    if(!auth)return Promise.resolve(false);
    return cloudFetch("/codingUsers/"+encodeURIComponent(auth.uid),{method:"PATCH",body:JSON.stringify(encodeCodingUser(progressSnapshot()))})
      .then(function(){syncMsg="Saved to server "+new Date().toLocaleTimeString();return syncProfile().then(function(){return true;});})
      .catch(function(){syncMsg="Offline - saved in this browser, will sync when the server is reachable.";return false;});
  }
  function sendVerificationEmail(msgEl){
    if(!auth){if(msgEl)msgEl.textContent="Log in first.";return Promise.resolve(false);}
    return refreshAuth().then(function(a){
      return authFetch("sendOobCode",{requestType:"VERIFY_EMAIL",idToken:a.idToken});
    }).then(function(){
      if(msgEl)msgEl.textContent="Verification email sent to "+auth.email+". Open it and click the link (check spam), then tap Check verified.";
      return true;
    }).catch(function(e){
      if(msgEl)msgEl.textContent=authErrorText(e);return false;});
  }
  function checkEmailVerified(){
    if(!auth)return Promise.resolve(false);
    return refreshAuth().then(function(a){
      return authFetch("lookup",{idToken:a.idToken});
    }).then(function(d){
      const u=d&&d.users&&d.users[0];
      auth.emailVerified=!!(u&&u.emailVerified);
      if(u&&u.email)auth.email=u.email;
      if(u&&u.displayName)auth.displayName=u.displayName;
      saveAuth();updateAccountNav();renderHeader();
      if(auth.emailVerified)syncProgress();
      return auth.emailVerified;
    }).catch(function(){return !!(auth&&auth.emailVerified);});
  }
  function pullProgress(){
    if(!auth)return Promise.resolve(false);
    return cloudFetch("/codingUsers/"+encodeURIComponent(auth.uid)).then(function(doc){
      const pendingPrivate=cloudUser&&cloudUser.fullName?{fullName:cloudUser.fullName,birthday:cloudUser.birthday,createdAt:cloudUser.createdAt}:null;
      const localName=canonicalUsername([(cloudUser&&cloudUser.username),
        auth&&auth.username,auth&&auth.displayName,state.authorName]);
      cloudUser=decodeCodingUser(doc);
      if(cloudUser&&pendingPrivate&&!cloudUser.fullName){cloudUser.fullName=pendingPrivate.fullName;cloudUser.birthday=pendingPrivate.birthday;}
      if(cloudUser&&pendingPrivate&&pendingPrivate.createdAt&&!cloudUser.createdAt)cloudUser.createdAt=pendingPrivate.createdAt;
      if(cloudUser){
        const merged=mergeProgress(state,cloudUser);
        state.xp=merged.xp;state.done=merged.done;state.code=merged.code;state.quiz=merged.quiz;state.help=merged.help||state.help||{};
        state.playground=merged.playground;if(merged.files.length)state.files=merged.files;
        state.avatar=merged.avatar||"";state.avatarUpdatedAt=merged.avatarUpdatedAt||0;
        const mergedName=canonicalUsername([cloudUser.username,localName]);
        if(mergedName){cloudUser.username=mergedName;state.authorName=mergedName;
          if(auth&&auth.username!==mergedName){auth.username=mergedName;saveAuth();}}
        try{localStorage.setItem("codingPlatformV1",JSON.stringify(state));}catch(e){}
        updateAccountNav();renderHeader();
      }
      return syncProgress();
    }).catch(function(err){
      if(err&&err.status===404)return syncProgress();
      syncMsg="Could not load server progress - using this browser's saved progress.";
      return false;});
  }
  function setSession(data,username,agreedAt,privateInfo){
    const prevName=(auth&&((auth.uid&&auth.uid===data.localId)||auth.email===data.email))
      ?canonicalUsername([auth.username,auth.displayName]):"";
    auth={uid:data.localId,email:data.email,
      username:canonicalUsername([username,data.displayName,prevName,state.authorName]),
      displayName:data.displayName||"",idToken:data.idToken,refreshToken:data.refreshToken,
      emailVerified:data.emailVerified===true,
      expiresAt:Date.now()+Number(data.expiresIn||3600)*1000};
    saveAuth();
    if(username||agreedAt)cloudUser={username:username||"",fullName:(privateInfo&&privateInfo.fullName)||"",birthday:(privateInfo&&privateInfo.birthday)||"",agreedAt:agreedAt||0,termsVersion:TERMS_VERSION,createdAt:Date.now()};
    updateAccountNav();
    return pullProgress();
  }
  function myUsername(){return canonicalUsername([(cloudUser&&cloudUser.username),
    auth&&auth.username,auth&&auth.displayName,state.authorName]);}
  let isAdminUser=false;
  function checkAdmin(){
    if(!auth)return Promise.resolve(false);
    return cloudFetch("/codingAdmins/"+encodeURIComponent(auth.uid))
      .then(function(){isAdminUser=true;return true;})
      .catch(function(){isAdminUser=false;return false;});
  }
  function adminSetBan(username,ban){
    return fsFetch("/codingProfiles/"+encodeURIComponent(String(username).toLowerCase())).then(function(doc){
      const prof=decodeCodingProfile(doc);
      if(!prof||!prof.uid)throw new Error("profile not found");
      const fields={banned:{booleanValue:ban},banReason:{stringValue:ban?"Banned by admin for breaking the rules":""},
        bannedAt:{integerValue:String(ban?Date.now():0)}};
      if(ban)fields.strikes={integerValue:String(BAN_STRIKE_LIMIT)};
      else fields.strikes={integerValue:"0"};
      return cloudFetch("/codingUsers/"+encodeURIComponent(prof.uid)
        +"?updateMask.fieldPaths=strikes&updateMask.fieldPaths=banned&updateMask.fieldPaths=banReason&updateMask.fieldPaths=bannedAt",
        {method:"PATCH",body:JSON.stringify({fields:fields})}).then(function(){
        return cloudFetch("/codingProfiles/"+encodeURIComponent(String(username).toLowerCase())
          +"?updateMask.fieldPaths=banned",
          {method:"PATCH",body:JSON.stringify({fields:{banned:{booleanValue:ban}}})});
      }).then(function(){return prof;});
    });
  }
  function adminResetStrikes(username){
    return fsFetch("/codingProfiles/"+encodeURIComponent(String(username).toLowerCase())).then(function(doc){
      const prof=decodeCodingProfile(doc);
      if(!prof||!prof.uid)throw new Error("profile not found");
      return cloudFetch("/codingUsers/"+encodeURIComponent(prof.uid)
        +"?updateMask.fieldPaths=strikes",
        {method:"PATCH",body:JSON.stringify({fields:{strikes:{integerValue:"0"}}})});
    });
  }
  function adminDeleteProject(id){
    return cloudFetch("/codingProjects/"+encodeURIComponent(id)
      +"?updateMask.fieldPaths=deleted&updateMask.fieldPaths=deleteProof",
      {method:"PATCH",body:JSON.stringify({fields:{deleted:{booleanValue:true},
        deleteProof:{stringValue:"admin"}}})}).then(function(){
      hostedProjects=hostedProjects.filter(function(x){return x.id!==id;});});
  }
  function updateAccountNav(){
    if(auth&&isOwnerUsername(myUsername())){
      if(cloudUser)cloudUser.username=OWNER_DISPLAY_USERNAME;
      if(auth.username!==OWNER_DISPLAY_USERNAME){auth.username=OWNER_DISPLAY_USERNAME;saveAuth();}
      if(state.authorName!==OWNER_DISPLAY_USERNAME){state.authorName=OWNER_DISPLAY_USERNAME;
        try{localStorage.setItem("codingPlatformV1",JSON.stringify(state));}catch(e){}}}
    const name=auth?(myUsername()||"Account"):"Log in";
    const el=document.getElementById("nav-account");
    const av=auth&&validateAvatarDataUrl(state.avatar).clean;
    if(el){el.innerHTML=auth?(av?'<img class="nav-avatar" src="'+av+'" alt="">':"")+usernameHtml(name):esc(name);el.title=auth?"Your profile":"Log in / Sign up";}
    const bn=document.getElementById("bn-account");
    if(bn)bn.innerHTML=(av?'<img class="nav-avatar" src="'+av+'" alt="">':'<span class="bn-icon" aria-hidden="true">&#128100;</span>')+(auth?usernameHtml(myUsername()||"Account"):"Account");
    const mu=document.getElementById("menu-user");
    if(mu)mu.innerHTML=auth?(av?'<img class="menu-avatar" src="'+av+'" alt="">':"")+usernameHtml(myUsername()||"Account")+'<span class="muted">'+esc(auth.email||"")+'</span>'
      :'Guest<span class="muted">Log in to save progress everywhere</span>';
    const ml=document.getElementById("menu-login"),mo=document.getElementById("menu-logout");
    if(ml)ml.hidden=!!auth; if(mo)mo.hidden=!auth;
    const ma=document.getElementById("menu-admin");
    if(ma)ma.hidden=!(auth&&isOwnerUsername(myUsername()));
  }
  function openMyProfileOrAccount(){
    if(auth&&myUsername()){pushHash(profileHash(myUsername()));showProfile(myUsername());}
    else goNav("account");
  }
  function initAuth(){updateAccountNav();if(auth)checkEmailVerified().then(function(){return pullProgress();}).then(function(){return checkAdmin();}).then(updateAccountNav).then(function(){if(typeof pushPendingSiteTheme==="function")pushPendingSiteTheme();});}

  function avatarPreviewHtml(name,color){
    const av=validateAvatarDataUrl(state.avatar).clean;
    if(av)return '<img class="profile-avatar" src="'+av+'" alt="Your profile picture">';
    return '<div class="profile-avatar" style="background:'+esc(color||avatarColor(name))
      +'" aria-hidden="true">'+esc(String(name||"C").charAt(0).toUpperCase())+'</div>';
  }
  function setAvatar(dataUrl,msgEl,done){
    state.avatar=dataUrl||"";state.avatarUpdatedAt=Date.now();
    if(cloudUser){cloudUser.avatar=state.avatar;cloudUser.avatarUpdatedAt=state.avatarUpdatedAt;}
    save();updateAccountNav();
    if(!auth){
      if(msgEl)msgEl.textContent=dataUrl
        ?"Profile picture saved in this browser. Log in so it saves to your profile for everyone."
        :"Profile picture removed on this device.";
      if(done)done(true);return;
    }
    if(msgEl)msgEl.textContent="Saving profile picture...";
    syncProgress().then(function(ok){
      if(msgEl)msgEl.textContent=ok
        ?(dataUrl?"Profile picture saved - it shows on your profile and in the header."
                 :"Profile picture removed everywhere.")
        :"Saved on this device, but the server save failed - other people may not see "
          +"the change yet. Publish the updated Firestore rules, then save again.";
      if(done)done(ok);
    });
  }
  function handleAvatarFile(file,msgEl,done){
    if(!file)return;
    if(!/^image\/(jpeg|png|webp|gif)$/.test(file.type||"")){
      if(msgEl)msgEl.textContent="Pick a JPG, PNG, WebP or GIF picture.";return;}
    if(file.size>12*1024*1024){
      if(msgEl)msgEl.textContent="That picture is over 12 MB - pick a smaller one.";return;}
    if(msgEl)msgEl.textContent="Shrinking your picture...";
    const url=URL.createObjectURL(file);
    const img=new Image();
    img.onload=function(){
      try{
        let size=AVATAR_SIZE,quality=0.82,dataUrl="";
        for(let attempt=0;attempt<4;attempt++){
          const rect=avatarCropRect(img.naturalWidth,img.naturalHeight,size);
          const canvas=document.createElement("canvas");
          canvas.width=size;canvas.height=size;
          const ctx=canvas.getContext("2d");
          ctx.drawImage(img,rect.sx,rect.sy,rect.side,rect.side,0,0,size,size);
          dataUrl=canvas.toDataURL("image/jpeg",quality);
          if(dataUrl.length<=AVATAR_MAX_CHARS)break;
          quality-=0.17;size=Math.round(size*0.75);
        }
        URL.revokeObjectURL(url);
        const v=validateAvatarDataUrl(dataUrl);
        if(!v.ok){if(msgEl)msgEl.textContent=v.error;return;}
        setAvatar(v.clean,msgEl,done);
      }catch(e){
        URL.revokeObjectURL(url);
        if(msgEl)msgEl.textContent="Could not read that picture - try another one.";
      }
    };
    img.onerror=function(){URL.revokeObjectURL(url);
      if(msgEl)msgEl.textContent="Could not read that picture - try another one.";};
    img.src=url;
  }
  function wireAvatarPicker(inputId,removeId,msgId,after){
    const input=document.getElementById(inputId);
    const msg=document.getElementById(msgId);
    if(input)input.addEventListener("change",function(){
      handleAvatarFile(input.files&&input.files[0],msg,after);});
    const rm=document.getElementById(removeId);
    if(rm)rm.addEventListener("click",function(){setAvatar("",msg,after);});
  }
  function showAccount(){
    stopLoop();renderHeader();setActiveNav("account");
    if(auth){
      const done=Object.keys(state.done||{}).length;
      const myName=myUsername()||"Coder";
      app.innerHTML='<h1>Your account</h1>'
        +(isBanned(cloudUser)
          ?'<div class="ban-banner"><strong>Your account is banned</strong> for breaking the rules'+((cloudUser&&cloudUser.banReason)?' ('+esc(cloudUser.banReason)+')':'')+'. You cannot host projects. Lessons still work. Appeal in the <a href="https://discord.gg/VFmaDu8hnv" target="_blank" rel="noopener">CodeQuest Discord</a> support channel if you think this is a mistake.</div>'
          :((cloudUser&&cloudUser.strikes)?'<div class="verify-banner"><strong>Warning:</strong> '+cloudUser.strikes+' of '+BAN_STRIKE_LIMIT+' strikes for rule-breaking. At '+BAN_STRIKE_LIMIT+' strikes your account gets banned from hosting.</div>':""))
        +(auth.emailVerified
          ?'<p><span class="badge hosted">Email verified</span> <span class="muted">You can host projects.</span></p>'
          :'<div class="verify-banner"><strong>Verify your email to host projects.</strong><p class="muted">We sent a link to '+esc(auth.email)+'. Only clicking that link proves the email really works - no fake emails. Check spam too.</p>'
            +'<div class="row"><button class="primary" type="button" id="acct-resend-verify">Resend verification email</button>'
            +'<button type="button" id="acct-check-verify">I verified - check again</button></div>'
            +'<p id="verify-msg" aria-live="polite"></p></div>')
        +'<section class="card">'
        +'<p>'+authorLinkHtml(myName,false)+' &middot; '+esc(auth.email)+'</p>'
        +'<p class="muted">Level '+displayLevelFor(myName,state.xp).toLocaleString()+(displayLevelFor(myName,state.xp)>=MAX_LEVEL?' MAX':'')+' &middot; '+state.xp.toLocaleString()+' XP &middot; '+done+' lessons done. Progress saves to the server and follows you to any device.</p>'
        +'<p>Account created: <strong>'+esc(formatAccountDate((cloudUser&&cloudUser.createdAt)||Date.now()))+'</strong></p>'
        +'<p><a class="author-link" href="'+profileHash(myName)+'">View your profile: '+esc(profileHash(myName))+'</a></p>'
        +'<p id="sync-msg" aria-live="polite">'+esc(syncMsg)+'</p>'
        +'<div class="account-form">'
        +'<label class="account-field"><span>Username</span><input type="text" id="acct-username" maxlength="30" autocomplete="username" value="'+esc(myName)+'">'
        +'<span class="muted account-hint">This is your public name. Change it here, then Save - your profile becomes #/user/your-username.</span></label>'
        +'<div class="avatar-picker">'+avatarPreviewHtml(myName,(cloudUser&&cloudUser.color)||avatarColor(myName))
        +'<div><strong>Profile picture</strong><p class="muted">Public - shows on your profile and in the header. '
        +'It gets shrunk to a small square automatically.</p>'
        +'<div class="row"><label class="button-like"><button type="button" id="acct-avatar-btn">Upload picture</button></label>'
        +'<input type="file" id="acct-avatar-file" accept="image/jpeg,image/png,image/webp,image/gif" hidden>'
        +(validateAvatarDataUrl(state.avatar).clean?'<button type="button" id="acct-avatar-remove">Remove picture</button>':"")
        +'</div><p id="acct-avatar-msg" aria-live="polite"></p></div></div>'
        +'<div class="account-form-grid">'
        +'<label class="account-field"><span>Bio (public, 200 chars)</span><textarea id="acct-bio" maxlength="200" rows="3" placeholder="Hi! I make games...">'+esc((cloudUser&&cloudUser.bio)||"")+'</textarea></label>'
        +'<label class="account-field"><span>Profile color</span><span class="account-color-row">'
        +'<span class="account-color-dot" id="acct-color-dot" style="background:'+esc((cloudUser&&cloudUser.color)||avatarColor(myName))+'" aria-hidden="true"></span>'
        +'<select id="acct-color">'
        +PROFILE_COLORS.map(function(c){return '<option value="'+c+'"'+(((cloudUser&&cloudUser.color)||avatarColor(myName))===c?" selected":"")+'>'+c+'</option>';}).join("")
        +'</select></span></label></div>'
        +'<div class="row"><button class="primary" type="button" id="acct-save">Save profile + sync now</button>'
        +'<button type="button" id="acct-logout">Log out</button></div>'
        +'<p class="muted"><a href="#/account/recovery">Recovery info</a> &middot; <a href="#/privacy">Privacy Policy</a> &middot; <a href="#/terms">Terms</a></p></div></section>'
        +'<section class="card" id="code-notifications"><h2>Notifications</h2></section>';
      const rv=document.getElementById("acct-resend-verify");
      if(rv)rv.addEventListener("click",function(){sendVerificationEmail(document.getElementById("verify-msg"));});
      const cv=document.getElementById("acct-check-verify");
      if(cv)cv.addEventListener("click",function(){
        checkEmailVerified().then(function(ok){
          if(ok)showAccount();
          else document.getElementById("verify-msg").textContent="Not verified yet - click the link in your email first.";});});
      const avBtn=document.getElementById("acct-avatar-btn");
      if(avBtn)avBtn.addEventListener("click",function(){
        const f=document.getElementById("acct-avatar-file");if(f)f.click();});
      wireAvatarPicker("acct-avatar-file","acct-avatar-remove","acct-avatar-msg",
        function(){showAccount();});
      const colorSel=document.getElementById("acct-color");
      if(colorSel)colorSel.addEventListener("change",function(){
        const dot=document.getElementById("acct-color-dot");
        if(dot)dot.style.background=colorSel.value;});
      document.getElementById("acct-save").addEventListener("click",function(){
        const name=document.getElementById("acct-username").value.trim();
        const oldName=myName;
        const msgEl=document.getElementById("sync-msg");
        const saveBtn=document.getElementById("acct-save");
        if(!cloudUser)cloudUser={};
        const bioCheck=validateBio(document.getElementById("acct-bio").value);
        const nameCheck=moderateText(name,"username");
        const nameOk=/^[A-Za-z0-9_-]{2,30}$/.test(name);
        if(!bioCheck.ok||!nameCheck.ok||!nameOk){
          msgEl.innerHTML='<span class="check-fail">'
            +esc([nameOk?"":"Username must be 2-30 letters, numbers, - or _.",
              nameCheck.ok?"":nameCheck.message,bioCheck.ok?"":bioCheck.error]
              .filter(Boolean).join(" "))+'</span>';
          return;
        }
        const applySave=function(){
          const savedName=canonicalUsername([name]);
          state.authorName=savedName;cloudUser.username=savedName;
          if(auth){auth.username=savedName;saveAuth();}
          cloudUser.bio=bioCheck.clean;
          cloudUser.color=document.getElementById("acct-color").value;
          save();
          return syncProgress().then(function(ok){
            if(ok&&oldName.toLowerCase()!==savedName.toLowerCase())
              return cloudFetch("/codingProfiles/"+encodeURIComponent(oldName.toLowerCase()),
                {method:"DELETE"}).catch(function(){});
          }).then(function(){updateAccountNav();showAccount();});
        };
        if(name.toLowerCase()===oldName.toLowerCase()){applySave();return;}
        saveBtn.disabled=true;saveBtn.textContent="Checking username...";
        fsFetch("/codingProfiles/"+encodeURIComponent(name.toLowerCase()))
          .then(function(doc){
            const prof=decodeCodingProfile(doc);
            if(prof&&prof.uid&&auth&&prof.uid!==auth.uid){
              saveBtn.disabled=false;saveBtn.textContent="Save profile + sync now";
              msgEl.innerHTML='<span class="check-fail">That username is already taken - pick another one.</span>';
              return;
            }
            applySave();
          })
          .catch(function(err){
            if(err&&err.status===404){applySave();return;}
            saveBtn.disabled=false;saveBtn.textContent="Save profile + sync now";
            msgEl.innerHTML='<span class="check-fail">Could not check that username - try Save again.</span>';
          });
      });
      document.getElementById("acct-logout").addEventListener("click",function(){
        auth=null;cloudUser=null;saveAuth();updateAccountNav();showAccount();});
      renderCodeNotifications();
      window.scrollTo(0,0);return;
    }
    app.innerHTML='<h1>Log in / Sign up</h1>'
      +'<p class="muted">Free account. Your XP, lessons, code and files save on the server so you keep them on any device. No account? Everything still works and saves in this browser.</p>'
      +'<section class="card"><h2>Sign up</h2><div class="publish-form">'
      +'<label>Username <input type="text" id="su-username" maxlength="30" autocomplete="username"></label>'
      +'<label>Email (required, must be real) <input type="email" id="su-email" autocomplete="email" required placeholder="you@gmail.com"></label>'
      +'<p class="muted">No fake emails: we send a verification link and you must click it before you can host projects. Your profile will be #/user/your-username.</p>'
      +'<label>Full name (private) <input type="text" id="su-fullname" maxlength="80" autocomplete="name"></label>'
      +'<label>Birthday (private) <input type="date" id="su-birthday" autocomplete="bday"></label>'
      +'<p class="muted">Your full name and birthday are private information: they are never shown on your profile, projects or status. They are only used to recover your account if you get locked out.</p>'
      +'<label>Password <input type="password" id="su-password" autocomplete="new-password"></label>'
      +'<label><input type="checkbox" id="su-agree"> I agree to the <a href="#/terms" target="_blank" rel="noopener">Terms</a> and <a href="#/privacy" target="_blank" rel="noopener">Privacy Policy</a></label>'
      +'<div class="row"><button class="primary" type="button" id="su-btn">Create free account</button></div>'
      +'<p id="su-msg" aria-live="polite"></p></div></section>'
      +'<section class="card" style="margin-top:16px"><h2>Log in</h2><div class="publish-form">'
      +'<label>Email <input type="email" id="li-email" autocomplete="email"></label>'
      +'<label>Password <input type="password" id="li-password" autocomplete="current-password"></label>'
      +'<div class="row"><button class="primary" type="button" id="li-btn">Log in</button>'
      +'<button type="button" id="reset-btn">Forgot password</button></div>'
      +'<p id="li-msg" aria-live="polite"></p></div></section>';
    document.getElementById("su-btn").addEventListener("click",function(){
      const msg=document.getElementById("su-msg");
      const v=validateSignup(document.getElementById("su-username").value,
        document.getElementById("su-email").value,document.getElementById("su-password").value,
        document.getElementById("su-agree").checked,
        document.getElementById("su-fullname").value,document.getElementById("su-birthday").value);
      if(!v.ok){msg.innerHTML='<span class="check-fail">'+esc(v.errors.join(" "))+'</span>';return;}
      msg.textContent="Creating account...";
      authFetch("signUp",{email:v.clean.email,password:document.getElementById("su-password").value,returnSecureToken:true})
        .then(function(d){state.authorName=v.clean.username;save();return setSession(d,v.clean.username,Date.now(),{fullName:v.clean.fullName,birthday:v.clean.birthday});})
        .then(function(){return sendVerificationEmail(msg);})
        .then(function(){if(publishDraft&&(publishDraft.code||publishDraft.title)){showProjects(true);}else showAccount();})
        .catch(function(e){msg.innerHTML='<span class="check-fail">'+esc(authErrorText(e))+'</span>';});
    });
    document.getElementById("li-btn").addEventListener("click",function(){
      const msg=document.getElementById("li-msg");
      msg.textContent="Logging in...";
      authFetch("signInWithPassword",{email:document.getElementById("li-email").value.trim(),
        password:document.getElementById("li-password").value,returnSecureToken:true})
        .then(function(d){return setSession(d);})
        .then(function(){return checkEmailVerified();})
        .then(function(){if(publishDraft&&(publishDraft.code||publishDraft.title)){showProjects(true);}else showAccount();})
        .catch(function(e){msg.innerHTML='<span class="check-fail">'+esc(authErrorText(e))+'</span>';});
    });
    document.getElementById("reset-btn").addEventListener("click",function(){
      pushHash("#/recover");showRecover();
    });
    window.scrollTo(0,0);
  }
