"use strict";
/* Coding Platform app/state.js - classic script, shared scope, load order matters (see public/index.html) */
  const app=(typeof document!=="undefined"&&document.getElementById)?document.getElementById("app"):null;
  let state={xp:0,glitchXp:0,world:1,world2Seen:false,worldsSeen:[1],worldsSeen:[1],worldsSeen:[1],worldsSeen:[1],worldsSeen:[1],goal:null,skippedLessons:{},done:{},code:{},quiz:{},help:{},playground:{},files:null,projectsLocal:[],projectOwners:{},likedProjects:{},reportedProjects:{},reportedProfiles:{},authorName:"",avatar:"",avatarUpdatedAt:0,friendsLocal:[],collabsLocal:[],codeRequestsLocal:[],eventBonus:{}};
  try{const saved=JSON.parse(localStorage.getItem("codingPlatformV1")||"null");if(saved&&typeof saved==="object")state=Object.assign(state,saved);}catch(e){}
  if(state.world2Seen&&(!Array.isArray(state.worldsSeen)||state.worldsSeen.indexOf(2)<0))state.worldsSeen=[1,2];
  function save(){try{localStorage.setItem("codingPlatformV1",JSON.stringify(state));}catch(e){} if(typeof queueCloudSync==="function")queueCloudSync();}
  function esc(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
  function copyText(text,msgEl){
    function done(){if(msgEl)msgEl.textContent="Copied.";}
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(text).then(done,function(){if(msgEl)msgEl.textContent="Copy failed - select the text manually.";});
    else if(msgEl)msgEl.textContent="Select the text and copy manually.";
  }
  function ensureFiles(){
    if(!Array.isArray(state.files)){
      state.files=[
        makeFile("welcome.txt","","Welcome to your Files!\nCreate, upload, edit, download and export your code files here.\nThey save only in this browser."),
        makeFile("my-3d-game.js","games",PLAYGROUND_STARTERS["3d"]),
        makeFile("my-page.html","web",PLAYGROUND_STARTERS.web)
      ];
      save();
    }
    return state.files;
  }
  function saveCodeToFiles(name,code,msgEl){
    ensureFiles();
    const file=makeFile(name,"",code);
    state.files=addFile(state.files,file);save();
    const saved=state.files[state.files.length-1];
    if(msgEl)msgEl.textContent="Saved to Files as "+saved.name+". Open the Files tab to edit or download it.";
    return saved;
  }

