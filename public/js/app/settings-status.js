"use strict";
/* Coding Platform app/settings-status.js - classic script, shared scope, load order matters (see public/index.html) */
  function showSettings(){
    stopLoop();renderHeader();setActiveNav("settings");
    const s=loadSettings();
    function sel(id,label,opts,val){
      return '<div class="settings-row"><label for="'+id+'">'+label+'</label><select id="'+id+'">'
        +opts.map(function(o){return '<option value="'+o[0]+'"'+(o[0]===val?" selected":"")+'>'+o[1]+'</option>';}).join("")
        +'</select></div>';
    }
    app.innerHTML='<h1>Settings</h1>'
      +'<p class="muted">Settings control how Coding Platform looks and feels on this device. Your profile (username, bio, color) is edited in <a href="#/account">Account</a>.</p>'
      +'<section class="card settings-grid">'
      +sel("set-theme","Appearance",[["system","System (match device)"],["dark","Dark"],["light","Light"]],s.theme)
      +sel("set-text","Text size",[["small","Small"],["normal","Normal"],["large","Large"]],s.textSize)
      +sel("set-device","Device layout",[["auto","Auto (detect phone / tablet / computer)"],["phone","Phone"],["tablet","Tablet"],["computer","Computer"]],s.deviceLayout)
      +'<p class="muted" data-device-label>Detecting device...</p>'
      +'<label class="settings-check"><input type="checkbox" id="set-motion"'+(s.reduceMotion?" checked":"")+'> Reduce animations</label>'
      +'<label class="settings-check"><input type="checkbox" id="set-sound"'+(s.sound?" checked":"")+'> Sound effects (level-up)</label>'
      +'<p id="settings-msg" aria-live="polite" class="muted">Changes save automatically in this browser.</p>'
      +'</section>';
    applyDeviceAndSettings();
    function changed(){
      const next=saveSettings({
        theme:document.getElementById("set-theme").value,
        textSize:document.getElementById("set-text").value,
        deviceLayout:document.getElementById("set-device").value,
        reduceMotion:document.getElementById("set-motion").checked,
        sound:document.getElementById("set-sound").checked
      });
      currentSettings=next;
      applyDeviceAndSettings();
      document.getElementById("settings-msg").textContent="Saved. Theme: "+next.theme+", text: "+next.textSize+", layout: "+next.deviceLayout+".";
      if(next.sound)playUiSound("click");
    }
    ["set-theme","set-text","set-device","set-motion","set-sound"].forEach(function(id){
      document.getElementById(id).addEventListener("change",changed);
    });
    window.scrollTo(0,0);
  }
  function showStatus(){
    stopLoop();renderHeader();setActiveNav("status");
    app.innerHTML='<h1>Status</h1><p class="muted">Real numbers only, straight from the server. If a number is not available yet, it says so.</p>'
      +'<div class="quick-grid" id="status-grid"><section class="quick-card"><h3>Server</h3><p>Checking...</p></section></div>'
      +'<section class="card" style="margin-top:16px"><h2>Safety</h2><p>Built-in detection blocks inappropriate usernames, bios and project titles/descriptions (including leetspeak tricks). Blocked publish attempts add a strike; '+BAN_STRIKE_LIMIT+' strikes or serious rule-breaking = banned from hosting. It is built into the page, not a hosted AI, and not perfect - appeal mistakes in the <a href="https://discord.gg/VFmaDu8hnv" target="_blank" rel="noopener">CodeQuest Discord</a> support channel. See the <a href="#/terms">Terms</a>.</p></section>'
      +'<div id="admin-panel"></div>'
      +'<section class="card" style="margin-top:16px"><h2>This device</h2><p data-device-label>Detecting device...</p>'
      +'<p class="muted">Layout adjusts for phone, tablet and computer automatically. Change it in <a href="#/settings">Settings</a>.</p></section>'
      +'<p class="muted">Coding Platform '+VERSION+' &middot; '+LESSONS.length+' lessons &middot; free for everyone.</p>';
    applyDeviceAndSettings();
    checkAdmin().then(function(admin){
      const el=document.getElementById("admin-panel");if(!el||!admin)return;
      el.innerHTML='<section class="card" style="margin-top:16px"><h2>Admin: ban / unban</h2>'
        +'<p class="muted">Owner only (codingAdmins). Banned accounts cannot host projects.</p>'
        +'<div class="publish-form"><label>Username <input type="text" id="admin-username" maxlength="30"></label>'
        +'<div class="row"><button type="button" id="admin-ban">Ban account</button>'
        +'<button type="button" id="admin-unban">Unban account</button></div>'
        +'<p id="admin-msg" aria-live="polite"></p><p id="admin-reports" class="muted"></p></div></section>';
      function wire(id,ban){
        document.getElementById(id).addEventListener("click",function(){
          const name=document.getElementById("admin-username").value.trim();
          const m=document.getElementById("admin-msg");
          if(!name){m.textContent="Type a username first.";return;}
          if(!window.confirm((ban?"Ban ":"Unban ")+name+"?"))return;
          m.textContent="Working...";
          adminSetBan(name,ban).then(function(){m.textContent=name+(ban?" banned.":" unbanned.");})
            .catch(function(e){m.textContent="Failed ("+(e&&e.message||e)+"). Check the username and that rules are published.";});
        });
      }
      wire("admin-ban",true);wire("admin-unban",false);
      cloudFetch("/codingReports?pageSize=100").then(function(d){
        const r=document.getElementById("admin-reports");
        if(r)r.textContent="Open reports on the server: "+((d.documents||[]).length);
      }).catch(function(){});
    });
    const aggP=fsFetch("/codingStatus/public").then(function(doc){
      const f=doc.fields||{};
      function n(k){return f[k]?Number(f[k].integerValue||f[k].doubleValue||0):null;}
      return {registeredUsers:n("registeredUsers")};
    }).catch(function(){return null;});
    const projP=fetchHostedProjects().then(function(r){
      return hostingStatus==="on"?r.hosted.length:null;});
    Promise.all([aggP,projP]).then(function(vals){
      const s=statusSummary(vals[0],vals[1],LESSONS.length);
      const el=document.getElementById("status-grid");if(!el)return;
      function card(t,v){return '<section class="quick-card"><h3>'+t+'</h3><p><strong>'+v+'</strong></p></section>';}
      el.innerHTML=card("Server",s.server==="online"?"Online":"Not available yet")
        +card("Registered users",s.registeredUsers===null?"Not available yet":s.registeredUsers.toLocaleString())
        +card("Projects hosted",s.projectsHosted===null?"Not available yet":s.projectsHosted.toLocaleString())
        +card("Lessons",s.lessons.toLocaleString());
    });
    window.scrollTo(0,0);
  }
  function showLegal(which){
    stopLoop();renderHeader();setActiveNav(which);
    const privacy='<h1>Privacy Policy</h1><p class="muted">Last updated '+TERMS_VERSION+'. Plain language.</p>'
      +'<section class="card"><h2>What we save</h2><p>Without an account: your progress, code and files save only in your browser on your device. With a free account: your username, email, XP, finished lessons, code, files and project count save on our server (Google Firebase) so they follow you between devices. Projects you publish are public: title, your chosen name, description and code can be seen and remixed by anyone. Your public profile (#/user/your-username) shows your username, bio, level/XP, lessons done, badges and hosted projects - never your email. At signup we also ask your full name and birthday for account recovery: that is private information, saved only in your private account record, never shown on your profile, projects or the status page, and only used to verify you during recovery/support.</p>'
      +'<h2>What we never do</h2><p>No selling your data. No ads. No tracking you around the web. We never see or store your password - Firebase Auth handles passwords. Never put passwords, addresses or other private info in a project or username. Safety: our built-in detection checks usernames, bios and project titles/descriptions on your device/in the page and blocks inappropriate text; strikes, bans and reports you send are saved with your account so rule-breaking can be enforced and appealed.</p>'
      +'<h2>Kids</h2><p>If you are under 13, only make an account with a parent or guardian\'s permission. Parents can ask us to delete a child\'s account and data.</p>'
      +'<h2>Deleting</h2><p>You can delete your published projects any time. To delete your account and server data, contact the site owner from your account email. Browser-only data clears when you clear site data in your browser.</p></section>';
    const terms='<h1>Terms</h1><p class="muted">Last updated '+TERMS_VERSION+'. Plain language.</p>'
      +'<section class="card"><h2>The deal</h2><p>Coding Platform is free for everyone: all lessons, projects, files and accounts. By signing up you agree to these Terms and the Privacy Policy.</p>'
      +'<h2>Your account</h2><p>Use a real working email you control and verify it by clicking the link we send (fake/disposable emails are not allowed, and hosting projects requires a verified email), keep your password secret, and do not use someone else\'s account. If you are under 13, a parent or guardian must agree to these Terms for you.</p>'
      +'<h2>Your projects</h2><p>You own the code you write. Publishing a project lets everyone open, run and remix it here. Do not publish anything illegal, harmful, hateful, or copied from someone else without permission, and do not publish private information. We may remove projects or accounts that break these rules.</p>'
       +'<h2>Rules, detection and bans</h2><p>Be kind. No inappropriate, hateful, sexual or harassing usernames, bios, project titles, descriptions or code; no impersonating staff or the owner - usernames that pretend to be admin, owner, moderator, staff, official, support or CodeQuest (including leetspeak, spaced-out and lookalike versions like codequest123) are blocked and can get your account banned; the real owner is the exact username Codequest with a gold shield badge; no spam, scams, or sharing private information. Our built-in detection system checks usernames, bios and project titles/descriptions automatically - including leetspeak and spaced-out tricks - and blocks anything inappropriate. It is built into the site (not a hosted AI) and it is not perfect. Breaking the rules gets you warnings and strikes: blocked publish attempts add a strike, and 3 strikes - or serious rule-breaking even once - gets your account banned, which means you cannot host projects (lessons still work). We may also remove projects and profiles that break these rules. Anyone can report a project or profile; reports are checked. If you think detection or a ban was a mistake (false positive), appeal in the CodeQuest Discord support channel at https://discord.gg/VFmaDu8hnv - tell us your username and what happened. Trying to evade a ban with a new account can get the new account banned too.</p>'
      +'<h2>Fair use</h2><p>Do not attack, spam or try to break the site or other people\'s accounts. The site is provided as-is; lessons are for learning and may contain mistakes. We may update these Terms - the version you agreed to is saved with your account.</p>'
      +'<h2>Account recovery</h2><p>Give your real full name and birthday at signup and remember the date you set up the account (shown in Account). To recover a locked-out account, use the recovery page (#/recover) with your email, account creation date, name and birthday; a password reset email is sent if the email matches an account, and for safety we never say whether an account exists. Name and birthday stay private and are only used to verify you. Keep them private too - never post them in projects, bios or chat, and never share your password.</p></section>';
    app.innerHTML=which==="privacy"?privacy:terms;
    window.scrollTo(0,0);
  }
  function showCheats(){
    stopLoop();renderHeader();setActiveNav("cheats");
    app.innerHTML='<h1>Cheat Sheets</h1><p class="muted">Copy a snippet, paste it into a lesson or the Playground, make it yours.</p>'
      +CHEATS.map(function(c,i){
        return '<section class="card" style="margin-bottom:16px"><h2>'+esc(c.title)+'</h2><pre class="snippet">'+esc(c.code)+'</pre>'
          +'<button type="button" data-copy="'+i+'">Copy snippet</button> <span data-copy-msg="'+i+'" aria-live="polite"></span></section>';
      }).join("");
    app.querySelectorAll("[data-copy]").forEach(function(btn){
      btn.addEventListener("click",function(){
        const i=Number(btn.getAttribute("data-copy"));
        const msg=app.querySelector('[data-copy-msg="'+i+'"]');
        function done(){msg.textContent="Copied.";}
        if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(CHEATS[i].code).then(done,function(){msg.textContent="Copy failed - select the text manually.";});
        else msg.textContent="Select the text and copy manually.";
      });
    });
    window.scrollTo(0,0);
  }

