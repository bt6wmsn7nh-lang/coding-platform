"use strict";
/* Coding Platform site-config.js - owner-controlled safe site settings.
   Set from the hidden admin panel (owner only, via the Admin AI chat or
   theme picker), saved in this browser and to Firestore
   codingStatus/public so every visitor gets them once the rules allow
   admin writes there. Only safe, fixed settings live here - theme,
   announcement banner, maintenance mode, featured track, hero text.
   This can never run arbitrary code or deploy anything. */
const SITE_CONFIG_KEY = "codingSiteConfig";
const SITE_CONFIG_TRACKS = ["web", "python", "game", "chess", "3d"];
const SITE_CONFIG_DEFAULTS = {
  bannerOn: false, bannerText: "",
  maintenanceOn: false, maintenanceText: "Coding Platform is being updated. Back soon!",
  featuredTrack: "", heroText: ""
};
function normalizeSiteConfig(input) {
  const c = input && typeof input === "object" ? input : {};
  function text(v, max) {
    return String(v == null ? "" : v).replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max);
  }
  return {
    bannerOn: !!c.bannerOn,
    bannerText: text(c.bannerText, 200),
    maintenanceOn: !!c.maintenanceOn,
    maintenanceText: text(c.maintenanceText, 200) || SITE_CONFIG_DEFAULTS.maintenanceText,
    featuredTrack: SITE_CONFIG_TRACKS.indexOf(c.featuredTrack) >= 0 ? c.featuredTrack : "",
    heroText: text(c.heroText, 160)
  };
}
let currentSiteConfig = normalizeSiteConfig(null);
function loadSiteConfig(storage) {
  try {
    const s = storage || (typeof localStorage !== "undefined" ? localStorage : null);
    return normalizeSiteConfig(s ? JSON.parse(s.getItem(SITE_CONFIG_KEY) || "null") : null);
  } catch (e) { return normalizeSiteConfig(null); }
}
function saveSiteConfig(config, storage) {
  const clean = normalizeSiteConfig(config);
  try {
    const s = storage || (typeof localStorage !== "undefined" ? localStorage : null);
    if (s) s.setItem(SITE_CONFIG_KEY, JSON.stringify(clean));
  } catch (e) {}
  return clean;
}
function encodeSiteConfigDoc(config, themeId, now) {
  const c = normalizeSiteConfig(config);
  return { fields: {
    siteTheme: { stringValue: typeof normalizeSiteTheme === "function" ? normalizeSiteTheme(themeId) : "normal" },
    themeUpdatedAt: { integerValue: String(typeof now === "number" ? now : Date.now()) },
    bannerOn: { booleanValue: c.bannerOn },
    bannerText: { stringValue: c.bannerText },
    maintenanceOn: { booleanValue: c.maintenanceOn },
    maintenanceText: { stringValue: c.maintenanceText },
    featuredTrack: { stringValue: c.featuredTrack },
    heroText: { stringValue: c.heroText },
    configUpdatedAt: { integerValue: String(typeof now === "number" ? now : Date.now()) }
  } };
}
function decodeSiteConfigDoc(doc) {
  const f = doc && doc.fields;
  if (!f) return null;
  function s(k) { return f[k] && f[k].stringValue != null ? f[k].stringValue : ""; }
  function b(k) { return !!(f[k] && f[k].booleanValue); }
  if (!("bannerOn" in f) && !("maintenanceOn" in f) && !("featuredTrack" in f) && !("heroText" in f)) return null;
  return normalizeSiteConfig({
    bannerOn: b("bannerOn"), bannerText: s("bannerText"),
    maintenanceOn: b("maintenanceOn"), maintenanceText: s("maintenanceText"),
    featuredTrack: s("featuredTrack"), heroText: s("heroText")
  });
}
function applySiteConfig(config, persist) {
  const clean = normalizeSiteConfig(config);
  currentSiteConfig = clean;
  if (persist) saveSiteConfig(clean);
  if (typeof document === "undefined" || !document.body) return clean;
  /* announcement banner, right under the header */
  let banner = document.getElementById ? document.getElementById("site-banner") : null;
  if (clean.bannerOn && clean.bannerText) {
    if (!banner) {
      banner = document.createElement("div");
      banner.id = "site-banner";
      banner.setAttribute("role", "status");
      const main = document.getElementById("app");
      if (main && main.parentNode) main.parentNode.insertBefore(banner, main);
      else document.body.appendChild(banner);
    }
    banner.textContent = clean.bannerText;
    banner.hidden = false;
  } else if (banner) banner.hidden = true;
  /* maintenance mode: covers the site for visitors, never the admin
     panel route, so the owner can always get back in to turn it off */
  let maint = document.getElementById ? document.getElementById("site-maintenance") : null;
  const onAdminRoute = typeof location !== "undefined" && /adminpanelcodequest/.test(String(location.hash || ""));
  if (clean.maintenanceOn && !onAdminRoute) {
    if (!maint) {
      maint = document.createElement("div");
      maint.id = "site-maintenance";
      maint.setAttribute("role", "alertdialog");
      maint.setAttribute("aria-label", "Maintenance");
      document.body.appendChild(maint);
    }
    maint.innerHTML = "";
    const card = document.createElement("div");
    card.className = "maintenance-card";
    const h = document.createElement("h1");
    h.textContent = "🛠️ Maintenance";
    const p = document.createElement("p");
    p.textContent = clean.maintenanceText;
    const small = document.createElement("p");
    small.className = "muted";
    const a = document.createElement("a");
    a.href = "#/adminpanelcodequest";
    a.textContent = "Owner? Open the admin panel";
    small.appendChild(a);
    card.appendChild(h); card.appendChild(p); card.appendChild(small);
    maint.appendChild(card);
    maint.hidden = false;
  } else if (maint) maint.hidden = true;
  if (document.documentElement && document.documentElement.dataset) {
    document.documentElement.dataset.featuredTrack = clean.featuredTrack || "";
  }
  return clean;
}
function fetchSiteConfig() {
  if (typeof fetch === "undefined") return Promise.resolve(null);
  return fetch("https://firestore.googleapis.com/v1/projects/blox-b273c/databases/(default)/documents/codingStatus/public")
    .then(function (res) { if (!res.ok) throw new Error("HTTP " + res.status); return res.json(); })
    .then(function (doc) {
      const cfg = decodeSiteConfigDoc(doc);
      if (cfg) applySiteConfig(cfg, true);
      return cfg;
    }).catch(function () { return null; });
}
if (typeof document !== "undefined" && document.documentElement) {
  currentSiteConfig = loadSiteConfig();
  if (document.addEventListener) {
    document.addEventListener("DOMContentLoaded", function () {
      applySiteConfig(currentSiteConfig, false);
      fetchSiteConfig();
    });
    if (typeof window !== "undefined" && window.addEventListener) {
      window.addEventListener("hashchange", function () {
        applySiteConfig(currentSiteConfig, false);
      });
    }
  }
}
