"use strict";
/* Coding Platform admin-ai.js - owner-only Admin AI command parser.
   The owner tells it what to change in plain words ("make it Christmas",
   "banner: New lessons are live!", "feature Python", "maintenance on")
   and it turns that into SAFE site settings only: theme, announcement
   banner, maintenance mode, featured track and hero text. It shows a
   preview and waits for Confirm before anything is applied, and every
   applied change can be undone. It cannot run or deploy arbitrary code,
   edit lessons, touch user accounts, or change XP - those need a real
   code update, and it says so honestly instead of pretending. */

const ADMIN_AI_EXAMPLES = [
  "Make it Christmas",
  "Banner: New lessons are live!",
  "Feature Python",
  "Turn maintenance on",
  "Hero: Learn to code, one lesson at a time",
  "Normal theme and remove the banner"
];
const ADMIN_AI_THEME_WORDS = [
  ["christmas", ["christmas", "xmas"]],
  ["halloween", ["halloween"]],
  ["thanksgiving", ["thanksgiving"]],
  ["valentines", ["valentine", "valentines", "valentine's"]],
  ["stpatricks", ["st patrick", "st. patrick", "stpatricks", "patrick"]],
  ["easter", ["easter"]],
  ["earthday", ["earth day", "earthday"]],
  ["july4", ["july 4", "july4", "fourth of july", "independence day"]],
  ["backtoschool", ["back to school", "backtoschool", "school"]],
  ["newyear", ["new year", "newyear"]],
  ["birthday", ["birthday"]],
  ["spring", ["spring"]],
  ["summer", ["summer"]],
  ["fall", ["fall", "autumn"]],
  ["winter", ["winter"]],
  ["normal", ["normal", "default", "no theme", "regular"]]
];
const ADMIN_AI_TRACK_WORDS = [
  ["web", ["website", "websites", "web", "html"]],
  ["python", ["python"]],
  ["game", ["game dev", "gamedev", "games", "game"]],
  ["chess", ["chess"]],
  ["3d", ["3d games", "3d"]]
];

function adminAiThemeName(id) {
  if (typeof siteThemeById === "function") return siteThemeById(id).name;
  return id;
}
function adminAiTrackName(id) {
  const names = { web: "Websites", python: "Python", game: "Game Dev", chess: "Chess", "3d": "3D Games" };
  return names[id] || id;
}

/* Parse one plain-English command into safe changes.
   Returns {ok:true, changes:{theme?,bannerOn?,bannerText?,maintenanceOn?,
   maintenanceText?,featuredTrack?,heroText?}, descriptions:[...]}
   or {ok:true, action:"undo"|"help"|"status"} or {ok:false,error}. */
