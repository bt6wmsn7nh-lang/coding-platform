"use strict";
/* Coding Platform app/profile-recovery.js - classic script, shared scope, load order matters (see public/index.html) */
  function profileHtml(profile,projects,isMe){
    const name=profile.username||"Coder";
    const color=PROFILE_COLORS.indexOf(profile.color)>=0?profile.color:avatarColor(name);
    const badges=profileBadges(profile);
    const joined=profile.joinedAt?new Date(profile.joinedAt).toLocaleDateString():"";
    return '<section class="card"><div class="profile-head">'
      +'<div class="profile-avatar" style="background:'+esc(color)+'" aria-hidden="true">'+esc(name.charAt(0).toUpperCase())+'</div>'
      +'<div><h1 style="margin:0">'+usernameHtml(name)+'</h1>'
      +'<p class="muted" style="margin:4px 0">Level '+levelForXp(profile.xp||0)+' &middot; '+(profile.xp||0)+' XP &middot; '
      +(profile.lessonsDone||0)+' lessons done'+(joined?' &middot; joined '+esc(joined):"")+'</p>'
      +(profile.banned?'<p><span class="badge banned">Banned</span></p><p class="muted">This account is banned for breaking the rules.</p>'
        :(profile.bio?'<p>'+esc(profile.bio)+'</p>':'<p class="muted">No bio yet.</p>'))
      +(badges.length?'<p>'+badges.map(function(b){return '<span class="badge">'+esc(b)+'</span>';}).join(" ")+'</p>':"")
      +'<p class="proj-link">Profile link: <a href="'+profileHash(name)+'">'+esc((typeof location!=="undefined"?location.href.split("#")[0]:"")+profileHash(name))+'</a></p>'
      +(isMe?'<div class="row"><button type="button" id="profile-edit">Edit profile / account</button>'
             +'<button type="button" id="profile-copy">Copy profile link</button></div>'
             :'<div class="row"><button type="button" id="profile-report">Report profile</button>'
             +(isAdminUser?'<button type="button" id="profile-ban">'+(profile.banned?"Unban account (admin)":"Ban account (admin)")+'</button>':"")
             +'</div>')
      +'<p id="profile-msg" aria-live="polite"></p>'
      +'</div></div></section>'
      +'<h2 class="section-head">Projects by '+usernameHtml(name)+'</h2>'
      +(projects.length?'<div class="proj-grid">'+projects.map(projectCardHtml).join("")+'</div>'
                        :'<p class="muted">No hosted projects yet.</p>');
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
      const cp=document.getElementById("profile-copy");
      if(cp)cp.addEventListener("click",function(){
        copyText((typeof location!=="undefined"?location.href.split("#")[0]:"")+profileHash(profile.username),
                 document.getElementById("profile-msg"));});
      window.scrollTo(0,0);
    }
    fetchHostedProjects().then(function(){
      if(isMe){
        const snap=progressSnapshot();
        finish({username:myUsername(),uid:auth.uid,bio:snap.bio,color:snap.color,xp:state.xp||0,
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
