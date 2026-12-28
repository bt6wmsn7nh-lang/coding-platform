"use strict";
/* Coding Platform support/engine.js - built-in helper matching engine.
   Honest scope: answers only from the built-in Code Dictionary (428 entries),
   curated site/coding/debug topics and the 400 lessons. No network, no key.
   Optional bring-your-own AI key is handled in app/support-menu.js. */
var SUPPORT_DICTIONARY=(typeof SUPPORT_DICTIONARY!=="undefined"&&Array.isArray(SUPPORT_DICTIONARY))?SUPPORT_DICTIONARY:[];
var SUPPORT_EXTRA_KB=(typeof SUPPORT_EXTRA_KB!=="undefined"&&Array.isArray(SUPPORT_EXTRA_KB))?SUPPORT_EXTRA_KB:[];
const SUPPORT_STOP={the:1,and:1,you:1,can:1,for:1,are:1,all:1,any:1,its:1,was:1,has:1,had:1,not:1,but:1,what:1,how:1,why:1,when:1,where:1,which:1,does:1,do:1,did:1,with:1,this:1,that:1,have:1,from:1,your:1,about:1,there:1,their:1,into:1,explain:1,mean:1,means:1,meaning:1,define:1,definition:1,tell:1,show:1,give:1,please:1,help:1,make:1,making:1,use:1,using:1,used:1,get:1,gets:1,work:1,works:1,working:1};
const SUPPORT_SYNONYMS={
  js:"javascript",javascript:"javascript",py:"python",python:"python",
  pic:"image",picture:"image",photo:"image",img:"image",
  centre:"center",center:"center",colour:"color",color:"color",
  round:"curve",rounded:"curve",curved:"curve",
  signup:"account",register:"account",login:"account",
  pfp:"profile picture",avatar:"profile picture",
  laggy:"slow",lag:"slow",frozen:"freeze",froze:"freeze",
  wont:"not",cant:"cannot",doesnt:"not",isnt:"not",didnt:"not",
  kid:"children",kids:"children",child:"children",
  buy:"cost",price:"cost",pay:"cost",paid:"cost",
  share:"publish",upload:"publish",host:"publish",hosting:"publish",
  save:"progress",saving:"progress",saved:"progress",
  error:"bug",errors:"bug",broken:"bug",broke:"bug",
  repeat:"loop",repeating:"loop",loops:"loop",
  fn:"function",func:"function",functions:"function",
  var:"variable",vars:"variable",variables:"variable",
  arr:"array",arrays:"array",lists:"list",
  dict:"dictionary",dictionaries:"dictionary",
  btn:"button",buttons:"button",
  lvl:"level",levels:"level",
  xp:"xp",points:"xp",
  fullscreen:"fullscreen","full-screen":"fullscreen"
};
function supportNormalizeText(text){
  return String(text||"").toLowerCase()
    .replace(/[’‘]/g,"'").replace(/[“”]/g,'"')
    .replace(/full[-\s]screen/g,"fullscreen")
    .replace(/sign[-\s]?up/g,"signup").replace(/log[-\s]?in/g,"login")
    .replace(/[^a-z0-9+#./<>=\-!%* ]+/g," ")
    .replace(/\s+/g," ").trim();
}
function supportStem(word){
  let w=String(word||"");
  if(w.length>5&&w.endsWith("ies"))w=w.slice(0,-3)+"y";
  else if(w.length>5&&w.endsWith("ing"))w=w.slice(0,-3);
  else if(w.length>4&&w.endsWith("ed"))w=w.slice(0,-2);
  else if(w.length>3&&w.endsWith("es"))w=w.slice(0,-2);
  else if(w.length>3&&w.endsWith("s")&&!w.endsWith("ss"))w=w.slice(0,-1);
  return w;
}
function supportTokens(text){
  const raw=supportNormalizeText(text).split(" ");
  const out=[];
  raw.forEach(function(t){
    t=t.replace(/^[.\-/]+|[.\-/]+$/g,"");
    if(!t)return;
    out.push(t);
    t.split(/[-.]/).forEach(function(part){if(part&&out.indexOf(part)<0)out.push(part);});
    if(SUPPORT_SYNONYMS[t])String(SUPPORT_SYNONYMS[t]).split(" ").forEach(function(x){
      if(out.indexOf(x)<0)out.push(x);});
  });
  return out;
}
function supportContentTokens(text,expandSynonyms){
  let tokens;
  if(expandSynonyms===false){
    tokens=supportNormalizeText(text).split(" ").map(function(t){
      return t.replace(/^[.\-/]+|[.\-/]+$/g,"");}).filter(Boolean);
  }else tokens=supportTokens(text);
  return tokens.filter(function(t){return t.length>2&&!SUPPORT_STOP[t];});
}
function supportEditDistance(a,b){
  a=String(a);b=String(b);
  if(Math.abs(a.length-b.length)>2)return 99;
  let prev=[];for(let j=0;j<=b.length;j++)prev[j]=j;
  for(let i=1;i<=a.length;i++){
    let cur=[i];
    for(let j=1;j<=b.length;j++){
      cur[j]=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));
    }
    prev=cur;
  }
  return prev[b.length];
}
function supportTokenMatch(a,b){
  if(!a||!b)return 0;
  if(a===b)return 3;
  if(supportStem(a)===supportStem(b))return 2.5;
  if(Math.min(a.length,b.length)>=5&&Math.abs(a.length-b.length)<=3&&(a.indexOf(b)===0||b.indexOf(a)===0))return 2;
  const limit=a.length>=9?2:1;
  if(a.length>=5&&supportEditDistance(a,b)<=limit)return 1.5;
  return 0;
}
function supportBestTokenScore(token,tokens){
  let best=0;
  for(let i=0;i<tokens.length;i++){
    const s=supportTokenMatch(token,tokens[i]);
    if(s>best)best=s;
    if(best===3)break;
  }
  return best;
}
function supportScoreKeywords(questionNorm,questionTokens,keywords){
  const padded=" "+questionNorm+" ";
  const perKeyword=[];
  (keywords||[]).forEach(function(keyword){
    const k=supportNormalizeText(keyword);
    if(!k)return;
    if(k.length>=2&&padded.indexOf(" "+k+" ")>=0){perKeyword.push(26+Math.min(18,k.length));return;}
    if(k.length>3&&/[^a-z0-9 ]/.test(k)&&questionNorm.indexOf(k)>=0){perKeyword.push(20+Math.min(14,k.length));return;}
    const kt=supportContentTokens(keyword,false);
    if(!kt.length)return;
    let matched=0,total=0;
    kt.forEach(function(t){const sc=supportBestTokenScore(t,questionTokens);total+=sc;if(sc>0)matched++;});
    if(matched===kt.length)perKeyword.push(10*kt.length+total*2);
    else if(matched>0&&kt.length>1)perKeyword.push(total*1.2);
  });
  if(!perKeyword.length)return 0;
  perKeyword.sort(function(a,b){return b-a;});
  let bonus=0;
  for(let i=1;i<perKeyword.length;i++)bonus+=perKeyword[i]*0.25;
  return perKeyword[0]+Math.min(20,bonus);
}
function supportCategoryLabel(category){
  return {html:"HTML",css:"CSS",javascript:"JavaScript",python:"Python",
    game:"Game Dev",chess:"Chess","3d":"3D Games"}[category]||category;
}
function supportCategoryTrack(category){
  return {html:"web",css:"web",javascript:"web",python:"python",
    game:"game",chess:"chess","3d":"3d"}[category]||null;
}
function supportTermVariants(term){
  const raw=String(term||"").toLowerCase().trim();
  const variants={};
  function add(v){v=supportNormalizeText(v);if(v)variants[v]=1;}
  add(raw);
  add(raw.replace(/[<>]/g,""));
  add(raw.replace(/\(\)$/,""));
  add(raw.replace(/^[a-z]+\./,"")); /* array.push() -> push() */
  raw.split("/").forEach(function(part){
    add(part);add(part.replace(/[<>]/g,""));add(part.replace(/\(\)$/,""));
    add(part.replace(/^[a-z]+\./,"").replace(/\(\)$/,""));
  });
  add(raw.replace(/[^a-z0-9 ]/g," "));
  return Object.keys(variants);
}
function supportDictionarySearch(question){
  const q=supportNormalizeText(question);
  const qTokens=supportContentTokens(question);
  const padded=" "+q+" ";
  const categoryHints={html:"html",css:"css",javascript:"javascript",python:"python",
    chess:"chess","3d":"3d",game:"game"};
  let hinted=null;
  supportTokens(question).forEach(function(t){if(categoryHints[t])hinted=categoryHints[t];});
  let best=null,bestScore=0;
  SUPPORT_DICTIONARY.forEach(function(entry){
    const term=entry[0],definition=entry[1],example=entry[2],category=entry[3];
    let score=0;
    const fullVariant=supportNormalizeText(term);
    const bareVariant=supportNormalizeText(String(term).replace(/[<>]/g,""));
    supportTermVariants(term).forEach(function(variant){
      const derived=(variant!==fullVariant&&variant!==bareVariant)?40:0;
      if(variant.length<3&&!/^(what|define|explain)/.test(q))return;
      if(variant.length>=2&&padded.indexOf(" "+variant+" ")>=0)
        score=Math.max(score,72+Math.min(28,variant.length*2)-derived);
      else if(variant.length>=4&&/[^a-z0-9 ]/.test(variant)&&q.indexOf(variant)>=0)
        score=Math.max(score,58+Math.min(20,variant.length)-derived);
      const vt=variant.split(/[^a-z0-9]+/).filter(function(t){return t.length>2&&!SUPPORT_STOP[t];});
      if(vt.length){
        let matched=0,total=0,exact=0;
        vt.forEach(function(t){const sc=supportBestTokenScore(t,qTokens);total+=sc;
          if(sc>0)matched++;if(sc>=2.5)exact++;});
        if(matched===vt.length&&exact===vt.length)
          score=Math.max(score,(vt.length>1?84:42)+total*4-Math.min(derived,10));
        else if(matched===vt.length)score=Math.max(score,34+total*3); /* typo-only match */
        else if(matched>0)score=Math.max(score,total*4);
      }
    });
    /* definition-word overlap helps "thing that repeats code" style asks */
    const dt=supportContentTokens(definition,false);
    let overlap=0;
    qTokens.forEach(function(t){if(supportBestTokenScore(t,dt)>=2.5)overlap++;});
    if(overlap>=3)score+=Math.min(24,overlap*6);
    if(hinted)score+=category===hinted?10:-6;
    if(score>bestScore){bestScore=score;best={term:term,definition:definition,
      example:example,category:category,score:score};}
  });
  return bestScore>=34?best:null;
}
function supportLessonSearch(question,lessons){
  const words=supportContentTokens(question);
  if(!words.length||!Array.isArray(lessons))return null;
  const trackHints={website:"web",websites:"web",html:"web",css:"web",
    javascript:"web",python:"python",game:"game",chess:"chess","3d":"3d"};
  let hinted=null;
  supportTokens(question).forEach(function(t){if(trackHints[t])hinted=trackHints[t];});
  let best=null,bestScore=0;
  lessons.forEach(function(lesson){
    const titleTokens=supportContentTokens(lesson.title||"");
    const teachTokens=supportContentTokens(lesson.teach||"");
    let score=0,titleScore=0;
    words.forEach(function(w){
      titleScore+=supportBestTokenScore(w,titleTokens)*4;
      score+=supportBestTokenScore(w,teachTokens)*1.2;
    });
    score+=titleScore;
    if(hinted&&lesson.track===hinted)score+=5;
    if((titleScore>0||score>=22)&&score>bestScore){bestScore=score;best=lesson;}
  });
  return bestScore>=11?best:null;
}
function supportKnowledgeStats(){
  const categories={};
  SUPPORT_DICTIONARY.forEach(function(e){categories[e[3]]=(categories[e[3]]||0)+1;});
  return {dictionary:SUPPORT_DICTIONARY.length,categories:categories,
    topics:SUPPORT_KB.length+SUPPORT_EXTRA_KB.length};
}
function supportDefaultFollowups(source){
  if(source==="dictionary")return ["Show me an example","Which lesson teaches this?","Explain it simpler"];
  if(source==="debug")return ["Explain syntax errors","How do I debug my code?","Ask a human in Discord"];
  if(source==="lesson")return ["How do hints work?","How much XP is a lesson?"];
  return ["What can you answer?","How do I publish a project?","My code has an error"];
}
function supportAttachLesson(out,lessons,title){
  if(title&&Array.isArray(lessons)){
    const found=lessons.filter(function(l){return l.title===title;})[0];
    if(found){out.lessonId=found.id;out.lessonTitle=found.title;}
  }
  return out;
}
function supportContextAnswer(question,lessons,context){
  if(!context||!context.topic)return null;
  const q=supportNormalizeText(question);
  const wantsExample=/^(show|give)? ?(me )?(an )?example/.test(q)||q==="example";
  const wantsSimpler=/simpler|simple|eli5|easier|explain again|what do you mean/.test(q);
  const wantsLesson=/which lesson|what lesson|where.*learn|teach/.test(q);
  if(!wantsExample&&!wantsSimpler&&!wantsLesson)return null;
  if(context.term){
    const out={topic:context.topic,source:"dictionary",term:context.term,
      category:context.category,example:context.example,
      followups:supportDefaultFollowups("dictionary")};
    if(wantsExample)out.text="Example of "+context.term+":\n`"+context.example+"`\n"+context.definition+".";
    else if(wantsSimpler)out.text="Simpler: "+context.term+" — "+String(context.definition||"").charAt(0).toLowerCase()+String(context.definition||"").slice(1)+". Example: `"+context.example+"`";
    else{
      const lesson=supportLessonSearch(context.term+" "+(context.definition||""),lessons);
      out.text=lesson?("The closest lesson is \""+lesson.title+"\" ("+lesson.xp+" XP). "+String(lesson.teach||"").slice(0,220))
        :("Search Lessons for "+context.term+" — the "+supportCategoryLabel(context.category)+" track covers it.");
      if(lesson){out.lessonId=lesson.id;out.lessonTitle=lesson.title;}else out.nav="lessons";
    }
    return out;
  }
  if(wantsLesson&&context.lessonTitle){
    return supportAttachLesson({text:"That is covered in \""+context.lessonTitle+"\".",
      topic:context.topic,source:"lesson",followups:supportDefaultFollowups("lesson")},
      lessons,context.lessonTitle);
  }
  if(wantsExample||wantsSimpler){
    return {text:"Here is the short version again:\n"+String(context.text||"").slice(0,420),
      topic:context.topic,source:context.source||"topic",
      followups:context.followups||supportDefaultFollowups(context.source)};
  }
  return null;
}
function supportAnswer(question,lessons,context){
  const raw=String(question||"").trim();
  if(raw.length<2)return {text:"Ask me about code, a lesson, an error message, your account, or publishing a project.",
    topic:"empty",followups:supportSuggestions()};
  const contextual=supportContextAnswer(raw,lessons,context);
  if(contextual)return contextual;
  const q=supportNormalizeText(raw);
  const qTokens=supportContentTokens(raw);
  const definitionIntent=/^(what|define|explain|meaning)|what (is|does|are)|mean|definition/.test(q);
  const errorIntent=/error|exception|traceback|not working|doesnt work|does nothing|broken|bug|crash|blank|frozen|freeze|froze|stuck|wont|cannot|failed|not showing|not loading/.test(q);
  const howIntent=/^(how|make|add|create|build|change|set|put|get)/.test(q);
  const siteIntent=/\b(xp|level|lesson|lessons|project|projects|publish|account|profile|settings|discord|files|goal|site|username|password|fullscreen|badge|theme)\b/.test(q);
  /* curated topics: original KB + expanded site/coding/debug knowledge */
  let bestTopic=null,bestTopicScore=0;
  SUPPORT_KB.concat(SUPPORT_EXTRA_KB).forEach(function(item){
    let score=supportScoreKeywords(q,qTokens,item.k);
    if(errorIntent&&item.k.join(" ").match(/error|broken|blank|not working|does nothing|frozen|failed|not showing/))score+=18;
    if(score>bestTopicScore){bestTopicScore=score;bestTopic=item;}
  });
  const dict=supportDictionarySearch(raw);
  const dictScore=dict?dict.score+(definitionIntent?16:0)
    -(errorIntent&&!definitionIntent?38:0)
    -(howIntent&&!definitionIntent?10:0)
    -(siteIntent&&!definitionIntent?18:0):0;
  const lesson=supportLessonSearch(raw,lessons);
  if(bestTopic&&bestTopicScore>=34&&(bestTopicScore>=dictScore-(definitionIntent?12:38)||(!definitionIntent&&bestTopicScore>=42))){
    const out={text:bestTopic.t,topic:bestTopic.k[0],nav:bestTopic.nav||null,
      discord:!!bestTopic.discord,source:errorIntent?"debug":"topic",
      followups:(bestTopic.follow&&bestTopic.follow.length)?bestTopic.follow.slice(0,3)
        :supportDefaultFollowups(errorIntent?"debug":"topic")};
    return supportAttachLesson(out,lessons,bestTopic.lesson);
  }
  if(dict&&dictScore>=46){
    const out={text:dict.term+" ("+supportCategoryLabel(dict.category)+") — "+dict.definition+".\nExample: `"+dict.example+"`",
      topic:"dictionary:"+dict.term,source:"dictionary",term:dict.term,
      definition:dict.definition,example:dict.example,category:dict.category,
      followups:supportDefaultFollowups("dictionary")};
    const related=supportLessonSearch(dict.term+" "+dict.definition,lessons);
    if(related&&(!supportCategoryTrack(dict.category)||related.track===supportCategoryTrack(dict.category))){
      out.lessonId=related.id;out.lessonTitle=related.title;
    }
    return out;
  }
  if(bestTopic&&bestTopicScore>=24){
    const out={text:bestTopic.t,topic:bestTopic.k[0],nav:bestTopic.nav||null,
      discord:!!bestTopic.discord,source:"topic",
      followups:(bestTopic.follow&&bestTopic.follow.length)?bestTopic.follow.slice(0,3)
        :supportDefaultFollowups("topic")};
    return supportAttachLesson(out,lessons,bestTopic.lesson);
  }
  if(lesson){
    return {text:"That sounds like the lesson \""+lesson.title+"\" ("+lesson.xp+" XP). "+String(lesson.teach||"").slice(0,300),
      topic:"lesson-search",source:"lesson",lessonId:lesson.id,lessonTitle:lesson.title,
      followups:supportDefaultFollowups("lesson")};
  }
  const stats=supportKnowledgeStats();
  const didYouMean=[];
  if(dict)didYouMean.push("What does "+dict.term+" do?");
  if(bestTopic)didYouMean.push("Explain "+bestTopic.k[0]);
  return {text:"I am the built-in helper, so I answer from what is built into this page: the "+stats.dictionary+"-entry Code Dictionary, "+stats.topics+" help topics and all 400 lessons — I do not know that one yet. Try naming a code word (like flexbox or print()), pasting an error message, or asking about XP, accounts or publishing. A human in the CodeQuest Discord can help too, or add your own free AI key in the gear settings for smarter answers.",
    topic:"fallback",source:"fallback",discord:true,
    followups:didYouMean.concat(["What can you answer?"]).slice(0,3)};
}
