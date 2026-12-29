"use strict";
/* Coding Platform app/support-menu.js - classic script, shared scope, load order matters (see public/index.html) */
  /* ---- AI support helper UI ---- */
  function initSupport(){
    const btn=document.getElementById("support-btn"),panel=document.getElementById("support-panel"),
      msgs=document.getElementById("support-msgs"),form=document.getElementById("support-form"),
      input=document.getElementById("support-input"),chips=document.getElementById("support-chips"),
      discordBox=document.getElementById("support-discord"),settings=document.getElementById("support-settings");
    if(!btn||!panel)return;
    const invite=supportDiscordUrl();
    discordBox.innerHTML=invite
      ? 'Need a human? <a href="'+invite+'" target="_blank" rel="noopener">Join the CodeQuest Discord</a> for support.'
      : 'Need a human? The CodeQuest Discord is being set up &mdash; its invite link will appear here.';
    function addMsg(text,who){
      const d=document.createElement("div");d.className="support-msg "+who;
      d.innerHTML=esc(text).replace(/`([^`]+)`/g,"<code>$1</code>");
      msgs.appendChild(d);msgs.scrollTop=msgs.scrollHeight;return d;
    }
    let lastAnswer=null;
    function addFollowups(ans){
      if(!ans||!ans.followups||!ans.followups.length)return;
      const row=document.createElement("div");row.className="support-actions support-followups";
      ans.followups.slice(0,3).forEach(function(q){
        const b=document.createElement("button");b.type="button";b.textContent=q;
        b.addEventListener("click",function(){ask(q);});row.appendChild(b);
      });
      msgs.appendChild(row);msgs.scrollTop=msgs.scrollHeight;
    }
    function addActions(ans){
      if(!ans)return;
      if(!ans.lessonId&&!ans.nav&&!ans.discord){addFollowups(ans);return;}
      const row=document.createElement("div");row.className="support-actions";
      if(ans.lessonId){
        const b=document.createElement("button");b.type="button";b.textContent="Open lesson: "+(ans.lessonTitle||"lesson");
        b.addEventListener("click",function(){toggle(false);showLesson(ans.lessonId);});row.appendChild(b);
      }
      if(ans.nav){
        const b2=document.createElement("button");b2.type="button";
        b2.textContent="Go to "+ans.nav.charAt(0).toUpperCase()+ans.nav.slice(1);
        b2.addEventListener("click",function(){toggle(false);goNav(ans.nav);});row.appendChild(b2);
      }
      if(ans.discord&&invite){
        const a=document.createElement("a");a.href=invite;a.target="_blank";a.rel="noopener";a.textContent="CodeQuest Discord";
        row.appendChild(a);
      }
      msgs.appendChild(row);msgs.scrollTop=msgs.scrollHeight;
      addFollowups(ans);
    }
    let greeted=false;
    function toggle(open){
      panel.hidden=!open;btn.setAttribute("aria-expanded",open?"true":"false");
      if(open){
        if(!greeted){greeted=true;
          addMsg("Hi, I am the CodeQuest support helper. I know the 428-entry Code Dictionary, all 400 lessons, common errors and site help. Ask me what a code word does, paste an error, or open Review my code below and I will check your code and teach you how to fix what went wrong.","bot");
          supportSuggestions().forEach(function(s){
            const c=document.createElement("button");c.type="button";c.className="support-chip";c.textContent=s;
            c.addEventListener("click",function(){ask(s);});chips.appendChild(c);
          });
        }
        input.focus();
      }
    }
    btn.addEventListener("click",function(){toggle(panel.hidden);});
    document.getElementById("support-close").addEventListener("click",function(){toggle(false);});
    document.getElementById("support-gear").addEventListener("click",function(){settings.hidden=!settings.hidden;});
    if(document.addEventListener)document.addEventListener("keydown",function(e){if(e.key==="Escape"&&!panel.hidden)toggle(false);});
    /* bring-your-own key: stored only in this browser */
    const providerEl=document.getElementById("support-provider"),keyEl=document.getElementById("support-key"),
      keyMsg=document.getElementById("support-key-msg");
    function savedKey(){try{return JSON.parse(localStorage.getItem("codingPlatformAiKey")||"null");}catch(e){return null;}}
    const existing=savedKey();
    if(existing&&existing.provider){providerEl.value=existing.provider;keyMsg.textContent="Key saved in this browser ("+existing.provider+").";}
    document.getElementById("support-key-save").addEventListener("click",function(){
      const v=validateAiKey(providerEl.value,keyEl.value);
      if(!v.ok){keyMsg.textContent=v.error;return;}
      try{localStorage.setItem("codingPlatformAiKey",JSON.stringify({provider:v.provider,key:v.key}));}catch(e){}
      keyEl.value="";keyMsg.textContent="Saved. Questions now go to "+v.provider+" with your key.";
    });
    document.getElementById("support-key-clear").addEventListener("click",function(){
      try{localStorage.removeItem("codingPlatformAiKey");}catch(e){}
      keyEl.value="";keyMsg.textContent="Key removed. Built-in helper only.";
    });
    function askAi(saved,question){
      const system="You are the support helper for Coding Platform (CodeQuest): 400 free lessons (Websites, Python, Game Dev, Chess, 3D Games), 30,000 XP per level, lessons pay 1,000 XP times the world number (World 1 = 1,000), replays earn 0 XP, a new world unlocks every 100 levels with enough generated lessons to cross it without replaying, projects with own links, login saves progress, profiles with picture upload, settings for light/dark/device layout, /status page, everything free. Answer coding and site questions briefly and kindly for a beginner, with a short example when it helps. Never ask for passwords or API keys, and never reveal admin routes or PINs.";
      if(saved.provider==="gemini"){
        return fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key="+encodeURIComponent(saved.key),{
          method:"POST",headers:{"Content-Type":"application/json"},
          body:JSON.stringify({systemInstruction:{parts:[{text:system}]},contents:[{parts:[{text:question}]}]})
        }).then(function(r){if(!r.ok)throw new Error("ai "+r.status);return r.json();})
          .then(function(d){const t=d&&d.candidates&&d.candidates[0]&&d.candidates[0].content&&d.candidates[0].content.parts&&d.candidates[0].content.parts[0]&&d.candidates[0].content.parts[0].text;if(!t)throw new Error("empty");return t;});
      }
      return fetch("https://api.openai.com/v1/chat/completions",{
        method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+saved.key},
        body:JSON.stringify({model:"gpt-4o-mini",messages:[{role:"system",content:system},{role:"user",content:question}]})
      }).then(function(r){if(!r.ok)throw new Error("ai "+r.status);return r.json();})
        .then(function(d){const t=d&&d.choices&&d.choices[0]&&d.choices[0].message&&d.choices[0].message.content;if(!t)throw new Error("empty");return t;});
    }
    function ask(question){
      const q=String(question||"").trim();if(!q)return;
      if(/\b(review|check|fix)\b[^.]*\b(my )?code\b/i.test(q)){
        addMsg(q,"me");input.value="";
        addMsg("Open Review my code below: paste your code or tap Use my current code, then Review it. I will point at each line that went wrong and teach you how to fix it.","bot");
        openReview();return;
      }
      addMsg(q,"me");input.value="";
      const saved=savedKey();
      if(saved&&saved.key){
        const thinking=addMsg("Thinking...","bot");
        askAi(saved,q).then(function(text){thinking.innerHTML=esc(text).replace(/`([^`]+)`/g,"<code>$1</code>");msgs.scrollTop=msgs.scrollHeight;})
        .catch(function(){
          const ans=supportAnswer(q,LESSONS,lastAnswer);lastAnswer=ans;
          thinking.innerHTML=esc("Your AI key did not work just now, so here is the built-in helper:\n"+ans.text).replace(/`([^`]+)`/g,"<code>$1</code>");
          addActions(ans);msgs.scrollTop=msgs.scrollHeight;
        });
        return;
      }
      const ans=supportAnswer(q,LESSONS,lastAnswer);lastAnswer=ans;
      addMsg(ans.text,"bot");addActions(ans);
    }
    form.addEventListener("submit",function(e){e.preventDefault();ask(input.value);});
    /* ---- Review my code ---- */
    const reviewBox=document.getElementById("support-review"),
      reviewCodeEl=document.getElementById("review-code"),
      reviewLangEl=document.getElementById("review-lang"),
      reviewResult=document.getElementById("review-result");
    function currentEditor(){
      const ids=["code-editor","pg-editor","file-editor"];
      for(let i=0;i<ids.length;i++){
        const el=document.getElementById(ids[i]);
        if(el&&typeof el.value==="string")return el;
      }
      return null;
    }
    function openReview(){
      if(reviewBox){reviewBox.open=true;
        if(reviewCodeEl&&reviewCodeEl.focus)reviewCodeEl.focus();}
    }
    const reviewCurrentBtn=document.getElementById("review-current");
    if(reviewCurrentBtn)reviewCurrentBtn.addEventListener("click",function(){
      const ed=currentEditor();
      if(ed&&ed.value.trim()){
        reviewCodeEl.value=ed.value;
        reviewResult.innerHTML='<p class="muted">Got your current code. Tap Review it when ready.</p>';
      }else{
        reviewResult.innerHTML='<p class="muted">No code found in a lesson, Playground or file right now. Open one and write some code, or paste code into the box above.</p>';
      }
    });
    const reviewGoBtn=document.getElementById("review-go");
    if(reviewGoBtn)reviewGoBtn.addEventListener("click",function(){
      const code=reviewCodeEl?reviewCodeEl.value:"";
      const lang=reviewLangEl&&reviewLangEl.value!=="auto"?reviewLangEl.value:undefined;
      const r=reviewCode(code,lang);
      let h='<p><strong>'+esc(r.summary)+'</strong></p>';
      r.issues.forEach(function(it){
        h+='<div class="review-issue '+esc(it.severity)+'"><strong>'
          +(it.severity==="error"?"&#10060;":"&#128161;")+' Line '+it.line+': '+esc(it.title)+'</strong>'
          +'<p>'+esc(it.what)+'</p><p><strong>How to fix:</strong> '+esc(it.fix)+'</p></div>';
      });
      h+='<p>'+esc(r.encouragement)+'</p>';
      if(r.corrected){
        h+='<p><strong>Corrected snippet</strong> (safe fixes applied for you - read it and see what changed):</p>'
          +'<pre class="review-fixed">'+esc(r.corrected)+'</pre>'
          +'<div class="review-btns"><button type="button" id="review-copy">Copy corrected code</button>'
          +(currentEditor()?'<button type="button" id="review-apply">Put it in my editor</button>':"")
          +'</div><p class="muted" id="review-copy-msg" aria-live="polite"></p>';
      }
      if(r.checked&&r.checked.length)
        h+='<p class="muted">Checked for: '+esc(r.checked.join(", "))+'.</p>';
      h+='<p class="muted">'+esc(r.honest)+'</p>';
      reviewResult.innerHTML=h;
      const copyBtn=document.getElementById("review-copy");
      if(copyBtn)copyBtn.addEventListener("click",function(){
        const msg=document.getElementById("review-copy-msg");
        function done(ok){if(msg)msg.textContent=ok?"Copied. Paste it into your editor and run it.":"Copy did not work here - select the corrected code and copy it manually.";}
        if(navigator.clipboard&&navigator.clipboard.writeText)
          navigator.clipboard.writeText(r.corrected).then(function(){done(true);}).catch(function(){done(false);});
        else done(false);
      });
      const applyBtn=document.getElementById("review-apply");
      if(applyBtn)applyBtn.addEventListener("click",function(){
        const ed=currentEditor();
        const msg=document.getElementById("review-copy-msg");
        if(ed){ed.value=r.corrected;
          ed.dispatchEvent(new Event("input",{bubbles:true}));
          if(msg)msg.textContent="Done - the corrected code is in your editor. Run it and see!";}
      });
      msgs.scrollTop=msgs.scrollHeight;
    });
  }
  /* ---- v2.16.0 hamburger (3-line) menu ---- */
  function initMenu(){
    const btn=document.getElementById("menu-btn"),drawer=document.getElementById("menu-drawer"),
      backdrop=document.getElementById("menu-backdrop");
    if(!btn||!drawer||!backdrop)return;
    function setMenu(open){
      drawer.hidden=!open;backdrop.hidden=!open;
      btn.setAttribute("aria-expanded",open?"true":"false");
      if(open){updateAccountNav();
        const first=drawer.querySelector(".menu-item:not([hidden])");
        if(first&&first.focus)first.focus();}
    }
    btn.addEventListener("click",function(){setMenu(drawer.hidden);});
    backdrop.addEventListener("click",function(){setMenu(false);});
    document.getElementById("menu-close").addEventListener("click",function(){setMenu(false);btn.focus();});
    if(document.addEventListener)document.addEventListener("keydown",function(e){
      if(e.key==="Escape"&&!drawer.hidden){setMenu(false);btn.focus();}});
    drawer.querySelectorAll("[data-menu-item]").forEach(function(item){
      item.addEventListener("click",function(){
        const action=item.getAttribute("data-menu-item");
        setMenu(false);
        if(action==="profile")openMyProfileOrAccount();
        else if(action==="members")goNav("members");
        else if(action==="settings")goNav("settings");
        else if(action==="adminpanel"){pushHash(adminPanelHash());showAdminPanel();}
        else if(action==="login")goNav("account");
        else if(action==="status")goNav("status");
        else if(action==="terms")goNav("terms");
        else if(action==="privacy")goNav("privacy");
        else if(action==="discord"){const u=supportDiscordUrl();
          if(u&&window.open)window.open(u,"_blank","noopener");}
        else if(action==="support"){const sb=document.getElementById("support-btn");
          const sp=document.getElementById("support-panel");
          if(sb&&sp&&sp.hidden)sb.click();}
        else if(action==="logout"){auth=null;cloudUser=null;saveAuth();
          updateAccountNav();showAccount();}
        window.scrollTo(0,0);
      });
    });
  }
