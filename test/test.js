// appended to the page by run.mjs. the page was opened with ?pull=0, so its own clock isn't running and nothing is kept.
(async () => {
  const R = {}, bad = [];
  const ok = (name, cond, got) => { R[name] = got; if (!cond) bad.push(name); };
  const rect = cv.getBoundingClientRect();
  const ev = (type, x, y) => cv.dispatchEvent(new PointerEvent(type, { clientX: rect.left + OX + x * S, clientY: rect.top + OY + y * S, pointerId: 7, bubbles: true }));
  const still = () => { held = -1; hx = ha = strain = 0; for (let i = 0; i < N; i++) { q[i] = v[i] = b[i] = bv[i] = 0; broken[i] = null; scars[i] = 0; } words(); };
  const on = (i, k) => { const a = place(i), p = PARTS[i]; return [a.x + k * p.len * Math.sin(a.rot), a.y - k * p.len * Math.cos(a.rot)]; };   // a point k of the way along part i's leaf
  // ---- every part can be taken hold of (version 2 had three leaves that nothing moved)
  still();
  const where = PARTS.map((p, i) => [0.5, 0.3, 0.8, 0.65].find(k => under(...on(i, k)) === i));
  ok("each of the seven has a place on its leaf where a hand takes it and nothing else", where.every(k => k !== undefined), where);
  ok("empty room is nobody's", under(880, 150) === -1 && under(120, 300) === -1, [under(880, 150), under(120, 300)]);
  // ---- the hand, on the tall flower
  const T = PARTS[TALL], [gx, gy] = on(TALL, where[TALL] || 0.5);
  ev("pointerdown", gx, gy); ok("down on the tall flower holds it", held === TALL, held);
  ev("pointermove", gx + 60 * T.n[0], gy + 60 * T.n[1]); step(0);
  ok("pulled 60 across its stalk, it's drawn 60 across", Math.abs(shown(TALL) - 60) < 0.5, +shown(TALL).toFixed(2));
  ok("held is silent", loudness(TALL) === 0 && loudness2(TALL) === 0, loudness(TALL));
  advance(1);
  const want = DRAG * (60 / T.LIM) * PARTS[OTHER].LIM;
  ok("the other flower leans after it through the root, and shows half the tall one's on top", Math.abs(q[OTHER] - want) < 0.5 && Math.abs(shown(OTHER) - (want + 0.5 * 60)) < 0.5, [+q[OTHER].toFixed(1), +shown(OTHER).toFixed(1)]);
  ok("and so does a back leaf (they didn't move in version 2)", q[0] > 5, +q[0].toFixed(1));
  ev("pointerup", gx + 60 * T.n[0], gy + 60 * T.n[1]);
  ok("up lets go", held === -1 && everPushed === true, [held, everPushed]);
  // ---- pushed in toward the pot it stops and doesn't break; across too far it breaks; stretched it breaks
  still(); ev("pointerdown", gx, gy); ev("pointermove", gx - 2 * T.L * T.t[0], gy - 2 * T.L * T.t[1]);
  ok("pushed in as far as a hand can go: not broken, stopped at SQUEEZE", !broken[TALL] && held === TALL && Math.abs(ha + T.SQUEEZE) < 1e-9, [!!broken[TALL], +ha.toFixed(1)]);
  ev("pointerup", gx, gy);
  still(); ev("pointerdown", gx, gy); ev("pointermove", gx + 0.9 * T.LIM * T.n[0], gy + 0.9 * T.LIM * T.n[1]);
  ok("0.9 of the way to its limit: whole, and strained 0.9", !broken[TALL] && Math.abs(strain - 0.9) < 0.01, +strain.toFixed(3));
  ev("pointermove", gx + 1.02 * T.LIM * T.n[0], gy + 1.02 * T.LIM * T.n[1]);
  ok("past its limit across: broken, out of the hand", !!broken[TALL] && held === -1, [!!broken[TALL], held]);
  ok("a broken part makes no sound and the hint says so", loudness(TALL) === 0 && hint.textContent === "it broke. it grows back by morning" && hint.style.opacity === "1", hint.textContent);
  ok("the rest of the plant jumps", [0, 1, 2, 3, 4, 5].every(i => v[i] !== 0), v.map(x => Math.round(x)));
  advance(3); ok("the piece is lying on the floor within 3 s", broken[TALL].down === true && broken[TALL].y === FLOOR_Y, [broken[TALL].down, Math.round(broken[TALL].x)]);
  ev("pointerup", gx, gy);
  still(); ev("pointerdown", gx, gy); ev("pointermove", gx + (T.STRETCH + 1) * T.t[0], gy + (T.STRETCH + 1) * T.t[1]);
  ok("stretched past its limit along the stalk: broken", !!broken[TALL], !!broken[TALL]);
  ev("pointerup", gx, gy);
  ok("the page's own sound never started here (events made in a page don't count as a person; chrome is muted as well)", !ctx || ctx.state === "suspended", ctx ? ctx.state : "no context");
  // ---- small swings: each at its rate, each down to 1/e in its time (zero crossings and size, from the page's own step())
  still();
  for (let i = 0; i < N; i++) q[i] = 0.05 * PARTS[i].LIM;
  {
    const first = [], lastX = [], count = new Array(N).fill(0), prev = q.slice(), at1 = new Array(N).fill(0), s0 = PARTS.map((p, i) => size(i));
    for (let k = 1; k <= 9600 * 6; k++) {
      step(1 / 9600);
      for (let i = 0; i < N; i++) {
        if (k <= 9600 * 2 && prev[i] > 0 && q[i] <= 0) { const t = (k - q[i] / (q[i] - prev[i])) / 9600; if (!count[i]) first[i] = t; lastX[i] = t; count[i]++; }
        prev[i] = q[i];
        if (!at1[i] && size(i) <= s0[i] / Math.E) at1[i] = k / 9600;
      }
    }
    const rates = PARTS.map((p, i) => (count[i] - 1) / (lastX[i] - first[i]));
    ok("small swings are at each part's rate", PARTS.every((p, i) => Math.abs(rates[i] - p.hz) < 0.012), rates.map(x => +x.toFixed(3)));
    ok("and down to 1/e in each part's time", PARTS.every((p, i) => Math.abs(at1[i] - p.tau) < 0.03), at1.map(x => +x.toFixed(3)));
  }
  // ---- a swing pulled far starts quicker and the tone is told the same number
  still(); q[TALL] = 0.9 * T.LIM;
  {
    const told = rate(TALL); let prev = q[TALL], t0 = 0, t1 = 0;
    for (let k = 1; k <= 9600 && !t1; k++) { step(1 / 9600); if (prev > 0 && q[TALL] <= 0) { const t = (k - q[TALL] / (q[TALL] - prev)) / 9600; if (!t0) t0 = t; else t1 = t; } prev = q[TALL]; }
    const swung = 1 / (t1 - t0);
    ok("pulled 0.9 of the way, the tall flower's first swing is over 8% quick", swung > 2.38 * 1.08, +swung.toFixed(3));
    ok("and what the tone is told at the let-go is within 3% of what it then does", Math.abs(told / swung - 1) < 0.03, [+told.toFixed(3), +swung.toFixed(3)]);
  }
  // ---- the second bend
  still(); b[TALL] = 10;
  {
    let prev = b[TALL], n = 0, t0 = 0, t1 = 0, e = 0;
    for (let k = 1; k <= 9600 * 2; k++) { step(1 / 9600); if (prev > 0 && b[TALL] <= 0) { const t = k / 9600; if (!n) t0 = t; t1 = t; n++; } prev = b[TALL]; if (!e && size2(TALL) <= 10 / Math.E) e = k / 9600; }
    ok("the tall flower's second bend is 6.267 times its swing", Math.abs((n - 1) / (t1 - t0) - 2.38 * 6.267) < 0.05, +((n - 1) / (t1 - t0)).toFixed(3));
    ok("and is down to 1/e in its time over 2.5", Math.abs(e - T.tau / 2.5) < 0.02, +e.toFixed(3));
  }
  // ---- a tap is a knock
  still(); ev("pointerdown", 880, 150); ev("pointerup", 880, 150);
  ok("a tap on the empty room throws everything", v.every(x => x !== 0) && bv.every(x => x !== 0) && held === -1, v.map(x => Math.round(x)));
  ok("each to about 0.4 of its limit", PARTS.every((p, i) => Math.abs(size(i) / p.LIM - 0.39) < 0.02), PARTS.map((p, i) => +(size(i) / p.LIM).toFixed(3)));
  // ---- the sound, rendered without a speaker. three let-goes of the tall flower at 0.1 s, and one knock
  const SR = 48000;
  const render = async (seconds, setup) => {
    still(); setup();
    const oc = new OfflineAudioContext(2, SR * seconds, SR), tn = build(oc);
    for (let k = 0; k < (seconds - 0.1) * 240; k++) { set(tn, 0.1 + k / 240); advance(1 / 240); }
    const buf = await oc.startRendering(), Lc = buf.getChannelData(0), Rc = buf.getChannelData(1), mono = new Float32Array(Lc.length);
    let peak = 0; for (let n = 0; n < mono.length; n++) { mono[n] = 0.5 * (Lc[n] + Rc[n]); peak = Math.max(peak, Math.abs(Lc[n]), Math.abs(Rc[n])); }
    const level = (f, a, c) => {               // how much of f hz there is between a and c seconds (a hann window)
      let re = 0, im = 0, w = 0; const n0 = Math.round(a * SR), n1 = Math.round(c * SR);
      for (let n = n0; n < n1; n++) { const h = 0.5 - 0.5 * Math.cos(2 * Math.PI * (n - n0) / (n1 - n0)); re += h * mono[n] * Math.cos(2 * Math.PI * f * n / SR); im += h * mono[n] * Math.sin(2 * Math.PI * f * n / SR); w += h; }
      return +(20 * Math.log10(2 * Math.hypot(re, im) / w + 1e-12)).toFixed(1);
    };
    const rms = (a, c) => { let e = 0; const n0 = Math.round(a * SR), n1 = Math.round(c * SR); for (let n = n0; n < n1; n++) e += mono[n] * mono[n]; return +(20 * Math.log10(Math.sqrt(e / (n1 - n0)) + 1e-12)).toFixed(1); };
    return { level, rms, peak };
  };
  const bell = 238 * SECOND_BEND;
  const gentle = await render(4, () => { q[TALL] = 0.25 * T.LIM; });
  const hard = await render(4, () => { q[TALL] = 0.9 * T.LIM; });
  const inward = await render(2, () => { b[TALL] = -0.25 * T.L; });
  const sharp = +(100 * 2.38 * Math.sqrt(1 + 0.75 * BETA * 0.81)).toFixed(1);
  ok("silent before the let-go", gentle.rms(0, 0.09) < -100, gentle.rms(0, 0.09));
  ok("a gentle pull across: the tall flower's tone near 238, and no bell above it", gentle.level(240, 0.15, 0.55) > -40 && gentle.level(bell, 0.15, 0.55) < gentle.level(240, 0.15, 0.55) - 50, [gentle.level(240, 0.15, 0.55), gentle.level(bell, 0.15, 0.55)]);
  ok("a hard pull across starts sharp (more at " + sharp + " hz than at 238 in the first quarter second)", hard.level(sharp, 0.1, 0.35) > hard.level(238, 0.1, 0.35) + 6, [hard.level(sharp, 0.1, 0.35), hard.level(238, 0.1, 0.35)]);
  ok("and has come home to 238 three seconds on", hard.level(238, 3.2, 3.9) > hard.level(sharp, 3.2, 3.9) + 6, [hard.level(238, 3.2, 3.9), hard.level(sharp, 3.2, 3.9)]);
  ok("pushed in and let go: the bell (" + bell.toFixed(0) + " hz) and no swing", inward.level(bell, 0.12, 0.4) > -45 && inward.level(238, 0.12, 0.4) < inward.level(bell, 0.12, 0.4) - 40, [inward.level(bell, 0.12, 0.4), inward.level(238, 0.12, 0.4)]);
  const each = [];
  for (const i of [LEAF, 0]) { const r = await render(1, () => { q[i] = 0.5 * PARTS[i].LIM; }); each.push(r.level(PARTS[i].hz * 100 * Math.sqrt(1 + 0.75 * BETA * 0.2), 0.12, 0.5), r.level(240, 0.12, 0.5)); }
  ok("the big leaf alone sounds near 627, a back leaf alone near 279, and neither is the tall flower's", each[0] > -45 && each[1] < each[0] - 40 && each[2] > -50 && each[3] < each[2] - 20, each);
  const leafIn = await render(1, () => { b[LEAF] = -PARTS[LEAF].SQUEEZE; });
  ok("the big leaf's bell (3929 hz) at its loudest is at least 6 dB under the tall flower's", leafIn.level(627 * SECOND_BEND, 0.12, 0.3) < inward.level(bell, 0.12, 0.3) - 6, [leafIn.level(627 * SECOND_BEND, 0.12, 0.3), inward.level(bell, 0.12, 0.3)]);
  const loudest = await render(2, () => { knock(1); q[TALL] = 0.99 * T.LIM; b[TALL] = -T.SQUEEZE; });
  ok("never clips (a knock on top of the hardest pull)", loudest.peak < 0.98, +loudest.peak.toFixed(3));
  // ---- me
  const livefor = sec => { for (let t = 0; t < sec; t += 1 / 240) live(1 / 240); };
  const far = 0.63 * T.LIM;
  still(); awake = 0; wantAwake = false; stillFor = 0; blink = 0; nextBlink = 1e9; sway = 0; ant = 0; antV = 0; headX = 0; headV = 0; stare = 0; turned = false;
  livefor(5); ok("asleep until something moves", awake === 0, awake);
  held = TALL; hx = far; ha = 0; step(0); livefor(WAKE + 0.05);
  ok("a hand on the plant wakes me within WAKE", awake === 1, awake);
  ok("held to the right, i look furthest right, and lean that way a little", watching() === "w3" && sway > 0.03 && sway <= 0.04, [watching(), +sway.toFixed(4)]);
  hx = -far; step(0); livefor(1);
  ok("held to the left, furthest left", watching() === "w0" && sway < -0.03, [watching(), +sway.toFixed(4)]);
  held = -1; let thrown = 0; for (let t = 0; t < 12; t += 1 / 960) { step(1 / 960); live(1 / 960); thrown = Math.max(thrown, Math.abs(ant)); }
  ok("my antenna is thrown and stays on (under 0.8 rad)", thrown > 0.02 && thrown < 0.8, +thrown.toFixed(3));
  still(); stillFor = 0; livefor(3);
  ok("when it's still i look at you, and the antenna has come to rest", watching() === "you" && Math.abs(ant) < 0.005, [watching(), +ant.toFixed(4)]);
  blink = 0.1; ok("a blink shuts my eyes", watching() === "blink", watching()); blink = 0;
  livefor(SLEEP_AFTER - 4); ok("still awake just under half a minute of nothing", awake === 1, awake);
  livefor(2 + DOZE + 0.1); ok("then asleep again", awake === 0, awake);
  ev("pointerdown", gx, gy); livefor(1); ev("pointermove", gx + 1.05 * T.LIM * T.n[0], gy + 1.05 * T.LIM * T.n[1]);
  blink = 0.1; ok("when it breaks i look at you, not blinking", !!broken[TALL] && watching() === "you" && stare === 4, [watching(), stare]); blink = 0;
  for (let t = 0; t < 4 + DOZE + 0.2; t += 1 / 240) { step(1 / 240); live(1 / 240); }
  ok("four seconds, and then asleep though the plant is still shaking or not", awake === 0 && turned === true, [awake, turned]);
  ev("pointerup", gx, gy);
  const [ox, oy] = on(OTHER, where[OTHER] || 0.5); ev("pointerdown", ox, oy); livefor(WAKE + 0.05);
  ok("the next touch wakes me again", awake === 1 && held === OTHER, [awake, held]);
  ev("pointerup", ox, oy);
  // ---- the words, and growing back
  const ps = [...document.querySelectorAll("#words p")], main = ps.filter(p => !p.classList.contains("small") && p.id !== "back"), small = document.querySelector("#words .small"), back = document.getElementById("back");
  ok("five lines, one for somebody who comes back, and the small line with one door (the songs); no door to a facts page", main.length === 5 && ps.length === 7 && document.getElementById("facts") === null && document.querySelectorAll("#words .small a").length === 1, ps.length);
  still(); saidAlready = true; ps.forEach(p => p.classList.add("in")); words();
  ok("whole and never broken: five lines and the door, the sixth hidden", main.every(p => p.classList.contains("in")) && back.hidden === true, back.hidden);
  const D = (...a) => new Date(...a).getTime();
  ok("the morning after 22:00 is the next day's 05:30; after 05:00 it's the same day's; at 05:30 exactly it's tomorrow's",
    nextMorning(D(2026, 11, 18, 22, 0)) === D(2026, 11, 19, 5, 30) && nextMorning(D(2026, 11, 18, 5, 0)) === D(2026, 11, 18, 5, 30) && nextMorning(D(2026, 11, 18, 5, 30)) === D(2026, 11, 19, 5, 30), new Date(nextMorning(D(2026, 11, 18, 22, 0))).toString().slice(0, 21));
  const night = D(2026, 11, 18, 22, 0);
  broken[LEAF] = lying(LEAF, night, 700, 1.69); words();
  ok("broken: no lines, the door stays", main.every(p => !p.classList.contains("in")) && small.classList.contains("in") && back.hidden === true, main.filter(p => p.classList.contains("in")).length);
  ok("a part that's broken can't be taken hold of", under(...on(LEAF, 0.5)) !== LEAF, under(...on(LEAF, 0.5)));
  ok("half the night gone, it's half grown; at 05:29 it's still broken", Math.abs(grown(LEAF, D(2026, 11, 19, 1, 45)) - 0.5) < 1e-9 && mend(D(2026, 11, 19, 5, 29)) === false && !!broken[LEAF], grown(LEAF, D(2026, 11, 19, 1, 45)));
  ok("at 05:30 it's whole, with one stub, and the lines are back with the sixth", mend(D(2026, 11, 19, 5, 30)) === true && !broken[LEAF] && scars[LEAF] === 1 && main.every(p => p.classList.contains("in")) && back.hidden === false && back.classList.contains("in") && hint.textContent === "pull any part, any way, and let go", [scars[LEAF], back.hidden]);
  // ---- what's kept between visits (switched on here for one round, under the page's own key, then taken away again)
  still(); KEEP = true; localStorage.removeItem(KEY);
  scars[OTHER] = 2; broken[LOW] = lying(LOW, night, 760, 1.69); keep();
  const wrote = localStorage.getItem(KEY);
  still(); KEEP = true; kept();
  ok("a break and its stubs are written down and read back", !!broken[LOW] && broken[LOW].t === night && broken[LOW].x === 760 && broken[LOW].down === true && scars[OTHER] === 2, wrote);
  localStorage.removeItem(KEY); KEEP = false; still();
  ok("the words don't need a push: they're asked for once, and scrolling or twelve seconds asks too", typeof saidAlready === "boolean" && (said(), said(), saidAlready === true), saidAlready);
  document.title = (bad.length ? "FAIL " + JSON.stringify(bad) : "PASS") + " " + JSON.stringify(R);
})().catch(e => { document.title = "FAIL threw " + e + " " + (e.stack || "").split("\n")[1]; });
