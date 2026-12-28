"use strict";
function validateProjectInput(input){
  input=input||{};
  const clean={
    title:String(input.title||"").trim(),
    author:String(input.author||"").trim(),
    description:String(input.description||"").trim(),
    type:String(input.type||"web"),
    code:String(input.code||"")
  };
  const errors=[];
  if(clean.title.length<1||clean.title.length>80)errors.push("Title must be 1-80 characters.");
  if(clean.author.length<1||clean.author.length>40)errors.push("Your name must be 1-40 characters.");
  if(clean.description.length>300)errors.push("Description must be 300 characters or less.");
  if(PROJECT_TYPES.indexOf(clean.type)<0)errors.push("Pick a project type: web, python, game, chess or 3d.");
  if(clean.code.length<1)errors.push("Add some code first.");
  if(clean.code.length>50000)errors.push("Code is too big to host (50,000 characters max).");
  moderateFields({title:clean.title,author:clean.author,description:clean.description}).errors.forEach(function(e){errors.push(e);});
  return {ok:errors.length===0,errors:errors,clean:clean};
}

/* ---- v2.9.0 hints + solutions (learn it, don't just copy it) ---- */
