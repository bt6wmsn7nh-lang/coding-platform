"use strict";
/* Coding Platform app/playground-files.js - classic script, shared scope, load order matters (see public/index.html) */
  function showPlayground(){
    stopLoop();renderHeader();setActiveNav("playground");
    let current="web";
    app.innerHTML='<h1>Playground</h1><p class="muted">Free coding - nothing here affects XP. Code saves in this browser.</p>'
      +'<div class="tabs" role="tablist">'+TRACKS.map(function(t){return '<button type="button" role="tab" data-tab="'+t.id+'" aria-selected="'+(t.id===current)+'">'+esc(t.name)+'</button>';}).join("")+'</div>'
      +'<div class="split" id="pg-work"><div>'+editorHtml("pg-editor","Playground code")
      +'<div class="row"><button class="primary" id="pg-run" type="button">Run</button>'
      +'<button id="pg-copy" type="button">Copy code</button>'
      +'<button id="pg-save-file" type="button">Save to Files</button>'
      +'<button id="pg-publish" type="button">&#9733; Publish project</button>'
      +'</div>'
      +'<p id="pg-file-msg" aria-live="polite"></p></div>'
      +'<div><strong>Preview / output</strong><div id="pg-preview" style="margin-top:8px"></div></div></div>';
    const ta=document.getElementById("pg-editor");wireTab(ta);
    function setTab(id){
      current=id;stopLoop();
      app.querySelectorAll("[data-tab]").forEach(function(b){b.setAttribute("aria-selected",b.getAttribute("data-tab")===id?"true":"false");});
      ta.value=state.playground[id]!==undefined?state.playground[id]:PLAYGROUND_STARTERS[id];
      document.getElementById("pg-preview").innerHTML=previewHtml(id);
      wireTouch();
      runCode(id,ta.value,getEls());
    }
    ta.addEventListener("input",function(){state.playground[current]=ta.value;save();});
    app.querySelectorAll("[data-tab]").forEach(function(b){b.addEventListener("click",function(){setTab(b.getAttribute("data-tab"));});});
    document.getElementById("pg-run").addEventListener("click",function(){state.playground[current]=ta.value;save();runCode(current,ta.value,getEls());});
    document.getElementById("pg-copy").addEventListener("click",function(){copyText(ta.value,document.getElementById("pg-file-msg"));});
    document.getElementById("pg-save-file").addEventListener("click",function(){
      const ext={web:"html",python:"py",game:"js",chess:"js","3d":"js"}[current]||"txt";
      saveCodeToFiles("playground-"+current+"."+ext,ta.value,document.getElementById("pg-file-msg"));
    });
    document.getElementById("pg-publish").addEventListener("click",function(){
      openPublish({title:"My "+current+" project",description:"",type:current,code:ta.value});
    });
    setTab("web");
    window.scrollTo(0,0);
  }

  function downloadBlob(blob,name){
    const url=URL.createObjectURL(blob);
    const a=document.createElement("a");a.href=url;a.download=name;
    document.body.appendChild(a);a.click();a.remove();
    setTimeout(function(){URL.revokeObjectURL(url);},2000);
  }
  let openTabs=[],activeFileId=null,dirtyFiles={},collapsedFolders={},explorerOpen=(typeof currentDevice!=="undefined"?currentDevice.layout!=="phone":!isCompactMobile(typeof window!=="undefined"?window.innerWidth:0)),quickOpen=false;
  function showFiles(selectedId,query){
    stopLoop();renderHeader();setActiveNav("files");ensureFiles();
    query=query||"";
    const files=state.files.slice().sort(function(a,b){
      return (a.folder+"/"+a.name).localeCompare(b.folder+"/"+b.name);
    });
    if(selectedId&&files.some(function(f){return f.id===selectedId;}))activeFileId=selectedId;
    if(!activeFileId||!files.some(function(f){return f.id===activeFileId;}))activeFileId=files.length?files[0].id:null;
    if(activeFileId&&openTabs.indexOf(activeFileId)<0)openTabs.push(activeFileId);
    openTabs=openTabs.filter(function(id){return files.some(function(f){return f.id===id;});});
    const selected=files.find(function(f){return f.id===activeFileId;})||null;
    const visible=files.filter(function(f){
      return !query||(f.folder+"/"+f.name).toLowerCase().indexOf(query.toLowerCase())>=0;
    });
    // Explorer tree grouped by folder
    const folders=[];
    visible.forEach(function(f){if(folders.indexOf(f.folder)<0)folders.push(f.folder);});
    let treeHtml="";
    folders.forEach(function(folder){
      const collapsed=!!collapsedFolders[folder]&&!query;
      treeHtml+='<li><button type="button" class="vs-folder" data-folder-toggle="'+esc(folder)+'">'+(collapsed?"&#9656;":"&#9662;")+' '+esc(folder?folder+"/":"(root)")+'</button></li>';
      if(!collapsed)visible.filter(function(f){return f.folder===folder;}).forEach(function(f){
        treeHtml+='<li><button type="button" class="vs-file" data-file="'+f.id+'" data-file-menu="'+f.id+'" aria-current="'+(selected&&f.id===selected.id)+'">'
          +'<span class="vs-icon">'+esc(fileIcon(f.name))+'</span><span>'+esc(f.name)+(dirtyFiles[f.id]?" &#9679;":"")+'</span></button></li>';
      });
    });
    if(!visible.length)treeHtml='<li class="muted">No files match. Create or upload one.</li>';
    const tabsHtml=openTabs.map(function(id){
      const f=files.find(function(x){return x.id===id;});
      if(!f)return "";
      return '<span class="vs-tab" role="tab" aria-selected="'+(id===activeFileId)+'">'
        +'<button type="button" data-tab-file="'+id+'" style="border:none;background:none;padding:4px 2px">'
        +'<span class="vs-icon">'+esc(fileIcon(f.name))+'</span> '+esc(f.name)+(dirtyFiles[id]?' <span aria-label="unsaved changes">&#9679;</span>':"")+'</button>'
        +'<button type="button" class="close" data-close-tab="'+id+'" aria-label="Close '+esc(f.name)+'">&#10005;</button></span>';
    }).join("");
    const runTrack=selected?({html:"web",css:"web",js:"3d",py:"python",txt:"web",json:"web",md:"web"}[fileExt(selected.name)]||"web"):"web";
    const lineCount=selected?selected.content.split("\n").length:0;
    const gutter=selected?Array.from({length:lineCount},function(_,i){return i+1;}).join("\n"):"";
    app.innerHTML='<h1>Files</h1><p class="muted">VS Code-style workspace: Explorer, editor tabs, line numbers, syntax highlighting, quick open (Ctrl+P), save (Ctrl+S). Right-click or long-press a file for rename, duplicate, download and delete. Files save only in this browser.</p>'
      +'<p><button type="button" id="toggle-explorer">'+(explorerOpen?"Hide Explorer":"Show Explorer")+'</button> '
      +'<button type="button" id="quick-open-btn">Quick Open (Ctrl+P)</button> '
      +'</p>'
      +'<div class="vscode" id="files-work">'
      +'<aside class="vs-explorer'+(explorerOpen?"":" vs-hidden")+'" aria-label="Explorer"><h2>EXPLORER</h2>'
      +'<div class="vs-toolbar"><button type="button" id="new-file-btn" title="New file">New File</button>'
      +'<button type="button" id="new-folder-btn" title="New folder">New Folder</button>'
      +'<label class="muted">Upload <input type="file" id="upload-files" multiple aria-label="Upload files"></label>'
      +'<button type="button" id="export-zip-btn">Export all (.zip)</button></div>'
      +'<div class="row"><input type="text" id="new-file-name" placeholder="my-game" aria-label="New file name" style="flex:1;min-width:90px">'
      +'<select id="new-file-type" aria-label="File type">'+FILE_TYPES.map(function(t){return '<option value="'+t+'">.'+t+'</option>';}).join("")+'</select>'
      +'<input type="text" id="new-file-folder" placeholder="folder" aria-label="Folder (optional)" style="flex:1;min-width:70px">'
      +'<button class="primary" id="create-file-btn" type="button">Create file</button></div>'
      +'<input type="search" id="file-search" placeholder="Search files" aria-label="Search files" value="'+esc(query)+'" style="width:100%">'
      +'<ul class="vs-tree">'+treeHtml+'</ul>'
      +'<p id="files-msg" aria-live="polite"></p></aside>'
      +'<section class="vs-main" aria-label="Editor">'
      +'<div class="vs-tabs" role="tablist">'+(tabsHtml||'<span class="muted" style="padding:8px">No open files</span>')+'</div>'
      +(selected
        ? '<div class="vs-crumb">'+esc(selected.folder?selected.folder+" / ":"")+esc(selected.name)
          +' &middot; <label>Run as <select id="file-run-track" aria-label="Run as">'
          +TRACKS.map(function(t){return '<option value="'+t.id+'"'+(t.id===runTrack?" selected":"")+'>'+esc(t.name)+'</option>';}).join("")
          +'</select></label> <button type="button" id="file-run" class="primary">Run</button>'
          +' <button type="button" id="file-save">Save (Ctrl+S)</button>'
          +' <button type="button" id="file-publish">&#9733; Publish project</button>'
          +' <span id="file-msg" aria-live="polite"></span></div>'
          +'<div class="vs-editor-wrap"><div class="vs-gutter" id="vs-gutter" aria-hidden="true">'+gutter+'</div>'
          +'<div class="vs-code"><pre class="vs-highlight" id="vs-highlight" aria-hidden="true">'+highlightCode(selected.content)+'</pre>'
          +'<textarea id="file-editor" spellcheck="false" aria-label="File contents: '+esc(selected.name)+'"></textarea></div></div>'
          +'<div class="vs-run"><strong>Run / preview panel</strong><div id="file-preview" style="margin-top:8px"><p class="muted">Press Run to preview this file here.</p></div></div>'
          +'<div class="vs-status"><span>Coding Platform</span><span>'+esc(fileExt(selected.name).toUpperCase())+'</span>'
          +'<span id="vs-lines">'+lineCount+' lines</span><span id="vs-saved">'+(dirtyFiles[selected.id]?"Unsaved changes":"Saved")+'</span>'
          +'<span>Ctrl+S save &middot; Ctrl+P quick open</span></div>'
        : '<p class="muted" style="padding:16px">No file selected. Create or upload one in the Explorer.</p>')
      +'</section></div>'
      +(quickOpen?'<div class="vs-quick" id="vs-quick"><div class="vs-quick-box"><h2>Quick Open</h2>'
        +'<input type="search" id="quick-open-input" placeholder="Type a file name..." aria-label="Quick open file" style="width:100%">'
        +'<div id="quick-open-list">'+files.map(function(f){
            return '<button type="button" data-quick-file="'+f.id+'"><span class="vs-icon">'+esc(fileIcon(f.name))+'</span> '+esc((f.folder?f.folder+"/":"")+f.name)+'</button>';
          }).join("")+'</div>'
        +'<button type="button" id="quick-close">Close (Esc)</button></div></div>':"");
    const msg=document.getElementById("files-msg");
    function createFromInputs(folderOnly){
      const base=(document.getElementById("new-file-name").value.trim()||"untitled");
      const type=document.getElementById("new-file-type").value;
      let folder=document.getElementById("new-file-folder").value;
      if(folderOnly&&!folder)folder=base;
      const starter=type==="html"?PLAYGROUND_STARTERS.web:type==="py"?PLAYGROUND_STARTERS.python:type==="js"?PLAYGROUND_STARTERS["3d"]:"";
      const file=makeFile(base.replace(/\.[a-z0-9]+$/i,"")+"."+type,folder,starter);
      state.files=addFile(state.files,file);save();
      showFiles(state.files[state.files.length-1].id,query);
    }
    document.getElementById("create-file-btn").addEventListener("click",function(){createFromInputs(false);});
    document.getElementById("new-file-btn").addEventListener("click",function(){document.getElementById("new-file-name").focus();});
    document.getElementById("new-folder-btn").addEventListener("click",function(){createFromInputs(true);});
    document.getElementById("toggle-explorer").addEventListener("click",function(){explorerOpen=!explorerOpen;showFiles(activeFileId,query);});
    document.getElementById("quick-open-btn").addEventListener("click",function(){quickOpen=true;showFiles(activeFileId,query);});
    document.getElementById("upload-files").addEventListener("change",function(e){
      const chosen=Array.prototype.slice.call(e.target.files||[]);
      if(!chosen.length)return;
      let pending=chosen.length,lastId=null;
      chosen.forEach(function(chosenFile){
        const reader=new FileReader();
        reader.onload=function(){
          state.files=addFile(state.files,makeFile(chosenFile.name,"",String(reader.result||"")));
          lastId=state.files[state.files.length-1].id;save();
          if(--pending===0)showFiles(lastId,query);
        };
        reader.onerror=function(){if(--pending===0)showFiles(lastId,query);};
        reader.readAsText(chosenFile);
      });
    });
    document.getElementById("export-zip-btn").addEventListener("click",function(){
      downloadBlob(new Blob([zipBytes(state.files)],{type:"application/zip"}),"coding-platform-files.zip");
      if(msg)msg.textContent="Exported "+state.files.length+" files as coding-platform-files.zip";
    });
    const searchEl=document.getElementById("file-search");
    searchEl.addEventListener("input",function(e){
      showFiles(activeFileId,e.target.value);
      const again=document.getElementById("file-search");
      again.focus();again.setSelectionRange(again.value.length,again.value.length);
    });
    app.querySelectorAll("[data-folder-toggle]").forEach(function(b){
      b.addEventListener("click",function(){
        const folder=b.getAttribute("data-folder-toggle");
        collapsedFolders[folder]=!collapsedFolders[folder];showFiles(activeFileId,query);
      });
    });
    function openFile(id){activeFileId=id;if(openTabs.indexOf(id)<0)openTabs.push(id);quickOpen=false;showFiles(id,query);}
    app.querySelectorAll("[data-file]").forEach(function(b){
      b.addEventListener("click",function(){openFile(b.getAttribute("data-file"));});
      b.addEventListener("contextmenu",function(e){e.preventDefault();showFileMenu(b.getAttribute("data-file"),e.clientX,e.clientY);});
      let pressTimer=null;
      b.addEventListener("pointerdown",function(e){pressTimer=setTimeout(function(){showFileMenu(b.getAttribute("data-file"),e.clientX,e.clientY);},600);});
      b.addEventListener("pointerup",function(){clearTimeout(pressTimer);});
      b.addEventListener("pointerleave",function(){clearTimeout(pressTimer);});
    });
    app.querySelectorAll("[data-tab-file]").forEach(function(b){
      b.addEventListener("click",function(){openFile(b.getAttribute("data-tab-file"));});
    });
    app.querySelectorAll("[data-close-tab]").forEach(function(b){
      b.addEventListener("click",function(){
        const id=b.getAttribute("data-close-tab");
        if(dirtyFiles[id]&&!window.confirm("Close with unsaved changes?"))return;
        openTabs=openTabs.filter(function(x){return x!==id;});
        if(activeFileId===id)activeFileId=openTabs[openTabs.length-1]||null;
        showFiles(activeFileId,query);
      });
    });
    function showFileMenu(id,x,y){
      const old=document.getElementById("vs-context-menu");if(old)old.remove();
      const f=state.files.find(function(v){return v.id===id;});if(!f)return;
      const menu=document.createElement("div");
      menu.id="vs-context-menu";menu.className="vs-menu";
      menu.style.left=Math.min(x,window.innerWidth-190)+"px";menu.style.top=y+"px";
      menu.innerHTML='<button type="button" data-menu="open">Open</button>'
        +'<button type="button" data-menu="rename">Rename / move...</button>'
        +'<button type="button" data-menu="duplicate">Duplicate</button>'
        +'<button type="button" data-menu="download">Download</button>'
        +'<button type="button" data-menu="copy">Copy code</button>'
        +'<button type="button" data-menu="delete">Delete</button>';
      document.body.appendChild(menu);
      menu.querySelectorAll("[data-menu]").forEach(function(btn){
        btn.addEventListener("click",function(){
          const action=btn.getAttribute("data-menu");menu.remove();
          if(action==="open")openFile(id);
          else if(action==="rename"){
            const name=window.prompt("File name",f.name);if(name===null)return;
            const folder=window.prompt("Folder (blank for root)",f.folder);if(folder===null)return;
            state.files=renameFile(state.files,id,name,folder);save();showFiles(id,query);
          }
          else if(action==="duplicate"){
            state.files=duplicateFile(state.files,id);save();
            showFiles(state.files[state.files.length-1].id,query);
          }
          else if(action==="download")downloadBlob(new Blob([f.content],{type:"text/plain;charset=utf-8"}),f.name);
          else if(action==="copy")copyText(f.content,msg);
          else if(action==="delete"){
            if(!window.confirm("Delete "+f.name+"? This cannot be undone."))return;
            state.files=deleteFile(state.files,id);
            openTabs=openTabs.filter(function(v){return v!==id;});
            if(activeFileId===id)activeFileId=openTabs[openTabs.length-1]||null;
            save();showFiles(activeFileId,query);
          }
        });
      });
      setTimeout(function(){
        document.addEventListener("click",function closeMenu(){menu.remove();document.removeEventListener("click",closeMenu);});
      },0);
    }
    if(quickOpen){
      const input=document.getElementById("quick-open-input");
      if(input){input.focus();
        input.addEventListener("input",function(){
          const q=input.value.toLowerCase();
          app.querySelectorAll("[data-quick-file]").forEach(function(b){
            b.style.display=b.textContent.toLowerCase().indexOf(q)>=0?"":"none";
          });
        });
        input.addEventListener("keydown",function(e){
          if(e.key==="Enter"){
            const first=Array.prototype.find.call(app.querySelectorAll("[data-quick-file]"),function(b){return b.style.display!=="none";});
            if(first)openFile(first.getAttribute("data-quick-file"));
          }
        });
      }
      document.getElementById("quick-close").addEventListener("click",function(){quickOpen=false;showFiles(activeFileId,query);});
      app.querySelectorAll("[data-quick-file]").forEach(function(b){
        b.addEventListener("click",function(){openFile(b.getAttribute("data-quick-file"));});
      });
    }
    if(selected){
      const ta=document.getElementById("file-editor");
      ta.value=selected.content;wireTab(ta);
      const fileMsg=document.getElementById("file-msg");
      const highlight=document.getElementById("vs-highlight");
      const gutterEl=document.getElementById("vs-gutter");
      function syncEditor(){
        highlight.innerHTML=highlightCode(ta.value);
        highlight.scrollTop=ta.scrollTop;highlight.scrollLeft=ta.scrollLeft;
        const lines=ta.value.split("\n").length;
        gutterEl.textContent=Array.from({length:lines},function(_,i){return i+1;}).join("\n");
        gutterEl.scrollTop=ta.scrollTop;
        document.getElementById("vs-lines").textContent=lines+" lines";
      }
      ta.addEventListener("scroll",syncEditor);
      ta.addEventListener("input",function(){
        dirtyFiles[selected.id]=true;
        document.getElementById("vs-saved").textContent="Unsaved changes";
        syncEditor();
      });
      function persist(){
        state.files=state.files.map(function(f){
          return f.id===selected.id?Object.assign({},f,{content:ta.value,updated:Date.now()}):f;
        });
        delete dirtyFiles[selected.id];
        save();
        document.getElementById("vs-saved").textContent="Saved";
      }
      document.getElementById("file-save").addEventListener("click",function(){persist();fileMsg.textContent="Saved "+selected.name+".";showFiles(selected.id,query);});
      document.getElementById("file-publish").addEventListener("click",function(){
        persist();
        openPublish({title:selected.name.replace(/\.[a-z0-9]+$/i,"").replace(/[-_]+/g," "),description:"",type:document.getElementById("file-run-track").value,code:ta.value});
      });
      document.getElementById("file-run").addEventListener("click",function(){
        persist();
        const track=document.getElementById("file-run-track").value;
        document.getElementById("file-preview").innerHTML=previewHtml(track);
        wireTouch();
        runCode(track,ta.value,getEls());
      });
      document.onkeydown=function(e){
        if(!document.getElementById("file-editor"))return;
        if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="s"){
          e.preventDefault();persist();fileMsg.textContent="Saved "+selected.name+".";showFiles(selected.id,query);
        }
        if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="p"){
          e.preventDefault();quickOpen=true;showFiles(activeFileId,query);
        }
        if(e.key==="Escape"&&quickOpen){quickOpen=false;showFiles(activeFileId,query);}
      };
      syncEditor();
    }
  }

