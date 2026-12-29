"use strict";
const BAN_STRIKE_LIMIT=3;
const MOD_STRONG=["fuck","shit","bitch","bastard","cunt","whore","slut","pussy","asshole","motherfucker","bullshit","wanker","twat","dickhead","nigger","nigga","faggot","tranny","kike","wetback","retard","pedophile","molester","pornhub","onlyfans","porn","fack","fuk","fck","sexbot","sexy"];
const MOD_WORDS=["dick","cock","ass","sex","porn","nude","naked","rape","pedo","spic","chink","nazi","hitler","kys","whore","slut"];
const MOD_PHRASES=["killyourself","killurself","hangyourself","sendnudes","freerobux","freecoins","passwordstealer"];
const MOD_SAFE=["class","classic","assassin","hello","shell","password","bass","grass","pass","scunthorpe","analysis","therapist","grape","shiitake","sextant","essex","sussex","cocktail","peacock","dickens","hancock"];
const MOD_RESERVED=["admin","administrator","owner","moderator","mod","staff","official","support","system","codingplatform","codequest","jeffery","lucy"];
/* ---- v2.14.0: no staff/owner impersonation; exact Codequest = owner ---- */
const OWNER_USERNAME="codequest";
const OWNER_DISPLAY_USERNAME="Codequest";
const MOD_IMPERSONATION=["administrator","moderator","codingplatform","codequest","official","support","system","admin","owner","staff","jeffery","lucy"];
function isOwnerUsername(username){
  const list=Array.isArray(username)?username:[username];
  return list.some(function(u){return String(u||"").trim().toLowerCase()===OWNER_USERNAME;});
}
/* v2.41.0: stale cloud/cache must not hide the owner. If any known
   source (cloud profile, auth, displayName, cached authorName) is
   exact Codequest in any case, that is the name; else first real name. */
function canonicalUsername(candidates){
  const list=(Array.isArray(candidates)?candidates:[candidates])
    .map(function(u){return String(u||"").trim();}).filter(Boolean);
  if(isOwnerUsername(list))return OWNER_DISPLAY_USERNAME;
  return list[0]||"";
}
function ownerBadgeHtml(username){
  if(!isOwnerUsername(username))return "";
  return '<span class="owner-shield" title="Codequest - Coding Platform owner" aria-label="owner shield">'
    +'<svg viewBox="0 0 24 24" role="img" aria-hidden="true">'
    +'<path d="M12 2l8 3v6c0 5-3.4 9.4-8 11-4.6-1.6-8-6-8-11V5z" fill="#facc15" stroke="#0b1220" stroke-width="1.6"/>'
    +'<text x="12" y="15.5" text-anchor="middle" font-size="8.5" font-weight="900" fill="#0b1220" font-family="monospace">&lt;/&gt;</text>'
    +'</svg></span>';
}
function usernameHtml(username){
  const name=String(username||"Coder");
  const safe=name.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
  return safe+ownerBadgeHtml(name);
}
function hamburgerMenuItems(loggedIn,username){
  const items=["profile","members","settings","status","terms","privacy","discord","support"];
  items.push(loggedIn?"logout":"login");
  return {items:items,username:loggedIn?String(username||"Account"):"Guest",
    ownerShield:!!(loggedIn&&isOwnerUsername(username))};
}
/* ---- v2.18.0 hidden admin panel (unlinked route, owner/admin + PIN) ---- */
