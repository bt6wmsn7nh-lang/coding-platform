"use strict";
/* Coding Platform support/code-review.js - built-in code reviewer.
   Paste code (or use the current lesson/playground editor) and it checks
   for common beginner mistakes in HTML, CSS, JavaScript and Python:
   what is wrong, which line, why it breaks, and step-by-step how to fix
   it, plus a corrected snippet when the fix is safe to make for you.
   Honest scope: this is a built-in checker that runs in your browser.
   It catches common mistakes, not every bug - it cannot run your code
   or know what you meant it to do. Nothing is sent anywhere. */

const REVIEW_LANGUAGES = ["html", "css", "javascript", "python"];
const REVIEW_LANGUAGE_NAMES = { html: "HTML", css: "CSS", javascript: "JavaScript", python: "Python" };

function detectReviewLanguage(code) {
  const s = String(code || "");
  const score = { html: 0, css: 0, javascript: 0, python: 0 };
  if (/<!doctype\s+html/i.test(s)) score.html += 5;
  if (/<\/?(html|head|body|div|span|p|h[1-6]|button|input|a|img|ul|li|section|header|footer|main|nav|form|canvas)\b[^>]*>/i.test(s)) score.html += 4;
  if (/<\/[a-z][a-z0-9]*\s*>/i.test(s)) score.html += 2;
  if (/\b(def|elif|print|import|from|lambda|None|True|False)\b/.test(s)) score.python += 3;
  if (/^\s*(if|elif|else|for|while|def|class|try|except|with)\b[^\n]*:\s*$/m.test(s)) score.python += 3;
  if (/\bprint\s*\(/.test(s)) score.python += 2;
  if (/\b(let|const|var|function|console\.log|document\.|addEventListener|=>)\b/.test(s)) score.javascript += 4;
  if (/[{};]\s*$|;\s*\n/.test(s) && /\b(let|const|var|function|return|if\s*\()/.test(s)) score.javascript += 2;
  if (/^[.#]?[a-zA-Z][\w-]*(\s*,\s*[.#]?[\w-]+)*\s*\{[^}]*[a-z-]+\s*:/m.test(s)) score.css += 4;
  if (/\b(color|background|font-size|margin|padding|border|display|width|height)\s*:/.test(s) && !/\b(let|const|var|function|def)\b/.test(s)) score.css += 2;
  let best = "javascript", bestScore = -1;
  for (const lang of REVIEW_LANGUAGES) {
    if (score[lang] > bestScore) { bestScore = score[lang]; best = lang; }
  }
  return best;
}

/* Blank out strings and comments (keeping line breaks) so bracket and
   keyword checks do not trip over text inside quotes. */
function reviewStrip(code, lang) {
  const s = String(code || "");
  let out = "", i = 0;
  while (i < s.length) {
    const c = s[i], n = s[i + 1] || "";
    if (lang === "python" && c === "#") {
      while (i < s.length && s[i] !== "\n") { out += " "; i++; }
    } else if (lang !== "python" && c === "/" && n === "/") {
      while (i < s.length && s[i] !== "\n") { out += " "; i++; }
    } else if (lang !== "python" && c === "/" && n === "*") {
      out += "  "; i += 2;
      while (i < s.length && !(s[i] === "*" && s[i + 1] === "/")) {
        out += s[i] === "\n" ? "\n" : " "; i++;
      }
      if (i < s.length) { out += "  "; i += 2; }
    } else if (lang === "html" && s.slice(i, i + 4) === "<!--") {
      while (i < s.length && s.slice(i, i + 3) !== "-->") {
        out += s[i] === "\n" ? "\n" : " "; i++;
      }
      out += "   "; i += 3;
    } else if (c === '"' || c === "'" || (c === "`" && lang === "javascript")) {
      const q = c; out += " "; i++;
      while (i < s.length && s[i] !== q && s[i] !== "\n") {
        if (s[i] === "\\" && lang !== "python") { out += "  "; i += 2; }
        else { out += " "; i++; }
      }
      if (i < s.length && s[i] === q) { out += " "; i++; }
    } else { out += c; i++; }
  }
  return out;
}

const REVIEW_TYPOS = {
  javascript: [
    [/\bconsol\.log\b/g, "console.log", "console.log"],
    [/\bconsole\.lg\b/g, "console.log", "console.log"],
    [/\bgetElementByID\b/g, "getElementById", "getElementById (small d)"],
    [/\bgetElemntById\b/g, "getElementById", "getElementById"],
    [/\baddEventListner\b/g, "addEventListener", "addEventListener"],
    [/\bquerySeletor\b/g, "querySelector", "querySelector"],
    [/\bfuntion\b/g, "function", "function"],
    [/\bretrun\b/g, "return", "return"],
    [/\blenght\b/g, "length", "length"],
    [/\bdocumnet\b/g, "document", "document"],
    [/\binnerHMTL\b/g, "innerHTML", "innerHTML"],
    [/\btextContnet\b/g, "textContent", "textContent"],
    [/^\s*els\s+if\b/gm, "else if", "else if"]
  ],
  python: [
    [/\bprnit\b/g, "print", "print"],
    [/\bpritn\b/g, "print", "print"],
    [/\bimpotr\b/g, "import", "import"],
    [/\bwhlie\b/g, "while", "while"],
    [/\bdefn\b/g, "def", "def"],
    [/\btrue\b/g, "True", "True (capital T in Python)"],
    [/\bfalse\b/g, "False", "False (capital F in Python)"],
    [/\bnull\b/g, "None", "None (Python's word for nothing)"]
  ],
  css: [
    [/\bcolr\s*:/g, "color:", "color"],
    [/\bbackgroud\s*:/g, "background:", "background"],
    [/\bwidht\s*:/g, "width:", "width"],
    [/\bheigth\s*:/g, "height:", "height"],
    [/\bfnot-size\s*:/g, "font-size:", "font-size"],
    [/\bmagin\s*:/g, "margin:", "margin"],
    [/\bpaddin\s*:/g, "padding:", "padding"],
    [/\bboder\s*:/g, "border:", "border"],
    [/\bdisply\s*:/g, "display:", "display"]
  ],
  html: []
};

function reviewCode(code, language) {
  const original = String(code == null ? "" : code);
  const lang = REVIEW_LANGUAGES.indexOf(language) >= 0 ? language : detectReviewLanguage(original);
  const issues = [];
  const lines = original.split("\n");
  const fixed = lines.slice();
  const appends = [];
  function issue(line, severity, title, what, fix) {
    issues.push({ line: line || 1, severity: severity, title: title, what: what, fix: fix });
  }
  function fixLine(idx, newText) { if (idx >= 0 && idx < fixed.length) fixed[idx] = newText; }

  if (!original.trim()) {
    issue(1, "error", "No code to review",
      "The review box is empty, so there is nothing to check yet.",
      "Paste your code into the box, or tap \"Use my current code\" while a lesson or the Playground is open, then tap Review.");
    return reviewResult(lang, issues, original, fixed, appends, []);
  }

  const stripped = reviewStrip(original, lang);
  const sLines = stripped.split("\n");

  /* ---- typos (all languages) ---- */
  (REVIEW_TYPOS[lang] || []).forEach(function (t) {
    lines.forEach(function (line, idx) {
      if (t[0].test(line)) {
        t[0].lastIndex = 0;
        issue(idx + 1, "error", "Spelling: use " + t[2],
          "Line " + (idx + 1) + " has a misspelled code word. Computers are picky - one wrong letter and the word means nothing to them.",
          "Change it to " + t[2] + " exactly, then run your code again.");
        fixLine(idx, fixed[idx].replace(t[0], t[1]));
      }
      t[0].lastIndex = 0;
    });
  });

  /* ---- brackets and quotes (not HTML) ---- */
  if (lang !== "html") {
    const open = { "(": ")", "[": "]", "{": "}" };
    const close = { ")": "(", "]": "[", "}": "{" };
    const stack = [];
    sLines.forEach(function (line, idx) {
      for (let i = 0; i < line.length; i++) {
        const c = line[i];
        if (open[c]) stack.push({ c: c, line: idx + 1 });
        else if (close[c]) {
          const top = stack[stack.length - 1];
          if (!top) {
            issue(idx + 1, "error", "Extra closing " + c,
              "Line " + (idx + 1) + " closes a " + c + " that was never opened, so the computer gets confused.",
              "Delete that extra " + c + ", or add the matching " + close[c] + " earlier where the group should start.");
          } else if (top.c !== close[c]) {
            issue(idx + 1, "error", "Mismatched brackets",
              "Line " + (idx + 1) + " closes with " + c + " but the open bracket from line " + top.line + " is " + top.c + ", which needs " + open[top.c] + ".",
              "Change the " + c + " on line " + (idx + 1) + " to " + open[top.c] + ", so each opening bracket gets its own closing partner.");
            stack.pop();
          } else stack.pop();
        }
      }
    });
    if (stack.length) {
      const first = stack[0];
      issue(first.line, "error", "Unclosed " + first.c,
        "The " + first.c + " opened on line " + first.line + " never gets its closing " + open[first.c] + ". Everything after it is treated as still inside, which usually breaks the whole file.",
        "Add " + stack.slice().reverse().map(function (x) { return open[x.c]; }).join("") + " at the end of the code (the corrected snippet below does this for you), then check the inside still reads the way you meant.");
      appends.push(stack.slice().reverse().map(function (x) { return open[x.c]; }).join(""));
    }
    /* unclosed quote on a line */
    lines.forEach(function (line, idx) {
      const s = sLines[idx] || "";
      /* reviewStrip blanks closed strings; a quote left in the original
         with no partner shows up as an odd count outside comments */
      const noComment = lang === "python" ? line.split("#")[0] : line.split("//")[0];
      ['"', "'"].forEach(function (q) {
        let count = 0;
        for (let i = 0; i < noComment.length; i++) {
          if (noComment[i] === "\\") i++;
          else if (noComment[i] === q) count++;
        }
        if (count % 2 === 1 && s.indexOf(q) === -1) {
          issue(idx + 1, "error", "Unclosed quote",
            "Line " + (idx + 1) + " opens a " + q + " quote but never closes it, so the computer thinks the rest of the line is still text.",
            "Add the closing " + q + " at the end of the text on line " + (idx + 1) + ".");
          fixLine(idx, fixed[idx] + q);
        }
      });
    });
  }

  if (lang === "html") reviewHtml(lines, sLines, issue, fixLine, appends, fixed);
  if (lang === "css") reviewCss(lines, sLines, issue, fixLine, fixed);
  if (lang === "javascript") reviewJs(lines, sLines, issue, fixLine, fixed);
  if (lang === "python") reviewPython(lines, sLines, issue, fixLine, fixed);

  const checked = {
    html: ["unclosed and mismatched tags", "misspelled tags", "images without alt text", "links without an address", "duplicate id names"],
    css: ["unclosed { } braces", "missing colons", "misspelled properties", "two rules squashed on one line"],
    javascript: ["unclosed brackets and quotes", "= instead of === in a test", "misspelled code words", "variables used before they exist", "changing a const"],
    python: ["missing colons after if/for/def", "= instead of == in a test", "print without ( )", "indentation after a colon", "misspelled code words", "variables used before they exist"]
  }[lang];
  return reviewResult(lang, issues, original, fixed, appends, checked);
}

function reviewResult(lang, issues, original, fixed, appends, checked) {
  issues.sort(function (a, b) { return a.line - b.line; });
  let corrected = fixed.join("\n");
  if (appends.length) corrected = corrected.replace(/\s*$/, "") + "\n" + appends.join("\n");
  if (corrected === original) corrected = "";
  const errors = issues.filter(function (i) { return i.severity === "error"; }).length;
  const tips = issues.length - errors;
  let summary, encouragement;
  if (!issues.length) {
    summary = "No common mistakes found in your " + REVIEW_LANGUAGE_NAMES[lang] + ".";
    encouragement = "Nice work - this looks clean. If it still does not do what you want, the bug is probably in the logic (what the code asks for), not the spelling. Try changing one number or word at a time and run it after each change to see what moves.";
  } else {
    summary = "Found " + issues.length + (issues.length === 1 ? " thing" : " things") + " to look at in your " +
      REVIEW_LANGUAGE_NAMES[lang] + (errors ? " (" + errors + (errors === 1 ? " error" : " errors") + (tips ? ", " + tips + (tips === 1 ? " tip" : " tips") : "") + ")" : "") + ".";
    encouragement = "Good news: mistakes like these are exactly how everyone learns to code. Fix them one at a time, starting at the top, and run your code after each fix - often fixing the first one makes the rest disappear.";
  }
  return {
    language: lang,
    languageName: REVIEW_LANGUAGE_NAMES[lang],
    issues: issues,
    corrected: corrected,
    summary: summary,
    encouragement: encouragement,
    checked: checked,
    honest: "Built-in checker: it looks for common mistakes in your browser and never sends your code anywhere. It is not perfect and cannot run your code, so treat it as a helpful second pair of eyes, not the final answer."
  };
}

/* ---- HTML ---- */
const REVIEW_HTML_TAGS = ["html","head","body","title","meta","link","script","style","h1","h2","h3","h4","h5","h6","p","a","img","button","input","label","form","select","option","textarea","div","span","section","header","nav","main","footer","article","ul","ol","li","br","hr","strong","em","code","pre","table","tr","td","th","canvas","video","audio","iframe","source"];
const REVIEW_HTML_VOID = ["meta","link","img","input","br","hr","source"];
const REVIEW_HTML_TYPOS = { buton:"button", hmtl:"html", bod:"body", hed:"head", titel:"title", paragaph:"p", imge:"img", anchr:"a", divv:"div", spna:"span", sectoin:"section", foter:"footer", heder:"header", canvass:"canvas", scirpt:"script", stlye:"style" };

function reviewHtml(lines, sLines, issue, fixLine, appends, fixed) {
  const stack = [];
  const ids = {};
  lines.forEach(function (line, idx) {
    const tagRe = /<\s*(\/?)\s*([a-zA-Z][a-zA-Z0-9]*)([^>]*)>/g;
    let m;
    while ((m = tagRe.exec(line)) !== null) {
      const closing = m[1] === "/", rawName = m[2].toLowerCase(), attrs = m[3] || "";
      let name = rawName;
      if (REVIEW_HTML_TYPOS[rawName]) {
        name = REVIEW_HTML_TYPOS[rawName];
        issue(idx + 1, "error", "Misspelled tag <" + rawName + ">",
          "Line " + (idx + 1) + " uses <" + rawName + ">, which is not a real HTML tag, so the browser ignores it.",
          "Change <" + rawName + "> to <" + name + "> (and its closing tag too).");
        fixLine(idx, fixed[idx].replace(new RegExp("<(\\s*/?\\s*)"+rawName+"\\b","gi"), "<$1"+name));
      } else if (REVIEW_HTML_TAGS.indexOf(rawName) === -1 && rawName.indexOf("-") === -1) {
        issue(idx + 1, "tip", "Unknown tag <" + rawName + ">",
          "Line " + (idx + 1) + " uses <" + rawName + ">, which is not a standard HTML tag. It might be a spelling mistake.",
          "Check the spelling against tags you know: div, p, button, img, a, h1. If you meant one of those, use that name.");
      }
      if (closing) {
        if (REVIEW_HTML_VOID.indexOf(name) >= 0) continue;
        const top = stack[stack.length - 1];
        if (!top) {
          issue(idx + 1, "error", "Closing </" + name + "> with nothing open",
            "Line " + (idx + 1) + " closes </" + name + "> but that tag was never opened.",
            "Delete the extra </" + name + ">, or add the opening <" + name + "> where the section should start.");
        } else if (top.name !== name) {
          issue(idx + 1, "error", "Tags closed in the wrong order",
            "Line " + (idx + 1) + " closes </" + name + "> but <" + top.name + "> from line " + top.line + " is still open inside it. Tags must close like nesting dolls: last opened, first closed.",
            "Add </" + top.name + "> before </" + name + "> on line " + (idx + 1) + ".");
          stack.pop();
          if (stack.length && stack[stack.length - 1].name === name) stack.pop();
        } else stack.pop();
      } else {
        if (name === "img") {
          if (!/\bsrc\s*=/.test(attrs)) {
            issue(idx + 1, "error", "Image with no src",
              "The <img> on line " + (idx + 1) + " has no src, so the browser does not know which picture to show.",
              "Add src=\"your-picture.png\" inside the tag, with the real file name or address.");
          }
          if (!/\balt\s*=/.test(attrs)) {
            issue(idx + 1, "tip", "Image with no alt text",
              "The <img> on line " + (idx + 1) + " has no alt text. Screen readers and broken images need it to describe the picture.",
              "Add alt=\"a short description\" inside the tag.");
          }
        }
        if (name === "a" && !/\bhref\s*=/.test(attrs)) {
          issue(idx + 1, "error", "Link with no href",
            "The <a> on line " + (idx + 1) + " has no href, so clicking it goes nowhere.",
            "Add href=\"https://example.com\" (your real address) inside the tag.");
        }
        const idMatch = attrs.match(/\bid\s*=\s*"([^"]+)"/) || attrs.match(/\bid\s*=\s*'([^']+)'/);
        if (idMatch) {
          if (ids[idMatch[1]]) {
            issue(idx + 1, "error", "Duplicate id \"" + idMatch[1] + "\"",
              "Line " + (idx + 1) + " reuses id=\"" + idMatch[1] + "\" from line " + ids[idMatch[1]] + ". An id is a unique name for ONE element, so JavaScript will only ever find the first one.",
              "Give this element a different id, or use class=\"" + idMatch[1] + "\" if several elements should share the name.");
          } else ids[idMatch[1]] = idx + 1;
        }
        if (REVIEW_HTML_VOID.indexOf(name) === -1 && !/\/\s*$/.test(attrs)) {
          stack.push({ name: name, line: idx + 1 });
        }
      }
    }
    /* a "<" that never gets its ">" on the line */
    const lt = line.lastIndexOf("<"), gt = line.lastIndexOf(">");
    if (lt > gt && /<\s*\/?\s*[a-zA-Z]/.test(line.slice(lt))) {
      issue(idx + 1, "error", "Tag missing its closing >",
        "Line " + (idx + 1) + " starts a tag with < but never finishes it with >, so the browser cannot tell where the tag ends.",
        "Add > at the end of the tag on line " + (idx + 1) + ".");
      fixLine(idx, (fixed[idx] || "") + ">");
    }
  });
  if (stack.length) {
    const first = stack[0];
    const closers = stack.slice().reverse().map(function (t) { return "</" + t.name + ">"; });
    issue(first.line, "error", "Unclosed <" + first.name + "> tag",
      "The <" + first.name + "> opened on line " + first.line + " is never closed. The browser will guess where it ends, and its guess is often wrong, which can break your layout.",
      "Add " + closers.join(" ") + " at the end (the corrected snippet below does this for you). Remember: every opening tag needs its closing partner.");
    appends.push(closers.join("\n"));
  }
}

/* ---- CSS ---- */
function reviewCss(lines, sLines, issue, fixLine, fixed) {
  let depth = 0;
  lines.forEach(function (line, idx) {
    const s = (sLines[idx] || "").trim();
    if (!s) return;
    const opens = (s.match(/\{/g) || []).length;
    const closes = (s.match(/\}/g) || []).length;
    const inside = depth > 0;
    if (inside && opens === 0 && closes === 0) {
      if (/^[a-z-]+\s*=/.test(s)) {
        issue(idx + 1, "error", "Use : not = in CSS",
          "Line " + (idx + 1) + " uses = like JavaScript. CSS connects a property to its value with a colon.",
          "Change = to : so it reads property: value;");
        fixLine(idx, fixed[idx].replace("=", ":"));
      } else if (/^[a-z-]+\s+\S/.test(s) && s.indexOf(":") === -1) {
        issue(idx + 1, "error", "Missing colon in CSS rule",
          "Line " + (idx + 1) + " looks like a CSS rule but has no colon between the property and its value, so the browser throws the whole line away.",
          "Write it as property: value; - for example color: red;");
        fixLine(idx, fixed[idx].replace(/^(\s*[a-z-]+)\s+/, "$1: "));
      } else if (/:\s*[^;{}]+\s+[a-z-]+\s*:/.test(s)) {
        issue(idx + 1, "error", "Missing semicolon between CSS rules",
          "Line " + (idx + 1) + " squashes two rules together with no semicolon between them, so the browser cannot tell where the first value ends.",
          "Add a ; after the first value, or put each rule on its own line ending with ;");
      }
    }
    const block = s.match(/\{([^}]*)\}/);
    if (block) {
      block[1].split(";").forEach(function (decl) {
        const d = decl.trim();
        if (!d) return;
        if (/^[a-z-]+\s*=/.test(d)) {
          issue(idx + 1, "error", "Use : not = in CSS",
            "Line " + (idx + 1) + " uses = like JavaScript. CSS connects a property to its value with a colon.",
            "Change = to : so it reads property: value;");
          fixLine(idx, fixed[idx].replace(d, d.replace("=", ":")));
        } else if (/^[a-z-]+\s+\S/.test(d) && d.indexOf(":") === -1) {
          issue(idx + 1, "error", "Missing colon in CSS rule",
            "Line " + (idx + 1) + " has \"" + d + "\" with no colon between the property and its value, so the browser throws it away.",
            "Write it as property: value; - for example width: 10px;");
          fixLine(idx, fixed[idx].replace(d, d.replace(/^(\s*[a-z-]+)\s+/, "$1: ")));
        } else if (/:\s*[^;{}]+\s+[a-z-]+\s*:/.test(d)) {
          issue(idx + 1, "error", "Missing semicolon between CSS rules",
            "Line " + (idx + 1) + " squashes two rules together with no semicolon between them, so the browser cannot tell where the first value ends.",
            "Add a ; after the first value, or put each rule on its own line ending with ;");
        }
      });
    }
    depth += opens - closes;
    if (depth < 0) {
      issue(idx + 1, "error", "Extra closing } in CSS",
        "Line " + (idx + 1) + " closes a CSS block that was never opened.",
        "Delete that extra }, or add the selector and { above it.");
      depth = 0;
    }
  });
}

/* ---- shared: variables used before they exist ---- */
function reviewUndefined(lines, sLines, declared, builtins, keywords, issue, langName) {
  const reported = {};
  sLines.forEach(function (line, idx) {
    const uses = [];
    let m;
    const logRe = langName === "Python" ? /\bprint\s*\(([^)]*)\)/g : /\bconsole\.log\s*\(([^)]*)\)/g;
    while ((m = logRe.exec(line)) !== null) uses.push(m[1]);
    const retRe = /\breturn\s+([A-Za-z_$][\w$]*)\s*(?:[;+\-*/%)\]]|$)/g;
    while ((m = retRe.exec(line)) !== null) uses.push(m[1]);
    const dotRe = /(^|[^\w$.])([A-Za-z_$][\w$]*)\s*\./g;
    while ((m = dotRe.exec(line)) !== null) uses.push(m[2]);
    uses.forEach(function (chunk) {
      String(chunk).split(/[^A-Za-z0-9_$]+/).forEach(function (word) {
        if (!word || /^\d/.test(word)) return;
        if (declared[word] || builtins.indexOf(word) >= 0 || keywords.indexOf(word) >= 0) return;
        if (reported[word]) return;
        reported[word] = true;
        issue(idx + 1, "tip", "\"" + word + "\" might not exist yet",
          "Line " + (idx + 1) + " uses " + word + ", but the checker cannot find where " + word + " was created. If it really was never created, the code stops with a \"not defined\" error. (This is a hint, not a certainty - it might be created in code you did not paste.)",
          "Check the spelling of " + word + " everywhere - one different letter makes a different name. If it is new, create it first" +
          (langName === "Python" ? " with " + word + " = ... above line " + (idx + 1) + "." : " with let " + word + " = ... above line " + (idx + 1) + "."));
      });
    });
  });
}

