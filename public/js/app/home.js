"use strict";
/* Coding Platform app/home.js - classic script, shared scope, load order matters (see public/index.html) */
  let homeQuery="",selectedTrack="web",trackTouched=false,lessonShowCount=80;
  function tierName(num){return num<=8?"Beginner":num<=26?"Intermediate":num<=44?"Advanced":num<=62?"Expert":"Master";}

  function xpBadge(l){
    return state.done[l.id]
      ?'<span class="xp-badge done-badge">&#10003; done</span>'
      :'<span class="xp-badge">'+l.xp.toLocaleString()+' XP</span>';
  }
  function lessonRow(l,num){
    return '<li><button type="button" class="lesson-row" data-lesson="'+l.id+'">'
      +'<span class="lesson-num">'+num+'</span>'
      +'<span class="lesson-title">'+esc(l.title)+'</span>'+xpBadge(l)+'</button></li>';
  }
  function trackLessons(t){return worldLessons(currentWorld()).filter(function(l){return l.track===t.id;});}
  function lessonMatches(l,q){
    return !q||(l.title+" "+l.teach).toLowerCase().indexOf(q)>=0;
  }
  function lessonsHtml(){
    const q=homeQuery.trim().toLowerCase();
    let h='<h2 class="section-head" id="lessons-heading">Lessons</h2>'
      +'<div class="lesson-search"><input type="search" id="lesson-search" '
      +'placeholder="Search '+worldLessonCount(currentWorld()).toLocaleString()+' lessons..." aria-label="Search lessons" value="'+esc(homeQuery)+'">'
      +(q?'<button type="button" class="clear-search" data-clear-search="1">Clear</button>':"")
      +'</div>'
      +'<div class="track-tabs" role="tablist" aria-label="Lesson tracks">'
      +TRACKS.map(function(t){
        const lessons=trackLessons(t);
        const done=lessons.filter(function(l){return state.done[l.id];}).length;
        const matches=q?lessons.filter(function(l){return lessonMatches(l,q);}).length:null;
        const featured=(typeof currentSiteConfig!=="undefined"&&currentSiteConfig.featuredTrack===t.id);
        return '<button type="button" role="tab" class="track-tab" data-track-tab="'+t.id+'" '
          +'aria-selected="'+(selectedTrack===t.id&&!q)+'">'
          +'<span class="tab-name">'+(featured?'&#11088; ':'')+esc(t.name)+(featured?' Featured':'')+'</span>'
          +'<span class="tab-progress">'+(q?matches+" match"+(matches===1?"":"es"):done+" / "+lessons.length+" done")+'</span>'
          +'<span class="tab-bar" aria-hidden="true"><div style="width:'
          +(lessons.length?done/lessons.length*100:0)+'%"></div></span></button>';
      }).join("")+'</div>';
    if(q){
      let total=0;
      const groups=TRACKS.map(function(t){
        const lessons=trackLessons(t);
        const visible=lessons.filter(function(l){return lessonMatches(l,q);});
        total+=visible.length;
        if(!visible.length)return "";
        return '<section class="tier-group"><div class="tier-head-row"><h4>'+esc(t.name)
          +'</h4><span class="muted">'+visible.length+' match'+(visible.length===1?"":"es")
          +'</span></div><ul class="lesson-grid">'
          +visible.slice(0,100).map(function(l){return lessonRow(l,lessons.indexOf(l)+1);}).join("")+(visible.length>100?'<li class="muted">Showing first 100 matches - keep typing to narrow it down.</li>':"")
          +'</ul></section>';
      }).join("");
      h+='<section class="lesson-panel"><p class="search-count"><strong>'+total
        +' lesson'+(total===1?"":"s")+'</strong> match &ldquo;'+esc(homeQuery.trim())
        +'&rdquo; across all tracks.</p>'
        +(total?groups:'<p class="muted">No lessons match. Try a shorter word, like &ldquo;loop&rdquo; or &ldquo;css&rdquo;.</p>')
        +'</section>';
      return h;
    }
    const t=TRACKS.find(function(x){return x.id===selectedTrack;})||TRACKS[0];
    const lessons=trackLessons(t);
    const done=lessons.filter(function(l){return state.done[l.id];}).length;
    const next=lessons.find(function(l){return!state.done[l.id];});
    h+='<section class="lesson-panel" role="tabpanel" aria-label="'+esc(t.name)+' lessons">'
      +'<div class="lesson-panel-head"><div><h3>'+esc(t.name)+'</h3>'
      +'<p class="muted">'+esc(t.blurb)+'</p></div>'
      +(next?'<button type="button" class="primary" data-lesson="'+next.id+'">Continue: '
        +esc(next.title)+'</button>':'<span class="xp-badge done-badge">&#10003; track done</span>')
      +'</div>'
      +'<div class="bar" role="progressbar" aria-label="'+esc(t.name)+' progress" '
      +'aria-valuemin="0" aria-valuemax="'+lessons.length+'" aria-valuenow="'+done+'">'
      +'<div style="width:'+(done/lessons.length*100)+'%"></div></div>'
      +'<p class="muted">'+done+' / '+lessons.length+' lessons done</p>';
    const ranges=[[1,8],[9,26],[27,44],[45,62],[63,80]];
    for(let start=81;start<=Math.min(lessonShowCount,lessons.length);start+=80)
      ranges.push([start,Math.min(start+79,lessons.length)]);
    ranges.forEach(function(range){
      const slice=lessons.slice(range[0]-1,range[1]);
      const tierDone=slice.filter(function(l){return state.done[l.id];}).length;
      h+='<section class="tier-group"><div class="tier-head-row"><h4>'+tierName(range[0])
        +'</h4><span class="muted">Lessons '+range[0]+'-'+range[1]+' &middot; '
        +tierDone+' / '+slice.length+' done</span></div>'
        +'<ul class="lesson-grid">'
        +slice.map(function(l,i){return lessonRow(l,range[0]+i);}).join("")
        +'</ul></section>';
    });
    if(lessons.length>lessonShowCount)h+='<p><button type="button" data-show-more-lessons="1">Show more lessons ('
      +(lessons.length-lessonShowCount).toLocaleString()+' more in this track)</button></p>';
    if(lessons.length>lessonShowCount)h+='<p><button type="button" data-show-more-lessons="1">Show more lessons ('
      +(lessons.length-lessonShowCount).toLocaleString()+' more in this track)</button></p>';
    if(lessons.length>lessonShowCount)h+='<p><button type="button" data-show-more-lessons="1">Show more lessons ('
      +(lessons.length-lessonShowCount).toLocaleString()+' more in this track)</button></p>';
    if(lessons.length>lessonShowCount)h+='<p><button type="button" data-show-more-lessons="1">Show more lessons ('
      +(lessons.length-lessonShowCount).toLocaleString()+' more in this track)</button></p>';
    if(lessons.length>lessonShowCount)h+='<p><button type="button" data-show-more-lessons="1">Show more lessons ('
      +(lessons.length-lessonShowCount).toLocaleString()+' more in this track)</button></p>';
    return h+'</section>';
  }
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
            +(state.done[step.lessonId]?'<span class="xp-badge done-badge">&#10003; done</span>':'<span class="xp-badge">1,000 XP</span>')+'</span></button></li>';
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
    const w=currentWorld();if(w<2)return "";
    const lessons=worldLessons(w);
    const done=lessons.filter(function(l){return state.done[l.id];}).length;
    return '<section class="card glitch-card" id="world2-section"><h2 class="glitch-title">WORLD '+w+'</h2>'
      +'<p>'+lessons.length.toLocaleString()+' lessons here, '+xpForWorld(w).toLocaleString()
      +' XP each. '+done.toLocaleString()+' / '+lessons.length.toLocaleString()+' done.</p></section>';
  }
  function wireGlitchHome(){}
  function showLevelUp(info){
    if(info.newWorld&&(state.worldsSeen||[]).indexOf(info.newWorld)<0){
      playWorldTransform(function(){showLevelUp(Object.assign({},info,{newWorld:0,world2:false,glitch:true}));},info.newWorld);
      return;
    }
    playUiSound("levelup");
    if(typeof celebrateFx==="function")celebrateFx("levelup");
    const overlay=document.getElementById("levelup-overlay");
    if(!overlay)return;
    const reduced=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    overlay.classList.toggle("glitch",!!info.glitch);
    document.getElementById("levelup-badge").innerHTML=info.glitch?"&#128126;":"&#11088;";
    document.getElementById("levelup-title").textContent=info.glitch&&info.to>=100
      ?"LEVEL "+info.to+" - WORLD "+highestUnlockedWorld(state.xp)+"!":"Level "+info.to+"!";
    document.getElementById("levelup-text").textContent="You leveled up from Level "+info.from
      +" to Level "+info.to+". "+xpIntoLevel(state.xp).toLocaleString()+" / 30,000 XP into this level."
      +(info.glitch?" The site transformed into World "+highestUnlockedWorld(state.xp)+" - new lessons are here at "+xpForWorld(highestUnlockedWorld(state.xp)).toLocaleString()+" XP each. Use the world switcher up top to go back.":"");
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

  function worldEventCardHtml(){
    const w=currentWorld(),ev=worldEvent(w);
    const entries=worldLessons(w).filter(function(l){return state.done[l.id];})
      .map(function(l){return {track:l.track,peeked:!!((state.help||{})[l.id]||{}).solution};});
    const prog=worldEventProgress(ev,entries);
    if(!state.eventBonus)state.eventBonus={};
    let claimed=!!state.eventBonus[w];
    if(prog.complete&&!claimed){
      state.eventBonus[w]=true;state.xp+=ev.bonusXp;claimed=true;save();renderHeader();
      if(typeof celebrateFx==="function")celebrateFx("levelup");
    }
    return '<section class="world-event-card"><h3>'+esc(worldName(w))+' event: '+esc(ev.name)+'</h3>'
      +'<p class="muted" style="margin:0 0 6px">'+esc(ev.challenge)
      +' Reward: <strong>+'+ev.bonusXp.toLocaleString()+' XP</strong> bonus (one time). '
      +'(Generated event - every world has its own.)</p>'
      +'<p style="margin:0"><strong>Progress: '+prog.done.toLocaleString()+' / '+prog.goal.toLocaleString()+'</strong>'
      +(claimed?' - bonus claimed. Nice work!':prog.complete?'':' - keep going!')+'</p></section>';
  }
  function showHome(){
    stopLoop();renderHeader();setActiveNav("home");
    const totalXp=worldXpTotal(currentWorld());
    const next=worldLessons(currentWorld()).find(function(l){return!state.done[l.id];});
    if(!trackTouched&&typeof currentSiteConfig!=="undefined"&&currentSiteConfig.featuredTrack)
      selectedTrack=currentSiteConfig.featuredTrack;
    const heroText=(typeof currentSiteConfig!=="undefined"&&currentSiteConfig.heroText)?currentSiteConfig.heroText:"";
    let h='<div class="home-hero">'+logoSvg()+'<div><h1>'+(currentWorld()===2?'World 2':'Learn to code')+'</h1>'
      +(heroText?'<p style="margin:4px 0 0"><strong>'+esc(heroText)+'</strong></p>':"")
      +'<p class="muted" style="margin:4px 0 0">'+worldLessonCount(currentWorld()).toLocaleString()+' lessons in '+TRACKS.length+' tracks. Edit real code, run it, pass the checks, earn XP. Free for everyone. Log in to save progress on the server and keep it on any device.</p></div></div>'
      +'<p class="card"><strong>'+worldName(currentWorld())+':</strong> each new lesson is <strong>'
      +xpForWorld(currentWorld()).toLocaleString()+' XP</strong> and each level is <strong>30,000 XP</strong> ('
      +xpIntoLevel(state.xp).toLocaleString()+' / 30,000 XP into Level '+levelForXp(state.xp)+'). '
      +'There are '+worldLessonCount(currentWorld()).toLocaleString()+' lessons here ('
      +totalXp.toLocaleString()+' XP in total), so you never have to replay a lesson to keep leveling - '
      +'practice replays earn 0 XP. Peeking at a solution first earns half XP.</p>'
      +worldEventCardHtml();
    if(next)h+='<p><button class="primary" id="continue-btn" type="button">Continue: '+esc(next.title)+' ('+next.xp.toLocaleString()+' XP)</button></p>';
    else h+='<p class="done">All '+worldLessonCount(currentWorld()).toLocaleString()+' lessons here finished. Nice work - try the Playground.</p>';
    h+=currentWorld()>=2?glitchHomeHtml():goalHomeHtml();
    h+='<h2 class="section-head">Start here</h2><div class="quick-grid">'
      +'<section class="quick-card"><h3>1. Learn</h3><p class="muted">Step-by-step lessons in 5 tracks, code in every lesson - new ones keep coming as you level.</p><button type="button" data-nav-go="lessons">Go to Lessons</button></section>'
      +'<section class="quick-card"><h3>2. Build</h3><p class="muted">Free-code in the Playground, or use the VS Code-style Files workspace.</p><button type="button" data-nav-go="playground">Playground</button> <button type="button" data-nav-go="files">Files</button></section>'
      +'<section class="quick-card"><h3>3. Host &amp; share</h3><p class="muted">Publish a project you made so everyone can open, run and remix it. You need a free account to host.</p><button type="button" data-nav-go="projects">&#9733; Projects</button> <a href="https://discord.gg/VFmaDu8hnv" target="_blank" rel="noopener"><button type="button">CodeQuest Discord</button></a></section>'
      +'<section class="quick-card"><h3>4. Play</h3><p class="muted">Latest projects people have made.</p><div id="latest-projects">'+latestProjectsHtml()+'</div></section>'
      +'</div>';
    h+=lessonsHtml();
    app.innerHTML=h;
    const cb=document.getElementById("continue-btn");
    if(cb)cb.addEventListener("click",function(){showLesson(next.id);});
    app.querySelectorAll("[data-nav-go]").forEach(function(b){
      b.addEventListener("click",function(){goNav(b.getAttribute("data-nav-go"));});
    });
    wireGoalHome();wireGlitchHome();
    app.querySelectorAll("[data-show-more-lessons]").forEach(function(b){
      b.addEventListener("click",function(){lessonShowCount+=160;showHome();});});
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
    app.querySelectorAll("[data-track-tab]").forEach(function(b){
      b.addEventListener("click",function(){
        selectedTrack=b.getAttribute("data-track-tab");trackTouched=true;homeQuery="";showHome();
        const el=document.getElementById("lessons-heading");
        if(el&&el.scrollIntoView)el.scrollIntoView();
      });
    });
    app.querySelectorAll("[data-clear-search]").forEach(function(b){
      b.addEventListener("click",function(){homeQuery="";showHome();});
    });
    app.querySelectorAll("[data-lesson]").forEach(function(b){b.addEventListener("click",function(){showLesson(b.getAttribute("data-lesson"));});});
  }
