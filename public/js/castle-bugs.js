"use strict";
/* Coding Platform castle-bugs.js - classic script, shared scope, load order matters (see public/index.html)
   Bug Castle Break-In: a 2D game that lives under Projects. The playable code
   is the function below; CASTLE_BUGS_CODE is its source text, so the project
   card can show, copy and remix the exact code that runs. */
function castleBugsMain() {
  // ===== Bug Castle Break-In =====
  // Break the castle gate, fight the bugs inside with code bolts,
  // then debug the Bug King. Move: WASD / arrows / D-pad.
  // Shoot a code bolt: Space, X, click or tap. Restart: R.
  print("Bug Castle Break-In - break the gate, squash the bugs, debug the Bug King!");
  print("Move: WASD / arrows / D-pad. Code bolt: Space, X, click or tap.");

  var stage = 1;              // 1 gate, 2 courtyard, 3 Bug King, 4 won, 5 lost
  var frame = 0, score = 0, kills = 0, shake = 0;
  var player = { x: 90, y: 190, r: 13, hp: 10, maxHp: 10, speed: 2.6,
                 faceX: 1, faceY: 0, cool: 0, hurt: 0, rapid: 0 };
  var gate = { x: 372, y: 178, w: 34, h: 92, hp: 26, maxHp: 26 };
  var boss = null;
  var bugs = [], bolts = [], parts = [], floats = [], drops = [];
  var spawnTimer = 90, toKill = 12, banner = "", bannerT = 0;

  function say(msg) { banner = msg; bannerT = 210; }
  say("Stage 1: break the castle gate!");

  function dist(a, b) { var dx = a.x - b.x, dy = a.y - b.y; return Math.sqrt(dx * dx + dy * dy); }
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

  function spawnBug(big) {
    var side = rand(0, 2), x, y;
    if (stage === 1) { x = rand(300, 345); y = rand(80, 285); }
    else if (side === 0) { x = rand(30, 450); y = 66; }
    else if (side === 1) { x = 28; y = rand(80, 285); }
    else { x = 452; y = rand(80, 285); }
    if (Math.abs(x - player.x) < 70 && Math.abs(y - player.y) < 70) x = 452 - x;
    bugs.push({ x: x, y: y, r: big ? 17 : 12, hp: big ? 10 : 4, maxHp: big ? 10 : 4,
                speed: big ? 0.75 : 1.05, big: !!big, wob: rand(0, 60), touch: 0 });
  }
  function burst(x, y, color, n) {
    for (var i = 0; i < n; i++) parts.push({ x: x, y: y,
      vx: (Math.random() - 0.5) * 4, vy: (Math.random() - 0.5) * 4 - 1,
      life: rand(18, 38), color: color });
  }
  function floatText(x, y, msg, color) { floats.push({ x: x, y: y, msg: msg, color: color, life: 55 }); }

  function shoot(tx, ty) {
    if (player.cool > 0 || stage > 3) return;
    var dx = tx - player.x, dy = ty - player.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
    bolts.push({ x: player.x + dx / d * 16, y: player.y + dy / d * 16,
                 vx: dx / d * 6.2, vy: dy / d * 6.2, life: 70 });
    player.faceX = dx / d; player.faceY = dy / d;
    player.cool = player.rapid > 0 ? 7 : 15;
  }
  function shootAuto() {
    var best = null, bd = 300;
    bugs.forEach(function (b) { var d = dist(player, b); if (d < bd) { bd = d; best = b; } });
    if (boss && dist(player, boss) < bd) best = boss;
    if (!best && stage === 1) best = { x: gate.x, y: gate.y };
    if (best) shoot(best.x, best.y);
    else shoot(player.x + player.faceX * 60, player.y + player.faceY * 60);
  }
  onClick(function () {
    if (stage > 3) { restart(); return; }
    shoot(mouse.x, mouse.y);
  });

  function restart() {
    stage = 1; frame = 0; score = 0; kills = 0; shake = 0;
    player = { x: 90, y: 190, r: 13, hp: 10, maxHp: 10, speed: 2.6,
               faceX: 1, faceY: 0, cool: 0, hurt: 0, rapid: 0 };
    gate.hp = gate.maxHp; boss = null;
    bugs = []; bolts = []; parts = []; floats = []; drops = [];
    spawnTimer = 90; toKill = 12;
    say("Stage 1: break the castle gate!");
  }

  function hurtPlayer(dmg) {
    if (player.hurt > 0 || stage > 3) return;
    player.hp -= dmg; player.hurt = 55; shake = 7;
    burst(player.x, player.y, "#f87171", 10);
    floatText(player.x, player.y - 24, "-" + dmg + " HP", "#fca5a5");
    if (player.hp <= 0) { stage = 5; say("The bugs crashed your code!"); }
  }
  function killBug(b) {
    kills++; score += b.big ? 50 : 20;
    burst(b.x, b.y, b.big ? "#a78bfa" : "#4ade80", b.big ? 22 : 13);
    floatText(b.x, b.y - 18, b.big ? "+50 DEBUG!" : "+20 fixed!", "#bbf7d0");
    if (Math.random() < 0.28) drops.push({ x: b.x, y: b.y,
      kind: Math.random() < 0.55 ? "heart" : "star", life: 600 });
    if (stage === 2 && kills >= toKill) startBoss();
  }
  function startBoss() {
    stage = 3; bugs = [];
    boss = { x: 390, y: 130, r: 30, hp: 72, maxHp: 72, speed: 0.62,
             wob: 0, touch: 0, chargeT: 260, vx: 0, vy: 0, spawnT: 420 };
    player.x = 80; player.y = 210;
    say("Stage 3: debug the BUG KING!");
    print("The Bug King appears! Dodge his charge, keep shooting code bolts.");
  }

  function update() {
    frame++;
    if (bannerT > 0) bannerT--;
    if (shake > 0) shake--;
    if (keys.r && stage > 3) restart();
    if (stage > 3) { updateFx(); return; }

    // --- move the coder knight ---
    var mx = 0, my = 0;
    if (keys.ArrowLeft || keys.a) mx -= 1;
    if (keys.ArrowRight || keys.d) mx += 1;
    if (keys.ArrowUp || keys.w) my -= 1;
    if (keys.ArrowDown || keys.s) my += 1;
    if (mx || my) {
      var ml = Math.sqrt(mx * mx + my * my);
      player.x += mx / ml * player.speed;
      player.y += my / ml * player.speed;
      player.faceX = mx / ml; player.faceY = my / ml;
    }
    player.x = clamp(player.x, 22, stage === 1 ? 322 : 458);
    player.y = clamp(player.y, 66, 296);
    if (player.cool > 0) player.cool--;
    if (player.hurt > 0) player.hurt--;
    if (player.rapid > 0) player.rapid--;
    if (keys[" "] || keys.x || keys.z || keys.j) shootAuto();

    // --- spawn bugs ---
    spawnTimer--;
    if (stage === 1 && spawnTimer <= 0 && bugs.length < 3) { spawnBug(false); spawnTimer = 190; }
    if (stage === 2 && spawnTimer <= 0 && bugs.length < 5) {
      spawnBug(kills > 5 && Math.random() < 0.3); spawnTimer = 130;
    }

    // --- bugs chase you ---
    bugs.forEach(function (b) {
      b.wob++;
      var d = dist(b, player) || 1;
      b.x += (player.x - b.x) / d * b.speed + Math.sin(b.wob / 9) * 0.35;
      b.y += (player.y - b.y) / d * b.speed + Math.cos(b.wob / 11) * 0.35;
      if (b.touch > 0) b.touch--;
      if (d < b.r + player.r && b.touch <= 0) { hurtPlayer(1); b.touch = 70; }
    });

    // --- Bug King ---
    if (boss) {
      boss.wob++;
      if (boss.touch > 0) boss.touch--;
      boss.chargeT--; boss.spawnT--;
      if (boss.chargeT === 45) floatText(boss.x, boss.y - 46, "CHARGING!", "#fca5a5");
      if (boss.chargeT <= 0) {
        var bd = dist(boss, player) || 1;
        boss.vx = (player.x - boss.x) / bd * 4.4;
        boss.vy = (player.y - boss.y) / bd * 4.4;
        boss.chargeT = 300;
      }
      if (Math.abs(boss.vx) > 0.1 || Math.abs(boss.vy) > 0.1) {
        boss.x += boss.vx; boss.y += boss.vy;
        boss.vx *= 0.94; boss.vy *= 0.94;
      } else {
        var d2 = dist(boss, player) || 1;
        boss.x += (player.x - boss.x) / d2 * boss.speed;
        boss.y += (player.y - boss.y) / d2 * boss.speed;
      }
      boss.x = clamp(boss.x, 40, 440); boss.y = clamp(boss.y, 84, 282);
      if (boss.spawnT <= 0 && bugs.length < 3) { spawnBug(false); boss.spawnT = 460; }
      if (dist(boss, player) < boss.r + player.r && boss.touch <= 0) {
        hurtPlayer(2); boss.touch = 80;
      }
    }

    // --- code bolts fly and hit ---
    bolts = bolts.filter(function (bolt) {
      bolt.x += bolt.vx; bolt.y += bolt.vy; bolt.life--;
      if (bolt.life <= 0 || bolt.x < 0 || bolt.x > W || bolt.y < 40 || bolt.y > H) return false;
      if (stage === 1 && Math.abs(bolt.x - gate.x) < gate.w / 2 + 4 &&
          Math.abs(bolt.y - gate.y) < gate.h / 2) {
        gate.hp -= 2; shake = Math.max(shake, 3);
        burst(bolt.x, bolt.y, "#fbbf24", 7);
        floatText(gate.x - 34, gate.y - 58, "GATE " + Math.max(0, gate.hp), "#fde68a");
        if (gate.hp <= 0) {
          stage = 2; bugs = []; spawnTimer = 60;
          player.x = 70; player.y = 200; score += 100;
          say("Gate smashed! Stage 2: clear the courtyard!");
          print("You broke into the castle! Fix " + toKill + " bugs in the courtyard.");
          burst(gate.x, gate.y, "#f59e0b", 34);
        }
        return false;
      }
      for (var i = 0; i < bugs.length; i++) {
        if (dist(bolt, bugs[i]) < bugs[i].r + 7) {
          bugs[i].hp -= 2;
          burst(bolt.x, bolt.y, "#7dd3fc", 6);
          if (bugs[i].hp <= 0) { var dead = bugs[i]; bugs.splice(i, 1); killBug(dead); }
          return false;
        }
      }
      if (boss && dist(bolt, boss) < boss.r + 7) {
        boss.hp -= 2; burst(bolt.x, bolt.y, "#c4b5fd", 8);
        if (boss.hp <= 0) {
          score += 500; stage = 4; bugs = [];
          burst(boss.x, boss.y, "#facc15", 46);
          say("BUG KING DEBUGGED - castle saved!");
          print("You win! Score " + score + " - press R or tap to play again.");
          boss = null;
        }
        return false;
      }
      return true;
    });

    // --- pickups ---
    drops = drops.filter(function (dr) {
      dr.life--;
      if (dr.life <= 0) return false;
      if (dist(dr, player) < 24) {
        if (dr.kind === "heart") {
          player.hp = Math.min(player.maxHp, player.hp + 3);
          floatText(player.x, player.y - 26, "+3 HP", "#fda4af");
        } else {
          player.rapid = 480;
          floatText(player.x, player.y - 26, "RAPID CODE!", "#fde68a");
        }
        score += 10;
        return false;
      }
      return true;
    });
    updateFx();
  }
  function updateFx() {
    parts = parts.filter(function (p) {
      p.x += p.vx; p.y += p.vy; p.vy += 0.12; p.life--;
      return p.life > 0;
    });
    floats = floats.filter(function (f) { f.y -= 0.55; f.life--; return f.life > 0; });
  }

  // ---------- drawing ----------
  function tower(x, top, h) {
    rect(x, top, 52, h, "#475569");
    rect(x - 4, top - 12, 60, 14, "#334155");
    for (var i = 0; i < 4; i++) rect(x - 2 + i * 16, top - 24, 10, 13, "#334155");
    rect(x + 18, top + 26, 15, 22, "#fbbf24");           // lit window
    rect(x + 23, top + 26, 4, 22, "#92400e");
    ctx.fillStyle = "#dc2626";                            // flag
    ctx.beginPath(); ctx.moveTo(x + 26, top - 24);
    ctx.lineTo(x + 26, top - 44); ctx.lineTo(x + 48, top - 34);
    ctx.closePath(); ctx.fill();
    rect(x + 24, top - 46, 3, 24, "#1f2937");
  }
  function drawCastle() {
    clear(stage === 1 ? "#172554" : "#1e1b4b");
    circle(428, 66, 17, "#fef9c3"); circle(420, 60, 14, stage === 1 ? "#172554" : "#1e1b4b");
    for (var i = 0; i < 26; i++) circle((i * 67) % 470 + 5, 48 + (i * 29) % 46, 1.6, "#e0e7ff");
    rect(0, 252, W, 68, stage === 1 ? "#14532d" : "#3f3f46");
    rect(0, 252, W, 7, stage === 1 ? "#22c55e" : "#71717a");
    if (stage === 1) {
      tower(348, 84, 190); tower(424, 64, 210);
      rect(348, 128, 132, 146, "#64748b");                // castle wall
      for (var r = 0; r < 5; r++) for (var c = 0; c < 5; c++)
        rect(354 + c * 26 + (r % 2) * 12, 138 + r * 27, 20, 4, "#475569");
      // the gate you have to break
      var cracked = gate.hp <= gate.maxHp / 2;
      rect(gate.x - gate.w / 2, gate.y - gate.h / 2, gate.w, gate.h, cracked ? "#78350f" : "#92400e");
      for (var g = 0; g < 4; g++) rect(gate.x - gate.w / 2 + 3 + g * 8, gate.y - gate.h / 2, 3, gate.h, "#451a03");
      rect(gate.x - gate.w / 2, gate.y - 26, gate.w, 6, "#1f2937");
      rect(gate.x - gate.w / 2, gate.y + 20, gate.w, 6, "#1f2937");
      circle(gate.x, gate.y, 7, "#facc15");
      text("</>", gate.x - 11, gate.y + 5, "#451a03", 12);
      if (cracked) {
        ctx.strokeStyle = "#451a03"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(gate.x - 12, gate.y - 40);
        ctx.lineTo(gate.x - 2, gate.y - 12); ctx.lineTo(gate.x - 10, gate.y + 16);
        ctx.lineTo(gate.x + 2, gate.y + 42); ctx.stroke();
      }
      rect(30, 214, 8, 42, "#78350f"); circle(34, 202, 24, "#166534"); circle(20, 218, 16, "#15803d");
      rect(238, 226, 7, 32, "#78350f"); circle(241, 216, 19, "#166534");
    } else {
      tower(6, 70, 120); tower(422, 70, 120);
      rect(0, 116, 64, 140, "#52525b"); rect(416, 116, 64, 140, "#52525b");
      rect(190, 56, 100, 66, "#52525b");                  // throne wall
      rect(222, 76, 36, 46, "#7c2d12");
      text("BUG", 226, 96, "#fdba74", 13); text("KING", 224, 112, "#fdba74", 13);
      circle(120, 150, 5, "#f59e0b"); circle(360, 150, 5, "#f59e0b");  // torches
      rect(117, 154, 6, 18, "#78350f"); rect(357, 154, 6, 18, "#78350f");
      for (var t = 0; t < 7; t++) rect(76 + t * 50, 262, 34, 4, "#52525b");
    }
  }
  function drawBug(b, king) {
    var legSwing = Math.sin(b.wob / 4) * 5;
    ctx.strokeStyle = "#14532d"; ctx.lineWidth = king ? 5 : 3;
    for (var i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.moveTo(b.x - b.r * 0.7, b.y + i * b.r * 0.45);
      ctx.lineTo(b.x - b.r - 7, b.y + i * b.r * 0.45 + legSwing); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(b.x + b.r * 0.7, b.y + i * b.r * 0.45);
      ctx.lineTo(b.x + b.r + 7, b.y + i * b.r * 0.45 - legSwing); ctx.stroke();
    }
    circle(b.x, b.y, b.r, king ? "#7c3aed" : (b.big ? "#9333ea" : "#22c55e"));
    circle(b.x, b.y - b.r * 0.25, b.r * 0.62, king ? "#5b21b6" : (b.big ? "#6b21a8" : "#15803d"));
    rect(b.x - 2, b.y - b.r, 4, b.r * 1.5, king ? "#4c1d95" : "#14532d");
    var look = player.x < b.x ? -2.5 : 2.5;
    circle(b.x - b.r * 0.34, b.y - b.r * 0.42, b.r * 0.24, "white");
    circle(b.x + b.r * 0.34, b.y - b.r * 0.42, b.r * 0.24, "white");
    circle(b.x - b.r * 0.34 + look, b.y - b.r * 0.42, b.r * 0.11, "#111827");
    circle(b.x + b.r * 0.34 + look, b.y - b.r * 0.42, b.r * 0.11, "#111827");
    text(";", b.x - 3, b.y + b.r * 0.62, "#ecfccb", king ? 22 : 15);
    if (king) {
      ctx.fillStyle = "#facc15";
      ctx.beginPath();
      ctx.moveTo(b.x - 20, b.y - b.r - 2); ctx.lineTo(b.x - 20, b.y - b.r - 18);
      ctx.lineTo(b.x - 7, b.y - b.r - 7); ctx.lineTo(b.x, b.y - b.r - 22);
      ctx.lineTo(b.x + 7, b.y - b.r - 7); ctx.lineTo(b.x + 20, b.y - b.r - 18);
      ctx.lineTo(b.x + 20, b.y - b.r - 2); ctx.closePath(); ctx.fill();
    }
    if (b.hp < b.maxHp && !king) {
      rect(b.x - b.r, b.y - b.r - 11, b.r * 2, 5, "#450a0a");
      rect(b.x - b.r, b.y - b.r - 11, b.r * 2 * Math.max(0, b.hp) / b.maxHp, 5, "#4ade80");
    }
  }
  function drawPlayer() {
    if (player.hurt > 0 && Math.floor(frame / 4) % 2 === 0) return;  // blink
    var bob = Math.sin(frame / 7) * 1.6;
    circle(player.x, player.y + 15, 12, "rgba(0,0,0,.30)");
    rect(player.x - 10, player.y - 2 + bob, 20, 18, "#2563eb");       // hoodie
    rect(player.x - 10, player.y + 10 + bob, 20, 6, "#1d4ed8");
    circle(player.x, player.y - 10 + bob, 10, "#fbbf24");             // head
    ctx.fillStyle = "#1e3a8a";                                        // hood
    ctx.beginPath(); ctx.arc(player.x, player.y - 12 + bob, 11, Math.PI, 0); ctx.fill();
    var ex = player.faceX * 3;
    circle(player.x - 3.5 + ex, player.y - 10 + bob, 1.8, "#111827");
    circle(player.x + 3.5 + ex, player.y - 10 + bob, 1.8, "#111827");
    text("</>", player.x - 11, player.y + 10 + bob, "#dbeafe", 11);
    // code wand in the facing direction
    var wx = player.x + player.faceX * 18, wy = player.y + player.faceY * 18 + bob;
    ctx.strokeStyle = "#f59e0b"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(player.x, player.y + 4 + bob); ctx.lineTo(wx, wy); ctx.stroke();
    circle(wx, wy, player.cool > 8 ? 6 : 4, "#7dd3fc");
  }
  function bar(x, y, w, frac, color, label) {
    rect(x, y, w, 13, "rgba(2,6,23,.72)");
    rect(x + 2, y + 2, (w - 4) * clamp(frac, 0, 1), 9, color);
    text(label, x + 6, y + 11, "white", 10);
  }
  function draw() {
    ctx.save();
    if (shake > 0) ctx.translate(rand(-shake, shake), rand(-shake, shake));
    drawCastle();
    drops.forEach(function (dr) {
      var bobY = Math.sin((frame + dr.x) / 8) * 3;
      if (dr.kind === "heart") {
        circle(dr.x - 5, dr.y + bobY, 6, "#ef4444"); circle(dr.x + 5, dr.y + bobY, 6, "#ef4444");
        ctx.fillStyle = "#ef4444"; ctx.beginPath();
        ctx.moveTo(dr.x - 10, dr.y + 2 + bobY); ctx.lineTo(dr.x + 10, dr.y + 2 + bobY);
        ctx.lineTo(dr.x, dr.y + 14 + bobY); ctx.closePath(); ctx.fill();
      } else text("*", dr.x - 6, dr.y + 8 + bobY, "#facc15", 26);
    });
    bugs.forEach(function (b) { drawBug(b, false); });
    if (boss) drawBug(boss, true);
    drawPlayer();
    bolts.forEach(function (bolt) {
      circle(bolt.x, bolt.y, 8, "rgba(56,189,248,.35)");
      text("</>", bolt.x - 10, bolt.y + 5, "#e0f2fe", 13);
    });
    parts.forEach(function (p) { circle(p.x, p.y, 3, p.color); });
    floats.forEach(function (f) { text(f.msg, f.x - 22, f.y, f.color, 13); });
    ctx.restore();

    // HUD
    rect(0, 0, W, 42, "rgba(2,6,23,.82)");
    text("BUG CASTLE", 10, 18, "#facc15", 14);
    text("Score " + score, 10, 35, "#e0e7ff", 12);
    bar(112, 8, 118, player.hp / player.maxHp, "#ef4444",
        "HP " + Math.max(0, player.hp) + "/" + player.maxHp);
    if (player.rapid > 0) text("RAPID CODE!", 112, 36, "#fde68a", 11);
    if (stage === 1) bar(244, 8, 150, gate.hp / gate.maxHp, "#f59e0b",
        "GATE HP " + Math.max(0, gate.hp));
    else if (stage === 2) bar(244, 8, 150, kills / toKill, "#4ade80",
        "BUGS FIXED " + kills + "/" + toKill);
    else if (stage === 3 && boss) bar(244, 8, 150, boss.hp / boss.maxHp, "#a78bfa",
        "BUG KING " + Math.max(0, boss.hp));
    text("Stage " + Math.min(stage, 3) + "/3", 404, 20, "#e0e7ff", 12);
    if (bannerT > 0 && stage <= 3) {
      rect(52, 48, 376, 30, "rgba(2,6,23,.78)");
      ctx.textAlign = "center";
      text(banner, W / 2, 68, "#fef08a", 16);
      ctx.textAlign = "left";
    }
    text("WASD/arrows move - Space/click/tap: code bolt", 92, 314, "rgba(255,255,255,.85)", 11);
    if (stage > 3) {
      rect(70, 92, 340, 132, "rgba(2,6,23,.88)");
      ctx.textAlign = "center";
      text(stage === 4 ? "CASTLE SAVED!" : "GAME OVER", W / 2, 132,
           stage === 4 ? "#4ade80" : "#f87171", 30);
      text(stage === 4 ? "You debugged the Bug King!" : "The bugs crashed your code...",
           W / 2, 158, "#e0e7ff", 15);
      text("Score " + score + " - bugs fixed " + kills, W / 2, 182, "#fde68a", 15);
      text("Press R or tap to play again", W / 2, 206, "white", 14);
      ctx.textAlign = "left";
    }
  }

  loop(function () { update(); draw(); });
}
const CASTLE_BUGS_CODE =
  "// Bug Castle Break-In - a 2D game made with code\n" +
  "// Move: WASD / arrows / D-pad. Shoot code bolts: Space, X, click or tap.\n" +
  "(" + castleBugsMain.toString() + ")();\n";
