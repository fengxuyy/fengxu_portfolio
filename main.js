/* ==========================================================================
   Fengxu Yang — Portfolio · interactions
   ========================================================================== */
(function () {
  "use strict";

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const root = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ---------- Toast ---------- */
  const toast = $("#toast");
  let toastTimer;
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2200);
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (_) {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    }
  }

  /* ---------- Theme ---------- */
  const themeBtn = $("#theme-toggle");
  themeBtn.addEventListener("click", () => {
    const next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("theme", next); } catch (_) {}
    document.dispatchEvent(new CustomEvent("themechange"));
  });

  /* ---------- Header, scroll progress + mobile menu ---------- */
  const header = $("#site-header");
  const progress = $("#scroll-progress");
  const toTop = $("#to-top");
  let scrollQueued = false;
  const onScroll = () => {
    scrollQueued = false;
    const y = window.scrollY;
    const max = root.scrollHeight - window.innerHeight;
    header.classList.toggle("scrolled", y > 12);
    progress.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
    // The floating back-to-top button shows once the hero is mostly scrolled past
    toTop.classList.toggle("show", y > window.innerHeight * 0.8);
  };
  // Drop focus after a click or tap, so no pressed look lingers when it shows again
  toTop.addEventListener("click", () => toTop.blur());
  onScroll();
  window.addEventListener("scroll", () => {
    if (!scrollQueued) { scrollQueued = true; requestAnimationFrame(onScroll); }
  }, { passive: true });

  const menuBtn = $("#menu-toggle");
  const setMenu = (open) => {
    document.body.classList.toggle("menu-open", open);
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  };
  menuBtn.addEventListener("click", () => setMenu(!document.body.classList.contains("menu-open")));
  $$("#nav-links a, .nav-brand").forEach((a) => a.addEventListener("click", () => setMenu(false)));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });
  document.addEventListener("click", (e) => {
    if (document.body.classList.contains("menu-open") && !header.contains(e.target)) setMenu(false);
  });

  /* ---------- Scroll-spy + nav glider ---------- */
  const navLinks = $$("#nav-links a");
  const glider = $(".nav-glider");
  let hovered = null, focused = null; // mouse hover and keyboard focus, tracked separately
  let locked = null, unlockTimer = 0;  // section picked by a click, held until its scroll settles
  // The capsule glides to the hovered (or keyboard-focused) link, or else the current section's
  const placeGlider = () => {
    const a = hovered || focused || navLinks.find((l) => l.classList.contains("active"));
    if (!a) { glider.classList.remove("on"); return; }
    if (!glider.classList.contains("on")) glider.style.transition = "none"; // appear in place, don't slide in
    glider.style.width = `${a.offsetWidth}px`;
    glider.style.transform = `translateX(${a.offsetLeft}px)`;
    void glider.offsetWidth;
    glider.style.transition = "";
    glider.classList.add("on");
  };
  const setActive = (id) => {
    navLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === `#${id}`));
    placeGlider();
  };
  const unlock = () => { locked = null; };
  navLinks.forEach((a) => {
    a.addEventListener("pointerenter", () => { hovered = a; placeGlider(); });
    // Clicking a link blurs it, so only keyboard focus moves the capsule
    a.addEventListener("focus", () => { if (a.matches(":focus-visible")) { focused = a; placeGlider(); } });
    a.addEventListener("blur", () => { if (focused === a) { focused = null; placeGlider(); } });
    // Jump straight to the clicked section rather than sliding through the ones scrolled past
    a.addEventListener("click", () => {
      locked = a.getAttribute("href").slice(1);
      setActive(locked);
      clearTimeout(unlockTimer);
      unlockTimer = setTimeout(unlock, 1200);
    });
  });
  $("#nav-links").addEventListener("pointerleave", () => { hovered = null; placeGlider(); });
  new ResizeObserver(placeGlider).observe($("#nav-links"));
  // Release the click's lock shortly after the smooth scroll stops
  window.addEventListener("scroll", () => {
    if (!locked) return;
    clearTimeout(unlockTimer);
    unlockTimer = setTimeout(unlock, 160);
  }, { passive: true });

  const sections = navLinks.map((a) => $(a.getAttribute("href"))).filter(Boolean);
  const spy = new IntersectionObserver(
    (entries) => entries.forEach((entry) => { if (entry.isIntersecting && !locked) setActive(entry.target.id); }),
    { rootMargin: "-45% 0px -50% 0px" }
  );
  sections.forEach((s) => spy.observe(s));
  // Clear highlight while in hero
  new IntersectionObserver(([e]) => { if (e.isIntersecting && !locked) setActive(null); },
    { rootMargin: "-45% 0px -50% 0px" }).observe($("#top"));

  /* ---------- Hero name: letter-by-letter entrance ---------- */
  const heroName = $("#hero-name");
  if (heroName && !reduceMotion) {
    heroName.setAttribute("aria-label", heroName.textContent.replace(/\s+/g, " ").trim());
    let i = 0;
    $$(".word", heroName).forEach((word) => {
      word.setAttribute("aria-hidden", "true");
      word.innerHTML = Array.from(word.textContent, (ch) => `<span class="char" style="--i:${i++}">${ch}</span>`).join("");
    });
  }

  /* ---------- Reveal on scroll ---------- */
  const revealEls = $$(".reveal");
  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealEls.forEach((el) => el.classList.add("in"));
  } else {
    const ro = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add("in"); ro.unobserve(e.target); }
      }),
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    revealEls.forEach((el) => ro.observe(el));
  }

  /* ---------- Card spotlight ---------- */
  document.addEventListener("pointermove", (e) => {
    const card = e.target instanceof Element && e.target.closest(".spot");
    if (!card) return;
    const r = card.getBoundingClientRect();
    card.style.setProperty("--mx", `${e.clientX - r.left}px`);
    card.style.setProperty("--my", `${e.clientY - r.top}px`);
  }, { passive: true });

  /* ---------- About: the focus cards are cut as irregular shards of one tile ---------- */
  const shardGrid = $("#focus-grid");
  if (shardGrid && CSS.supports("clip-path", "path('M0 0H1V1Z')")) {
    const cards = $$(".focus", shardGrid);
    const LEAN_X = 44, LEAN_Y = 30; // how far each cut leans across the whole tile, px
    const NOTCH = 24;               // corner cut where the shards meet in the middle
    // Corner radii: the tile's outer corners match the other cards, the cut corners are tighter
    const R_OUT = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--radius-lg")) || 24;
    const R_IN = 9;
    cards.forEach((card) => {
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("class", "shard");
      svg.setAttribute("aria-hidden", "true");
      svg.innerHTML = '<path class="shard-line"/><path class="shard-glow"/>';
      card.prepend(svg);
    });

    // Where two edges (each given as a pair of points) cross
    const meet = ([[x1, y1], [x2, y2]], [[x3, y3], [x4, y4]]) => {
      const d = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
      const a = x1 * y2 - y1 * x2, b = x3 * y4 - y3 * x4;
      return [(a * (x3 - x4) - (x1 - x2) * b) / d, (a * (y3 - y4) - (y1 - y2) * b) / d];
    };
    const toward = (p, q, len) => {
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      return [p[0] + ((q[0] - p[0]) * len) / l, p[1] + ((q[1] - p[1]) * len) / l];
    };
    const num = (v) => Math.round(v * 10) / 10;
    // Clockwise polygon with rounded corners: each corner becomes a circular arc of radius r
    // that touches both edges (shrunk if an edge is too short to fit it)
    const rounded = (pts) => pts.map(({ p, r }, k) => {
      const a = pts[(k + pts.length - 1) % pts.length].p, b = pts[(k + 1) % pts.length].p;
      const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
      const cos = ((a[0] - p[0]) * (b[0] - p[0]) + (a[1] - p[1]) * (b[1] - p[1])) / (la * lb);
      const tanHalf = Math.tan(Math.acos(Math.max(-1, Math.min(1, cos))) / 2);
      const t = Math.min(r / tanHalf, la / 2, lb / 2); // corner to where the arc starts
      const p1 = toward(p, a, t), p2 = toward(p, b, t), rr = num(t * tanHalf);
      return `${k ? "L" : "M"}${num(p1[0])} ${num(p1[1])}A${rr} ${rr} 0 0 1 ${num(p2[0])} ${num(p2[1])}`;
    }).join("") + "Z";

    const shift = ([[x1, y1], [x2, y2]], dx, dy) => [[x1 + dx, y1 + dy], [x2 + dx, y2 + dy]];

    // Straight cuts run across the whole tile. Each card's box overlaps its neighbours by
    // half a cut's lean (negative margins), so every shard fits inside its own box.
    const cut = () => {
      const cs = getComputedStyle(shardGrid);
      const C = cs.gridTemplateColumns.split(" ").length, R = Math.ceil(cards.length / C);
      const leanX = LEAN_X, leanY = C === 1 ? 14 : LEAN_Y;
      const fxSpan = C === 1 ? 12 : 20;
      const gapX = parseFloat(cs.columnGap) || 0, gapY = parseFloat(cs.rowGap) || 0;
      // First set each card's cut sides (margins and padding depend on them), then measure
      const cuts = cards.map((card, k) => {
        const col = k % C, row = Math.floor(k / C);
        const c = { col, row, l: col > 0, r: col < C - 1, t: row > 0, b: row < R - 1 };
        for (const [side, on, lean] of [["l", c.l, leanX], ["r", c.r, leanX], ["t", c.t, leanY], ["b", c.b, leanY]]) {
          card.style.setProperty(`--ov-${side}`, `${on ? lean / 2 : 0}px`);
          card.style.setProperty(`--cut-${side}`, `${on ? lean : 0}px`);
        }
        // Entrance: drift in from outside the tile
        card.style.setProperty("--fx", `${(col - (C - 1) / 2) * fxSpan}px`);
        card.style.setProperty("--fy", `${(row - (R - 1) / 2) * (C === 1 ? 18 : 32)}px`);
        card.style.setProperty("--fr", `${(col + row) % 2 ? (C === 1 ? 1.2 : 2.5) : (C === 1 ? -1.2 : -2.5)}deg`);
        return c;
      });
      const GW = shardGrid.clientWidth, GH = shardGrid.clientHeight;
      const box = (card) => ({ x0: card.offsetLeft, y0: card.offsetTop, x1: card.offsetLeft + card.offsetWidth, y1: card.offsetTop + card.offsetHeight });
      // Centre line of each cut, through the middle of its gutter; successive cuts lean opposite ways
      const vCuts = Array.from({ length: C - 1 }, (_, k) => {
        const mid = (box(cards[k]).x1 + box(cards[k + 1]).x0) / 2, s = k % 2 ? -1 : 1;
        return [[mid + (s * leanX) / 2, 0], [mid - (s * leanX) / 2, GH]];
      });
      const hCuts = Array.from({ length: R - 1 }, (_, k) => {
        const mid = (box(cards[k * C]).y1 + box(cards[(k + 1) * C]).y0) / 2, s = k % 2 ? -1 : 1;
        return [[0, mid + (s * leanY) / 2], [GW, mid - (s * leanY) / 2]];
      });
      cards.forEach((card, i) => {
        const c = cuts[i], { x0, y0, x1, y1 } = box(card);
        const left = c.l ? shift(vCuts[c.col - 1], gapX / 2, 0) : [[x0, 0], [x0, 1]];
        const right = c.r ? shift(vCuts[c.col], -gapX / 2, 0) : [[x1, 0], [x1, 1]];
        const top = c.t ? shift(hCuts[c.row - 1], 0, gapY / 2) : [[0, y0], [1, y0]];
        const bottom = c.b ? shift(hCuts[c.row], 0, -gapY / 2) : [[0, y1], [1, y1]];
        const corners = [
          { p: meet(left, top), outer: !c.l && !c.t, inner: c.l && c.t },
          { p: meet(top, right), outer: !c.t && !c.r, inner: c.t && c.r },
          { p: meet(right, bottom), outer: !c.r && !c.b, inner: c.r && c.b },
          { p: meet(bottom, left), outer: !c.b && !c.l, inner: c.b && c.l },
        ];
        // The corner pointing at the middle of the tile is notched off
        const pts = corners.flatMap(({ p, outer, inner }, k) => inner
          ? [{ p: toward(p, corners[(k + 3) % 4].p, NOTCH), r: R_IN }, { p: toward(p, corners[(k + 1) % 4].p, NOTCH), r: R_IN }]
          : [{ p, r: outer ? R_OUT : R_IN }])
          .map(({ p, r }) => ({ p: [p[0] - x0, p[1] - y0], r })); // into the card's own coordinates
        const d = rounded(pts);
        card.style.clipPath = `path("${d}")`;
        $$(".shard path", card).forEach((path) => path.setAttribute("d", d));
      });
    };
    cut();
    cards.forEach((card) => card.classList.add("is-shard"));
    let queued = false;
    new ResizeObserver(() => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => { queued = false; cut(); });
    }).observe(shardGrid);
  }

  /* ---------- Publication filters ---------- */
  const filterBtns = $$(".filter-btn");
  const pubs = $$(".pub");
  filterBtns.forEach((btn) =>
    btn.addEventListener("click", () => {
      const f = btn.dataset.filter;
      filterBtns.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      pubs.forEach((p) => {
        const show = f === "all" || p.dataset.cats.split(" ").includes(f);
        p.classList.toggle("is-hidden", !show);
        if (show) p.classList.add("in");
      });
    })
  );

  /* ---------- Copy citation ---------- */
  $$(".cite-btn").forEach((btn) =>
    btn.addEventListener("click", async () => {
      const pub = btn.closest(".pub");
      const authors = $(".pub-authors", pub).textContent.trim();
      const title = $(".pub-title", pub).textContent.trim();
      const venue = $(".pub-venue", pub).textContent.trim();
      const url = $(".pub-title a", pub).href;
      const citation = `${authors}. "${title}." ${venue}. ${url}`;
      if (await copyText(citation)) {
        btn.classList.add("copied");
        const label = btn.lastChild;
        const prev = label.textContent;
        label.textContent = "Copied";
        showToast("Citation copied to clipboard");
        setTimeout(() => { btn.classList.remove("copied"); label.textContent = prev; }, 1800);
      }
    })
  );

  /* ---------- Copy email (hero) ---------- */
  const copyEmailBtn = $("#hero-email");
  if (copyEmailBtn) {
    let copiedTimer;
    copyEmailBtn.addEventListener("click", async () => {
      const email = copyEmailBtn.dataset.email;
      if (!(await copyText(email))) return;
      showToast(`Copied ${email}`);
      copyEmailBtn.classList.add("copied");
      clearTimeout(copiedTimer);
      copiedTimer = setTimeout(() => copyEmailBtn.classList.remove("copied"), 1800);
    });
  }

  /* ---------- QUASAR web-app mock: replays a run the way the dashboard shows it ---------- */
  const qa = $("#quasar-app");
  if (qa) {
    const rowsEl = $("#qa-rows", qa);
    const input = $("#qa-input", qa);
    const textEl = $("#qa-text", qa);
    const ctx = $("#qa-ctx", qa);
    const btn = $(".qa-btn", qa);
    const banner = $("#qa-banner", qa);
    const ring = $("#qa-ring", qa);
    const dot = $("#qa-dot", qa);
    const agents = $$(".qa-agent", qa);

    const PROMPT = "Calculate the band gap of silicon";
    const DONE_HINT = "Run Completed. Enter a request to refine, or leave blank to auto-improve.";
    // Status wording matches what the agents send: "-ing" while running, past tense when done
    const step = (agent, run, done, ms) => ({ agent, run, done, ms });
    const passes = () => step("evaluator", "Evaluating Task Completion", "Evaluation Passed", 1000);
    const RUN = [
      step("strategist", "Creating Initial Plan", "Completed Initial Plan", 1500),
      step("strategist", "Reviewing Initial Plan", "Reviewed Plan", 1000),
      { task: "Build the silicon unit cell" },
      step("operator", "Querying RAG", "Queried RAG", 800),
      step("operator", "Editing build_si.py", "Edited build_si.py", 850),
      step("operator", "Executing build_si.py", "Executed build_si.py", 950),
      passes(),
      { task: "Converge the cutoff and k-points" },
      step("operator", "Editing si_convergence.py", "Edited si_convergence.py", 850),
      step("operator", "Executing si_convergence.py", "Executed si_convergence.py", 1600),
      passes(),
      { task: "SCF and band-structure runs" },
      step("operator", "Editing si_bands.in", "Edited si_bands.in", 800),
      step("operator", "Executing run_bands.sh", "Executed run_bands.sh", 1700),
      passes(),
      { task: "Plot the bands and report the gap" },
      step("operator", "Editing plot_bands.py", "Edited plot_bands.py", 800),
      step("operator", "Executing plot_bands.py", "Executed plot_bands.py", 950),
      step("operator", "Analyzing band_structure.png", "Analyzed band_structure.png", 1000),
      passes(),
    ];
    const TASKS = RUN.filter((s) => s.task).length;

    // File names become workspace links, as in the app
    const linkFiles = (s) => s.replace(/([\w-]+\.(?:py|in|sh|png|md))/g, "<u>$1</u>");
    const use = (id, cls = "") => `<svg${cls ? ` class="${cls}"` : ""}><use href="#${id}"/></svg>`;

    const setAgent = (name) => agents.forEach((a) => a.classList.toggle("on", a.dataset.agent === name));
    const setProgress = (current, state) => {
      ring.style.strokeDashoffset = String(100 - (current / TASKS) * 100);
      dot.className = `qa-dot${state ? ` ${state}` : ""}`;
    };
    const setInput = (mode, typed = "") => {
      input.classList.toggle("running", mode === "running");
      if (mode === "running") textEl.textContent = PROMPT;
      else if (mode === "typing") textEl.innerHTML = `${typed}<span class="caret"></span>`;
      else textEl.innerHTML = `<span class="ph">${mode === "done" ? DONE_HINT : "Describe your computation"}</span>`;
    };
    // Keep the newest entry in view, like the app's auto-scroll
    const follow = () => rowsEl.scrollTo({ top: rowsEl.scrollHeight, behavior: reduceMotion ? "auto" : "smooth" });

    let section = null; // the open task's rows
    const addTask = (n, title) => {
      const task = document.createElement("div");
      task.className = "qa-task";
      task.innerHTML = `<div class="qa-task-head"><span class="qa-chev">${use("q-down")}</span><span class="qa-badge">Task ${n}</span><span class="qa-task-title">${title}</span></div><div class="qa-task-body"><div></div></div>`;
      rowsEl.appendChild(task);
      section = task;
      return task;
    };
    const addRow = (s) => {
      const row = document.createElement("div");
      row.className = "qa-row";
      row.dataset.agent = s.agent;
      row.innerHTML = `<span class="qa-icon">${use("q-spin")}</span><span class="qa-status-text">${linkFiles(s.run)}</span>${use("q-down", "qa-more")}`;
      (section ? $(".qa-task-body > div", section) : rowsEl).appendChild(row);
      return row;
    };
    const finishRow = (row, s) => {
      row.classList.add("done");
      $(".qa-icon", row).innerHTML = use("q-done");
      $(".qa-status-text", row).innerHTML = linkFiles(s.done);
    };
    const reset = () => {
      qa.classList.remove("started"); // back to the empty dashboard
      rowsEl.innerHTML = "";
      section = null;
      banner.classList.remove("show");
      setAgent(null);
      setProgress(0, "");
      ctx.textContent = "Ctx 4%";
    };

    // Home screen: the empty dashboard with the input in the middle
    const showHome = () => {
      reset();
      setInput("idle");
    };

    // Final state: plan rows plus four passed (folded) tasks
    const showFinished = () => {
      reset();
      let n = 0;
      for (const s of RUN) {
        if (s.task) { addTask(++n, s.task); continue; }
        finishRow(addRow(s), s);
        if (s.done === "Evaluation Passed") section.classList.add("passed");
      }
      $$(".qa-row, .qa-task-head", rowsEl).forEach((el) => (el.style.animation = "none"));
      qa.classList.add("started");
      setProgress(TASKS, "paused");
      setInput("done");
      follow();
    };

    if (reduceMotion) {
      showFinished();
    } else {
      let run = 0; // bumped to stop the loop when the mock leaves the viewport
      const play = async (id) => {
        const live = () => id === run;
        showHome();
        await sleep(1600);
        while (live()) {
          for (let c = 1; c <= PROMPT.length; c++) {
            if (!live()) return;
            setInput("typing", PROMPT.slice(0, c));
            await sleep(34 + Math.random() * 40);
          }
          await sleep(420);
          btn.classList.add("press");
          await sleep(160);
          btn.classList.remove("press");
          // Sending starts a fresh run: the View History pill goes first, then the
          // welcome screen gives way to the live log, with the input docked below
          if (banner.classList.contains("show")) {
            banner.classList.remove("show");
            await sleep(520);
            if (!live()) return;
          }
          reset();
          qa.classList.add("started");
          setInput("running");
          setProgress(0, "run");
          await sleep(800);

          let n = 0, usage = 4;
          for (const s of RUN) {
            if (!live()) return;
            if (s.task) {
              addTask(++n, s.task);
              setProgress(n, "run");
              follow();
              await sleep(450);
              continue;
            }
            setAgent(s.agent);
            const row = addRow(s);
            follow();
            await sleep(s.ms);
            if (!live()) return;
            finishRow(row, s);
            usage += 1 + Math.round(Math.random());
            ctx.textContent = `Ctx ${usage}%`;
            if (s.done === "Evaluation Passed") {
              await sleep(380);
              section.classList.add("passed");
              setTimeout(follow, 520);
            }
            await sleep(300);
          }

          // Finished: a brief beat on the log, then (as the app does) clear it and
          // return to the home screen with View History floating above
          setAgent(null);
          setProgress(TASKS, "paused");
          setInput("done");
          await sleep(500);
          if (!live()) return;
          qa.classList.remove("started");
          setProgress(0, "");
          await sleep(550); // let the log finish fading so the pill only ever sits on the home screen
          if (!live()) return;
          banner.classList.add("show");
          await sleep(3600);
        }
      };
      // Off screen it rests on the home screen, so no spinners keep animating
      showHome();
      new IntersectionObserver(([e]) => {
        run++;
        e.isIntersecting ? play(run) : showHome();
      }, { threshold: 0.3 }).observe(qa);
    }
  }

  /* ---------- LoopMOF figure: stage 1 writes its tokens; the SVGs only play on screen ---------- */
  const lmFig = $("#lm-fig");
  if (lmFig) {
    const toks = $$(".lm-tok", lmFig);
    const caret = $(".lm-caret", lmFig);
    const svgs = $$("svg", lmFig);
    const hideTokens = () => {
      toks.forEach((t) => t.classList.toggle("show", false));
      caret.classList.toggle("show", false);
    };
    if (reduceMotion) {
      toks.forEach((t) => t.classList.add("show"));
      caret.classList.add("show");
      // rest on the moment loop 1 lights up and its bond estimate glows
      svgs.forEach((svg) => { svg.pauseAnimations(); svg.setCurrentTime(1.05); });
    } else {
      let timer = 0, next = 0;
      const write = () => {
        if (next < toks.length) {
          toks[next++].classList.add("show");
          timer = setTimeout(write, 140);
          return;
        }
        caret.classList.add("show");
        timer = setTimeout(() => {
          hideTokens();
          next = 0;
          timer = setTimeout(write, 700);
        }, 4600);
      };
      new IntersectionObserver(([e]) => {
        clearTimeout(timer);
        svgs.forEach((svg) => (e.isIntersecting ? svg.unpauseAnimations() : svg.pauseAnimations()));
        if (e.isIntersecting) {
          hideTokens();
          next = 0;
          write();
        }
      }, { threshold: 0.2 }).observe(lmFig);
    }
  }

  /* ---------- Materials-search mock: type a query, light up its elements, list the hits ---------- */
  const app = $("#search-app");
  if (app) {
    // A blank periodic table (keyed by period-group); only the demo's elements are labelled
    const named = { "2-1": "Li", "2-16": "O", "3-1": "Na", "4-1": "K", "6-5": "Ta" };
    const cells = {};
    const frag = document.createDocumentFragment();
    for (let period = 1; period <= 7; period++) {
      for (let group = 1; group <= 18; group++) {
        if (period === 1 && group > 1 && group < 18) continue;
        if (period <= 3 && group > 2 && group < 13) continue;
        const cell = document.createElement("span");
        cell.style.gridArea = `${period} / ${group}`;
        const sym = named[`${period}-${group}`];
        if (sym) {
          cell.className = "el";
          cell.textContent = sym;
          cells[sym] = cell;
        }
        frag.appendChild(cell);
      }
    }
    $("#ptable", app).appendChild(frag);

    const query = $("#search-q", app);
    const count = $("#search-count", app);
    const rows = $$(".result", app);
    const text = query.textContent;
    const found = count.textContent;
    // Each result also lights up the extra element it contains
    const showRow = (row) => {
      row.classList.add("show");
      if (row.dataset.el) cells[row.dataset.el].classList.add("sub");
    };
    if (reduceMotion) {
      cells.Ta.classList.add("on");
      cells.O.classList.add("on");
      rows.forEach(showRow);
    } else {
      let run = 0; // bumped to stop the loop when the mock leaves the viewport
      const play = async (id) => {
        while (id === run) {
          query.textContent = "";
          count.textContent = "…";
          rows.forEach((r) => r.classList.remove("show"));
          Object.values(cells).forEach((c) => c.classList.remove("on", "sub"));
          await sleep(700);
          for (let c = 1; c <= text.length; c++) {
            if (id !== run) return;
            query.textContent = text.slice(0, c);
            if (query.textContent.endsWith("Ta")) cells.Ta.classList.add("on");
            if (query.textContent.endsWith("O")) cells.O.classList.add("on");
            await sleep(60 + Math.random() * 60);
          }
          await sleep(380);
          count.textContent = found;
          for (const row of rows) {
            if (id !== run) return;
            showRow(row);
            await sleep(240);
          }
          await sleep(4400);
        }
      };
      new IntersectionObserver(([e]) => {
        run++;
        if (e.isIntersecting) play(run);
      }, { threshold: 0.25 }).observe(app);
    }
  }

  /* ---------- Footer year ---------- */
  $("#year").textContent = new Date().getFullYear();

  /* ======================================================================
     Hero figure — a glossy, iridescent liquid form, raymarched live in a
     WebGL shader. It slowly folds in on itself and swells toward the pointer.
     ====================================================================== */
  const fig = $("#hero-figure");
  const canvas = $("#hero-canvas");
  if (!fig || !canvas) return;
  const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "low-power" });
  if (!gl) { fig.classList.add("no-webgl"); return; }

  const CAM = 3.4;  // camera distance from the centre of the form
  const LENS = 0.5; // field of view: smaller zooms in

  const VERT = "attribute vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }";
  const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes;
