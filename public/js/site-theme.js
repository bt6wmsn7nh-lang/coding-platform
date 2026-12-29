"use strict";
/* Coding Platform site-theme.js - owner-chosen holiday/season theme.
   Chosen in the hidden admin panel (owner only), saved in this browser and
   to Firestore codingStatus/public.siteTheme so every visitor sees it once
   the rules allow admin writes there. Loaded in <head> after device.js so
   the saved theme applies before first paint.
   v2.49.0: the theme STAYS until the owner changes it. No date/season
   auto-expiry or override, ever. Local and cloud copies carry updatedAt
   and the newest owner change wins, so a stale cloud copy can no longer
   revert a theme the owner just applied (e.g. when its cloud save failed);
   that pending change is retried to the cloud on the owner's next visit. */
const SITE_THEME_KEY = "codingSiteTheme";
/* v2.44.0: every theme icon is custom-drawn SVG (no emoji). One 48x48
   drawing per key; themeIconSvg() renders it at any size, and
   themeIconDataUri() feeds the CSS card/hero icons. */
const THEME_SVG={
code:'<path d="M17 14 7 24l10 10" fill="none" stroke="#38bdf8" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M31 14l10 10-10 10" fill="none" stroke="#4ade80" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M28 9l-8 30" stroke="#facc15" stroke-width="5" stroke-linecap="round"/>',
blossom:'<g fill="#f9a8d4" stroke="#db2777" stroke-width="2"><ellipse cx="24" cy="12" rx="7" ry="9"/><ellipse cx="36" cy="21" rx="9" ry="7"/><ellipse cx="31" cy="34" rx="8" ry="7"/><ellipse cx="17" cy="34" rx="8" ry="7"/><ellipse cx="12" cy="21" rx="9" ry="7"/></g><circle cx="24" cy="24" r="6" fill="#fde047" stroke="#d97706" stroke-width="2"/>',
tulip:'<path d="M14 8c2 6 5 8 10 8s8-2 10-8c3 9 1 18-10 18S11 17 14 8Z" fill="#f472b6" stroke="#be185d" stroke-width="2"/><path d="M24 26v15" stroke="#16a34a" stroke-width="4" stroke-linecap="round"/><path d="M24 35c-7 1-11-3-12-9 6 0 10 3 12 9Zm0 2c7 1 11-3 12-9-6 0-10 3-12 9Z" fill="#4ade80"/>',
butterfly:'<g fill="#c4b5fd" stroke="#7c3aed" stroke-width="2"><ellipse cx="14" cy="17" rx="10" ry="8" transform="rotate(-25 14 17)"/><ellipse cx="34" cy="17" rx="10" ry="8" transform="rotate(25 34 17)"/><ellipse cx="15" cy="33" rx="8" ry="7" transform="rotate(25 15 33)"/><ellipse cx="33" cy="33" rx="8" ry="7" transform="rotate(-25 33 33)"/></g><rect x="21" y="13" width="6" height="24" rx="3" fill="#312e81"/><path d="M22 13c-3-5-7-7-10-7m14 7c3-5 7-7 10-7" fill="none" stroke="#312e81" stroke-width="2.5" stroke-linecap="round"/><circle cx="14" cy="18" r="3" fill="#f9a8d4"/><circle cx="34" cy="18" r="3" fill="#f9a8d4"/>',
sun:'<g stroke="#f59e0b" stroke-width="4" stroke-linecap="round"><path d="M24 3v7M24 38v7M3 24h7M38 24h7M9 9l5 5M34 34l5 5M39 9l-5 5M14 34l-5 5"/></g><circle cx="24" cy="24" r="11" fill="#fde047" stroke="#f59e0b" stroke-width="3"/><circle cx="20" cy="22" r="1.8" fill="#92400e"/><circle cx="28" cy="22" r="1.8" fill="#92400e"/><path d="M19 27c3 3 7 3 10 0" fill="none" stroke="#92400e" stroke-width="2.5" stroke-linecap="round"/>',
wave:'<path d="M3 30c6-8 12-8 18 0s12 8 18 0 5-5 6-4v14H3Z" fill="#38bdf8"/><path d="M3 20c6-8 12-8 18 0s12 8 18 0" fill="none" stroke="#0284c7" stroke-width="5" stroke-linecap="round"/><path d="M8 38c5-5 10-5 15 0s10 5 15 0" fill="none" stroke="#e0f2fe" stroke-width="3.5" stroke-linecap="round"/>',
shell:'<path d="M24 42 8 28C5 16 13 6 24 6s19 10 16 22Z" fill="#fda4af" stroke="#e11d48" stroke-width="2.5"/><path d="M24 42 14 12m10 30V8m0 34 10-30" stroke="#e11d48" stroke-width="2.5" fill="none"/><path d="M10 24c9 4 19 4 28 0" fill="none" stroke="#fff1f2" stroke-width="3"/>',
leaf:'<path d="M40 6C24 8 10 18 9 34c-1 4 1 7 5 7 16-1 26-17 26-35Z" fill="#f59e0b" stroke="#b45309" stroke-width="2.5"/><path d="M12 40C20 28 29 18 38 10" fill="none" stroke="#92400e" stroke-width="3" stroke-linecap="round"/><path d="M12 40l-5 5" stroke="#92400e" stroke-width="3.5" stroke-linecap="round"/>',
maple:'<path d="M24 3l4 10 8-6-2 10 10-2-7 8 8 3-11 4 5 8-11-4-2 10h-4l-2-10-11 4 5-8-11-4 8-3-7-8 10 2-2-10 8 6Z" fill="#ea580c" stroke="#9a3412" stroke-width="2" stroke-linejoin="round"/>',
acorn:'<path d="M12 20h24c0 12-5 20-12 24C17 40 12 32 12 20Z" fill="#d97706" stroke="#92400e" stroke-width="2.5"/><path d="M8 20c1-7 8-11 16-11s15 4 16 11Z" fill="#92400e"/><path d="M24 9c1-4 4-6 8-6" fill="none" stroke="#65a30d" stroke-width="3.5" stroke-linecap="round"/>',
snowflake:'<g stroke="#7dd3fc" stroke-width="4" stroke-linecap="round"><path d="M24 4v40M7 14l34 20M41 14 7 34"/><path d="M24 4l-6 6m6-6 6 6M24 44l-6-6m6 6 6-6M7 14l8 1M41 34l-8-1M41 14l-8 1M7 34l8-1"/></g>',
snowman:'<circle cx="24" cy="15" r="9" fill="#f8fafc" stroke="#94a3b8" stroke-width="2"/><circle cx="24" cy="35" r="12" fill="#f8fafc" stroke="#94a3b8" stroke-width="2"/><rect x="15" y="2" width="18" height="5" rx="2" fill="#1e293b"/><rect x="18" y="-2" width="12" height="8" rx="2" fill="#1e293b" transform="translate(0 4)"/><circle cx="21" cy="14" r="1.6" fill="#1e293b"/><circle cx="27" cy="14" r="1.6" fill="#1e293b"/><path d="M24 16l8 2-8 2Z" fill="#f97316"/><path d="M15 24h18l-2 6H17Z" fill="#dc2626"/><circle cx="24" cy="35" r="2" fill="#1e293b"/><circle cx="24" cy="41" r="2" fill="#1e293b"/>',
spark:'<path d="M24 3l4 15 15 6-15 6-4 15-4-15-15-6 15-6Z" fill="#fde047" stroke="#d97706" stroke-width="2" stroke-linejoin="round"/>',
fireworks:'<g stroke-width="4" stroke-linecap="round"><path d="M24 24V5M24 24l13-13M24 24h18M24 24l13 13M24 24v18M24 24 11 37M24 24H6M24 24 11 11" stroke="#f472b6"/><path d="M24 24l6-17M24 24l17-6M24 24l17 6M24 24l6 17M24 24l-6 17M24 24l-17 6M24 24l-17-6M24 24l-6-17" stroke="#38bdf8"/></g><circle cx="24" cy="24" r="5" fill="#fde047"/><g fill="#fff"><circle cx="24" cy="4" r="3"/><circle cx="43" cy="24" r="3"/><circle cx="24" cy="44" r="3"/><circle cx="5" cy="24" r="3"/></g>',
confetti:'<g><rect x="8" y="8" width="9" height="5" rx="2" fill="#f472b6" transform="rotate(30 12 10)"/><rect x="30" y="6" width="9" height="5" rx="2" fill="#38bdf8" transform="rotate(-25 34 8)"/><rect x="18" y="20" width="9" height="5" rx="2" fill="#facc15" transform="rotate(45 22 22)"/><rect x="6" y="32" width="9" height="5" rx="2" fill="#4ade80" transform="rotate(-35 10 34)"/><rect x="32" y="34" width="9" height="5" rx="2" fill="#a855f7" transform="rotate(20 36 36)"/><circle cx="40" cy="20" r="3.5" fill="#ef4444"/><circle cx="12" cy="22" r="3.5" fill="#f59e0b"/><circle cx="25" cy="40" r="3.5" fill="#ec4899"/></g>',
partyhat:'<path d="M24 6 38 40H10Z" fill="#a855f7" stroke="#7c3aed" stroke-width="2.5" stroke-linejoin="round"/><path d="M17 26h14M14 34h20" stroke="#fde047" stroke-width="4" stroke-linecap="round"/><circle cx="24" cy="6" r="5" fill="#f472b6"/><rect x="8" y="39" width="32" height="6" rx="3" fill="#38bdf8"/>',
heart:'<path d="M24 42S6 30 6 17C6 9 12 5 18 5c3 0 5 2 6 4 1-2 3-4 6-4 6 0 12 4 12 12 0 13-18 25-18 25Z" fill="#f43f5e" stroke="#be123c" stroke-width="2.5"/><path d="M14 14c1-3 4-5 7-5" fill="none" stroke="#fecdd3" stroke-width="3.5" stroke-linecap="round"/>',
shamrock:'<g fill="#22c55e" stroke="#15803d" stroke-width="2"><circle cx="24" cy="14" r="9"/><circle cx="14" cy="27" r="9"/><circle cx="34" cy="27" r="9"/></g><path d="M24 28c0 8-3 13-8 16" fill="none" stroke="#15803d" stroke-width="4" stroke-linecap="round"/>',
clover:'<g fill="#4ade80" stroke="#16a34a" stroke-width="2"><circle cx="17" cy="16" r="8"/><circle cx="31" cy="16" r="8"/><circle cx="17" cy="30" r="8"/><circle cx="31" cy="30" r="8"/></g><path d="M24 32c0 6-2 10-6 13" fill="none" stroke="#15803d" stroke-width="4" stroke-linecap="round"/>',
chick:'<ellipse cx="24" cy="27" rx="15" ry="16" fill="#fde047" stroke="#d97706" stroke-width="2.5"/><path d="M18 12c1-5 5-7 7-4 2-3 6-1 6 4" fill="none" stroke="#d97706" stroke-width="3" stroke-linecap="round"/><circle cx="18" cy="25" r="2.2" fill="#1c1917"/><circle cx="30" cy="25" r="2.2" fill="#1c1917"/><path d="M20 30h8l-4 5Z" fill="#f97316"/><ellipse cx="10" cy="32" rx="5" ry="8" fill="#facc15" transform="rotate(20 10 32)"/><ellipse cx="38" cy="32" rx="5" ry="8" fill="#facc15" transform="rotate(-20 38 32)"/>',
bunny:'<ellipse cx="17" cy="13" rx="6" ry="12" fill="#f8fafc" stroke="#94a3b8" stroke-width="2" transform="rotate(-10 17 13)"/><ellipse cx="31" cy="13" rx="6" ry="12" fill="#f8fafc" stroke="#94a3b8" stroke-width="2" transform="rotate(10 31 13)"/><ellipse cx="17" cy="14" rx="3" ry="8" fill="#f9a8d4" transform="rotate(-10 17 14)"/><ellipse cx="31" cy="14" rx="3" ry="8" fill="#f9a8d4" transform="rotate(10 31 14)"/><circle cx="24" cy="33" r="13" fill="#f8fafc" stroke="#94a3b8" stroke-width="2"/><circle cx="19" cy="31" r="2" fill="#1e293b"/><circle cx="29" cy="31" r="2" fill="#1e293b"/><ellipse cx="24" cy="36" rx="3" ry="2.2" fill="#f472b6"/><rect x="21" y="39" width="6" height="6" rx="1.5" fill="#fff" stroke="#94a3b8"/>',
egg:'<path d="M24 4c9 0 15 13 15 24 0 9-6 15-15 15S9 37 9 28C9 17 15 4 24 4Z" fill="#fbcfe8" stroke="#c026d3" stroke-width="2.5"/><path d="M11 24l6-5 6 5 6-5 6 5" fill="none" stroke="#8b5cf6" stroke-width="3.5" stroke-linejoin="round"/><circle cx="18" cy="35" r="3" fill="#fde047"/><circle cx="30" cy="35" r="3" fill="#86efac"/>',
earth:'<circle cx="24" cy="24" r="19" fill="#38bdf8" stroke="#0369a1" stroke-width="2.5"/><path d="M10 18c5-6 13-4 14 1 1 6-7 6-10 10-3 3-8-1-7-6 0-2 1-4 3-5Zm22 4c5 0 9 4 8 9-1 6-8 8-12 5-3-3 0-7 2-10 1-2 1-4 2-4Z" fill="#4ade80"/>',
sprout:'<path d="M24 44V26" stroke="#16a34a" stroke-width="4.5" stroke-linecap="round"/><path d="M24 26C24 16 17 9 6 9c0 11 7 17 18 17Zm0-4c0-9 6-15 16-15 0 10-6 15-16 15Z" fill="#4ade80" stroke="#15803d" stroke-width="2"/>',
recycle:'<g fill="none" stroke="#22c55e" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 12a15 15 0 0 1 20 3"/><path d="M39 25a15 15 0 0 1-12 15"/><path d="M13 36a15 15 0 0 1-4-17"/></g><g fill="#16a34a"><path d="M36 5l1 12-11-4Z"/><path d="M36 44 25 39l9-8Z"/><path d="M4 25l11-4-2 12Z"/></g>',
star:'<path d="M24 3l6 14 15 1-11 10 3 15-13-8-13 8 3-15L3 18l15-1Z" fill="#fde047" stroke="#d97706" stroke-width="2.5" stroke-linejoin="round"/>',
pencil:'<path d="M34 5l9 9L18 39l-12 4 4-12Z" fill="#facc15" stroke="#a16207" stroke-width="2.5" stroke-linejoin="round"/><path d="M29 10l9 9M10 34l4 4" stroke="#a16207" stroke-width="3"/><path d="M6 43l2-7 5 5Z" fill="#1c1917"/><path d="M34 5l4-2 8 8-3 3Z" fill="#f9a8d4"/>',
book:'<path d="M10 6h24a4 4 0 0 1 4 4v32H14a4 4 0 0 1-4-4Z" fill="#38bdf8" stroke="#0369a1" stroke-width="2.5"/><path d="M10 36a4 4 0 0 1 4-4h24" fill="none" stroke="#0369a1" stroke-width="2.5"/><path d="M17 15h14M17 22h10" stroke="#e0f2fe" stroke-width="3.5" stroke-linecap="round"/>',
apple:'<path d="M24 16c-3-5-12-6-16 1-5 8 2 24 9 26 3 1 5-1 7-1s4 2 7 1c7-2 14-18 9-26-4-7-13-6-16-1Z" fill="#ef4444" stroke="#b91c1c" stroke-width="2.5"/><path d="M24 15c0-5 2-8 6-10" fill="none" stroke="#92400e" stroke-width="3.5" stroke-linecap="round"/><path d="M27 8c5-4 11-3 13 1-3 5-10 5-13-1Z" fill="#4ade80"/>',
backpack:'<rect x="10" y="12" width="28" height="32" rx="9" fill="#f97316" stroke="#c2410c" stroke-width="2.5"/><path d="M18 12a6 6 0 0 1 12 0" fill="none" stroke="#c2410c" stroke-width="4"/><rect x="17" y="27" width="14" height="12" rx="4" fill="#facc15" stroke="#a16207" stroke-width="2"/><path d="M10 22h28" stroke="#c2410c" stroke-width="3"/>',
gradcap:'<path d="M24 12 46 22 24 32 2 22Z" fill="#1e293b"/><path d="M13 27v9c0 4 22 4 22 0v-9l-11 5Z" fill="#334155"/><path d="M42 24v12" stroke="#facc15" stroke-width="3.5" stroke-linecap="round"/><circle cx="42" cy="39" r="3.5" fill="#facc15"/>',
pumpkin:'<ellipse cx="24" cy="28" rx="18" ry="15" fill="#f97316" stroke="#c2410c" stroke-width="2.5"/><path d="M24 13c-1-5 2-8 6-9" fill="none" stroke="#16a34a" stroke-width="4.5" stroke-linecap="round"/><path d="M15 24l5-4 1 7Zm18 0-5-4-1 7Z" fill="#451a03"/><path d="M13 33c4 5 7 3 9 6 2-3 6-3 8 0 2-3 5-1 7-6-6 3-18 3-24 0Z" fill="#451a03"/>',
bat:'<path d="M24 18c-4-6-12-8-20-4 3 2 4 5 3 8 4-2 7-1 9 2 1-3 4-4 8-4s7 1 8 4c2-3 5-4 9-2-1-3 0-6 3-8-8-4-16-2-20 4Z" fill="#312e81"/><circle cx="20" cy="22" r="2" fill="#fde047"/><circle cx="28" cy="22" r="2" fill="#fde047"/><path d="M21 27l2 3 2-3 2 3 1-3" fill="#fff"/>',
ghost:'<path d="M12 43V24a12 12 0 0 1 24 0v19l-6-5-6 5-6-5Z" fill="#f8fafc" stroke="#94a3b8" stroke-width="2.5" stroke-linejoin="round"/><circle cx="18" cy="23" r="2.6" fill="#1e293b"/><circle cx="30" cy="23" r="2.6" fill="#1e293b"/><ellipse cx="24" cy="30" rx="3.5" ry="4.5" fill="#1e293b"/><circle cx="14" cy="29" r="3" fill="#f9a8d4" opacity=".7"/><circle cx="34" cy="29" r="3" fill="#f9a8d4" opacity=".7"/>',
turkey:'<g fill="#b45309"><ellipse cx="10" cy="22" rx="6" ry="13" transform="rotate(-35 10 22)"/><ellipse cx="17" cy="14" rx="6" ry="13" transform="rotate(-15 17 14)"/><ellipse cx="31" cy="14" rx="6" ry="13" transform="rotate(15 31 14)"/><ellipse cx="38" cy="22" rx="6" ry="13" transform="rotate(35 38 22)"/></g><ellipse cx="24" cy="33" rx="11" ry="12" fill="#92400e"/><circle cx="24" cy="20" r="7" fill="#d97706"/><circle cx="21" cy="19" r="1.6" fill="#1c1917"/><circle cx="27" cy="19" r="1.6" fill="#1c1917"/><path d="M21 22h6l-3 4Z" fill="#facc15"/><path d="M24 26c3 3 3 7 0 9-3-2-3-6 0-9Z" fill="#dc2626"/>',
pie:'<path d="M5 26h38l-5 15H10Z" fill="#d97706" stroke="#92400e" stroke-width="2.5" stroke-linejoin="round"/><ellipse cx="24" cy="24" rx="20" ry="7" fill="#f59e0b" stroke="#92400e" stroke-width="2.5"/><path d="M12 22l24 4M36 22L12 26" stroke="#b45309" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="17" r="4" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.5"/>',
tree:'<path d="M24 3l10 14h-6l9 12h-7l10 13H8l10-13h-7l9-12h-6Z" fill="#16a34a" stroke="#14532d" stroke-width="2" stroke-linejoin="round"/><rect x="21" y="41" width="6" height="6" fill="#92400e"/><circle cx="19" cy="22" r="3" fill="#ef4444"/><circle cx="29" cy="29" r="3" fill="#facc15"/><circle cx="20" cy="35" r="3" fill="#38bdf8"/><circle cx="28" cy="16" r="2.6" fill="#f472b6"/>',
santahat:'<path d="M6 3l1.6 4.4L12 9l-4.4 1.6L6 15l-1.6-4.4L0 9l4.4-1.6Z" fill="#fde047"/><path d="M43 1l1.2 3.3L47.5 5.5l-3.3 1.2L43 10l-1.2-3.3L38.5 5.5l3.3-1.2Z" fill="#f9a8d4"/><circle cx="14" cy="6" r="1.6" fill="#fbcfe8"/><circle cx="36" cy="33" r="1.5" fill="#fde047"/><defs><linearGradient id="santaRed" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff5c7a"/><stop offset=".55" stop-color="#e11d48"/><stop offset="1" stop-color="#9f1239"/></linearGradient></defs><path d="M9 38C10 23 17 11 28.5 7.5 35.5 5.4 42 9 43 15.5c.8 5.4-3.4 9-7.6 7.6-3.4-1.1-4.6-4.6-2.8-7.6C27.5 19.5 22.5 28 20 38Z" fill="url(#santaRed)" stroke="#7f1d2d" stroke-width="2.2" stroke-linejoin="round"/><path d="M32.6 15.5c-1.8 3-.6 6.5 2.8 7.6 2.6.9 5.2-.3 6.6-2.7-3.4 1-7.4-.6-9.4-4.9Z" fill="#881337" opacity=".55"/><path d="M16.5 31C18.5 21 23 13.5 29 10.5" fill="none" stroke="#ffd6dd" stroke-width="4" stroke-linecap="round" opacity=".9"/><ellipse cx="21" cy="17" rx="2.4" ry="4.6" fill="#fff1f2" opacity=".85" transform="rotate(24 21 17)"/><path d="M25 26l1.1 3 3 1.1-3 1.1L25 34.2l-1.1-3-3-1.1 3-1.1Z" fill="#fde047"/><circle cx="15" cy="35" r="1.5" fill="#fecdd3"/><circle cx="30" cy="33" r="1.3" fill="#fbcfe8"/><g fill="#fff7fb" stroke="#f0a6c0" stroke-width="1.8"><circle cx="36.5" cy="15" r="3.6"/><circle cx="44" cy="15.5" r="3.6"/><circle cx="35.5" cy="21.5" r="3.6"/><circle cx="44.5" cy="22" r="3.6"/><circle cx="40" cy="25.5" r="3.8"/><circle cx="40.2" cy="18.8" r="6.4"/></g><circle cx="37.8" cy="16.4" r="1.9" fill="#ffffff"/><circle cx="42.6" cy="21.8" r="1.7" fill="#fbcfe8"/><path d="M40.2 19.5l.9 2.4 2.4.9-2.4.9-.9 2.4-.9-2.4-2.4-.9 2.4-.9Z" fill="#f472b6"/><path d="M6.5 45.5C2.8 45.5 1.8 39.8 5.4 37.6 3.6 33.8 8 30.4 11.6 33.2c1.8-4.2 8-4.6 10.4-.8 2.8-3.8 9-3 10.2 1.4 3.8-2.6 8.6 1.2 6.8 5.23 3-.2 7-4 6.5Z" fill="#fff7fb" stroke="#e9a8c0" stroke-width="2" stroke-linejoin="round"/><path d="M9 42.5c2.5 1.6 5.5 1.6 8 0m4 1c2.8 1.6 6 1.4 8.6-.4" fill="none" stroke="#f9c6d8" stroke-width="2.4" stroke-linecap="round"/><circle cx="13" cy="36.5" r="1.6" fill="#ffffff"/><circle cx="27" cy="35.8" r="1.4" fill="#fde047"/><path d="M34.5 40l.8 2.1 2.1.8-2.1.8-.8 2.1-.8-2.1-2.1-.8 2.1-.8Z" fill="#f9a8d4"/>',
cake:'<rect x="7" y="28" width="34" height="15" rx="3" fill="#f472b6" stroke="#be185d" stroke-width="2.5"/><path d="M7 33c4 4 7-3 11 1s7-3 11 0 7-3 12-1v-5H7Z" fill="#fdf2f8"/><g stroke="#38bdf8" stroke-width="3.5" stroke-linecap="round"><path d="M16 28V17M24 28V15M32 28V17"/></g><g fill="#fde047"><ellipse cx="16" cy="13" rx="3" ry="4.5"/><ellipse cx="24" cy="11" rx="3" ry="4.5"/><ellipse cx="32" cy="13" rx="3" ry="4.5"/></g><path d="M4 45h40" stroke="#a855f7" stroke-width="3.5" stroke-linecap="round"/>',
balloon:'<ellipse cx="24" cy="18" rx="14" ry="16" fill="#ec4899" stroke="#be185d" stroke-width="2.5"/><path d="M16 9c-3 3-4 7-3 11" fill="none" stroke="#fbcfe8" stroke-width="3.5" stroke-linecap="round"/><path d="M21 34h6l-3 5Z" fill="#be185d"/><path d="M24 39c-4 3 4 5 0 8" fill="none" stroke="#64748b" stroke-width="2.5" stroke-linecap="round"/>'
};
function themeIconSvg(key,size){
  const inner=THEME_SVG[key]||THEME_SVG.spark;
  const s=size||24;
  return '<svg class="theme-svg" width="'+s+'" height="'+s
    +'" viewBox="0 0 48 48" aria-hidden="true" focusable="false">'+inner+'</svg>';
}
function themeIconDataUri(key){
  const inner=THEME_SVG[key]||THEME_SVG.spark;
  return 'url("data:image/svg+xml,'
    +encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">'+inner+'</svg>')
    +'")';
}

