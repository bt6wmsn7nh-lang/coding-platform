"use strict";
/* ---- v2.27.0 private project code ----
   Code is private by default: only the creator, co-collaborator,
   examples, your own device projects, and people the creator approved
   (codingCodeRequests) see code / Copy / Remix in the site.
   Honest limit: hosted projects still run in the browser, so this is
   a site-level lock, not encryption. */
function codeRequestId(projectId,requesterUid){
  return String(projectId||"")+"__"+String(requesterUid||"");
}
function codeRequestStatusFor(requests,projectId,requesterUid){
  const r=(requests||[]).find(function(x){
    return x&&x.projectId===projectId&&x.requesterUid===requesterUid;});
  return r?r.status:"none";
}
function canSeeProjectCode(project,authLike,requests,localOwnerIds){
  if(!project)return false;
  if(project.example)return true;
  if(!project.hosted)return true; /* your own device-only project */
  const uid=authLike&&authLike.uid;
  if(uid&&(project.authorUid===uid||project.coAuthorUid===uid))return true;
  if(localOwnerIds&&localOwnerIds[project.id])return true;
  if(uid&&codeRequestStatusFor(requests,project.id,uid)==="approved")return true;
  return false;
}
function encodeCodingCodeRequest(r){
  function s(v){return {stringValue:String(v==null?"":v)};}
  return {fields:{projectId:s(r.projectId),projectTitle:s(r.projectTitle),
    ownerUid:s(r.ownerUid),ownerUsername:s(r.ownerUsername),
    requesterUid:s(r.requesterUid),requesterUsername:s(r.requesterUsername),
    status:s(r.status||"pending"),
    createdAt:{integerValue:String(r.createdAt||Date.now())},
    updatedAt:{integerValue:String(r.updatedAt||Date.now())}}};
}
function decodeCodingCodeRequest(doc){
  if(!doc||!doc.fields)return null;
  const f=doc.fields;
  function s(k){return f[k]&&f[k].stringValue!=null?f[k].stringValue:"";}
  function n(k){return f[k]?Number(f[k].integerValue||f[k].doubleValue||0):0;}
  const out={id:String(doc.name||"").split("/").pop(),
    projectId:s("projectId"),projectTitle:s("projectTitle"),
    ownerUid:s("ownerUid"),ownerUsername:s("ownerUsername"),
    requesterUid:s("requesterUid"),requesterUsername:s("requesterUsername"),
    status:["pending","approved","denied"].indexOf(s("status"))>=0?s("status"):"pending",
    createdAt:n("createdAt"),updatedAt:n("updatedAt")};
  return out.projectId&&out.requesterUid?out:null;
}