/* ---- JavaScript ---- */
function reviewJs(lines, sLines, issue, fixLine, fixed) {
  const declared = {};
  const consts = {};
  sLines.forEach(function (line) {
    let m;
    const declRe = /\b(let|const|var)\s+([A-Za-z_$][\w$]*)/g;
    while ((m = declRe.exec(line)) !== null) {
      declared[m[2]] = true;
      if (m[1] === "const") consts[m[2]] = true;
    }
    const fnRe = /\bfunction\s+([A-Za-z_$][\w$]*)\s*\(([^)]*)\)/g;
    while ((m = fnRe.exec(line)) !== null) {
      declared[m[1]] = true;
      m[2].split(",").forEach(function (p) {
        const name = p.trim().split("=")[0].trim();
        if (/^[A-Za-z_$][\w$]*$/.test(name)) declared[name] = true;
      });
    }
    const arrowRe = /\(([^)]*)\)\s*=>/g;
    while ((m = arrowRe.exec(line)) !== null) {
      m[1].split(",").forEach(function (p) {
        const name = p.trim().split("=")[0].trim();
        if (/^[A-Za-z_$][\w$]*$/.test(name)) declared[name] = true;
      });
    }
    const catchRe = /\bcatch\s*\(\s*([A-Za-z_$][\w$]*)/g;
    while ((m = catchRe.exec(line)) !== null) declared[m[1]] = true;
  });

  lines.forEach(function (line, idx) {
    const s = sLines[idx] || "";
    /* = inside an if/while test */
    const cond = s.match(/\b(if|while)\s*\(([^)]*)\)/);
    if (cond && /(?<![=!<>+\-*/%&|^])=(?![=>])/.test(cond[2])) {
      issue(idx + 1, "error", "= assigns, === compares",
        "Line " + (idx + 1) + " uses a single = inside an " + cond[1] + " test. One = PUTS a value into a variable, so the test is almost always true and your " + cond[1] + " runs when it should not.",
        "Use === to ASK \"are these equal?\" - like if (score === 10). Keep single = only when you are setting a value, like let score = 10;");
      fixLine(idx, fixed[idx].replace(/(\b(?:if|while)\s*\([^)]*?)(?<![=!<>+\-*/%&|^])=(?![=>])/, "$1==="));
    } else if (cond && /(?<![=!<>])==(?!=)/.test(cond[2])) {
      issue(idx + 1, "tip", "Prefer === over ==",
        "Line " + (idx + 1) + " compares with ==. That works, but == secretly converts types (\"5\" == 5 is true), which causes surprising bugs.",
        "Use === instead - it only says true when the values AND types match, like if (score === 10).");
    }
    /* changing a const */
    Object.keys(consts).forEach(function (name) {
      const re = new RegExp("(^|;)\\s*" + name + "\\s*(\\+\\+|--|[-+*/%]?=(?![=>]))");
      const withoutDecl = s.replace(new RegExp("\\b(let|const|var)\\s+" + name + "\\s*=[^;]*;?"), "");
      if (re.test(withoutDecl)) {
        issue(idx + 1, "error", "Cannot change const " + name,
          "Line " + (idx + 1) + " tries to change " + name + ", but " + name + " was made with const, which means \"this never changes\". The code will stop with an error here.",
          "If " + name + " needs to change (like a score), declare it with let instead of const. If it should never change, delete this line.");
      }
    });
  });

  reviewUndefined(lines, sLines, declared,
    ["console","document","window","Math","JSON","Array","Object","String","Number","Boolean","parseInt","parseFloat","alert","prompt","setTimeout","setInterval","requestAnimationFrame","localStorage","consol","documnet","undefined","NaN","Infinity","this","event","canvas","ctx"],
    ["if","else","for","while","return","function","let","const","var","new","typeof","true","false","null","break","continue","switch","case","default","try","catch","class","extends"],
    issue, "JavaScript");
}