const SITE_THEMES = [
  {id:"normal",name:"Normal",group:"Default",icon:"code",decor:[],topper:"code",
   dark:null,light:null},
  {id:"spring",name:"Spring",group:"Season",icon:"blossom",decor:["blossom", "tulip", "butterfly"],topper:"blossom",lights:["#f9a8d4", "#4ade80", "#fde047", "#f472b6", "#86efac"],look:"Blossom topper sitting on top of the logo, flower garland with pink/green lights, falling petals",
   dark:{bg:"#0d1a14",panel:"#14261c",panel2:"#1b3325",text:"#eaf7ee",muted:"#a7c9b2",accent:"#f9a8d4",accent2:"#16a34a",border:"#2c4a36"},
   light:{bg:"#f2fbf0",panel:"#ffffff",panel2:"#e3f5df",text:"#17301f",muted:"#4c6b55",accent:"#db2777",accent2:"#16a34a",border:"#bfe3c2"}},
  {id:"summer",name:"Summer",group:"Season",icon:"sun",decor:["sun", "wave", "shell"],topper:"sun",lights:["#fbbf24", "#38bdf8", "#fb923c", "#fde047", "#22d3ee"],look:"Sun topper sitting on top of the logo, beach garland with sunny lights, falling suns and waves",
   dark:{bg:"#0a1a26",panel:"#102635",panel2:"#17364a",text:"#eaf6ff",muted:"#a5c8de",accent:"#fbbf24",accent2:"#0284c7",border:"#24506b"},
   light:{bg:"#fff8e6",panel:"#ffffff",panel2:"#e0f2fe",text:"#12303f",muted:"#4a6b7d",accent:"#d97706",accent2:"#0284c7",border:"#bae0f5"}},
  {id:"fall",name:"Fall / Autumn",group:"Season",icon:"maple",decor:["leaf", "maple", "acorn"],topper:"leaf",lights:["#fb923c", "#b45309", "#facc15", "#dc2626", "#f59e0b"],look:"Leaf topper sitting on top of the logo, autumn garland with orange lights, falling leaves",
   dark:{bg:"#1d1208",panel:"#2a1a0d",panel2:"#3a2412",text:"#fdf0e0",muted:"#d3ab84",accent:"#fb923c",accent2:"#b45309",border:"#5c3a1a"},
   light:{bg:"#fdf3e3",panel:"#ffffff",panel2:"#fde8cd",text:"#3a2410",muted:"#7d5a38",accent:"#c2410c",accent2:"#b45309",border:"#f0d3a8"}},
  {id:"winter",name:"Winter",group:"Season",icon:"snowflake",decor:["snowflake", "snowman", "spark"],topper:"snowman",lights:["#7dd3fc", "#e0f2fe", "#60a5fa", "#bae6fd", "#ffffff"],look:"Snowman topper sitting on top of the logo, icy garland with blue/white lights, falling snow",
   dark:{bg:"#0a1626",panel:"#12233c",panel2:"#1a3050",text:"#eaf4ff",muted:"#a9c4e2",accent:"#7dd3fc",accent2:"#2563eb",border:"#2a4a73"},
   light:{bg:"#eef6ff",panel:"#ffffff",panel2:"#dbeafe",text:"#12283f",muted:"#4c6a8a",accent:"#0369a1",accent2:"#2563eb",border:"#bcd7f5"}},
  {id:"newyear",name:"New Year",group:"Holiday",icon:"fireworks",decor:["fireworks", "spark", "confetti"],topper:"partyhat",lights:["#facc15", "#a78bfa", "#f472b6", "#38bdf8", "#fde047"],look:"Party topper sitting on top of the logo, party garland with gold lights, falling confetti sparks",
   dark:{bg:"#120e24",panel:"#1c1738",panel2:"#282052",text:"#f1edff",muted:"#bdb2e8",accent:"#facc15",accent2:"#7c3aed",border:"#3d2f78"},
   light:{bg:"#f4f1ff",panel:"#ffffff",panel2:"#e9e2ff",text:"#241a4a",muted:"#5f548c",accent:"#b45309",accent2:"#7c3aed",border:"#d3c6f5"}},
  {id:"valentines",name:"Valentine's Day",group:"Holiday",icon:"heart",decor:["heart", "spark", "heart"],topper:"heart",lights:["#f472b6", "#ef4444", "#f9a8d4", "#ec4899", "#fda4af"],look:"Heart topper sitting on top of the logo, heart garland with pink/red lights, falling hearts",
   dark:{bg:"#220d18",panel:"#331222",panel2:"#471a30",text:"#ffeef5",muted:"#e3a9c0",accent:"#f472b6",accent2:"#db2777",border:"#66264a"},
   light:{bg:"#fff0f5",panel:"#ffffff",panel2:"#ffe0ec",text:"#43152a",muted:"#8a4c68",accent:"#be185d",accent2:"#db2777",border:"#f5c2d8"}},
  {id:"stpatricks",name:"St. Patrick's Day",group:"Holiday",icon:"shamrock",decor:["shamrock", "clover", "spark"],topper:"shamrock",lights:["#4ade80", "#16a34a", "#facc15", "#86efac", "#22c55e"],look:"Shamrock topper sitting on top of the logo, clover garland with green/gold lights, falling clovers",
   dark:{bg:"#081a0e",panel:"#0f2a17",panel2:"#173d21",text:"#eaffef",muted:"#a3d1ae",accent:"#4ade80",accent2:"#15803d",border:"#245c33"},
   light:{bg:"#eefbf0",panel:"#ffffff",panel2:"#dcf5e0",text:"#12351c",muted:"#4c7355",accent:"#15803d",accent2:"#16a34a",border:"#b9e4c2"}},
  {id:"easter",name:"Easter",group:"Holiday",icon:"chick",decor:["chick", "tulip", "egg"],topper:"bunny",lights:["#f9a8d4", "#c4b5fd", "#fde68a", "#86efac", "#fbcfe8"],look:"Bunny topper sitting on top of the logo, pastel egg garland with soft lights, falling eggs and tulips",
   dark:{bg:"#171326",panel:"#221b3a",panel2:"#2f2650",text:"#f5f0ff",muted:"#c2b5e8",accent:"#f9a8d4",accent2:"#8b5cf6",border:"#463a73"},
   light:{bg:"#fdf4ff",panel:"#ffffff",panel2:"#f3e8ff",text:"#31204a",muted:"#6d5a8c",accent:"#c026d3",accent2:"#8b5cf6",border:"#e3cdf5"}},
  {id:"earthday",name:"Earth Day",group:"Holiday",icon:"earth",decor:["earth", "sprout", "recycle"],topper:"earth",lights:["#34d399", "#38bdf8", "#4ade80", "#facc15", "#2dd4bf"],look:"Earth topper sitting on top of the logo, leaf garland with green/blue lights, falling leaves",
   dark:{bg:"#0a1c16",panel:"#112b20",panel2:"#183c2c",text:"#eafff3",muted:"#a5d3ba",accent:"#34d399",accent2:"#059669",border:"#265c43"},
   light:{bg:"#effcf4",panel:"#ffffff",panel2:"#dcf5e6",text:"#123528",muted:"#4c7561",accent:"#047857",accent2:"#059669",border:"#b9e6cd"}},
  {id:"july4",name:"July 4th",group:"Holiday",icon:"fireworks",decor:["fireworks", "star", "fireworks"],topper:"fireworks",lights:["#ef4444", "#ffffff", "#3b82f6", "#f87171", "#93c5fd"],look:"Fireworks topper sitting on top of the logo, red/white/blue star garland and lights, falling stars",
   dark:{bg:"#0d1226",panel:"#161d3d",panel2:"#202a56",text:"#eef1ff",muted:"#aeb9e8",accent:"#f87171",accent2:"#2563eb",border:"#33428a"},
   light:{bg:"#f0f3ff",panel:"#ffffff",panel2:"#e0e7ff",text:"#1c2450",muted:"#55609c",accent:"#dc2626",accent2:"#2563eb",border:"#c3cdf5"}},
  {id:"backtoschool",name:"Back to School",group:"Holiday",icon:"backpack",decor:["pencil", "book", "apple"],topper:"gradcap",lights:["#facc15", "#65a30d", "#ef4444", "#38bdf8", "#fb923c"],look:"Graduation-cap topper sitting on top of the logo, pencil/book garland with bright lights, falling school items",
   dark:{bg:"#141a10",panel:"#1f2817",panel2:"#2c3a20",text:"#f4fbe9",muted:"#bccfa3",accent:"#facc15",accent2:"#65a30d",border:"#43582c"},
   light:{bg:"#fbfce9",panel:"#ffffff",panel2:"#eef5d8",text:"#2c3a14",muted:"#65754c",accent:"#a16207",accent2:"#65a30d",border:"#dbe8b9"}},
  {id:"halloween",name:"Halloween",group:"Holiday",icon:"pumpkin",decor:["pumpkin", "bat", "ghost"],topper:"pumpkin",lights:["#fb923c", "#a855f7", "#4ade80", "#facc15", "#7c3aed"],look:"Pumpkin topper sitting on top of the logo, pumpkin/bat garland with orange/purple lights, falling ghosts",
   dark:{bg:"#150d1f",panel:"#211331",panel2:"#2e1b45",text:"#f7edff",muted:"#c4a8e3",accent:"#fb923c",accent2:"#7c3aed",border:"#472a6b"},
   light:{bg:"#faf0ff",panel:"#ffffff",panel2:"#f0e0ff",text:"#33154a",muted:"#73548c",accent:"#c2410c",accent2:"#7c3aed",border:"#ddc2f5"}},
  {id:"thanksgiving",name:"Thanksgiving",group:"Holiday",icon:"turkey",decor:["turkey", "leaf", "pie"],topper:"turkey",lights:["#f59e0b", "#b45309", "#dc2626", "#facc15", "#92400e"],look:"Turkey topper sitting on top of the logo, harvest garland with amber lights, falling leaves and pies",
   dark:{bg:"#1f130a",panel:"#2e1d10",panel2:"#402916",text:"#fdf1e0",muted:"#dcb48c",accent:"#f59e0b",accent2:"#b45309",border:"#633f1d"},
   light:{bg:"#fdf6e9",panel:"#ffffff",panel2:"#faecd2",text:"#402a12",muted:"#82603c",accent:"#b45309",accent2:"#d97706",border:"#eed9ae"}},
  {id:"christmas",name:"Christmas",group:"Holiday",icon:"tree",decor:["snowflake", "tree", "star"],topper:"santahat",lights:["#ef4444", "#22c55e", "#facc15", "#38bdf8", "#ffffff"],look:"Anime Santa hat topper sitting on top of the logo like a Santa hat (real floppy hat, fluffy brim and pompom, sparkles), Christmas lights garland (red/green/gold/blue/white bulbs) with trees and stars, falling snow",
   dark:{bg:"#0c1a12",panel:"#13271a",panel2:"#1b3825",text:"#effff2",muted:"#a9d3b4",accent:"#f87171",accent2:"#16a34a",border:"#2c5c3a"},
   light:{bg:"#f0fdf2",panel:"#ffffff",panel2:"#dcf5e0",text:"#17301e",muted:"#4c7355",accent:"#dc2626",accent2:"#16a34a",border:"#b9e4c2"}},
  {id:"birthday",name:"Birthday",group:"Holiday",icon:"cake",decor:["cake", "balloon", "confetti"],topper:"cake",lights:["#f472b6", "#a855f7", "#38bdf8", "#facc15", "#4ade80"],look:"Cake topper sitting on top of the logo, balloon garland with rainbow lights, falling balloons and confetti",
   dark:{bg:"#1c1026",panel:"#2a183d",panel2:"#3a2256",text:"#fbeeff",muted:"#d3aee8",accent:"#f472b6",accent2:"#9333ea",border:"#55307d"},
   light:{bg:"#fdf2ff",panel:"#ffffff",panel2:"#f5e0ff",text:"#3a1a4a",muted:"#7d548c",accent:"#c026d3",accent2:"#9333ea",border:"#e8c2f5"}}
];
function siteThemeById(id){
  for(let i=0;i<SITE_THEMES.length;i++)if(SITE_THEMES[i].id===id)return SITE_THEMES[i];
  return SITE_THEMES[0];
}
function normalizeSiteTheme(id){
  return SITE_THEMES.some(function(t){return t.id===id;})?id:"normal";
}
function encodeSiteThemeDoc(themeId,now){
  return {fields:{
    siteTheme:{stringValue:normalizeSiteTheme(themeId)},
    themeUpdatedAt:{integerValue:String(typeof now==="number"?now:Date.now())}
  }};
}
function decodeSiteThemeDoc(doc){
  const rec=decodeSiteThemeRecord(doc);
  return rec?rec.id:null;
}
function decodeSiteThemeRecord(doc){
  const f=doc&&doc.fields;
  if(!f||!f.siteTheme||f.siteTheme.stringValue==null)return null;
  const ts=f.themeUpdatedAt&&f.themeUpdatedAt.integerValue!=null
    ?Number(f.themeUpdatedAt.integerValue):0;
  return {id:normalizeSiteTheme(f.siteTheme.stringValue),
    updatedAt:isFinite(ts)&&ts>0?ts:0,pending:false};
}
/* Newest owner change wins; age alone never expires a theme. A cloud copy
   with no timestamp (legacy doc) never beats a timestamped local choice. */
