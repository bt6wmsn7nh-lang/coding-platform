"use strict";
/* Coding Platform app/lesson.js - classic script, shared scope, load order matters (see public/index.html) */
  function showLesson(id){
    stopLoop();renderHeader();setActiveNav("lessons");
    const lesson=findAnyLesson(id);
    if(!lesson){showHome();return;}
    if((lesson.world||1)>highestUnlockedWorld(state.xp)){showNotFound();return;}
    if(currentWorld()!==(lesson.world||1)){state.world=lesson.world||1;save();renderHeader();}
    const idx=LESSONS.indexOf(lesson);
    const track=TRACKS.find(function(t){return t.id===lesson.track;});
    const inTrack=worldLessons(lesson.world||1).filter(function(l){return l.track===lesson.track;});
    const num=inTrack.indexOf(lesson)+1;
    app.innerHTML=
      '<p><button type="button" id="back-btn">&larr; All tracks</button></p>'
      +'<h1'+(lesson.glitch?' class="glitch-title"':'')+'>'+esc(track.name)+' '+num+': '+esc(lesson.title)+'</h1>'
      +'<p class="muted">'+lesson.xp+' XP'+(state.done[lesson.id]?' &middot; <span class="done">&#10003; finished</span>':' &middot; hints are free, viewing the solution first earns half XP')+'</p>'
      +'<div class="teach">'+esc(lesson.teach)+'</div>'
      +'<div class="split" id="lesson-work" style="margin-top:16px"><div>'
      +editorHtml("code-editor","Your code")
      +'<div class="row"><button class="primary" id="run-btn" type="button">Run</button>'
      +'<button id="check-btn" type="button">Check</button>'
      +'<button id="hint-btn" type="button">&#128161; Hint 1</button>'
      +'<button id="solution-btn" type="button">Show solution</button>'
      +'<button id="copy-code-btn" type="button">Copy code</button>'
      +'<button id="save-file-btn" type="button">Save to Files</button>'
      +'<button id="publish-lesson-btn" type="button">&#9733; Publish project</button>'
      +'</div>'
      +'<p id="lesson-file-msg" aria-live="polite"></p>'
      +'<div id="hint-box" hidden></div>'
      +'<div id="solution-box" hidden><h3>Solution</h3><p class="xp-note muted" id="solution-xp-note"></p><pre class="snippet" id="solution-pre"></pre>'
      +'<p id="solution-explain"></p>'
      +'<div class="row"><button id="copy-solution-btn" type="button">Copy solution</button>'
      +'<button id="load-solution-btn" type="button">Try it in editor</button>'
      +'<button id="hide-solution-btn" type="button">Hide solution</button></div></div>'
      +'<div id="check-box" aria-live="polite"></div>'
      +'</div><div><strong>Preview / output</strong><div style="margin-top:8px">'+previewHtml(lesson.track)+'</div></div></div>'
      +'<section class="card" style="margin-top:16px"><h2>Quick quiz</h2><p>'+esc(lesson.quiz.q)+'</p><div id="quiz-box">'
      +lesson.quiz.options.map(function(o,i){return '<button type="button" class="quiz-opt" data-quiz="'+i+'">'+esc(o)+'</button>';}).join("")
      +'</div><p id="quiz-feedback" aria-live="polite"></p></section>'
      +'<div class="row" style="margin-top:16px"><button class="good" id="finish-btn" type="button">'
      +(state.done[lesson.id]?"Practice again (0 XP)":"Finish lesson")+'</button>'
      +(state.done[lesson.id]?'<button id="next-lesson-btn" type="button">Next lesson</button>':"")
      +'<span id="finish-feedback" aria-live="polite"></span></div>';
    const ta=document.getElementById("code-editor");
    ta.value=state.code[lesson.id]!==undefined?state.code[lesson.id]:lesson.starter;
    wireTab(ta);wireTouch();
    ta.addEventListener("input",function(){state.code[lesson.id]=ta.value;save();});
    document.getElementById("back-btn").addEventListener("click",showHome);
    function doRun(){state.code[lesson.id]=ta.value;save();runCode(lesson.track,ta.value,getEls());}
    function doCheck(){
      doRun();
      const results=checkLesson(lesson,ta.value,lastOutput);
      const passed=results.filter(function(r){return r.ok;}).length;
      document.getElementById("check-box").innerHTML='<h3>Checks: '+passed+' / '+results.length+' passed</h3><ul>'
        +results.map(function(r){return '<li class="'+(r.ok?"check-pass":"check-fail")+'">'+(r.ok?"&#10003;":"&#10007;")+' '+esc(r.label)+(r.ok?"":" - not yet, check the hint")+'</li>';}).join("")
        +'</ul>'+(passed===results.length?'<p class="check-pass">All checks pass. Hit Finish to earn '+xpForLesson(lesson,(state.help||{})[lesson.id],!!state.done[lesson.id])+' XP.</p>':"");
      return passed===results.length;
    }
    document.getElementById("run-btn").addEventListener("click",doRun);
    document.getElementById("check-btn").addEventListener("click",doCheck);
    const hints=lessonHints(lesson);
    function renderHints(){
      const used=((state.help||{})[lesson.id]||{}).hints||0;
      const box=document.getElementById("hint-box");
      const btn=document.getElementById("hint-btn");
      if(!used){box.hidden=true;btn.innerHTML="&#128161; Hint 1";return;}
      box.hidden=false;
      box.innerHTML=hints.slice(0,used).map(function(h){return '<h3>'+esc(h.title)+'</h3><p class="hint-text">'+esc(h.text)+'</p>';}).join("")
        +'<p class="xp-note muted">Hints never cost XP. '+(used<2?'Tap Hint 2 if you are still stuck.':'That is every hint - the solution is there if you need it (half XP).')+'</p>';
      btn.innerHTML=used<2?"&#128161; Hint 2":"&#128161; Hints shown";
      btn.disabled=used>=2;
    }
    document.getElementById("hint-btn").addEventListener("click",function(){
      state.help=recordHelp(state.help,lesson.id,"hint");save();renderHints();
    });
    renderHints();
    document.getElementById("solution-btn").addEventListener("click",function(){
      const box=document.getElementById("solution-box");
      if(!box.hidden){box.hidden=true;return;}
      const firstView=!(((state.help||{})[lesson.id]||{}).solution);
      state.help=recordHelp(state.help,lesson.id,"solution");save();
      box.hidden=false;
      document.getElementById("solution-pre").textContent=lesson.solution;
      document.getElementById("solution-explain").textContent=solutionExplanation(lesson);
      document.getElementById("solution-xp-note").textContent=state.done[lesson.id]
        ?"You already finished this lesson, so looking costs nothing."
        :"You viewed the solution before finishing, so this lesson earns half XP ("+xpForLesson(lesson,state.help[lesson.id],false)+" of "+lesson.xp+"). Read why it works, then type it yourself.";
      document.getElementById("solution-btn").textContent="Hide solution";
    });
    document.getElementById("hide-solution-btn").addEventListener("click",function(){
      document.getElementById("solution-box").hidden=true;
      document.getElementById("solution-btn").textContent="Show solution";
    });
    document.getElementById("copy-solution-btn").addEventListener("click",function(){
      copyText(lesson.solution,document.getElementById("lesson-file-msg"));
    });
    document.getElementById("copy-code-btn").addEventListener("click",function(){
      copyText(ta.value,document.getElementById("lesson-file-msg"));
    });
    document.getElementById("save-file-btn").addEventListener("click",function(){
      const ext={web:"html",python:"py",game:"js",chess:"js","3d":"js"}[lesson.track]||"txt";
      saveCodeToFiles(lesson.id+"."+ext,ta.value,document.getElementById("lesson-file-msg"));
    });
    document.getElementById("publish-lesson-btn").addEventListener("click",function(){
      openPublish({title:lesson.title,description:"Made in the "+track.name+" track.",type:lesson.track,code:ta.value});
    });
    document.getElementById("load-solution-btn").addEventListener("click",function(){
      state.help=recordHelp(state.help,lesson.id,"solution");
      ta.value=lesson.solution;state.code[lesson.id]=ta.value;save();doRun();
      document.getElementById("lesson-file-msg").textContent="Solution loaded - now change something in it and Run again to make it yours.";
    });
    app.querySelectorAll("[data-quiz]").forEach(function(btn){
      btn.addEventListener("click",function(){
        const pick=Number(btn.getAttribute("data-quiz"));
        const fb=document.getElementById("quiz-feedback");
        if(pick===lesson.quiz.answer){fb.innerHTML='<span class="check-pass">&#10003; Correct.</span> '+esc(lesson.quiz.explain);state.quiz[lesson.id]=true;save();}
        else fb.innerHTML='<span class="check-fail">&#10007; Not quite.</span> '+esc(lesson.quiz.explain)+" Try again.";
      });
    });
    function goNextLesson(){
      const list=worldLessons(lesson.world||1);
      const nextLesson=list[list.indexOf(lesson)+1];
      if(nextLesson)showLesson(nextLesson.id);else showHome();
    }
    const nextBtn=document.getElementById("next-lesson-btn");
    if(nextBtn)nextBtn.addEventListener("click",goNextLesson);
    document.getElementById("finish-btn").addEventListener("click",function(){
      if(!doCheck()){
        document.getElementById("finish-feedback").innerHTML='<span class="check-fail">Pass all the checks first - see the list above.</span>';
        return;
      }
      const wasDone=!!state.done[lesson.id];
      const earned=xpForLesson(lesson,(state.help||{})[lesson.id],wasDone);
      const oldXp=state.xp;
      state.done[lesson.id]=true;
      if((lesson.world||1)>=2)state.glitchXp=(state.glitchXp||0)+earned;
      state.xp+=earned;save();renderHeader();
      document.getElementById("finish-feedback").innerHTML='<span class="check-pass">+'+earned
        +" XP"+(wasDone?" practice - replays earn 0 XP, new lessons earn "+lesson.xp.toLocaleString():"")+'</span>';
      const info=levelUpInfo(oldXp,state.xp);
      if(info.leveledUp)showLevelUp(info);
      else if(!wasDone)goNextLesson();
    });
    doRun();
    window.scrollTo(0,0);
  }
