"use strict";
/* Coding Platform app/home.js - classic script, shared scope, load order matters (see public/index.html) */
  let homeQuery="",homeTrack="all",openTracks={web:true};
  function tierName(num){return num<=8?"Beginner":num<=26?"Intermediate":num<=44?"Advanced":num<=62?"Expert":"Master";}
  function goalHomeHtml(){
    const g=state.goal?validateGoal(state.goal).goal:null;
    let h='<section class="card" id="goal-section"><h2>What do you want to create?</h2>'
      +'<p class="muted">Fill in this form and the lessons turn into a path that helps you build it, step by step, '
      +'until you publish your own site/project.</p>'
      +'<form class="goal-form" id="goal-form">'
      +'<label>What do you want to learn and create?<select id="goal-type">'
      +GOAL_TYPES.map(function(t){return '<option value="'+t.id+'"'+(g&&g.type===t.id?" selected":"")+'>'+esc(t.name)+'</option>';}).join("")
      +'</select></label>'
      +'<label>If it is a site, what kind?<select id="goal-purpose">'
      +GOAL_PURPOSES.map(function(x){return '<option'+(g&&g.purpose===x?" selected":"")+'>'+esc(x)+'</option>';}).join("")
      +'</select></label>'
      +'<label>Your experience<select id="goal-experience">'
      +'<option value="beginner"'+(g&&g.experience==="beginner"?" selected":"")+'>Beginner - start from the start</option>'
      +'<option value="some"'+(g&&g.experience==="some"?" selected":"")+'>Some coding already</option>'
      +'<option value="advanced"'+(g&&g.experience==="advanced"?" selected":"")+'>Advanced - skip to harder lessons</option>'
      +'</select></label>'
      +'<label>Your goal in your words<input id="goal-text" type="text" maxlength="200" '
      +'placeholder="e.g. a fan site with games and a leaderboard" value="'+esc(g?g.text:"")+'"></label>'
      +'<button class="primary" type="submit">'+(g?"Update my path":"Make my lesson path")+'</button></form>';
    if(g){
      const path=buildGoalPath(g),prog=goalPathProgress(path,state.done);
      h+='<h3>Your path to '+esc(path.build)+'</h3>'
        +'<p class="muted">'+prog.done+' / '+prog.total+' path lessons done ('+prog.percent+'%)'
        +(prog.next?' &middot; next: <strong>'+esc(prog.next.title)+'</strong>':' &middot; path finished - publish it!')+'</p>'
        +'<div class="bar" role="progressbar" aria-label="Goal path progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+prog.percent+'"><div style="width:'+prog.percent+'%"></div></div>'
        +'<ul class="lesson-list">'
        +path.steps.map(function(step,i){
          if(step.publish)return '<li><button type="button" class="goal-step" data-goal-publish="1"><span>'
            +(i+1)+'. &#9733; '+esc(step.title)+'<br><span class="muted">'+esc(step.why)+'</span></span></button></li>';
          return '<li><button type="button" class="goal-step" data-goal-lesson="'+step.lessonId+'"><span>'
            +(i+1)+'. '+esc(step.title)+'<br><span class="muted">'+esc(step.why)+'</span></span><span>'
            +(state.done[step.lessonId]?'<span class="done">&#10003; done</span>':'1,000 XP')+'</span></button></li>';
        }).join("")+'</ul>';
    }
    return h+'</section>';
  }
  function wireGoalHome(){
    const form=document.getElementById("goal-form");
    if(form)form.addEventListener("submit",function(e){
      e.preventDefault();
      state.goal=validateGoal({type:document.getElementById("goal-type").value,
        purpose:document.getElementById("goal-purpose").value,
        experience:document.getElementById("goal-experience").value,
        text:document.getElementById("goal-text").value}).goal;
      save();showHome();
      const el=document.getElementById("goal-section");
      if(el&&el.scrollIntoView)el.scrollIntoView();
    });
    app.querySelectorAll("[data-goal-lesson]").forEach(function(b){
      b.addEventListener("click",function(){showLesson(b.getAttribute("data-goal-lesson"));});});
    app.querySelectorAll("[data-goal-publish]").forEach(function(b){
      b.addEventListener("click",function(){goNav("projects");});});
  }
  function glitchHomeHtml(){
    if(currentWorld()!==2)return "";
    const done=GLITCH_LESSONS.filter(function(l){return state.done[l.id];}).length;
    let h='<section class="card glitch-card" id="world2-section"><h2 class="glitch-title">WORLD 2</h2>';
    h+='<p>200 new lessons appeared here. '+done+' / 200 done &middot; '
      +(state.glitchXp||0).toLocaleString()+' Glitch XP.</p>'
      +'<div class="grid">'+TRACKS.map(function(t){
        const lessons=GLITCH_LESSONS.filter(function(l){return l.track===t.id;});
        const d=lessons.filter(function(l){return state.done[l.id];}).length;
        return '<section class="card"><h3>'+esc(t.name)+' World 2</h3><p class="muted">'+d+' / 40 done</p>'
          +'<ul class="lesson-list">'+lessons.map(function(l,i){
            return '<li><button type="button" data-glitch-lesson="'+l.id+'"><span>'+(i+1)+'. '+esc(l.title)
              +'</span><span>'+(state.done[l.id]?'<span class="done">&#10003; done</span>':'1,000 XP')+'</span></button></li>';
          }).join("")+'</ul></section>';
      }).join("")+'</div></section>';
    return h;
  }
  function wireGlitchHome(){
    app.querySelectorAll("[data-glitch-lesson]").forEach(function(b){
      b.addEventListener("click",function(){showLesson(b.getAttribute("data-glitch-lesson"));});});
  }
  function showLevelUp(info){
    if(info.world2&&!state.world2Seen){
      playWorldTransform(function(){showLevelUp(Object.assign({},info,{world2:false,glitch:true}));});
      return;
    }
    playUiSound("levelup");
    const overlay=document.getElementById("levelup-overlay");
    if(!overlay)return;
    const reduced=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    overlay.classList.toggle("glitch",!!info.glitch);
    document.getElementById("levelup-badge").innerHTML=info.glitch?"&#128126;":"&#11088;";
    document.getElementById("levelup-title").textContent=info.glitch&&info.to>=100
      ?"LEVEL 100 - WORLD 2!":"Level "+info.to+"!";
    document.getElementById("levelup-text").textContent="You leveled up from Level "+info.from
      +" to Level "+info.to+". "+xpIntoLevel(state.xp).toLocaleString()+" / 30,000 XP into this level."
      +(info.glitch?" The site glitched into World 2 - 200 new lessons are here. Use the World 1 / World 2 switcher up top to go back.":"");
    const card=document.getElementById("levelup-card");
    card.querySelectorAll(".confetti").forEach(function(c){c.remove();});
    if(!reduced){
      const colors=["#38bdf8","#facc15","#34d399","#f472b6","#a78bfa"];
      for(let i=0;i<28;i++){
        const c=document.createElement("span");c.className="confetti";
        c.style.left=(4+((i*37)%92))+"%";c.style.background=colors[i%colors.length];
        c.style.animationDelay=((i%9)*0.09)+"s";card.appendChild(c);
      }
    }
    overlay.hidden=false;
    const close=document.getElementById("levelup-close");
    if(close&&close.focus)close.focus();
  }
  function hideLevelUp(){
    const overlay=document.getElementById("levelup-overlay");
    if(overlay)overlay.hidden=true;
  }
  function showHome(){
    stopLoop();renderHeader();setActiveNav("home");
    const totalXp=LESSONS.reduce(function(a,l){return a+l.xp;},0);
    const next=(currentWorld()===2?GLITCH_LESSONS:LESSONS).find(function(l){return!state.done[l.id];});
    let h='<div class="home-hero">'+logoSvg()+'<div><h1>'+(currentWorld()===2?'World 2':'Learn to code')+'</h1><p class="muted" style="margin:4px 0 0">'+(currentWorld()===2?GLITCH_LESSONS.length:LESSONS.length)+' lessons in '+TRACKS.length+' tracks. Edit real code, run it, pass the checks, earn XP. Free for everyone. Log in to save progress on the server and keep it on any device.</p></div></div>'
      +'<p class="card"><strong>Level 100 goal:</strong> each lesson is <strong>1,000 XP</strong> and each level is <strong>30,000 XP</strong> ('
      +xpIntoLevel(state.xp).toLocaleString()+' / 30,000 XP into Level '+levelForXp(state.xp)+'). '
      +'All 400 lessons = '+totalXp.toLocaleString()+' XP; Level 100 needs 2,970,000 XP. '
      +'Replay finished lessons for practice XP (+1,000 each) - it is a long grind, honestly.</p>';
    if(next)h+='<p><button class="primary" id="continue-btn" type="button">Continue: '+esc(next.title)+' ('+next.xp+' XP)</button></p>';
    else h+='<p class="done">All '+LESSONS.length+' lessons finished. Nice work - try the Playground.</p>';
    h+=currentWorld()===2?glitchHomeHtml():goalHomeHtml();
    h+='<h2 class="section-head">Start here</h2><div class="quick-grid">'
      +'<section class="quick-card"><h3>1. Learn</h3><p class="muted">400 step-by-step lessons in 5 tracks, code in every lesson.</p><button type="button" data-nav-go="lessons">Go to Lessons</button></section>'
      +'<section class="quick-card"><h3>2. Build</h3><p class="muted">Free-code in the Playground, or use the VS Code-style Files workspace.</p><button type="button" data-nav-go="playground">Playground</button> <button type="button" data-nav-go="files">Files</button></section>'
      +'<section class="quick-card"><h3>3. Host &amp; share</h3><p class="muted">Publish a project you made so everyone can open, run and remix it. You need a free account to host.</p><button type="button" data-nav-go="projects">&#9733; Projects</button> <a href="https://discord.gg/VFmaDu8hnv" target="_blank" rel="noopener"><button type="button">CodeQuest Discord</button></a></section>'
      +'<section class="quick-card"><h3>4. Play</h3><p class="muted">Latest projects people have made.</p><div id="latest-projects">'+latestProjectsHtml()+'</div></section>'
      +'</div>';
    if(currentWorld()===1){h+='<h2 class="section-head" id="lessons-heading">Lessons</h2>';
    h+='<div class="lesson-search"><input type="search" id="lesson-search" placeholder="Search 400 lessons..." aria-label="Search lessons" value="'+esc(homeQuery)+'">'
      +'<select id="lesson-track-filter" aria-label="Filter by track"><option value="all">All tracks</option>'
      +TRACKS.map(function(t){return '<option value="'+t.id+'"'+(homeTrack===t.id?" selected":"")+'>'+esc(t.name)+'</option>';}).join("")+'</select></div>'
      +'<div class="grid">';
    TRACKS.forEach(function(t){
      if(homeTrack!=="all"&&homeTrack!==t.id)return;
      const lessons=LESSONS.filter(function(l){return l.track===t.id;});
      const q=homeQuery.trim().toLowerCase();
      const visible=lessons.filter(function(l){return !q||(l.title+" "+l.teach).toLowerCase().indexOf(q)>=0;});
      if(q&&!visible.length)return;
      const done=lessons.filter(function(l){return state.done[l.id];}).length;
      const open=!!openTracks[t.id]||!!q;
      h+='<section class="card"><h2>'+esc(t.name)+'</h2><p class="muted">'+esc(t.blurb)+'</p>'
        +'<div class="bar" role="progressbar" aria-label="'+esc(t.name)+' progress" aria-valuemin="0" aria-valuemax="'+lessons.length+'" aria-valuenow="'+done+'"><div style="width:'+(done/lessons.length*100)+'%\"></div></div>'
        +'<p class="muted">'+done+' / '+lessons.length+' lessons done</p>'
        +'<button type="button" data-track-toggle="'+t.id+'" aria-expanded="'+open+'">'+(open?"Hide lessons":"Show "+visible.length+" lessons")+'</button>';
      if(open){
        let lastTier="";
        h+='<ul class="lesson-list">';
        visible.forEach(function(l){
          const num=lessons.indexOf(l)+1,tier=tierName(num);
          if(tier!==lastTier){lastTier=tier;h+='<li class="tier-head">'+tier+'</li>';}
          h+='<li><button type="button" data-lesson="'+l.id+'"><span>'+num+'. '+esc(l.title)+'</span><span>'+(state.done[l.id]?'<span class="done">&#10003; done</span>':l.xp+' XP')+'</span></button></li>';
        });
        h+='</ul>';
      }
      h+='</section>';
    });
    h+='</div>';}
    app.innerHTML=h;
    const cb=document.getElementById("continue-btn");
    if(cb)cb.addEventListener("click",function(){showLesson(next.id);});
    app.querySelectorAll("[data-nav-go]").forEach(function(b){
      b.addEventListener("click",function(){goNav(b.getAttribute("data-nav-go"));});
    });
    wireGoalHome();wireGlitchHome();
    wireProjectCards(app);
    fetchHostedProjects().then(function(res){
      const el=document.getElementById("latest-projects");
      if(el&&res.hosted.length){el.innerHTML=latestProjectsHtml(res.hosted);wireProjectCards(el);}
    }).catch(function(){});
    const search=document.getElementById("lesson-search");
    if(search)search.addEventListener("input",function(e){
      homeQuery=e.target.value;showHome();
      const again=document.getElementById("lesson-search");
      if(again&&again.focus){again.focus();if(again.setSelectionRange)again.setSelectionRange(again.value.length,again.value.length);}
    });
    const filter=document.getElementById("lesson-track-filter");
    if(filter)filter.addEventListener("change",function(e){homeTrack=e.target.value;showHome();});
    app.querySelectorAll("[data-track-toggle]").forEach(function(b){
      b.addEventListener("click",function(){openTracks[b.getAttribute("data-track-toggle")]=!openTracks[b.getAttribute("data-track-toggle")];showHome();});
    });
    app.querySelectorAll("[data-lesson]").forEach(function(b){b.addEventListener("click",function(){showLesson(b.getAttribute("data-lesson"));});});
  }