function resolveSiteTheme(local,cloud){
  if(!cloud)return local||null;
  if(!local)return cloud;
  return local.updatedAt>cloud.updatedAt?local:cloud;
}
let currentSiteTheme="normal";
function loadSiteThemeRecord(storage){
  try{
    const s=storage||(typeof localStorage!=="undefined"?localStorage:null);
    const raw=s?s.getItem(SITE_THEME_KEY):null;
    if(!raw)return null;
    try{
      const rec=JSON.parse(raw);
      if(rec&&typeof rec==="object"&&rec.id!=null)
        return {id:normalizeSiteTheme(rec.id),
          updatedAt:Number(rec.updatedAt)>0?Number(rec.updatedAt):0,
          pending:!!rec.pending};
    }catch(e){}
    /* legacy plain-string value from before v2.49.0 */
    return {id:normalizeSiteTheme(raw),updatedAt:0,pending:false};
  }catch(e){return null;}
}
function loadSiteTheme(storage){
  const rec=loadSiteThemeRecord(storage);
  return rec?rec.id:"normal";
}
function saveSiteTheme(themeId,storage,now,pending){
  const clean=normalizeSiteTheme(themeId);
  try{
    const s=storage||(typeof localStorage!=="undefined"?localStorage:null);
    if(s)s.setItem(SITE_THEME_KEY,JSON.stringify({id:clean,
      updatedAt:typeof now==="number"&&now>0?now:Date.now(),
      pending:!!pending}));
  }catch(e){}
  return clean;
}
/* v2.46.0 anime Santa hat topper; v2.44.0 custom SVG icons; v2.43.0: holiday topper sits ON TOP of the logo like a Santa hat
   (centered over the logo's top edge, tilted - not a corner badge),
   plus a named theme chip, a garland/lights strip under the header,
   corner clusters and (via CSS) a small icon on cards. Pure overlay:
   it sits on top of every World's own look, so World 2-100 keep their
   colors/glitch while the holiday decorations stay visible. */
