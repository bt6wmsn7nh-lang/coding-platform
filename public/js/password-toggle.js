/* Coding Platform js/password-toggle.js - v2.38.0 show/hide password.
   Eye button sits INSIDE the right of every password box: eye with a slash
   while hidden, open eye while shown. Default hidden. Covers login, sign up,
   admin PIN, API key and any password field added later (change/recovery). */
"use strict";
function passwordToggleLabel(shown, what){
  return (shown ? "Hide " : "Show ") + (what || "password");
}
function passwordFieldName(input){
  if(!input) return "password";
  if(input.id === "admin-pin") return "admin PIN";
  if(input.id === "support-key") return "API key";
  return "password";
}
var PW_EYE_OPEN = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>';
var PW_EYE_SLASH = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M17.94 17.94A10.6 10.6 0 0 1 12 19c-7 0-11-7-11-7a17.6 17.6 0 0 1 4.06-4.94M9.9 4.24A9.5 9.5 0 0 1 12 4c7 0 11 8 11 8a17.7 17.7 0 0 1-2.16 3.19M14.12 14.12A3 3 0 1 1 9.88 9.88"/><line x1="2" y1="2" x2="22" y2="22"/></svg>';
function enhancePasswordField(input){
  if(!input || input.dataset.pwToggle === "1" || !input.parentNode) return false;
  input.dataset.pwToggle = "1";
  if(input.type !== "password") input.type = "password"; /* default hidden */
  var wrap = document.createElement("span");
  wrap.className = "pw-wrap";
  input.parentNode.insertBefore(wrap, input);
  wrap.appendChild(input);
  var btn = document.createElement("button");
  btn.type = "button";
  btn.className = "pw-eye";
  btn.setAttribute("aria-pressed", "false");
  btn.setAttribute("aria-label", passwordToggleLabel(false, passwordFieldName(input)));
  if(input.id) btn.setAttribute("aria-controls", input.id);
  btn.title = btn.getAttribute("aria-label");
  btn.innerHTML = PW_EYE_SLASH;
  btn.addEventListener("click", function(){
    var shown = input.type !== "text";
    var start = null, end = null;
    try{ start = input.selectionStart; end = input.selectionEnd; }catch(e){}
    input.type = shown ? "text" : "password";
    btn.innerHTML = shown ? PW_EYE_OPEN : PW_EYE_SLASH;
    btn.setAttribute("aria-pressed", shown ? "true" : "false");
    btn.setAttribute("aria-label", passwordToggleLabel(shown, passwordFieldName(input)));
    btn.title = btn.getAttribute("aria-label");
    input.focus();
    try{ if(start !== null) input.setSelectionRange(start, end); }catch(e){}
  });
  wrap.appendChild(btn);
  return true;
}
function enhancePasswordFields(root){
  if(typeof document === "undefined") return 0;
  var scope = root && root.querySelectorAll ? root : document;
  if(!scope || typeof scope.querySelectorAll !== "function") return 0;
  var n = 0;
  scope.querySelectorAll('input[type="password"]').forEach(function(input){
    if(enhancePasswordField(input)) n++;
  });
  return n;
}
if(typeof document !== "undefined"){
  var pwBoot = function(){
    enhancePasswordFields(document);
    if(typeof MutationObserver !== "undefined" && document.body){
      new MutationObserver(function(){ enhancePasswordFields(document); })
        .observe(document.body, {childList:true, subtree:true});
    }
  };
  if(document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", pwBoot);
  else pwBoot();
}