uniform float uTime, uPull, uDark;
uniform vec3 uA, uB, uC, uPtr;

mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }

// Distance to the surface: a sphere rippled by slow waves (turning with the form),
// plus a bulge toward the pointer
float field(vec3 p) {
  vec3 q = p;
  q.xz = rot(uTime * 0.17) * q.xz;
  q.yz = rot(uTime * 0.13) * q.yz;
  float t = uTime;
  float w = 0.14 * sin(2.7 * q.x + t * 0.9) * sin(2.3 * q.y - t * 0.7) * sin(2.5 * q.z + t * 1.1)
          + 0.05 * sin(5.3 * q.y + t * 1.4) * sin(4.9 * q.z - t * 1.2)
          + 0.03 * sin(4.0 * q.x - 3.0 * q.y + t * 1.7);
  vec3 dp = p - uPtr;
  return length(p) - 1.0 - w - uPull * 0.3 * exp(-dot(dp, dp) * 4.0);
}

vec3 normalAt(vec3 p) {
  const vec2 e = vec2(0.0015, -0.0015);
  return normalize(e.xyy * field(p + e.xyy) + e.yyx * field(p + e.yyx) + e.yxy * field(p + e.yxy) + e.xxx * field(p + e.xxx));
}

// The site's teal → blue → violet, looped
vec3 palette(float t) {
  t = fract(t) * 3.0;
  if (t < 1.0) return mix(uA, uB, t);
  if (t < 2.0) return mix(uB, uC, t - 1.0);
  return mix(uC, uA, t - 2.0);
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / (0.5 * min(uRes.x, uRes.y));
  vec3 ro = vec3(0.0, 0.0, ${CAM.toFixed(2)});
  vec3 rd = normalize(vec3(uv * ${LENS.toFixed(2)}, -1.0));

  // Only march inside a bounding sphere
  float b = dot(ro, rd), h = b * b - (dot(ro, ro) - 2.56);
  if (h < 0.0) { gl_FragColor = vec4(0.0); return; }
  h = sqrt(h);
  float t = -b - h, tEnd = -b + h, closest = 1e3;
  bool hit = false;
  for (int i = 0; i < 80; i++) {
    float d = field(ro + rd * t) * 0.7;
    closest = min(closest, d);
    if (d < 0.001) { hit = true; break; }
    t += d;
    if (t > tEnd) break;
  }

  // Misses close to the surface get a soft halo, which also smooths the edge
  if (!hit) {
    float g = exp(-max(closest, 0.0) * 26.0) * 0.3;
    vec3 halo = mix(uA, uC, clamp(0.5 + 0.5 * uv.x - 0.2 * uv.y, 0.0, 1.0));
    gl_FragColor = vec4(halo * g, g);
    return;
  }

  vec3 p = ro + rd * t, n = normalAt(p), v = -rd;
  float ndv = max(dot(n, v), 0.0);
  float fres = pow(1.0 - ndv, 2.4);
  vec3 L = normalize(vec3(-0.55, 0.75, 0.6));
  float diff = max(dot(n, L), 0.0);
  float spec = pow(max(dot(reflect(-L, n), v), 0.0), 56.0);
  vec3 base = palette(0.35 * n.y + 0.25 * n.x + 0.45 * fres + uTime * 0.03);
  vec3 deep = mix(uC * 0.42 + 0.1, uC * 0.16 + vec3(0.01, 0.01, 0.04), uDark);
  float ambient = mix(0.45, 0.18, uDark); // light mode keeps the shadow side brighter
  vec3 col = mix(deep, base, ambient + (1.0 - ambient) * diff) + fres * mix(uB, uC, 0.5 + 0.5 * n.x) * (0.55 + 0.4 * uDark);
  col += spec * 0.85;
  col += 0.06 * uDark * sin(vec3(0.0, 2.1, 4.2) + 10.0 * ndv + uTime * 0.6);
  gl_FragColor = vec4(col, 1.0);
}`;

  let U = {};
  function init() {
    const shader = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram();
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
    gl.bindAttribLocation(prog, 0, "a");
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
    gl.useProgram(prog);
    // One triangle that covers the whole canvas
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    U = {};
    for (const name of ["uRes", "uTime", "uPull", "uDark", "uA", "uB", "uC", "uPtr"]) U[name] = gl.getUniformLocation(prog, name);
    readColors();
    resize();
    return true;
  }

  /* Colours come from the theme tokens, so the form follows light/dark mode */
  const rgbOf = (name) => {
    const probe = document.createElement("span");
    probe.style.color = `var(${name})`;
    document.body.appendChild(probe);
    const rgb = getComputedStyle(probe).color.match(/[\d.]+/g).slice(0, 3).map((v) => v / 255);
    probe.remove();
    return rgb;
  };
  function readColors() {
    const light = root.getAttribute("data-theme") === "light";
    // Light mode's accents are darker for text contrast; lift them a little for the glossy form
    const lift = (c) => (light ? c.map((v) => v + (1 - v) * 0.18) : c);
    gl.uniform3fv(U.uA, lift(rgbOf("--accent")));
    gl.uniform3fv(U.uB, lift(rgbOf("--accent-3")));
    gl.uniform3fv(U.uC, lift(rgbOf("--accent-2")));
    gl.uniform1f(U.uDark, light ? 0 : 1);
  }

  let W = 0, H = 0;
  function resize() {
    const rect = canvas.getBoundingClientRect();
    W = rect.width;
    H = rect.height;
    // The shader runs once per pixel, so cap the resolution
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5, 900 / Math.max(W, H, 1));
    canvas.width = Math.max(1, Math.round(W * dpr));
    canvas.height = Math.max(1, Math.round(H * dpr));
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(U.uRes, canvas.width, canvas.height);
  }

  let time = 2, pull = 0;
  const ptr = [0, 0, 1];
  function draw() {
    gl.uniform1f(U.uTime, time);
    gl.uniform1f(U.uPull, pull);
    gl.uniform3fv(U.uPtr, ptr);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // Pointer, in the shader's screen units (the shorter side spans -1 to 1).
  // A mouse swells the form just by hovering; on touch screens a tap or drag pokes it,
  // and the swell lingers a moment after the finger lifts so a quick tap is seen.
  const hero = $("#top");
  const pointer = { u: 0, v: 0, on: false, until: 0 };
  const aim = (e) => {
    const rect = canvas.getBoundingClientRect(), half = Math.min(rect.width, rect.height) / 2 || 1;
    pointer.u = (e.clientX - rect.left - rect.width / 2) / half;
    pointer.v = -(e.clientY - rect.top - rect.height / 2) / half;
    pointer.on = true;
    pointer.until = 0;
  };
  const release = (e) => {
    if (e.pointerType === "mouse") pointer.on = false;
    else if (pointer.on && !pointer.until) pointer.until = performance.now() + 700;
  };
  hero.addEventListener("pointermove", aim);
  hero.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") aim(e); });
  hero.addEventListener("pointerup", (e) => { if (e.pointerType !== "mouse") release(e); });
  hero.addEventListener("pointercancel", release);
  hero.addEventListener("pointerleave", release);

  let raf = 0, running = false, last = 0;
  function tick(now) {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    time += dt;
    if (pointer.until && now > pointer.until) { pointer.on = false; pointer.until = 0; }
    // Aim the bulge where the pointer's ray meets the form (or passes closest to it)
    let target = 0;
    if (pointer.on && Math.hypot(pointer.u, pointer.v) < 1.3) {
      const rx = pointer.u * LENS, ry = pointer.v * LENS, rl = Math.hypot(rx, ry, 1);
      const dx = rx / rl, dy = ry / rl, dz = -1 / rl;
      const b = CAM * dz, h = b * b - (CAM * CAM - 1), t = h > 0 ? -b - Math.sqrt(h) : -b;
      const px = dx * t, py = dy * t, pz = CAM + dz * t, m = Math.hypot(px, py, pz) || 1;
      const k = Math.min(1, dt * 8);
      ptr[0] += (px / m - ptr[0]) * k;
      ptr[1] += (py / m - ptr[1]) * k;
      ptr[2] += (pz / m - ptr[2]) * k;
      target = 1;
    }
    pull += (target - pull) * Math.min(1, dt * 3);
    draw();
    if (running) raf = requestAnimationFrame(tick);
  }
  function start() { if (!running && !reduceMotion) { running = true; last = 0; raf = requestAnimationFrame(tick); } }
  function stop() { running = false; cancelAnimationFrame(raf); }

  if (!init()) { fig.classList.add("no-webgl"); return; }
  draw(); // static first paint (and the only paint with reduced motion)

  new ResizeObserver(() => { resize(); if (!running) draw(); }).observe(fig);
  document.addEventListener("themechange", () => { readColors(); if (!running) draw(); });

  let heroVisible = false;
  new IntersectionObserver(([e]) => {
    heroVisible = e.isIntersecting;
    heroVisible ? start() : stop();
  }).observe(hero);
  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : heroVisible && start()));

  // If the GPU drops the context, wait for it to come back and rebuild
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); stop(); });
  canvas.addEventListener("webglcontextrestored", () => { if (init()) { draw(); if (heroVisible && !document.hidden) start(); } });
})();
