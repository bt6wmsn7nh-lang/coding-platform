"use strict";
const TERMS_VERSION="2026-12-28";
const FIREBASE_API_KEY="AIzaSyDW9ldFmSiKIUZBcLt_BX79cXw9KwrkpgM";
const AUTH_BASE="https://identitytoolkit.googleapis.com/v1/accounts:";
const DISPOSABLE_EMAIL_DOMAINS=["mailinator.com","guerrillamail.com","guerrillamail.net","tempmail.com","temp-mail.org","10minutemail.com","yopmail.com","throwaway.email","fakeinbox.com","sharklasers.com","getnada.com","disposablemail.com","maildrop.cc","trashmail.com","mintemail.com","mytemp.email","example.com","example.org","example.net","test.com","fake.com","invalid.com","localhost"];
function validateEmail(email){
  const e=String(email||"").trim().toLowerCase();
  if(!e)return {ok:false,error:"Email is required.",clean:e};
  if(e.length>254||!/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/.test(e))
    return {ok:false,error:"Enter a real email address, like you@gmail.com.",clean:e};
  const domain=e.split("@")[1], tld=domain.split(".").pop();
  if(DISPOSABLE_EMAIL_DOMAINS.indexOf(domain)>=0||["test","example","invalid","local","localhost","fake"].indexOf(tld)>=0)
    return {ok:false,error:"That looks like a fake or disposable email. Use a real email you can open - we send a verification link to it.",clean:e};
  if(tld.length<2)return {ok:false,error:"Enter a real email address, like you@gmail.com.",clean:e};
  return {ok:true,error:"",clean:e};
}
function isDisposableEmail(email){return !validateEmail(email).ok;}
const PROFILE_COLORS=["#38bdf8","#34d399","#facc15","#f472b6","#a78bfa","#fb923c","#22d3ee","#f87171"];
function avatarColor(username){
  const u=String(username||"coder");let h=0;
  for(let i=0;i<u.length;i++)h=(h*31+u.charCodeAt(i))>>>0;
  return PROFILE_COLORS[h%PROFILE_COLORS.length];
}
function validateBio(bio){
  const b=String(bio||"").trim();
  if(b.length>200)return {ok:false,error:"Bio must be 200 characters or less.",clean:b.slice(0,200)};
  const m=moderateText(b,"bio");
  if(!m.ok)return {ok:false,error:m.message,clean:b};
  return {ok:true,error:"",clean:b};
}
const AVATAR_MAX_CHARS=60000;
const AVATAR_SIZE=256;
function validateAvatarDataUrl(v){
  if(!v)return {ok:true,clean:""};
  const s=String(v);
  if(s.length>AVATAR_MAX_CHARS)return {ok:false,error:"Profile picture is too big after shrinking - try a simpler picture.",clean:""};
  if(!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s))
    return {ok:false,error:"Profile picture must be a JPG, PNG or WebP image.",clean:""};
  return {ok:true,error:"",clean:s};
}
function avatarCropRect(width,height,size){
  const w=Math.max(1,Number(width)||1),h=Math.max(1,Number(height)||1);
  const side=Math.min(w,h),out=size||AVATAR_SIZE;
  return {sx:Math.round((w-side)/2),sy:Math.round((h-side)/2),side:side,out:out};
}
function profileBadges(p){
  p=p||{};const out=[];
  if(p.emailVerified)out.push("Verified email");
  if((p.lessonsDone||0)>=1)out.push("First lesson");
  if((p.lessonsDone||0)>=50)out.push("50 lessons");
  if((p.lessonsDone||0)>=200)out.push("200 lessons");
  if((p.lessonsDone||0)>=400)out.push("All 400 lessons");
  if(levelForXp(p.xp||0)>=10)out.push("Level 10+");
  if(levelForXp(p.xp||0)>=50)out.push("Level 50+");
  if(levelForXp(p.xp||0)>=100)out.push("Level 100");
  if((p.projectsCount||0)>=1)out.push("Project host");
  if((p.projectsCount||0)>=5)out.push("5 projects hosted");
  return out;
}
function encodeCodingProfile(p){
  function s(v){return {stringValue:String(v==null?"":v)};}
  return {fields:{username:s(p.username),uid:s(p.uid),bio:s(p.bio),
    color:s(PROFILE_COLORS.indexOf(p.color)>=0?p.color:avatarColor(p.username)),
    avatar:s(validateAvatarDataUrl(p.avatar).clean),
    avatarUpdatedAt:{integerValue:String(p.avatarUpdatedAt||0)},
    xp:{integerValue:String(p.xp||0)},lessonsDone:{integerValue:String(p.lessonsDone||0)},
    projectsCount:{integerValue:String(p.projectsCount||0)},
    emailVerified:{booleanValue:p.emailVerified===true},banned:{booleanValue:p.banned===true},
    joinedAt:{integerValue:String(p.joinedAt||0)},updatedAt:{integerValue:String(p.updatedAt||0)}}};
}
function decodeCodingProfile(doc){
  if(!doc||!doc.fields)return null;
  const f=doc.fields;
  function s(k){return f[k]&&f[k].stringValue!=null?f[k].stringValue:"";}
  function n(k){return f[k]?Number(f[k].integerValue||f[k].doubleValue||0):0;}
  return {username:s("username"),uid:s("uid"),bio:s("bio"),color:s("color")||avatarColor(s("username")),
    avatar:validateAvatarDataUrl(s("avatar")).clean,avatarUpdatedAt:n("avatarUpdatedAt"),
    xp:n("xp"),lessonsDone:n("lessonsDone"),projectsCount:n("projectsCount"),
    emailVerified:!!(f.emailVerified&&f.emailVerified.booleanValue),
    banned:!!(f.banned&&f.banned.booleanValue),
    joinedAt:n("joinedAt"),updatedAt:n("updatedAt")};
}
/* ---- v2.13.0 account recovery: private name + birthday ---- */
function validateFullName(name){
  const n=String(name||"").trim().replace(/\s+/g," ");
  if(n.length<2||n.length>80)return {ok:false,error:"Enter your full name (private, only used for account recovery).",clean:n};
  if(!/^[\p{L}][\p{L} .'-]*$/u.test(n))return {ok:false,error:"Full name can only use letters, spaces, - and '.",clean:n};
  return {ok:true,error:"",clean:n};
}
function validateBirthday(birthday,nowMs){
  const b=String(birthday||"").trim();
  const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(b);
  if(!m)return {ok:false,error:"Enter your birthday (private, only used for account recovery).",clean:b};
  const y=+m[1],mo=+m[2],d=+m[3];
  const dt=new Date(Date.UTC(y,mo-1,d));
  if(dt.getUTCFullYear()!==y||dt.getUTCMonth()!==mo-1||dt.getUTCDate()!==d)
    return {ok:false,error:"That birthday is not a real date.",clean:b};
  const now=typeof nowMs==="number"?nowMs:Date.now();
  if(y<1900||dt.getTime()>now)return {ok:false,error:"Enter your real birthday (not in the future).",clean:b};
  return {ok:true,error:"",clean:b};
}
function formatAccountDate(ts){
  const n=Number(ts||0);if(!n)return "";
  const d=new Date(n);if(isNaN(d.getTime()))return "";
  const pad=function(x){return String(x).padStart(2,"0");};
  return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
}
function validateRecovery(input,nowMs){
  input=input||{};const errors=[];
  const ev=validateEmail(input.email);
  if(!ev.ok)errors.push(ev.error);
  const created=String(input.createdDate||"").trim();
  if(!/^\d{4}-\d{2}-\d{2}$/.test(created))errors.push("Enter the date you set up the account (shown in Account when you are logged in).");
  else{
    const c=validateBirthday(created,nowMs);
    if(!c.ok)errors.push("Account creation date is not a real past date.");
  }
  const nv=validateFullName(input.fullName);if(!nv.ok)errors.push(nv.error);
  const bv=validateBirthday(input.birthday,nowMs);if(!bv.ok)errors.push(bv.error);
  return {ok:errors.length===0,errors:errors,
    clean:{email:ev.clean,createdDate:created,fullName:nv.clean,birthday:bv.clean}};
}
function normalizeRecoveryName(name){
  return String(name||"").trim().replace(/\s+/g," ").toLowerCase();
}
/* Only usable where the private doc is legitimately readable: your own
   logged-in account, or support/admin checking in the console. */
function matchRecoveryDetails(stored,entered){
  if(!stored||!entered)return false;
  return normalizeRecoveryName(stored.fullName)===normalizeRecoveryName(entered.fullName)
    && String(stored.birthday||"")===String(entered.birthday||"")
    && formatAccountDate(stored.createdAt)===String(entered.createdDate||"")
    && String(stored.email||"").trim().toLowerCase()===String(entered.email||"").trim().toLowerCase();
}
const RECOVERY_COOLDOWN_MS=60000;
function recoveryRateLimit(lastAt,nowMs){
  const last=Number(lastAt||0),now=typeof nowMs==="number"?nowMs:Date.now();
  const wait=last+RECOVERY_COOLDOWN_MS-now;
  return wait>0?{ok:false,waitSeconds:Math.ceil(wait/1000)}:{ok:true,waitSeconds:0};
}
function recoveryGenericMessage(){
  return "If an account matches that email, a password reset email is on its way - check your inbox and spam. For your safety we never say whether an account exists. The name, birthday and creation date you entered are private and can be used by support to verify you if the email does not arrive - ask in the CodeQuest Discord support channel (never share your password).";
}
function validateSignup(username,email,password,agreed,fullName,birthday){
  const errors=[];
  const u=String(username||"").trim();
  const ev=validateEmail(email);
  if(u.length<2||u.length>30)errors.push("Username must be 2-30 characters.");
  if(!/^[A-Za-z0-9_-]+$/.test(u))errors.push("Username can only use letters, numbers, - and _ (it is your profile link).");
  const um=moderateText(u,"username");if(!um.ok)errors.push(um.message);
  if(!ev.ok)errors.push(ev.error);
  if(String(password||"").length<6)errors.push("Password must be at least 6 characters.");
  const nv=validateFullName(fullName);if(!nv.ok)errors.push(nv.error);
  const bv=validateBirthday(birthday);if(!bv.ok)errors.push(bv.error);
  if(!agreed)errors.push("You must agree to the Privacy Policy and Terms to sign up.");
  return {ok:errors.length===0,errors:errors,clean:{username:u,email:ev.clean,fullName:nv.clean,birthday:bv.clean}};
}
function mergeProgress(local,cloud){
  local=local||{};cloud=cloud||{};
  function union(a,b){const o=Object.assign({},a||{});Object.keys(b||{}).forEach(function(k){if(b[k])o[k]=b[k];});return o;}
  function mergeObj(a,b){return Object.assign({},a||{},b||{});}
  const filesById={};
  (cloud.files||[]).concat(local.files||[]).forEach(function(f){
    if(!f||!f.id)return;
    if(!filesById[f.id]||(f.updated||0)>=(filesById[f.id].updated||0))filesById[f.id]=f;
  });
  return {
    xp:Math.max(local.xp||0,cloud.xp||0),
    done:union(cloud.done,local.done),
    code:mergeObj(cloud.code,local.code),
    quiz:mergeObj(cloud.quiz,local.quiz),
    help:mergeHelp(cloud.help,local.help),
    playground:mergeObj(cloud.playground,local.playground),
    files:Object.keys(filesById).map(function(k){return filesById[k];}),
    authorName:local.authorName||cloud.authorName||"",
    avatar:(local.avatarUpdatedAt||0)>=(cloud.avatarUpdatedAt||0)?(local.avatar||""):(cloud.avatar||""),
    avatarUpdatedAt:Math.max(local.avatarUpdatedAt||0,cloud.avatarUpdatedAt||0)
  };
}
function encodeCodingUser(u){
  function s(v){return {stringValue:String(v==null?"":v)};}
  function j(v){return {stringValue:JSON.stringify(v||{})};}
  return {fields:{
    username:s(u.username),email:s(u.email),fullName:s(u.fullName),birthday:s(u.birthday),
    xp:{integerValue:String(u.xp||0)},
    doneJson:j(u.done),codeJson:j(u.code),quizJson:j(u.quiz),helpJson:j(u.help),playgroundJson:j(u.playground),
    filesJson:{stringValue:JSON.stringify(u.files||[])},
    projectsCount:{integerValue:String(u.projectsCount||0)},
    bio:s(u.bio),color:s(u.color||avatarColor(u.username)),
    avatar:s(validateAvatarDataUrl(u.avatar).clean),
    avatarUpdatedAt:{integerValue:String(u.avatarUpdatedAt||0)},
    emailVerified:{booleanValue:u.emailVerified===true},
    strikes:{integerValue:String(u.strikes||0)},banned:{booleanValue:u.banned===true},
    banReason:s(u.banReason),bannedAt:{integerValue:String(u.bannedAt||0)},
    agreedAt:{integerValue:String(u.agreedAt||0)},termsVersion:s(u.termsVersion||TERMS_VERSION),
    createdAt:{integerValue:String(u.createdAt||0)},updatedAt:{integerValue:String(u.updatedAt||0)}
  }};
}
function decodeCodingUser(doc){
  if(!doc||!doc.fields)return null;
  const f=doc.fields;
  function s(k){return f[k]&&f[k].stringValue!=null?f[k].stringValue:"";}
  function n(k){return f[k]?Number(f[k].integerValue||f[k].doubleValue||0):0;}
  function j(k,d){try{return JSON.parse(s(k)||"");}catch(e){return d;}}
  const id=String(doc.name||"").split("/").pop();
  return {uid:id,username:s("username"),email:s("email"),fullName:s("fullName"),birthday:s("birthday"),xp:n("xp"),
    done:j("doneJson",{}),code:j("codeJson",{}),quiz:j("quizJson",{}),help:j("helpJson",{}),playground:j("playgroundJson",{}),
    files:j("filesJson",[]),projectsCount:n("projectsCount"),bio:s("bio"),color:s("color"),
    avatar:validateAvatarDataUrl(s("avatar")).clean,avatarUpdatedAt:n("avatarUpdatedAt"),
    emailVerified:!!(f.emailVerified&&f.emailVerified.booleanValue),
    strikes:n("strikes"),banned:!!(f.banned&&f.banned.booleanValue),banReason:s("banReason"),bannedAt:n("bannedAt"),
    agreedAt:n("agreedAt"),termsVersion:s("termsVersion"),createdAt:n("createdAt"),updatedAt:n("updatedAt")};
}
function statusSummary(agg,projectCount,lessonCount){
  agg=agg||null;
  return {
    registeredUsers:agg&&typeof agg.registeredUsers==="number"?agg.registeredUsers:null,
    projectsHosted:typeof projectCount==="number"?projectCount:null,
    lessons:lessonCount||0,
    server:agg?"online":"not available yet"
  };
}


/* ================= AI support helper (built-in, honest) ================= */
/* Paste the CodeQuest Discord invite here when it exists, e.g. "https://discord.gg/xxxx".
   Empty = the helper honestly says the invite is coming soon. Never fake a link. */