function parseAdminAiCommand(text) {
  const raw = String(text || "").trim();
  if (!raw) return { ok: false, error: "Tell me what to change - for example \"Make it Christmas\" or \"Banner: New lessons are live!\"." };
  const low = raw.toLowerCase();

  if (/^(undo|revert|go back|take it back)\b/.test(low)) return { ok: true, action: "undo" };
  if (/^(help|what can you do|commands|options)\b/.test(low)) return { ok: true, action: "help" };
  if (/^(status|what is (on|set)|current( settings)?|show settings)\b/.test(low)) return { ok: true, action: "status" };

  /* Things this AI honestly cannot do: never fake a code deploy. */
  if (/\b(deploy|publish (the )?(code|site|update)|edit (the )?code|change (the )?(code|lessons?|xp)|add (a )?lesson|delete (a )?user|ban|unban|password|give .* xp|coins?|money|price)\b/.test(low)) {
    return { ok: false, error: "I can't do that one. I'm a safe-settings helper: I can change the theme, announcement banner, maintenance mode, featured track and hero text, with a preview before anything applies. Code changes, lessons, XP and user accounts need a real update - ask Lucy for those." };
  }

  const changes = {};
  const descriptions = [];
  /* split combined commands: "christmas theme and banner: hi" */
  const segments = raw.split(/\s+and\s+(?=(?:banner|announcement|maintenance|feature|hero|headline|theme|make|turn|remove|normal|christmas|halloween|winter|summer|spring|fall)\b)/i);

  segments.forEach(function (segment) {
    const seg = segment.trim();
    const s = seg.toLowerCase();
    let matched = false;

    /* banner text: "banner: ..." / "announcement saying ..." */
    let m = seg.match(/^(?:show\s+)?(?:an?\s+)?(?:banner|announcement)\s*(?:saying|:|-|—)?\s*(.+)$/i);
    if (m && !/^(off|on|remove|hide|clear)\b/i.test(m[1].trim())) {
      changes.bannerOn = true;
      changes.bannerText = m[1].trim().replace(/^["“]|["”]$/g, "").slice(0, 200);
      descriptions.push("Announcement banner on: \"" + changes.bannerText + "\"");
      matched = true;
    } else if (/\b(remove|hide|clear|turn off|disable)\b[^.]*\b(banner|announcement)\b/.test(s) || /\b(banner|announcement)\b[^.]*\b(off|remove|hide)\b/.test(s)) {
      changes.bannerOn = false;
      descriptions.push("Announcement banner off");
      matched = true;
    }

    /* maintenance */
    m = seg.match(/^maintenance\s*(?:mode\s*)?(?:saying|:|-|—)\s*(.+)$/i);
    if (m) {
      changes.maintenanceOn = true;
      changes.maintenanceText = m[1].trim().replace(/^["“]|["”]$/g, "").slice(0, 200);
      descriptions.push("Maintenance mode ON: \"" + changes.maintenanceText + "\" (visitors see this instead of the site; the admin panel still works)");
      matched = true;
    } else if (/\bmaintenance\b/.test(s) && /\b(on|start|enable|turn on)\b/.test(s)) {
      changes.maintenanceOn = true;
      descriptions.push("Maintenance mode ON (visitors see the maintenance screen; the admin panel still works)");
      matched = true;
    } else if (/\bmaintenance\b/.test(s) && /\b(off|end|disable|turn off|stop)\b/.test(s)) {
      changes.maintenanceOn = false;
      descriptions.push("Maintenance mode off - site open to everyone");
      matched = true;
    }

    /* hero / headline text */
    m = seg.match(/^(?:hero|headline|subtitle|tagline)\s*(?:saying|:|-|—)?\s*(.+)$/i);
    if (m && !/^(off|remove|clear|default)\b/i.test(m[1].trim())) {
      changes.heroText = m[1].trim().replace(/^["“]|["”]$/g, "").slice(0, 160);
      descriptions.push("Homepage hero text: \"" + changes.heroText + "\"");
      matched = true;
    } else if (/\b(remove|clear|reset)\b[^.]*\b(hero|headline|subtitle|tagline)\b/.test(s)) {
      changes.heroText = "";
      descriptions.push("Homepage hero text back to default");
      matched = true;
    }

    /* featured track */
    if (/\b(unfeature|remove featured|no featured|clear featured)\b/.test(s)) {
      changes.featuredTrack = "";
      descriptions.push("No featured track");
      matched = true;
    } else if (/\b(feature|featured|highlight|promote)\b/.test(s)) {
      for (let i = 0; i < ADMIN_AI_TRACK_WORDS.length; i++) {
        const id = ADMIN_AI_TRACK_WORDS[i][0], words = ADMIN_AI_TRACK_WORDS[i][1];
        if (words.some(function (w) { return s.indexOf(w) >= 0; })) {
          changes.featuredTrack = id;
          descriptions.push("Featured track: " + adminAiTrackName(id) + " (shown first in Lessons)");
          matched = true;
          break;
        }
      }
    }

    /* theme */
    if (/\b(theme|make it|look like|decorate|season|holiday)\b/.test(s) || segments.length === 1) {
      for (let i = 0; i < ADMIN_AI_THEME_WORDS.length; i++) {
        const id = ADMIN_AI_THEME_WORDS[i][0], words = ADMIN_AI_THEME_WORDS[i][1];
        if (words.some(function (w) { return s.indexOf(w) >= 0; })) {
          /* "school" alone is too weak unless theme-ish words are present */
          if (id === "backtoschool" && s.indexOf("school") >= 0 &&
              !/\b(theme|make it|back to school|decorate)\b/.test(s)) continue;
          changes.theme = id;
          descriptions.push("Site theme: " + adminAiThemeName(id));
          matched = true;
          break;
        }
      }
    }
  });

  if (!descriptions.length) {
    return { ok: false, error: "I didn't understand that as a safe site change. Try: \"Make it Halloween\", \"Banner: Double XP weekend!\", \"Feature Chess\", \"Turn maintenance on\", \"Hero: Code something cool today\", or type \"help\"." };
  }
  return { ok: true, changes: changes, descriptions: descriptions };
}

/* Apply parsed changes onto the current config+theme, returning the
   full next state {config, theme}. Pure: no DOM, no storage. */
function applyAdminAiChanges(currentConfig, currentTheme, changes) {
  const base = typeof normalizeSiteConfig === "function"
    ? normalizeSiteConfig(currentConfig) : Object.assign({}, currentConfig || {});
  const c = changes || {};
  ["bannerOn", "bannerText", "maintenanceOn", "maintenanceText", "featuredTrack", "heroText"]
    .forEach(function (k) { if (k in c) base[k] = c[k]; });
  return {
    config: typeof normalizeSiteConfig === "function" ? normalizeSiteConfig(base) : base,
    theme: c.theme ? (typeof normalizeSiteTheme === "function" ? normalizeSiteTheme(c.theme) : c.theme)
                    : (currentTheme || "normal")
  };
}
function adminAiStatusText(config, theme) {
  const c = typeof normalizeSiteConfig === "function" ? normalizeSiteConfig(config) : (config || {});
  return "Current settings: theme " + adminAiThemeName(theme || "normal") +
    "; banner " + (c.bannerOn ? "on (\"" + c.bannerText + "\")" : "off") +
    "; maintenance " + (c.maintenanceOn ? "ON" : "off") +
    "; featured track " + (c.featuredTrack ? adminAiTrackName(c.featuredTrack) : "none") +
    "; hero text " + (c.heroText ? "\"" + c.heroText + "\"" : "default") + ".";
}
const ADMIN_AI_HELP = "Tell me a change and I'll preview it first - nothing applies until you tap Confirm, and Undo reverses the last change. I can do: themes (\"Make it Christmas\", \"Winter theme\", \"Normal theme\"), announcement banner (\"Banner: New lessons are live!\" / \"Remove the banner\"), maintenance (\"Turn maintenance on\" / \"Maintenance: Back at 5pm\" / \"Turn maintenance off\"), featured track (\"Feature Python\"), hero text (\"Hero: Learn to code today\"). Combine them: \"Halloween theme and banner: Spooky lessons!\". I can't deploy code, edit lessons or touch accounts - those need a real update.";