function themeDecorHtml42(theme){
  const chars=(theme.decor&&theme.decor.length)?theme.decor:[theme.icon];
  let h='<span class="garland-wire" aria-hidden="true"></span>';
  for(let i=0;i<28;i++){
    const drop=Math.round(8*Math.abs(Math.sin(i/27*Math.PI*3)));
    if(i%4===2)h+='<span class="g-item" aria-hidden="true" style="margin-top:'
      +(2+drop)+'px">'+themeIconSvg(chars[(i>>2)%chars.length],17)+'</span>';
    else h+='<i class="bulb c'+(i%5)+'" aria-hidden="true" style="margin-top:'
      +(3+drop)+'px"></i>';
  }
  return h;
}
function renderThemeDecor42(theme){
  if(typeof document==="undefined"||!document.body)return;
  const ids=["theme-logo-topper","theme-logo-badge","theme-chip","theme-garland",
             "theme-garland-footer","theme-hang-l","theme-hang-r",
             "theme-corner-l","theme-corner-r"];
  if(!theme.decor||!theme.decor.length){
    ids.forEach(function(id){
      const el=document.getElementById(id);if(el)el.remove();});
    return;
  }
  const brand=document.querySelector?document.querySelector("header .brand"):null;
  const oldBadge=document.getElementById("theme-logo-badge");
  if(oldBadge)oldBadge.remove();
  if(brand&&!document.getElementById("theme-logo-topper")){
    const topper=document.createElement("span");
    topper.id="theme-logo-topper";topper.setAttribute("aria-hidden","true");
    brand.appendChild(topper);
  }
  const topper=document.getElementById("theme-logo-topper");
  if(topper){topper.innerHTML=themeIconSvg(theme.topper||theme.icon,34);
    topper.title=theme.name+" theme";}
  const header=document.querySelector?document.querySelector("header"):null;
  if(header&&brand&&!document.getElementById("theme-chip")){
    const chip=document.createElement("span");
    chip.id="theme-chip";chip.setAttribute("aria-hidden","true");
    header.insertBefore(chip,brand.nextSibling);
  }
  const chip=document.getElementById("theme-chip");
  if(chip)chip.innerHTML=themeIconSvg(theme.icon,18)+"<span>"+theme.name+"</span>";
  if(header&&!document.getElementById("theme-garland")){
    const g=document.createElement("div");
    g.id="theme-garland";g.setAttribute("aria-hidden","true");
    header.appendChild(g);
  }
  const garland=document.getElementById("theme-garland");
  if(garland&&garland.getAttribute("data-theme")!==theme.id){
    garland.innerHTML=themeDecorHtml42(theme);
    garland.setAttribute("data-theme",theme.id);
  }
  const footer=document.querySelector?document.querySelector("footer"):null;
  if(footer&&!document.getElementById("theme-garland-footer")){
    const fg=document.createElement("div");
    fg.id="theme-garland-footer";fg.setAttribute("aria-hidden","true");
    footer.insertBefore(fg,footer.firstChild);
  }
  const fgarland=document.getElementById("theme-garland-footer");
  if(fgarland&&fgarland.getAttribute("data-theme")!==theme.id){
    fgarland.innerHTML=themeDecorHtml42(theme);
    fgarland.setAttribute("data-theme",theme.id);
  }
  [["theme-hang-l",0],["theme-hang-r",1]].forEach(function(pair){
    let el=document.getElementById(pair[0]);
    if(!el){el=document.createElement("div");el.id=pair[0];
      el.setAttribute("aria-hidden","true");document.body.appendChild(el);}
    el.innerHTML=themeIconSvg(pair[1]?(theme.topper||theme.icon):theme.icon,30);
  });
  [["theme-corner-l",0],["theme-corner-r",1]].forEach(function(pair){
    let el=document.getElementById(pair[0]);
    if(!el){el=document.createElement("div");el.id=pair[0];
      el.setAttribute("aria-hidden","true");document.body.appendChild(el);}
    const chars=theme.decor;
    el.innerHTML=themeIconSvg(chars[pair[1]%chars.length],24)
      +themeIconSvg(theme.icon,26)
      +themeIconSvg(chars[(pair[1]+2)%chars.length],24);
  });
}
function applySiteTheme(themeId,persist,updatedAt,pending){
  const theme=siteThemeById(normalizeSiteTheme(themeId));
  currentSiteTheme=theme.id;
  if(persist)saveSiteTheme(theme.id,null,updatedAt,pending);
  if(typeof document==="undefined"||!document.documentElement)return theme;
  const root=document.documentElement;
  if(root.dataset)root.dataset.siteTheme=theme.id;
  const light=root.dataset&&root.dataset.theme==="light";
  const vars=light?theme.light:theme.dark;
  const names={bg:"--bg",panel:"--panel",panel2:"--panel2",text:"--text",
    muted:"--muted",accent:"--accent",accent2:"--accent2",border:"--border"};
  Object.keys(names).forEach(function(k){
    if(vars&&vars[k])root.style.setProperty(names[k],vars[k]);
    else root.style.removeProperty(names[k]);
  });
  if(theme.decor&&theme.decor.length){
    root.style.setProperty("--theme-icon-url",themeIconDataUri(theme.icon));
    root.style.setProperty("--theme-topper-url",themeIconDataUri(theme.topper||theme.icon));
    (theme.lights||[]).forEach(function(c,i){
      root.style.setProperty("--g"+(i+1),c);});
  }else{
    root.style.removeProperty("--theme-icon-url");
    root.style.removeProperty("--theme-topper-url");
    for(let i=1;i<=5;i++)root.style.removeProperty("--g"+i);
  }
  const meta=document.querySelector?document.querySelector('meta[name="theme-color"]'):null;
  if(meta&&vars)meta.setAttribute("content",vars.bg);
  /* falling decorations (pure CSS animation, pointer-events none) */
  let decor=document.getElementById?document.getElementById("site-decor"):null;
  if(!theme.decor||!theme.decor.length){if(decor)decor.remove();renderThemeDecor42(theme);return theme;}
  if(!document.body)return theme;
  renderThemeDecor42(theme);
  if(!decor){
    decor=document.createElement("div");
    decor.id="site-decor";decor.setAttribute("aria-hidden","true");
    document.body.appendChild(decor);
  }
  const chars=theme.decor;
  let h="";
  for(let i=0;i<24;i++){
    const left=((i*41)%97)+1,delay=((i*7)%12),dur=9+((i*3)%8),size=13+((i*5)%14);
    h+='<span class="decor-d'+(i%3)+'" style="left:'+left
      +'%;animation-delay:-'+delay+'s;animation-duration:'+(dur+(i%3)*4)
      +'s;font-size:'+size+'px;--sway:'+((i%2?1:-1)*(18+(i%4)*10))
      +'px">'+themeIconSvg(chars[i%chars.length],size)+'</span>';
  }
  decor.innerHTML=h;
  return theme;
}
function fetchSiteTheme(){
  if(typeof fetch==="undefined")return Promise.resolve(null);
  return fetch("https://firestore.googleapis.com/v1/projects/blox-b273c/databases/(default)/documents/codingStatus/public")
    .then(function(res){if(!res.ok)throw new Error("HTTP "+res.status);return res.json();})
    .then(function(doc){
      const cloud=decodeSiteThemeRecord(doc);
      const local=loadSiteThemeRecord();
      const winner=resolveSiteTheme(local,cloud);
      if(!winner)return null;
      if(winner===cloud){
        /* cloud is the newest owner change: adopt + cache it as-is */
        if(cloud.id!==currentSiteTheme||!local||local.pending)
          applySiteTheme(cloud.id,true,cloud.updatedAt||undefined,false);
      }else if(local.id!==currentSiteTheme){
        /* local owner change is newer (its cloud save is still pending):
           keep it - a stale cloud copy must never revert it */
        applySiteTheme(local.id,false);
      }
      return winner.id;
    }).catch(function(){return null;});
}
if(typeof document!=="undefined"&&document.documentElement){
  applySiteTheme(loadSiteTheme(),false);
  if(document.addEventListener)
    document.addEventListener("DOMContentLoaded",function(){
      applySiteTheme(currentSiteTheme,false);fetchSiteTheme();});
  /* light/dark setting flips data-theme: re-apply the matching variant */
  try{
    if(typeof MutationObserver!=="undefined")
      new MutationObserver(function(){applySiteTheme(currentSiteTheme,false);})
        .observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});
  }catch(e){}
}
