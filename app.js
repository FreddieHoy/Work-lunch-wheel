(() => {
  "use strict";

  const PALETTE = Object.values({
    tomato: "#E03E2F",
    paprika: "#F07316",
    saffron: "#EAA300",
    olive: "#7C9A1F",
    avocado: "#3E8E5A",
    mint: "#1F9E8B",
    blueberry: "#2A75C4",
    indigo: "#4A52C8",
    aubergine: "#7B3FA0",
    plum: "#C0357E",
  });
  const segColor = (i, n) => {
    // the last slice borders the first, so a wrapped palette must not repeat its colour
    const clash = n > 1 && i === n - 1 && i % PALETTE.length === 0;
    return PALETTE[clash ? PALETTE.length / 2 : i % PALETTE.length];
  };
  const onColor = (hex) => {
    const r = parseInt(hex.slice(1, 3), 16) / 255,
      g = parseInt(hex.slice(3, 5), 16) / 255,
      b = parseInt(hex.slice(5, 7), 16) / 255;
    const lin = (v) =>
      v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b) > 0.42
      ? "#1A1720"
      : "#FFFFFF";
  };

  const DEFAULTS = [
    "Dishoom (worth the wait)",
    "Franco Manca",
    "Honest Burgers",
    "Padella",
    "Berenjak",
    "Koya ramen",
    "The good kebab place",
    "Sushi run",
    "Pret. Again.",
    "Big salad, big regrets",
    "Bao buns",
    "Taqueria",
    "Leftovers roulette",
    "Whatever Meril picks",
  ];

  const CREW = [
    { name: "Charlie Revett", short: "Charlie", role: "Team Lead" },
    { name: "Dimitra Zuccarelli", short: "Dimitra", role: "Plain" },
    { name: "Eric Weiss", short: "Eric", role: "Account Executive" },
    { name: "Ethel Ng", short: "Ethel", role: "Product Engineer" },
    { name: "Freddie Hoy", short: "Fred", role: "Product Engineer" },
    { name: "Imran", short: "Imran", role: "fCFO" },
    { name: "Meril Pilon", short: "Meril", role: "CTO" },
    { name: "Olly Marsters", short: "Olly", role: "Product Engineer" },
    { name: "Rosie Ollerenshaw", short: "Rosie", role: "Plain" },
    { name: "Seyoung Lee", short: "Seyoung", role: "Platform Engineer" },
  ];

  /* ---------- state ---------- */
  const store = {
    get(k, fb) {
      try {
        const v = localStorage.getItem("plw:" + k);
        return v == null ? fb : JSON.parse(v);
      } catch (e) {
        return fb;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem("plw:" + k, JSON.stringify(v));
      } catch (e) {}
    },
  };
  let ideas = store.get("ideas", DEFAULTS.slice());
  let history = store.get("history", []);
  let out = new Set(store.get("out", []));
  let soundOn = store.get("sound", true);
  let spinning = false,
    winner = null,
    lastPicker = null;
  const seated = () => CREW.filter((m) => !out.has(m.name)).length;

  const $ = (s) => document.querySelector(s);
  const el = {
    canvas: $("#wheel"),
    conf: $("#confetti"),
    hub: $("#spin"),
    input: $("#input"),
    chips: $("#chips"),
    ideacount: $("#ideacount"),
    crew: $("#crew"),
    crewcount: $("#crewcount"),
    pickout: $("#pickout"),
    log: $("#log"),
    lognote: $("#lognote"),
    logcount: $("#logcount"),
    ticket: $("#ticket"),
    tmeta: $("#tmeta"),
    tname: $("#tname"),
    tactions: $("#tactions"),
    sub: $("#stagesub"),
    pickperson: $("#pickperson"),
  };
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- sound: tiny synth, no assets ---------- */
  let actx = null;
  const audio = () => {
    if (!actx) {
      try {
        actx = new AudioContext();
      } catch (e) {}
    }
    return actx;
  };
  function wakeAudio() {
    const a = soundOn && audio();
    if (a && a.state === "suspended") a.resume();
  }
  function blip(freq, dur, type, vol) {
    if (!soundOn) return;
    const a = audio();
    if (!a) return;
    const o = a.createOscillator(),
      g = a.createGain();
    o.type = type || "triangle";
    o.frequency.value = freq;
    g.gain.setValueAtTime(vol || 0.08, a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
    o.connect(g).connect(a.destination);
    o.start();
    o.stop(a.currentTime + dur);
  }
  const tick = () => blip(1180 + Math.random() * 140, 0.05, "square", 0.045);
  function fanfare() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
      setTimeout(() => blip(f, 0.42, "triangle", 0.075), i * 88)
    );
  }

  /* ---------- wheel ---------- */
  const ctx = el.canvas.getContext("2d");
  const cctx = el.conf.getContext("2d");
  let rot = -Math.PI / 12,
    size = 520,
    bulbPhase = 0;

  function resize() {
    size = Math.max(240, el.canvas.getBoundingClientRect().width);
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    el.canvas.width = el.canvas.height = Math.round(size * dpr);
    const conf = el.conf.getBoundingClientRect();
    el.conf.width = Math.round(conf.width * dpr);
    el.conf.height = Math.round(conf.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }

  function draw() {
    const w = size,
      c = w / 2,
      R = c - w * 0.055,
      rim = w * 0.045;
    const style = getComputedStyle(document.documentElement);
    const rimCol = style.getPropertyValue("--wheel-rim").trim() || "#211D28";
    const stroke = style.getPropertyValue("--seg-stroke").trim() || "#fff";
    ctx.clearRect(0, 0, w, w);

    /* rim */
    ctx.beginPath();
    ctx.arc(c, c, R + rim * 0.62, 0, Math.PI * 2);
    ctx.fillStyle = rimCol;
    ctx.fill();

    /* chasing bulbs */
    const bulbs = 28;
    for (let i = 0; i < bulbs; i++) {
      const a = (i / bulbs) * Math.PI * 2 + rot * 0.35;
      const lit = (i + Math.floor(bulbPhase)) % 3 === 0;
      ctx.beginPath();
      ctx.arc(
        c + Math.cos(a) * (R + rim * 0.6),
        c + Math.sin(a) * (R + rim * 0.6),
        w * 0.0105,
        0,
        Math.PI * 2
      );
      ctx.fillStyle = lit
        ? style.getPropertyValue("--bulb-on").trim() || "#FFD98A"
        : style.getPropertyValue("--bulb-off").trim() || "#4A4256";
      if (lit) {
        ctx.shadowColor = "rgba(255,217,138,.85)";
        ctx.shadowBlur = w * 0.026;
      }
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    const n = ideas.length;
    if (n === 0) {
      ctx.beginPath();
      ctx.arc(c, c, R, 0, Math.PI * 2);
      ctx.fillStyle = style.getPropertyValue("--sunken").trim() || "#eee";
      ctx.fill();
      ctx.fillStyle = style.getPropertyValue("--ink-3").trim() || "#888";
      ctx.font = `600 ${Math.round(w * 0.036)}px "Martian Mono", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("EMPTY WHEEL", c, c - w * 0.13);
      return;
    }

    const seg = (Math.PI * 2) / n;
    for (let i = 0; i < n; i++) {
      const a0 = -Math.PI / 2 + i * seg + rot,
        a1 = a0 + seg;
      const fill = segColor(i, n);
      ctx.beginPath();
      ctx.moveTo(c, c);
      ctx.arc(c, c, R, a0, a1);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      if (n > 1) {
        ctx.lineWidth = Math.max(1, w * 0.0035);
        ctx.strokeStyle = stroke;
        ctx.stroke();
      }

      /* label */
      const mid = a0 + seg / 2,
        flip = Math.cos(mid) < 0;
      const maxW = R * 0.6;
      const fs = Math.max(9, Math.min(w * 0.042, seg * R * 0.55));
      ctx.save();
      ctx.translate(c, c);
      ctx.rotate(flip ? mid + Math.PI : mid);
      ctx.fillStyle = onColor(fill);
      ctx.font = `700 ${fs}px "Hanken Grotesk", sans-serif`;
      let t = ideas[i];
      if (ctx.measureText(t).width > maxW) {
        while (t.length > 3 && ctx.measureText(t + "…").width > maxW)
          t = t.slice(0, -1);
        t = t.replace(/[ ,]+$/, "") + "…";
      }
      ctx.textBaseline = "middle";
      ctx.textAlign = flip ? "left" : "right";
      ctx.fillText(t, flip ? -(R - w * 0.035) : R - w * 0.035, 0);
      ctx.restore();
    }

    /* inner ring under hub */
    ctx.beginPath();
    ctx.arc(c, c, w * 0.088, 0, Math.PI * 2);
    ctx.fillStyle = rimCol;
    ctx.fill();
  }

  const norm = (a) => ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const indexAtPointer = () =>
    ideas.length
      ? Math.floor(norm(-rot) / ((Math.PI * 2) / ideas.length)) % ideas.length
      : -1;

  function setSpinning(on) {
    spinning = on;
    el.hub.classList.toggle("spinning", on);
    el.hub.textContent = on ? "…" : "Spin";
    el.input.readOnly = on;
    renderSub();
  }

  function renderSub() {
    const n = ideas.length;
    el.sub.textContent = spinning
      ? "Consulting the wheel…"
      : n === 0
      ? "Paste some ideas in the panel to load the wheel."
      : n === 1
      ? "Add at least one more option — a wheel of one is just a decision."
      : winner
      ? "The wheel has spoken. Grab your coat."
      : "Spin the wheel. The wheel decides. No debate.";
  }

  function spin() {
    if (spinning || ideas.length < 2) return;
    el.ticket.classList.remove("reveal");
    setSpinning(true);
    wakeAudio();

    const n = ideas.length,
      seg = (Math.PI * 2) / n;
    const target = crypto.getRandomValues(new Uint32Array(1))[0] % n;
    const jitter = (Math.random() - 0.5) * seg * 0.66;
    const desired = -((target + 0.5) * seg) - jitter;
    const start = rot;
    const delta =
      norm(desired - start) +
      Math.PI * 2 * (reduced ? 1 : 5 + Math.floor(Math.random() * 3));
    const dur = reduced ? 700 : 4200 + Math.random() * 900;
    const t0 = performance.now();
    let lastIdx = indexAtPointer();

    (function frame(now) {
      const p = Math.min(1, (now - t0) / dur);
      const e = 1 - Math.pow(1 - p, 4.2);
      rot = start + delta * e;
      bulbPhase += 0.55 * (1 - e) + 0.05;
      const idx = indexAtPointer();
      if (idx !== lastIdx) {
        lastIdx = idx;
        tick();
      }
      draw();
      if (p < 1) requestAnimationFrame(frame);
      else land();
    })(t0);
  }

  function setMeta(...labels) {
    el.tmeta.replaceChildren(
      ...labels.map((label) => {
        const span = document.createElement("span");
        span.textContent = label;
        return span;
      })
    );
  }

  function land() {
    const n = ideas.length;
    winner = ideas[indexAtPointer()];
    setSpinning(false);
    const now = new Date();
    const hh =
      String(now.getHours()).padStart(2, "0") +
      ":" +
      String(now.getMinutes()).padStart(2, "0");

    el.ticket.classList.remove("empty");
    el.ticket.classList.add("reveal");
    setMeta(
      `Order ${hh}`,
      `Table for ${seated()}`,
      `1 in ${n}`,
      `${(100 / n).toFixed(1)}% odds`
    );
    el.tname.textContent = winner;
    el.tactions.hidden = false;

    history.unshift({ name: winner, at: hh, who: lastPicker });
    history = history.slice(0, 8);
    store.set("history", history);
    renderLog();
    fanfare();
    if (!reduced) confetti();
  }

  /* ---------- confetti ---------- */
  let raf = null;
  function confetti() {
    const { width: w, height: h } = el.conf.getBoundingClientRect();
    const parts = Array.from({ length: 150 }, () => ({
      x: w / 2 + (Math.random() - 0.5) * w * 0.3,
      y: h * 0.46,
      vx: (Math.random() - 0.5) * 13,
      vy: -(7 + Math.random() * 13),
      w: 4 + Math.random() * 7,
      h: 7 + Math.random() * 11,
      a: Math.random() * Math.PI,
      va: (Math.random() - 0.5) * 0.4,
      c: PALETTE[Math.floor(Math.random() * PALETTE.length)],
    }));
    cancelAnimationFrame(raf);
    const t0 = performance.now();
    let prev = t0;
    (function loop(now) {
      const dt = Math.min(32, now - prev);
      prev = now;
      const life = Math.max(0, 1 - (now - t0) / 2700);
      cctx.clearRect(0, 0, w, h);
      parts.forEach((p) => {
        p.vy += 0.42 * (dt / 16);
        p.vx *= 0.994;
        p.x += p.vx * (dt / 16);
        p.y += p.vy * (dt / 16);
        p.a += p.va;
        cctx.save();
        cctx.translate(p.x, p.y);
        cctx.rotate(p.a);
        cctx.globalAlpha = life;
        cctx.fillStyle = p.c;
        cctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        cctx.restore();
      });
      if (now - t0 < 2700) raf = requestAnimationFrame(loop);
      else cctx.clearRect(0, 0, w, h);
    })(t0);
  }

  /* ---------- ideas ---------- */
  function parse(text) {
    const seen = new Set();
    return text
      .split(/[\n,;]+/)
      .map((s) => s.trim().replace(/^[-*•]\s*/, ""))
      .filter(Boolean)
      .filter((s) => {
        const k = s.toLowerCase();
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      })
      .slice(0, 40);
  }
  function setIdeas(next, syncInput) {
    if (spinning) return;
    ideas = next;
    store.set("ideas", ideas);
    if (syncInput) el.input.value = ideas.join("\n");
    el.ideacount.textContent =
      ideas.length === 1 ? "1 on the wheel" : ideas.length + " on the wheel";
    el.hub.disabled = ideas.length < 2;
    el.canvas.setAttribute(
      "aria-label",
      ideas.length
        ? "Lunch wheel with " + ideas.length + " options: " + ideas.join(", ")
        : "Empty lunch wheel"
    );
    renderSub();
    renderChips();
    draw();
  }
  function renderChips() {
    el.chips.innerHTML = "";
    ideas.forEach((name, i) => {
      const chip = document.createElement("div");
      chip.className = "chip";
      chip.style.setProperty("--chip", segColor(i, ideas.length));
      const s = document.createElement("span");
      s.textContent = name;
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = "×";
      b.setAttribute("aria-label", "Remove " + name);
      b.onclick = () => {
        setIdeas(
          ideas.filter((_, j) => j !== i),
          true
        );
        blip(320, 0.09, "sine", 0.05);
      };
      chip.append(s, b);
      el.chips.appendChild(chip);
    });
  }

  /* ---------- crew ---------- */
  function hue(str) {
    let h = 0;
    for (const ch of str) h = (h * 31 + ch.charCodeAt(0)) % 360;
    return h;
  }
  function renderCrew() {
    el.crew.innerHTML = "";
    CREW.forEach((m) => {
      const h = hue(m.name);
      const b = document.createElement("button");
      b.type = "button";
      b.className = "member";
      b.setAttribute("aria-pressed", String(!out.has(m.name)));
      b.title =
        m.name + " — " + m.role + (out.has(m.name) ? " (sitting out)" : "");
      const av = document.createElement("div");
      av.className = "av";
      av.style.setProperty(
        "--av",
        `linear-gradient(145deg, hsl(${h} 68% 56%), hsl(${
          (h + 42) % 360
        } 72% 42%))`
      );
      av.textContent =
        m.short.slice(0, 1) +
        (m.name.split(" ")[1] ? m.name.split(" ")[1].slice(0, 1) : "");
      const nm = document.createElement("div");
      nm.className = "mname";
      nm.textContent = m.short;
      b.append(av, nm);
      b.onclick = () => {
        out.has(m.name) ? out.delete(m.name) : out.add(m.name);
        store.set("out", [...out]);
        renderCrew();
        el.pickout.textContent = out.size
          ? `${out.size} sitting out today.`
          : "Everyone's in. Big table.";
        blip(out.has(m.name) ? 280 : 520, 0.08, "sine", 0.05);
      };
      el.crew.appendChild(b);
    });
    el.crewcount.textContent = "Table for " + seated();
  }
  function highlight(member) {
    [...el.crew.children].forEach((node, i) =>
      node.classList.toggle("picked", CREW[i] === member)
    );
  }
  function pickPerson() {
    const pool = CREW.filter((m) => !out.has(m.name));
    if (!pool.length) {
      el.pickout.textContent = "Nobody's in. Sad lunch.";
      return;
    }
    wakeAudio();
    el.pickperson.disabled = true;
    const steps = reduced ? 1 : 16 + Math.floor(Math.random() * 10);
    const chosen =
      pool[crypto.getRandomValues(new Uint32Array(1))[0] % pool.length];
    let i = 0;
    (function cycle() {
      highlight(pool[i % pool.length]);
      tick();
      if (++i < steps) {
        setTimeout(cycle, 70 + i * 9);
        return;
      }
      highlight(chosen);
      lastPicker = chosen.short;
      const name = document.createElement("b");
      name.textContent = chosen.short;
      el.pickout.replaceChildren(name, " is ordering.");
      el.pickperson.disabled = false;
      blip(700, 0.3, "triangle", 0.07);
    })();
  }

  /* ---------- log ---------- */
  function renderLog() {
    el.log.innerHTML = "";
    history.forEach((h) => {
      const li = document.createElement("li");
      const t = document.createElement("time");
      t.textContent = h.at;
      const b = document.createElement("b");
      b.textContent = h.name;
      li.append(t, b);
      if (h.who) {
        const w = document.createElement("span");
        w.className = "who";
        w.textContent = h.who + " ordered";
        li.appendChild(w);
      }
      el.log.appendChild(li);
    });
    el.lognote.hidden = history.length > 0;
    el.logcount.textContent =
      history.length === 1 ? "1 spin" : history.length + " spins";
  }

  /* ---------- wiring ---------- */
  el.hub.onclick = spin;
  $("#again").onclick = spin;
  $("#knock").onclick = () => {
    if (!winner || spinning) return;
    const struck = winner;
    winner = null;
    setIdeas(
      ideas.filter((i) => i !== struck),
      true
    );
    el.ticket.classList.add("empty");
    el.tactions.hidden = true;
    setMeta("Struck off the list");
    el.tname.textContent = `"${struck}" is out. Spin for the next best thing.`;
    blip(240, 0.16, "sawtooth", 0.05);
  };
  $("#copy").onclick = async (e) => {
    if (!winner) return;
    const btn = e.currentTarget;
    const msg = `Lunch is decided: ${winner} \u{1F3A1} (table for ${seated()}${
      lastPicker ? `, ${lastPicker} is ordering` : ""
    })`;
    try {
      await navigator.clipboard.writeText(msg);
      btn.textContent = "Copied";
    } catch (err) {
      btn.textContent = "Copy blocked";
    }
    setTimeout(() => {
      btn.textContent = "Copy for Slack";
    }, 1600);
  };
  let deb;
  el.input.oninput = () => {
    clearTimeout(deb);
    deb = setTimeout(() => setIdeas(parse(el.input.value), false), 260);
  };
  $("#shuffle").onclick = () => {
    const a = ideas.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    setIdeas(a, true);
    blip(600, 0.1, "sine", 0.05);
  };
  const loadClassics = () => {
    setIdeas(DEFAULTS.slice(), true);
    blip(660, 0.12, "triangle", 0.06);
  };
  $("#reset").onclick = loadClassics;
  $("#clear").onclick = () => {
    setIdeas([], true);
    el.input.focus();
  };
  el.pickperson.onclick = pickPerson;

  const sBtn = $("#sound");
  sBtn.setAttribute("aria-pressed", String(soundOn));
  sBtn.onclick = () => {
    soundOn = !soundOn;
    store.set("sound", soundOn);
    sBtn.setAttribute("aria-pressed", String(soundOn));
    if (soundOn) blip(880, 0.12, "triangle", 0.06);
  };

  const tBtn = $("#theme");
  tBtn.onclick = () => {
    const cur = document.documentElement.getAttribute("data-theme");
    const isDark = cur
      ? cur === "dark"
      : matchMedia("(prefers-color-scheme: dark)").matches;
    const next = isDark ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    store.set("theme", next);
    draw();
  };
  const savedTheme = store.get("theme", null);
  if (savedTheme)
    document.documentElement.setAttribute("data-theme", savedTheme);

  addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target.closest("input, textarea, select")) return;
    // Space on a focused button should press that button, not spin
    if (e.code === "Space" && !e.target.closest("button")) {
      e.preventDefault();
      spin();
    }
    if (e.key === "r" || e.key === "R") loadClassics();
  });
  let resizeTimer;
  addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 120);
  });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", draw);

  /* idle bulb shimmer */
  if (!reduced)
    setInterval(() => {
      if (!spinning) {
        bulbPhase += 1;
        draw();
      }
    }, 420);

  renderCrew();
  renderLog();
  setIdeas(ideas, true);
  requestAnimationFrame(resize);
  document.fonts.ready.then(draw);
})();
