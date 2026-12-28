"use strict";
function pyTruthy(v){ if(v===false||v===null||v===undefined||v===0||v==="")return false; if(Array.isArray(v))return v.length>0; if(typeof v==="object")return Object.keys(v).length>0; return true; }
function pyStr(v){
  if(v===true)return "True"; if(v===false)return "False"; if(v===null||v===undefined)return "None";
  if(Array.isArray(v))return "["+v.map(function(x){return typeof x==="string"?"'"+x+"'":pyStr(x);}).join(", ")+"]";
  if(typeof v==="object"){ if(v.__fn)return "<function "+v.name+">"; return "{"+Object.keys(v).map(function(k){return "'"+k+"': "+(typeof v[k]==="string"?"'"+v[k]+"'":pyStr(v[k]));}).join(", ")+"}"; }
  return String(v);
}
function pyTokenize(s){
  var toks=[],i=0;
  while(i<s.length){
    var ch=s[i];
    if(ch===" "||ch==="\t"){i++;continue;}
    if((ch==="f"||ch==="F")&&(s[i+1]==='"'||s[i+1]==="'")){
      var q=s[i+1],j=i+2,buf="";
      while(j<s.length&&s[j]!==q){ if(s[j]==="\\"){buf+=s[j]+s[j+1];j+=2;} else {buf+=s[j];j++;} }
      if(j>=s.length)throw new Error("Unterminated f-string");
      toks.push({t:"fstr",v:buf}); i=j+1; continue;
    }
    if(ch==='"'||ch==="'"){
      var q2=ch,j2=i+1,buf2="";
      while(j2<s.length&&s[j2]!==q2){
        if(s[j2]==="\\"){ var n=s[j2+1]; buf2+= n==="n"?"\n":n==="t"?"\t":n; j2+=2; }
        else {buf2+=s[j2];j2++;}
      }
      if(j2>=s.length)throw new Error("Unterminated string - check your quotes");
      toks.push({t:"str",v:buf2}); i=j2+1; continue;
    }
    if(/[0-9]/.test(ch)||(ch==="."&&/[0-9]/.test(s[i+1]||""))){
      var m=s.slice(i).match(/^\d*\.?\d+/); toks.push({t:"num",v:parseFloat(m[0])}); i+=m[0].length; continue;
    }
    if(/[A-Za-z_]/.test(ch)){
      var m2=s.slice(i).match(/^[A-Za-z_][A-Za-z0-9_]*/); toks.push({t:"name",v:m2[0]}); i+=m2[0].length; continue;
    }
    var two=s.slice(i,i+2);
    if(["**","//","==","!=" ,">=","<=","+=","-=","*=","/="].indexOf(two)>=0){toks.push({t:"op",v:two});i+=2;continue;}
    if("+-*/%<>=()[],:{}.".indexOf(ch)>=0){toks.push({t:"op",v:ch});i++;continue;}
    throw new Error("Unexpected character: "+ch);
  }
  toks.push({t:"eof",v:""});
  return toks;
}
function PyParser(toks){this.toks=toks;this.pos=0;}
PyParser.prototype.peek=function(){return this.toks[this.pos];};
PyParser.prototype.next=function(){return this.toks[this.pos++];};
PyParser.prototype.expect=function(v){var t=this.next();if(t.v!==v)throw new Error("Expected '"+v+"' but got '"+t.v+"'");};
PyParser.prototype.matchOp=function(v){if(this.peek().v===v){this.pos++;return true;}return false;};
PyParser.prototype.parseExpr=function(){return this.parseOr();};
PyParser.prototype.parseOr=function(){var l=this.parseAnd();while(this.peek().t==="name"&&this.peek().v==="or"){this.next();l={k:"or",l:l,r:this.parseAnd()};}return l;};
PyParser.prototype.parseAnd=function(){var l=this.parseNot();while(this.peek().t==="name"&&this.peek().v==="and"){this.next();l={k:"and",l:l,r:this.parseNot()};}return l;};
PyParser.prototype.parseNot=function(){if(this.peek().t==="name"&&this.peek().v==="not"&&!(this.toks[this.pos+1]&&this.toks[this.pos+1].v==="in")){this.next();return{k:"not",v:this.parseNot()};}return this.parseCmp();};
PyParser.prototype.parseCmp=function(){
  var l=this.parseAdd();
  while(true){
    var t=this.peek();
    if(["==","!=" ,">","<",">=","<="].indexOf(t.v)>=0){this.next();l={k:"bin",op:t.v,l:l,r:this.parseAdd()};}
    else if(t.t==="name"&&t.v==="in"){this.next();l={k:"bin",op:"in",l:l,r:this.parseAdd()};}
    else if(t.t==="name"&&t.v==="not"&&this.toks[this.pos+1]&&this.toks[this.pos+1].v==="in"){this.next();this.next();l={k:"not",v:{k:"bin",op:"in",l:l,r:this.parseAdd()}};}
    else break;
  }
  return l;
};
PyParser.prototype.parseAdd=function(){var l=this.parseMul();while(this.peek().v==="+"||this.peek().v==="-"){var op=this.next().v;l={k:"bin",op:op,l:l,r:this.parseMul()};}return l;};
PyParser.prototype.parseMul=function(){var l=this.parseUnary();while(["*","/","//","%"].indexOf(this.peek().v)>=0){var op=this.next().v;l={k:"bin",op:op,l:l,r:this.parseUnary()};}return l;};
PyParser.prototype.parseUnary=function(){if(this.peek().v==="-"){this.next();return{k:"neg",v:this.parseUnary()};}if(this.peek().v==="+"){this.next();return this.parseUnary();}return this.parsePower();};
PyParser.prototype.parsePower=function(){var l=this.parsePostfix();if(this.peek().v==="**"){this.next();return{k:"bin",op:"**",l:l,r:this.parseUnary()};}return l;};
PyParser.prototype.parseArgs=function(){
  var args=[]; this.expect("(");
  if(this.peek().v!==")"){ args.push(this.parseExpr()); while(this.matchOp(","))args.push(this.parseExpr()); }
  this.expect(")"); return args;
};
PyParser.prototype.parsePostfix=function(){
  var node=this.parsePrimary();
  while(true){
    if(this.peek().v==="["){
      this.next();
      var a=null,b=null;
      if(this.peek().v!==":"&&this.peek().v!=="]")a=this.parseExpr();
      if(this.matchOp(":")){ if(this.peek().v!=="]")b=this.parseExpr(); this.expect("]"); node={k:"slice",obj:node,a:a,b:b}; }
      else { this.expect("]"); node={k:"index",obj:node,idx:a}; }
    } else if(this.peek().v==="."){
      this.next(); var name=this.next(); if(name.t!=="name")throw new Error("Expected method name after .");
      node={k:"method",obj:node,name:name.v,args:this.parseArgs()};
    } else if(this.peek().v==="("){
      node={k:"call",fn:node,args:this.parseArgs()};
    } else break;
  }
  return node;
};
PyParser.prototype.parsePrimary=function(){
  var t=this.next();
  if(t.t==="num")return{k:"lit",v:t.v};
  if(t.t==="str")return{k:"lit",v:t.v};
  if(t.t==="fstr")return{k:"fstr",v:t.v};
  if(t.t==="name"){
    if(t.v==="True")return{k:"lit",v:true};
    if(t.v==="False")return{k:"lit",v:false};
    if(t.v==="None")return{k:"lit",v:null};
    return{k:"name",v:t.v};
  }
  if(t.v==="["){
    var items=[];
    if(this.peek().v!=="]"){items.push(this.parseExpr());while(this.matchOp(",")){if(this.peek().v==="]")break;items.push(this.parseExpr());}}
    this.expect("]"); return{k:"list",items:items};
  }
  if(t.v==="{"){
    var pairs=[];
    if(this.peek().v!=="}"){var key=this.parseExpr();this.expect(":");pairs.push([key,this.parseExpr()]);while(this.matchOp(",")){var k2=this.parseExpr();this.expect(":");pairs.push([k2,this.parseExpr()]);}}
    this.expect("}"); return{k:"dict",pairs:pairs};
  }
  if(t.v==="("){
    if(this.matchOp(")"))return{k:"list",items:[]};
    var first=this.parseExpr();
    if(this.matchOp(",")){var items2=[first];while(this.peek().v!==")"){items2.push(this.parseExpr());if(!this.matchOp(","))break;}this.expect(")");return{k:"list",items:items2};}
    this.expect(")"); return first;
  }
  throw new Error("Unexpected '"+t.v+"'");
};
function pyParseExprStr(s){var p=new PyParser(pyTokenize(s));var e=p.parseExpr();if(p.peek().t!=="eof")throw new Error("Could not parse: "+s);return e;}
function pyEnv(parent){return{vars:{},parent:parent||null};}
function pyLookup(env,name){for(var e=env;e;e=e.parent){if(Object.prototype.hasOwnProperty.call(e.vars,name))return e.vars[name];}throw new Error("Name '"+name+"' is not defined - did you create it first?");}
function pyBin(op,l,r){
  switch(op){
    case "+": if(typeof l==="string"||typeof r==="string")return pyStr(l)+pyStr(r); if(Array.isArray(l)&&Array.isArray(r))return l.concat(r); return l+r;
    case "-": return l-r;
    case "*": if(typeof l==="string"&&typeof r==="number")return l.repeat(Math.max(0,r)); if(typeof r==="string"&&typeof l==="number")return r.repeat(Math.max(0,l)); return l*r;
    case "/": if(r===0)throw new Error("Division by zero"); return l/r;
    case "//": if(r===0)throw new Error("Division by zero"); return Math.floor(l/r);
    case "%": if(r===0)throw new Error("Division by zero"); return ((l%r)+r)%r;
    case "**": return Math.pow(l,r);
    case "==": return JSON.stringify(l)===JSON.stringify(r);
    case "!=": return JSON.stringify(l)!==JSON.stringify(r);
    case ">": return l>r; case "<": return l<r; case ">=": return l>=r; case "<=": return l<=r;
    case "in": if(Array.isArray(r))return r.some(function(x){return JSON.stringify(x)===JSON.stringify(l);}); if(typeof r==="string")return r.indexOf(String(l))>=0; if(r&&typeof r==="object")return Object.prototype.hasOwnProperty.call(r,l); throw new Error("'in' needs a list, string or dict");
  }
  throw new Error("Unknown operator "+op);
}
function pyEval(node,env,ctx){
  switch(node.k){
    case "lit": return node.v;
    case "name": return pyLookup(env,node.v);
    case "list": return node.items.map(function(x){return pyEval(x,env,ctx);});
    case "dict": {var d={};node.pairs.forEach(function(pr){d[pyEval(pr[0],env,ctx)]=pyEval(pr[1],env,ctx);});return d;}
    case "fstr": return node.v.replace(/\{([^{}]+)\}/g,function(m,inner){
      var fmt=null,expr=inner;
      var colon=inner.lastIndexOf(":");
      if(colon>0&&/^[.\d,f%]+$/.test(inner.slice(colon+1))){fmt=inner.slice(colon+1);expr=inner.slice(0,colon);}
      var val=pyEval(pyParseExprStr(expr.trim()),env,ctx);
      if(fmt&&fmt.indexOf(".")===0&&fmt.endsWith("f"))return Number(val).toFixed(parseInt(fmt.slice(1),10));
      return pyStr(val);
    });
    case "neg": return -pyEval(node.v,env,ctx);
    case "not": return !pyTruthy(pyEval(node.v,env,ctx));
    case "and": {var lv=pyEval(node.l,env,ctx);return pyTruthy(lv)?pyEval(node.r,env,ctx):lv;}
    case "or": {var lv2=pyEval(node.l,env,ctx);return pyTruthy(lv2)?lv2:pyEval(node.r,env,ctx);}
    case "bin": return pyBin(node.op,pyEval(node.l,env,ctx),pyEval(node.r,env,ctx));
    case "index": {
      var obj=pyEval(node.obj,env,ctx),idx=pyEval(node.idx,env,ctx);
      if(Array.isArray(obj)||typeof obj==="string"){var ii=idx<0?obj.length+idx:idx;if(ii<0||ii>=obj.length)throw new Error("Index "+idx+" out of range");return obj[ii];}
      if(obj&&typeof obj==="object"){if(!Object.prototype.hasOwnProperty.call(obj,idx))throw new Error("Key '"+idx+"' not in dictionary");return obj[idx];}
      throw new Error("That value cannot be indexed");
    }
    case "slice": {
      var o=pyEval(node.obj,env,ctx);
      var a=node.a?pyEval(node.a,env,ctx):undefined,b=node.b?pyEval(node.b,env,ctx):undefined;
      return o.slice(a,b);
    }
    case "method": {
      var target=pyEval(node.obj,env,ctx);
      var args=node.args.map(function(x){return pyEval(x,env,ctx);});
      return pyMethod(target,node.name,args,ctx);
    }
    case "call": {
      var fn=pyEval(node.fn,env,ctx);
      var cargs=node.args.map(function(x){return pyEval(x,env,ctx);});
      return pyCall(fn,cargs,ctx);
    }
  }
  throw new Error("Cannot evaluate expression");
}
function pyMethod(target,name,args,ctx){
  if(Array.isArray(target)){
    if(name==="append"){target.push(args[0]);return null;}
    if(name==="pop"){return target.pop();}
    if(name==="sort"){target.sort(function(a,b){return a<b?-1:a>b?1:0;});return null;}
    if(name==="index")return target.indexOf(args[0]);
    if(name==="count")return target.filter(function(x){return x===args[0];}).length;
  }
  if(typeof target==="string"){
    if(name==="upper")return target.toUpperCase();
    if(name==="lower")return target.toLowerCase();
    if(name==="strip")return target.trim();
    if(name==="split")return args.length?target.split(args[0]):target.split(/\s+/).filter(Boolean);
    if(name==="join")return args[0].map(pyStr).join(target);
    if(name==="replace")return target.split(args[0]).join(args[1]);
    if(name==="startswith")return target.indexOf(args[0])===0;
    if(name==="endswith")return target.slice(-String(args[0]).length)===String(args[0]);
  }
  if(target&&typeof target==="object"){
    if(name==="keys")return Object.keys(target);
    if(name==="values")return Object.keys(target).map(function(k){return target[k];});
    if(name==="get")return Object.prototype.hasOwnProperty.call(target,args[0])?target[args[0]]:(args.length>1?args[1]:null);
    if(name==="items")return Object.keys(target).map(function(k){return[k,target[k]];});
  }
  throw new Error("Method '"+name+"' is not supported here");
}
function pyCall(fn,args,ctx){
  if(typeof fn==="function")return fn(args,ctx);
  if(fn&&fn.__fn){
    if(ctx.depth>200)throw new Error("Too much recursion");
    var env=pyEnv(fn.env);
    fn.params.forEach(function(p,i){env.vars[p]=i<args.length?args[i]:null;});
    ctx.depth++;
    try{pyExecBlock(fn.body,env,ctx);}catch(e){ctx.depth--;if(e&&e.__return)return e.value;throw e;}
    ctx.depth--;
    return null;
  }
  throw new Error("That value is not a function you can call");
}
function pyStripComment(line){
  var q=null;
  for(var i=0;i<line.length;i++){
    var ch=line[i];
    if(q){if(ch==="\\")i++;else if(ch===q)q=null;}
    else if(ch==='"'||ch==="'")q=ch;
    else if(ch==="#")return line.slice(0,i);
  }
  return line;
}
function pyLines(code){
  var out=[];
  var rawLines=code.replace(/\t/g,"    ").split("\n");
  // join lines while brackets are open (multi-line lists/dicts/calls)
  var joined=[],buf=null,depth=0;
  rawLines.forEach(function(raw){
    var stripped=pyStripComment(raw),q=null,d=0;
    for(var i=0;i<stripped.length;i++){var ch=stripped[i];
      if(q){if(ch==="\\")i++;else if(ch===q)q=null;}
      else if(ch==='"'||ch==="'")q=ch;
      else if("([{".indexOf(ch)>=0)d++;
      else if(")]}".indexOf(ch)>=0)d--;}
    if(buf===null){buf=raw;depth=d;}else{buf+=" "+raw.trim();depth+=d;}
    if(depth<=0){joined.push(buf);buf=null;depth=0;}
  });
  if(buf!==null)joined.push(buf);
  joined.forEach(function(raw,idx){
    var noComment=pyStripComment(raw);
    if(!noComment.trim())return;
    var indent=noComment.length-noComment.replace(/^ +/,"").length;
    out.push({indent:indent,text:noComment.trim(),line:idx+1});
  });
  return out;
}
function pyFindAssign(text){
  var depth=0,q=null;
  for(var i=0;i<text.length;i++){
    var ch=text[i];
    if(q){if(ch==="\\")i++;else if(ch===q)q=null;continue;}
    if(ch==='"'||ch==="'"){q=ch;continue;}
    if("([{".indexOf(ch)>=0)depth++;
    if(")]}".indexOf(ch)>=0)depth--;
    if(depth===0){
      var two=text.slice(i,i+2);
      if(["+=","-=","*=","/="].indexOf(two)>=0)return{idx:i,op:two};
      if(ch==="="&&text[i+1]!=="="&&"<>!".indexOf(text[i-1]||"")<0)return{idx:i,op:"="};
    }
  }
  return null;
}
function pyParseBlock(lines,start,indent){
  var stmts=[],i=start;
  while(i<lines.length){
    var ln=lines[i];
    if(ln.indent<indent)break;
    if(ln.indent>indent)throw new Error("Line "+ln.line+": unexpected indent - line up your spaces");
    var res=pyParseStmt(lines,i,indent);
    stmts.push(res.stmt); i=res.next;
  }
  return{stmts:stmts,next:i};
}
function pyParseSuite(lines,i,indent,headerLine){
  if(i>=lines.length||lines[i].indent<=indent)throw new Error("Line "+headerLine+": expected indented code after ':'");
  return pyParseBlock(lines,i,lines[i].indent);
}
function pyParseStmt(lines,i,indent){
  var ln=lines[i],text=ln.text;
  function headerBody(header){
    if(!/:\s*$/.test(header))throw new Error("Line "+ln.line+": missing ':' at the end");
    return pyParseSuite(lines,i+1,indent,ln.line);
  }
  var m;
  if((m=text.match(/^if\s+(.+):$/))){
    var branches=[{cond:pyParseExprStr(m[1]),body:null}];
    var suite=pyParseSuite(lines,i+1,indent,ln.line); branches[0].body=suite.stmts; var nxt=suite.next;
    while(nxt<lines.length&&lines[nxt].indent===indent){
      var em=lines[nxt].text.match(/^elif\s+(.+):$/);
      if(em){var s2=pyParseSuite(lines,nxt+1,indent,lines[nxt].line);branches.push({cond:pyParseExprStr(em[1]),body:s2.stmts});nxt=s2.next;continue;}
      if(/^else\s*:$/.test(lines[nxt].text)){var s3=pyParseSuite(lines,nxt+1,indent,lines[nxt].line);branches.push({cond:null,body:s3.stmts});nxt=s3.next;}
      break;
    }
    return{stmt:{k:"if",branches:branches,line:ln.line},next:nxt};
  }
  if((m=text.match(/^for\s+([A-Za-z_][A-Za-z0-9_]*(?:\s*,\s*[A-Za-z_][A-Za-z0-9_]*)*)\s+in\s+(.+):$/))){
    var suiteF=headerBody(text);
    return{stmt:{k:"for",targets:m[1].split(",").map(function(s){return s.trim();}),iter:pyParseExprStr(m[2]),body:suiteF.stmts,line:ln.line},next:suiteF.next};
  }
  if((m=text.match(/^while\s+(.+):$/))){
    var suiteW=headerBody(text);
    return{stmt:{k:"while",cond:pyParseExprStr(m[1]),body:suiteW.stmts,line:ln.line},next:suiteW.next};
  }
  if((m=text.match(/^def\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(([^)]*)\)\s*:$/))){
    var suiteD=headerBody(text);
    var params=m[2].trim()?m[2].split(",").map(function(s){return s.trim().split("=")[0].trim();}):[];
    return{stmt:{k:"def",name:m[1],params:params,body:suiteD.stmts,line:ln.line},next:suiteD.next};
  }
  if(text==="pass")return{stmt:{k:"pass",line:ln.line},next:i+1};
  if(text==="break")return{stmt:{k:"break",line:ln.line},next:i+1};
  if(text==="continue")return{stmt:{k:"continue",line:ln.line},next:i+1};
  if((m=text.match(/^return(?:\s+(.+))?$/)))return{stmt:{k:"return",expr:m[1]?pyParseExprStr(m[1]):null,line:ln.line},next:i+1};
  var asg=pyFindAssign(text);
  if(asg){
    var lhs=text.slice(0,asg.idx).trim(),rhs=text.slice(asg.idx+asg.op.length).trim();
    return{stmt:{k:"assign",lhs:lhs,op:asg.op,expr:pyParseExprStr(rhs),line:ln.line},next:i+1};
  }
  return{stmt:{k:"expr",expr:pyParseExprStr(text),line:ln.line},next:i+1};
}
function pyAssign(env,lhs,value,ctx){
  if(/^[A-Za-z_][A-Za-z0-9_]*$/.test(lhs)){env.vars[lhs]=value;return;}
  var m=lhs.match(/^(.+)\[(.+)\]$/);
  if(m){
    var obj=pyEval(pyParseExprStr(m[1].trim()),env,ctx);
    var idx=pyEval(pyParseExprStr(m[2].trim()),env,ctx);
    if(Array.isArray(obj)){var ii=idx<0?obj.length+idx:idx;obj[ii]=value;return;}
    if(obj&&typeof obj==="object"){obj[idx]=value;return;}
  }
  throw new Error("Cannot assign to '"+lhs+"'");
}
function pyExecBlock(stmts,env,ctx){stmts.forEach(function(s){pyExec(s,env,ctx);});}
function pyExec(stmt,env,ctx){
  ctx.steps++;
  if(ctx.steps>200000)throw new Error("Program ran too long - check for an endless while loop");
  try{
    switch(stmt.k){
      case "pass": return;
      case "break": throw{__break:true};
      case "continue": throw{__continue:true};
      case "return": throw{__return:true,value:stmt.expr?pyEval(stmt.expr,env,ctx):null};
      case "expr": pyEval(stmt.expr,env,ctx); return;
      case "assign": {
        var val=pyEval(stmt.expr,env,ctx);
        if(stmt.op!=="="){
          var cur=pyEval(pyParseExprStr(stmt.lhs),env,ctx);
          val=pyBin(stmt.op.slice(0,1),cur,val);
        }
        pyAssign(env,stmt.lhs,val,ctx); return;
      }
      case "def": env.vars[stmt.name]={__fn:true,name:stmt.name,params:stmt.params,body:stmt.body,env:env}; return;
      case "if":
        for(var bi=0;bi<stmt.branches.length;bi++){
          var br=stmt.branches[bi];
          if(br.cond===null||pyTruthy(pyEval(br.cond,env,ctx))){pyExecBlock(br.body,env,ctx);break;}
        }
        return;
      case "for": {
        var iterable=pyEval(stmt.iter,env,ctx);
        var items=typeof iterable==="string"?iterable.split(""):iterable;
        if(!Array.isArray(items))throw new Error("for loop needs a list, string or range()");
        for(var fi=0;fi<items.length;fi++){
          ctx.steps++; if(ctx.steps>200000)throw new Error("Loop ran too long");
          if(stmt.targets.length===1)env.vars[stmt.targets[0]]=items[fi];
          else stmt.targets.forEach(function(t,ti){env.vars[t]=items[fi][ti];});
          try{pyExecBlock(stmt.body,env,ctx);}catch(e){if(e&&e.__break)break;if(e&&e.__continue)continue;throw e;}
        }
        return;
      }
      case "while":
        while(pyTruthy(pyEval(stmt.cond,env,ctx))){
          ctx.steps++; if(ctx.steps>200000)throw new Error("while loop ran too long - does something change inside it?");
          try{pyExecBlock(stmt.body,env,ctx);}catch(e){if(e&&e.__break)break;if(e&&e.__continue)continue;throw e;}
        }
        return;
    }
  }catch(e){
    if(e&&typeof e==="object"&&(e.__break||e.__continue||e.__return))throw e;
    if(e&&e.message&&e.message.indexOf("Line ")!==0)e.message="Line "+stmt.line+": "+e.message;
    throw e;
  }
}
function runPython(code){
  var output=[];
  var ctx={steps:0,depth:0,output:output};
  var env=pyEnv(null);
  var builtins={
    print:function(args){output.push(args.map(pyStr).join(" "));return null;},
    len:function(args){return args[0].length!==undefined?args[0].length:Object.keys(args[0]).length;},
    str:function(args){return pyStr(args[0]);},
    int:function(args){return Math.trunc(Number(args[0]));},
    float:function(args){return Number(args[0]);},
    bool:function(args){return pyTruthy(args[0]);},
    abs:function(args){return Math.abs(args[0]);},
    min:function(args){return Math.min.apply(null,Array.isArray(args[0])?args[0]:args);},
    max:function(args){return Math.max.apply(null,Array.isArray(args[0])?args[0]:args);},
    sum:function(args){return args[0].reduce(function(a,b){return a+b;},0);},
    sorted:function(args){return args[0].slice().sort(function(a,b){return a<b?-1:a>b?1:0;});},
    range:function(args){
      var start=args.length>1?args[0]:0,stop=args.length>1?args[1]:args[0],step=args.length>2?args[2]:1,out=[];
      if(step===0)throw new Error("range() step cannot be 0");
      for(var i=start;step>0?i<stop:i>stop;i+=step)out.push(i);
      return out;
    },
    input:function(){throw new Error("input() is not available here - set a variable instead");}
  };
  Object.keys(builtins).forEach(function(k){env.vars[k]=builtins[k];});
  try{
    var lines=pyLines(code);
    if(!lines.length)return{output:"",error:null};
    var parsed=pyParseBlock(lines,0,lines[0].indent);
    pyExecBlock(parsed.stmts,env,ctx);
    return{output:output.join("\n"),error:null};
  }catch(e){
    return{output:output.join("\n"),error:(e&&e.message)?e.message:String(e)};
  }
}


/* ================= App ================= */