/* ---- Python ---- */
function reviewPython(lines, sLines, issue, fixLine, fixed) {
  const declared = {};
  sLines.forEach(function (line) {
    let m;
    const assignRe = /^\s*([A-Za-z_]\w*)\s*(?:\[[^\]]*\])?\s*[-+*/%]?=(?!=)/;
    if ((m = line.match(assignRe))) declared[m[1]] = true;
    const forRe = /\bfor\s+([A-Za-z_]\w*)\s+in\b/g;
    while ((m = forRe.exec(line)) !== null) declared[m[1]] = true;
    const defRe = /\bdef\s+([A-Za-z_]\w*)\s*\(([^)]*)\)/g;
    while ((m = defRe.exec(line)) !== null) {
      declared[m[1]] = true;
      m[2].split(",").forEach(function (p) {
        const name = p.trim().split("=")[0].trim();
        if (/^[A-Za-z_]\w*$/.test(name)) declared[name] = true;
      });
    }
    const impRe = /\b(?:import|from)\s+([A-Za-z_]\w*)/g;
    while ((m = impRe.exec(line)) !== null) declared[m[1]] = true;
    const asRe = /\bas\s+([A-Za-z_]\w*)/g;
    while ((m = asRe.exec(line)) !== null) declared[m[1]] = true;
  });

  let usesTabs = false, usesSpaces = false;
  lines.forEach(function (line, idx) {
    const s = sLines[idx] || "";
    const t = s.trim();
    if (/^\t/.test(line)) usesTabs = true;
    if (/^ {2,}\S/.test(line)) usesSpaces = true;
    if (!t) return;
    /* missing colon */
    if (/^(if|elif|else|for|while|def|class|try|except|finally|with)\b/.test(t) && !/:\s*$/.test(t)) {
      issue(idx + 1, "error", "Missing colon at the end",
        "Line " + (idx + 1) + " starts with " + t.split(/\s+/)[0] + " but does not end with a colon. In Python the colon says \"the indented block below belongs to me\" - without it, Python stops with a SyntaxError.",
        "Add : at the very end of line " + (idx + 1) + ", and make sure the lines under it are indented (4 spaces).");
      fixLine(idx, fixed[idx].replace(/\s*$/, "") + ":");
    }
    /* = inside a test */
    const cond = t.match(/^(if|elif|while)\s+(.+?):?\s*$/);
    if (cond && /(?<![=!<>+\-*/%&|^])=(?!=)/.test(cond[2])) {
      issue(idx + 1, "error", "= assigns, == compares",
        "Line " + (idx + 1) + " uses a single = inside an " + cond[1] + " test. One = PUTS a value into a variable; Python will refuse to run this.",
        "Use == to ASK \"are these equal?\" - like if score == 10:. Keep single = only when setting a value, like score = 10.");
      fixLine(idx, fixed[idx].replace(/(?<![=!<>+\-*/%&|^])=(?!=)/, "=="));
    }
    /* print without parentheses */
    if (/^print\s+[^(]/.test(t)) {
      issue(idx + 1, "error", "print needs ( ) in Python 3",
        "Line " + (idx + 1) + " uses print without parentheses, like very old Python 2. Modern Python needs print(...) with the value inside.",
        "Wrap what you want to show in parentheses: print(\"hello\") or print(score).");
      fixLine(idx, fixed[idx].replace(/^(\s*)print\s+(.+?)\s*$/, "$1print($2)"));
    }
    /* block after colon not indented */
    if (/^(if|elif|else|for|while|def|class|try|except|finally|with)\b/.test(t)) {
      const indent = line.match(/^\s*/)[0].length;
      for (let j = idx + 1; j < lines.length; j++) {
        if (!lines[j].trim()) continue;
        const nextIndent = lines[j].match(/^\s*/)[0].replace(/\t/g, "    ").length;
        if (nextIndent <= indent) {
          issue(j + 1, "error", "Indent the block under line " + (idx + 1),
            "Line " + (idx + 1) + " ends with a colon, so Python expects the next lines to be indented to show they belong to it. Line " + (j + 1) + " is not indented further, so Python does not know what belongs where (IndentationError).",
            "Indent line " + (j + 1) + " (and its block) with 4 spaces more than line " + (idx + 1) + ".");
          fixLine(j, "    " + fixed[j]);
        }
        break;
      }
    }
  });
  if (usesTabs && usesSpaces) {
    issue(1, "tip", "Tabs and spaces are mixed",
      "Your code indents some lines with Tab and others with spaces. Python treats them as different amounts, which causes confusing IndentationErrors.",
      "Pick one - 4 spaces is the usual choice - and re-indent every block the same way.");
  }

  reviewUndefined(lines, sLines, declared,
    ["print","input","len","range","int","str","float","list","dict","set","tuple","bool","abs","min","max","sum","round","type","isinstance","enumerate","zip","sorted","reversed","open","self","math","random","time","True","False","None"],
    ["if","elif","else","for","while","return","def","class","import","from","as","in","is","not","and","or","try","except","finally","with","pass","break","continue","lambda","yield","global"],
    issue, "Python");
}
