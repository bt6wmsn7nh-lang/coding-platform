"use strict";
/* Coding Platform app/showcase.js - Showcase page (#/showcase). */
  function showShowcase(){
    stopLoop();renderHeader();setActiveNav("");
    document.title="Showcase - Coding Platform";
    const cards=showcaseCards().map(function(c){
      const ext=/^https?:/.test(c.link);
      return '<section class="showcase-card"><div class="showcase-icon" aria-hidden="true">'+c.icon+'</div>'
        +'<h3>'+esc(c.title)+'</h3><p>'+esc(c.text)+'</p>'
        +'<p><a class="showcase-cta" href="'+esc(c.link)+'"'+(ext?' target="_blank" rel="noopener"':"")+'>'+esc(c.cta)+' \u2192</a></p></section>';
    }).join("");
    app.innerHTML='<div class="showcase-hero">'+logoSvg()
      +'<div><h1>Showcase</h1><p class="muted">Everything Coding Platform can do - learn, build, host and share, free for everyone.</p>'
      +'<p><a class="primary-link" href="#/lessons">Start learning</a> <a href="#/projects">See projects</a></p></div></div>'
      +'<div class="showcase-grid">'+cards+'</div>'
      +'<section class="card" style="margin-top:16px"><h2>Built something?</h2>'
      +'<p class="muted">Host it here, then share it in the CodeQuest Discord showcase so everyone can play it.</p>'
      +'<p><a href="#/projects">Host a project</a> &middot; <a href="https://discord.gg/VFmaDu8hnv" target="_blank" rel="noopener">CodeQuest Discord</a></p></section>';
    window.scrollTo(0,0);
  }
