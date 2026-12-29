"use strict";
/* Coding Platform app/profile-recovery.js - classic script, shared scope, load order matters (see public/index.html) */
  function profileHtml(profile,projects,isMe){
    const name=profile.username||"Coder";
    const color=PROFILE_COLORS.indexOf(profile.color)>=0?profile.color:avatarColor(name);
    const badges=profileBadges(profile);
    const joined=profile.joinedAt?new Date(profile.joinedAt).toLocaleDateString():"";
    const xp=profile.xp||0,level=displayLevelFor(name,xp),into=xpIntoLevel(xp);
    const lessonsDone=profile.lessonsDone||0;
    const owner=isOwnerUsername(name);
    const avatar=validateAvatarDataUrl(profile.avatar).clean;
    const badgeIcons={"Verified email":"\u2713","First lesson":"\u25b6","50 lessons":"\u2605",
      "200 lessons":"\u2605\u2605","All 400 lessons":"\u2605\u2605\u2605",
      "Level 10+":"\u25b2","Level 50+":"\u25b2\u25b2","Level 100":"\u2605\u2605\u2605",
      "Project host":"\u25c6","5 projects hosted":"\u25c6\u25c6"};
    function stat(value,label){
      return '<div class="profile-stat"><strong>'+value+'</strong><span>'+label+'</span></div>';
    }
    let h='<section class="card profile-card" style="--profile-color:'+esc(color)+'">'
      +'<div class="profile-banner'+(owner?" owner":"")+(profile.banned?" banned-banner-art":"")
      +'" aria-hidden="true"></div>'
      +'<div class="profile-body"><div class="profile-top">'
      +'<div class="profile-avatar-wrap">'
      +(avatar?'<img class="profile-avatar" src="'+avatar+'" alt="'+esc(name)+' profile picture">'
              :'<div class="profile-avatar" style="background:'+esc(color)+'" aria-hidden="true">'
               +esc(name.charAt(0).toUpperCase())+'</div>')
      +'<span class="profile-level-chip">Lv '+level+'</span></div>'
      +'<div class="profile-id"><h1><span class="profile-name">'+usernameHtml(name)+'</span></h1>'
      +'<p class="profile-sub"><span>@'+esc(name)+'</span>'
      +(owner?'<span class="owner-pill">Owner</span>':"")
      +(profile.emailVerified?'<span class="verified-pill">&#10003; Verified email</span>':"")
      +(profile.banned?'<span class="badge banned">Banned</span>':"")
      +(joined?'<span>Joined '+esc(joined)+'</span>':"")
      +'</p></div></div>'
      +(profile.banned?'<p class="muted">This account is banned for breaking the rules.</p>'
        :(profile.bio?'<p class="profile-bio">'+esc(profile.bio)+'</p>'
                     :'<p class="profile-bio muted">No bio yet.</p>'))
      +'<div class="profile-xp"><div class="profile-xp-row"><span>Level '+level.toLocaleString()+(level>=MAX_LEVEL?' MAX':'')+'</span>'
      +'<span>'+(level>=MAX_LEVEL?'Max level':into.toLocaleString()+' / 30,000 XP to Level '+(level+1))+'</span></div>'
      +'<div class="bar" role="progressbar" aria-label="XP progress to next level" '
      +'aria-valuemin="0" aria-valuemax="30000" aria-valuenow="'+into+'">'
      +'<div style="width:'+(into/XP_PER_LEVEL*100)+'%"></div></div></div>'
      +'<div class="profile-stats">'
      +stat(level,"Level")+stat(xp.toLocaleString(),"Total XP")
      +stat(lessonsDone+" / 400","Lessons done")
      +stat(projects.length,"Projects")
      +stat(badges.length,"Badges")
      +'</div>'
      +'<div class="profile-section"><h2>Badges</h2>'
      +(badges.length?'<div class="profile-badges">'+badges.map(function(b){
          return '<span class="profile-badge"><span class="badge-icon" aria-hidden="true">'
            +(badgeIcons[b]||"\u2605")+'</span>'+esc(b)+'</span>';}).join("")+'</div>'
        :'<p class="muted">No badges yet - finish a lesson or host a project to earn your first one.</p>')
      +'</div>'
      +'<div class="profile-section"><h2>Lessons</h2>';
    if(isMe){
      h+='<div class="track-progress">'+TRACKS.map(function(t){
        const lessons=LESSONS.filter(function(l){return l.track===t.id;});
        const done=lessons.filter(function(l){return state.done[l.id];}).length;
        return '<div class="track-progress-row"><div class="tp-head"><span>'+esc(t.name)
          +'</span><span>'+done+' / '+lessons.length+'</span></div>'
          +'<div class="bar" role="progressbar" aria-label="'+esc(t.name)+' progress" '
          +'aria-valuemin="0" aria-valuemax="'+lessons.length+'" aria-valuenow="'+done+'">'
          +'<div style="width:'+(done/lessons.length*100)+'%"></div></div></div>';
      }).join("")+'</div>';
    }else{
      h+='<div class="track-progress-row"><div class="tp-head"><span>All tracks</span>'
        +'<span>'+lessonsDone+' / 400</span></div>'
        +'<div class="bar" role="progressbar" aria-label="Lessons progress" '
        +'aria-valuemin="0" aria-valuemax="400" aria-valuenow="'+Math.min(400,lessonsDone)+'">'
        +'<div style="width:'+(Math.min(400,lessonsDone)/400*100)+'%"></div></div></div>';
    }
    h+='</div>'
      +'<p class="proj-link">Profile link: <a href="'+profileHash(name)+'">'
      +esc((typeof location!=="undefined"?location.href.split("#")[0]:"")+profileHash(name))+'</a></p>'
      +(isMe?'<div class="row profile-actions"><button type="button" id="profile-edit">Edit profile / account</button>'
             +'<button type="button" id="profile-avatar-btn">Change picture</button>'
             +'<input type="file" id="profile-avatar-file" accept="image/jpeg,image/png,image/webp,image/gif" hidden>'
             +(avatar?'<button type="button" id="profile-avatar-remove">Remove picture</button>':"")
             +'<button type="button" id="profile-copy">Copy profile link</button></div>'
             :'<div class="row profile-actions"><button type="button" id="profile-report">Report profile</button>'
             +(isAdminUser?'<button type="button" id="profile-ban">'+(profile.banned?"Unban account (admin)":"Ban account (admin)")+'</button>':"")
             +'</div>')
      +'<p id="profile-msg" aria-live="polite"></p>'
      +'</div></section>'
      +'<h2 class="section-head">Projects by '+usernameHtml(name)
      +' <span class="muted">('+projects.length+')</span></h2>'
      +(projects.length?'<div class="proj-grid">'+projects.map(projectCardHtml).join("")+'</div>'
        :'<div class="profile-empty"><p>No hosted projects yet.</p>'
         +(isMe?'<button type="button" class="primary" id="profile-publish">Publish your first project</button>':"")
         +'</div>');
    return h;
  }
  function showProfile(username){
    stopLoop();renderHeader();setActiveNav("account");
    const wanted=String(username||"").trim();
    const isMe=!!(auth&&myUsername()&&myUsername().toLowerCase()===wanted.toLowerCase());
    app.innerHTML='<h1>Profile</h1><p class="muted">Loading '+esc(wanted)+'...</p>';
    function finish(profile){
      const mine=profile.banned?[]:allProjects().filter(function(p){
        return !p.example&&((profile.uid&&p.authorUid===profile.uid)||
          String(p.author||"").toLowerCase()===String(profile.username||"").toLowerCase());});
      app.innerHTML=profileHtml(profile,sortProjects(mine,"newest"),isMe);
      wireProjectCards(app);
      const ed=document.getElementById("profile-edit");
      if(ed)ed.addEventListener("click",function(){pushHash("#/account");showAccount();});
      const rp=document.getElementById("profile-report");
      if(rp)rp.addEventListener("click",function(){
        const m=document.getElementById("profile-msg");
        const key=String(profile.username||"").toLowerCase();
        state.reportedProfiles=state.reportedProfiles||{};
        if(state.reportedProfiles[key]){m.textContent="Already reported from this device.";return;}
        state.reportedProfiles[key]=true;save();
        if(auth&&auth.uid){
          cloudFetch("/codingReports",{method:"POST",headers:{"Content-Type":"application/json"},
            body:JSON.stringify(encodeModerationReport({reporterUid:auth.uid,targetType:"profile",
              targetId:key,targetUsername:profile.username||"",reason:"Profile reported from the site"}))})
            .then(function(){m.textContent="Reported. Thanks - reports are checked and rule-breaking accounts get banned.";})
            .catch(function(){m.textContent="Reported on this device. Log in so the report reaches the server, or tell us in the CodeQuest Discord support channel.";});
        }else m.textContent="Reported on this device. Log in so the report reaches the server, or tell us in the CodeQuest Discord support channel.";
      });
      const bp=document.getElementById("profile-ban");
      if(bp)bp.addEventListener("click",function(){
        const m=document.getElementById("profile-msg");
        if(!window.confirm((profile.banned?"Unban ":"Ban ")+profile.username+"?"))return;
        m.textContent="Working...";
        adminSetBan(profile.username,!profile.banned)
          .then(function(){m.textContent=profile.banned?"Unbanned.":"Banned. They can no longer host projects.";showProfile(profile.username);})
          .catch(function(e){m.textContent="Failed ("+(e&&e.message||e)+"). Admin needs a codingAdmins doc + published rules.";});
      });
      const pab=document.getElementById("profile-avatar-btn");
      if(pab)pab.addEventListener("click",function(){
        const f=document.getElementById("profile-avatar-file");if(f)f.click();});
      wireAvatarPicker("profile-avatar-file","profile-avatar-remove","profile-msg",
        function(){showProfile(profile.username);});
      const pp=document.getElementById("profile-publish");
      if(pp)pp.addEventListener("click",function(){goNav("projects");});
      const cp=document.getElementById("profile-copy");
      if(cp)cp.addEventListener("click",function(){
        copyText((typeof location!=="undefined"?location.href.split("#")[0]:"")+profileHash(profile.username),
                 document.getElementById("profile-msg"));});
      window.scrollTo(0,0);
    }
    fetchHostedProjects().then(function(){
      if(isMe){
        const snap=progressSnapshot();
        finish({username:myUsername(),uid:auth.uid,bio:snap.bio,color:snap.color,
          avatar:state.avatar||"",xp:state.xp||0,
          lessonsDone:Object.keys(state.done||{}).length,
          projectsCount:Object.keys(state.projectOwners||{}).length,
          emailVerified:!!auth.emailVerified,banned:!!snap.banned,joinedAt:snap.createdAt});
        syncProfile();
        return;
      }
      fsFetch("/codingProfiles/"+encodeURIComponent(wanted.toLowerCase())).then(function(doc){
        const prof=decodeCodingProfile(doc);
        if(prof&&prof.username)finish(prof);
        else profileNotFound(wanted);
      }).catch(function(){
        const local=allProjects().filter(function(p){return !p.example&&String(p.author||"").toLowerCase()===wanted.toLowerCase();});
        if(local.length)finish({username:local[0].author,uid:local[0].authorUid||"",bio:"",color:avatarColor(wanted),
          xp:0,lessonsDone:0,projectsCount:local.length,emailVerified:false,joinedAt:0});
        else profileNotFound(wanted);
      });
    });
  }
  function profileNotFound(name){
    app.innerHTML='<h1>Profile not found</h1><section class="card"><p>No coder profile for <strong>'+esc(name)+'</strong> yet.</p>'
      +'<p class="muted">Profiles appear after someone signs up with a verified email and syncs. Sign up to get your own profile at #/user/your-username.</p>'
      +'<div class="row"><button class="primary" type="button" id="profile-signup">Sign up / Log in</button></div></section>';
    document.getElementById("profile-signup").addEventListener("click",function(){pushHash("#/account");showAccount();});
    window.scrollTo(0,0);
  }
  function showAccountRecovery(){
    stopLoop();renderHeader();setActiveNav("account");
    if(!auth){
      app.innerHTML='<h1>Recovery info</h1><section class="card">'
        +'<p class="muted">Log in first to add or change your private recovery info.</p>'
        +'<div class="row"><a href="#/account">Log in / Sign up</a></div></section>';
      window.scrollTo(0,0);return;
    }
    app.innerHTML='<h1>Recovery info</h1>'
      +'<p class="muted">Private - never shown on your profile. Only used to recover your account if you get locked out.</p>'
      +'<section class="card"><div class="publish-form">'
      +'<p>Account created: <strong>'+esc(formatAccountDate((cloudUser&&cloudUser.createdAt)||Date.now()))+'</strong> <span class="muted">(remember this date - account recovery asks for it)</span></p>'
      +'<label>Full name (private) <input type="text" id="rec-fullname" maxlength="80" autocomplete="name" value="'+esc((cloudUser&&cloudUser.fullName)||"")+'"></label>'
      +'<label>Birthday (private) <input type="date" id="rec-birthday" autocomplete="bday" value="'+esc((cloudUser&&cloudUser.birthday)||"")+'"></label>'
      +'<div class="row"><button class="primary" type="button" id="rec-save">Save recovery info</button>'
      +'<a href="#/account">Back to account</a></div>'
      +'<p id="rec-msg" aria-live="polite"></p></div></section>';
    document.getElementById("rec-save").addEventListener("click",function(){
      const msg=document.getElementById("rec-msg");
      const fnCheck=validateFullName(document.getElementById("rec-fullname").value);
      const bdCheck=validateBirthday(document.getElementById("rec-birthday").value);
      if(!fnCheck.ok||!bdCheck.ok){
        msg.innerHTML='<span class="check-fail">'
          +esc([fnCheck.ok?"":fnCheck.error,bdCheck.ok?"":bdCheck.error].filter(Boolean).join(" "))+'</span>';
        return;
      }
      if(!cloudUser)cloudUser={};
      cloudUser.fullName=fnCheck.clean;cloudUser.birthday=bdCheck.clean;
      msg.textContent="Saving...";
      syncProgress().then(function(){msg.textContent="Recovery info saved.";});
    });
    window.scrollTo(0,0);
  }
  function showRecover(){
    stopLoop();renderHeader();setActiveNav("account");
    app.innerHTML='<h1>Recover your account</h1>'
      +'<p class="muted">Enter the email, the date you set up the account, your full name and your birthday. Name and birthday are private information - they are never shown on your profile. If an account matches that email, a password reset email is sent. For safety, this page never says whether an account exists.</p>'
      +'<section class="card"><div class="publish-form">'
      +'<label>Email <input type="email" id="rc-email" autocomplete="email" placeholder="you@gmail.com"></label>'
      +'<label>Date you set up the account <input type="date" id="rc-created"></label>'
      +'<p class="muted">Not sure? It is shown in Account when you are logged in, and your verification email was sent that day.</p>'
      +'<label>Full name (private) <input type="text" id="rc-fullname" maxlength="80" autocomplete="name"></label>'
      +'<label>Birthday (private) <input type="date" id="rc-birthday" autocomplete="bday"></label>'
      +'<div class="row"><button class="primary" type="button" id="rc-btn">Send recovery email</button>'
      +'<a href="#/account">Back to log in</a></div>'
      +'<p id="rc-msg" aria-live="polite"></p></div></section>'
      +'<p class="muted">Still stuck? Ask in the <a href="https://discord.gg/VFmaDu8hnv" target="_blank" rel="noopener">CodeQuest Discord</a> support channel - support can verify these details. Never share your password with anyone.</p>';
    document.getElementById("rc-btn").addEventListener("click",function(){
      const msg=document.getElementById("rc-msg");
      const v=validateRecovery({email:document.getElementById("rc-email").value,
        createdDate:document.getElementById("rc-created").value,
        fullName:document.getElementById("rc-fullname").value,
        birthday:document.getElementById("rc-birthday").value});
      if(!v.ok){msg.innerHTML='<span class="check-fail">'+esc(v.errors.join(" "))+'</span>';return;}
      let last=0;try{last=Number(localStorage.getItem("codingRecoveryLast")||0);}catch(e){}
      const rl=recoveryRateLimit(last);
      if(!rl.ok){msg.textContent="Please wait "+rl.waitSeconds+" seconds before trying recovery again (rate limit).";return;}
      try{localStorage.setItem("codingRecoveryLast",String(Date.now()));}catch(e){}
      msg.textContent="Working...";
      // Logged in as this account? Then (and only then) the private doc is
      // readable, so the details can be checked right here.
      const ownCheck=(auth&&cloudUser&&String(auth.email||"").toLowerCase()===v.clean.email)
        ?(matchRecoveryDetails(Object.assign({},cloudUser,{email:auth.email}),v.clean)
          ?" Your recovery details match this account."
          :" Note: those details do not match the account you are logged in as - check the creation date in Account.")
        :"";
      authFetch("sendOobCode",{requestType:"PASSWORD_RESET",email:v.clean.email})
        .then(function(){msg.textContent=recoveryGenericMessage()+ownCheck;})
        .catch(function(){msg.textContent=recoveryGenericMessage()+ownCheck;});
    });
    window.scrollTo(0,0);
  }
