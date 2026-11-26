{

  // ==========================================================
  // SUBSAVER: APP LOGIC
  // Everything the app does lives in this file.
  // It is wrapped in { } so its variables do not leak into the page.
  //
  // SMALL HELPERS
  // Short functions used everywhere below.
  // ==========================================================

  // $("id") is a shortcut for document.getElementById("id")
  const $ = (id) => document.getElementById(id);

  // esc() makes user text safe before putting it into HTML
  const esc = (s) =>
    String(s ?? "").replace(
      /[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
    );

  // rs(1200) gives "₹1,200"
  const rs = (n) => "₹" + Math.round(n).toLocaleString("en-IN");

  // Times a year each billing cycle is charged (w = week, m = month, q = 3 months, y = year)
  const MUL = { w: 52, m: 12, q: 4, y: 1 },
    CYC = { w: "week", m: "month", q: "3 months", y: "year" };

  // d2s turns a Date into "2026-11-26", s2d turns that text back into a Date
  const d2s = (d) =>
    d.getFullYear() +
    "-" +
    String(d.getMonth() + 1).padStart(2, "0") +
    "-" +
    String(d.getDate()).padStart(2, "0");
  const s2d = (s) => {
    const [y, m, d] = s.split("-").map(Number);
    return new Date(y, m - 1, d);
  };

  // ==========================================================
  // TODAY'S DATE
  // OFF is only used in test mode (?test in the link) to pretend it is a later week.
  // ==========================================================
  let OFF = 0;
  try {
    OFF = +(localStorage.getItem("subgrave.off") || 0);
  } catch (e) {}
  const TODAY = s2d(d2s(new Date(Date.now() + OFF * 864e5)));
  const ago = (n) => d2s(new Date(TODAY.getTime() - n * 864e5));
  const fwd = (n) => d2s(new Date(TODAY.getTime() + n * 864e5));
  const pretty = (s) => s2d(s).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

  // ==========================================================
  // SAVED DATA
  // The list of subscriptions is saved in the browser under this key.
  // touring is true while Penny's guide runs (example data shown, nothing saved).
  // ==========================================================
  const KEY = "subgrave.v1";
  let touring = false,
    REAL = null;

  // The example buttons shown in the Add popup
  const QUICK = [
    ["Netflix", "Streaming"],
    ["Spotify", "Music"],
    ["Prime Video", "Streaming"],
    ["Swiggy One", "Food"],
    ["Gym", "Fitness"],
    ["iCloud+", "Cloud"],
  ];


  // S holds every subscription. Each one looks like:
  // { id, name, price, cyc, cat, renew, added, log, status }
  // log keeps weekly check-in answers, e.g. { "2026-11-16": 0, "2026-11-23": 2 }
  let S = [],
    demo = false,
    editId = null,
    undo = null;

  // ==========================================================
  // EXAMPLE DATA FOR THE GUIDE
  // Only shown while Penny's guide is running. Never saved.
  // ==========================================================
  function demoData() {
    return [
      {
        name: "Netflix",
        added: ago(60),
        log: { [wkAgo(2)]: 2, [wkAgo(3)]: 2, [wkAgo(4)]: 1 },
        price: 649,
        cyc: "m",
        cat: "Streaming",
        renew: fwd(9),
      },
      {
        name: "Spotify",
        added: ago(60),
        log: { [wkAgo(2)]: 2, [wkAgo(3)]: 2, [wkAgo(4)]: 2 },
        price: 119,
        cyc: "m",
        cat: "Music",
        renew: fwd(4),
      },
      {
        name: "ChatGPT Plus",
        added: ago(60),
        log: { [wkAgo(2)]: 2, [wkAgo(3)]: 2, [wkAgo(4)]: 2 },
        price: 1999,
        cyc: "m",
        cat: "Work",
        renew: fwd(17),
      },
      {
        name: "iCloud+",
        added: ago(60),
        log: { [wkAgo(2)]: 2, [wkAgo(3)]: 2, [wkAgo(4)]: 2 },
        price: 75,
        cyc: "m",
        cat: "Cloud",
        renew: fwd(12),
      },
      {
        name: "Swiggy One",
        added: ago(60),
        log: { [wkAgo(2)]: 0, [wkAgo(3)]: 1, [wkAgo(4)]: 1 },
        price: 299,
        cyc: "q",
        cat: "Food",
        renew: fwd(26),
      },
      {
        name: "Prime Video",
        added: ago(60),
        log: { [wkAgo(2)]: 0, [wkAgo(3)]: 0, [wkAgo(4)]: 1 },
        price: 1499,
        cyc: "y",
        cat: "Streaming",
        renew: fwd(41),
      },
      {
        name: "Gym",
        added: ago(60),
        log: { [wkAgo(2)]: 0, [wkAgo(3)]: 0, [wkAgo(4)]: 0 },
        price: 1500,
        cyc: "m",
        cat: "Fitness",
        renew: fwd(6),
      },
      {
        name: "YouTube Premium",
        added: ago(60),
        log: { [wkAgo(2)]: 0, [wkAgo(3)]: 0, [wkAgo(4)]: 1 },
        price: 149,
        cyc: "m",
        cat: "Music",
        renew: fwd(21),
      },
      {
        name: "LinkedIn Premium",
        added: ago(60),
        log: { [wkAgo(2)]: 0, [wkAgo(3)]: 0, [wkAgo(4)]: 0 },
        price: 1500,
        cyc: "m",
        cat: "Work",
        renew: fwd(2),
      },
      {
        name: "Zomato Gold",
        added: ago(60),
        log: { [wkAgo(2)]: 0, [wkAgo(3)]: 0, [wkAgo(4)]: 0 },
        price: 30,
        cyc: "m",
        cat: "Food",
        renew: "",
        status: "gone",
        gone: ago(20),
      },
    ].map((s, i) => ({ id: "d" + i, status: "live", ...s }));
  }

  // Save the list to the browser (skipped during the guide)
  function save() {
    if (touring) return;
    try {
      localStorage.setItem(KEY, JSON.stringify({ S, demo }));
    } catch (e) {}
  }

  // ==========================================================
  // WEEKS
  // wk() gives the Monday that starts a week, e.g. "2026-11-23".
  // Weekly check-in answers are stored under that Monday.
  // ==========================================================
  const wk = (d = TODAY) => {
    const x = new Date(d);
    x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
    return d2s(x);
  };
  const wkAgo = (n) => wk(new Date(TODAY.getTime() - n * 7 * 864e5));

  // ==========================================================
  // LOAD SAVED DATA
  // first = true means this is the user's first visit.
  // ==========================================================
  let first = false;
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "null");
    if (v && Array.isArray(v.S)) {
      S = v.S;
      demo = !!v.demo;
    } else {
      S = [];
      first = true;
    }
  } catch (e) {
    S = [];
    first = true;
  }
  if (demo) {
    S = [];
    demo = false;
  }
  S.forEach((s) => {
    if (!s.added) {
      s.added = d2s(TODAY);
      s.log = {};
    }
    if (!s.log) s.log = {};
  });

  // ==========================================================
  // WEEKLY CHECK-IN RULES
  // dueWeek: the week being checked (Sunday: this week. Monday to Saturday: last week).
  // firstWeek: a new subscription joins check-ins only after a full week of tracking.
  // eligible: should this subscription be in that week's check-in?
  // ==========================================================
  const addDays = (str, n) => d2s(new Date(s2d(str).getTime() + n * 864e5));
  const dueWeek = () => (TODAY.getDay() === 0 ? wk() : wkAgo(1));
  const firstWeek = (s) => {
    const a = s2d(s.added),
      m = wk(a);
    return a.getDay() === 1 || a.getDay() === 0
      ? a.getDay() === 0
        ? addDays(m, 7)
        : m
      : addDays(m, 7);
  };
  const eligible = (s, w) => s.status !== "gone" && firstWeek(s) <= w;
  const nextSun = () => addDays(d2s(TODAY), TODAY.getDay() === 0 ? 7 : 7 - TODAY.getDay());
  const range = (w) => pretty(w) + " to " + pretty(addDays(w, 6));


  // ==========================================================
  // NUMBERS FOR EACH SUBSCRIPTION
  // yr: yearly cost. hist: check-in answers, newest first.
  // ==========================================================
  const yr = (s) => s.price * MUL[s.cyc];
  const since = (s) => (s.last ? Math.round((TODAY - s2d(s.last)) / 864e5) : null);
  const hist = (s) =>
    Object.entries(s.log || {})
      .sort((a, b) => (a[0] < b[0] ? 1 : -1))
      .map((x) => x[1]);

  // state() decides which group a subscription is in:
  //   new  = no check-in yet
  //   ok   = used last week
  //   risk = not used last week ("Fading")
  //   dead = not used 2 weeks in a row (goes to the Graveyard)
  const state = (s) => {
    // The user marked it "Not using it" themselves
    if (s.notUsing) return "dead";
    const v = hist(s);
    if (!v.length) return "new";
    if (v.length >= 2 && v[0] === 0 && v[1] === 0) return "dead";
    return v[0] === 0 ? "risk" : "ok";
  };

  // Short text on each card, e.g. "not used for 3 weeks"
  const useTxt = (s) => {
    const v = hist(s),
      st = state(s);
    if (s.notUsing) return "you marked it as not in use";
    if (!v.length) return "first check-in " + pretty(addDays(firstWeek(s), 6)) + " (Sun)";
    if (st === "dead") {
      let n = 0;
      for (const x of v) {
        if (x) break;
        n++;
      }
      return "not used for " + n + " weeks";
    }
    return v[0] === 0
      ? "not used last check-in"
      : v[0] === 1
        ? "used once last check-in"
        : "used 2+ times last check-in";
  };

  // Date of the next charge, moved forward by billing cycle until it is in the future
  function next(s) {
    if (!s.renew) return null;
    let d = s2d(s.renew);
    let g = 0;
    while (d < TODAY && g++ < 600) {
      if (s.cyc === "w") d = new Date(d.getTime() + 7 * 864e5);
      else
        d = new Date(
          d.getFullYear(),
          d.getMonth() + (s.cyc === "m" ? 1 : s.cyc === "q" ? 3 : 12),
          d.getDate(),
        );
    }
    return d;
  }

  // Estimated cost per use, from the average weekly check-in answers
  const cpu = (s) => {
    const v = hist(s).slice(0, 8);
    if (!v.length) return null;
    const u = (v.reduce((a, x) => a + x, 0) / v.length) * 4.33;
    return u > 0 ? yr(s) / 12 / u : null;
  };


  // ==========================================================
  // DRAW THE SCREEN
  // render() redraws every part of the page from S.
  // It runs after every change, then saves.
  // ==========================================================
  function render() {
    const live = S.filter((s) => s.status !== "gone"),
      gone = S.filter((s) => s.status === "gone");
    const dead = live.filter((s) => state(s) === "dead");
    const Y = live.reduce((a, s) => a + yr(s), 0),
      D = dead.reduce((a, s) => a + yr(s), 0),
      G = gone.reduce((a, s) => a + yr(s), 0);
    $("sYear").textContent = rs(Y);
    $("sMonth").textContent = rs(Y / 12);
    $("sDead").textContent = rs(D);
    $("sSaved").textContent = rs(G);
    $("demoNote").textContent = demo ? "Example data for the guide." : "";
    const sorted = [...dead].sort((a, b) => yr(b) - yr(a)),
      show = sorted.slice(0, 8);
    $("scene").innerHTML =
      '<div class="moon"></div>' +
      (dead.length
        ? `<div class="msg">Buried here<b>${rs(D)} a year</b>on ${dead.length} unused subscription${dead.length > 1 ? "s" : ""}.</div><div class="stones">${show
            .map((s) => {
              const d = since(s);
              return `<button class="stone" data-go="${esc(s.id)}" style="transform:rotate(${((s.name.length * 7) % 7) - 3}deg)" title="Show ${esc(s.name)}"><small>R.I.P.</small><strong>${esc(s.name)}</strong><small>${esc(useTxt(s).replace(/^./, (c) => c.toUpperCase()))}</small><em>${rs(yr(s))}/yr</em></button>`;
            })
            .join(
              "",
            )}${sorted.length > 8 ? `<span class="more">+${sorted.length - 8} more</span>` : ""}</div>`
        : `<div class="empty"><b style="font:800 28px Cinzel,serif;color:var(--ink)">The graveyard is empty</b><br>Everything gets used. Nice.</div>`) +
      '<div class="ground"></div>';
    const order = { dead: 0, risk: 1, new: 2, ok: 3 };
    const qv = ($("q").value || "").trim().toLowerCase();
    const L = [...live]
      .filter((s) => !qv || s.name.toLowerCase().includes(qv) || s.cat.toLowerCase().includes(qv))
      .sort((a, b) => order[state(a)] - order[state(b)] || yr(b) - yr(a));
    const pn = pending().length;
    $("due").hidden = !pn;
    $("dueN").textContent =
      `For ${range(dueWeek())}. ${pn} to review. Open until ${pretty(addDays(dueWeek(), 12))}.`;
    $("ciOpen").textContent = pn
      ? `Weekly check-in (${pn})`
      : "Next check-in: Sun " + pretty(nextSun());
    $("ciOpen").className = pn ? "" : "gh";
    $("nDead").textContent = dead.length || "";
    $("nLive").textContent = live.length || "";
    $("cnt").textContent = `${live.length} active, ${dead.length} in the graveyard`;
    $("list").innerHTML = L.length
      ? L.map((s) => {
          const st = state(s),
            d = since(s),
            c = cpu(s),
            n = next(s);
          const tag =
            st === "new"
              ? '<span class="tag t-new">New</span>'
              : st === "dead"
                ? '<span class="tag t-dead">Graveyard</span>'
                : st === "risk"
                  ? '<span class="tag t-risk">Fading</span>'
                  : '<span class="tag t-ok">In use</span>';
          return `<div class="sub-c" id="c-${esc(s.id)}"><div><div class="nm">${esc(s.name)} ${tag}</div><div class="meta">${rs(s.price)} every ${CYC[s.cyc]} · ${esc(useTxt(s))}${c != null ? " · about " + rs(c) + " per use" : ""}${n ? " · next charge " + pretty(d2s(n)) : ""}</div></div><div class="yr">${rs(yr(s))}<small>per year</small></div><div class="acts"><button class="sm gh" data-a="edit" data-id="${esc(s.id)}">Edit</button>${st === "dead" ? `<button class="sm rd" data-a="bury" data-id="${esc(s.id)}">I cancelled it</button>` : `<button class="sm gh" data-a="bury" data-id="${esc(s.id)}">Cancelled</button>`}${s.notUsing ? `<button class="sm gh" data-a="using" data-id="${esc(s.id)}">Still using it</button>` : st !== "dead" ? `<button class="sm gh" data-a="notusing" data-id="${esc(s.id)}">Not using it</button>` : ""}<button class="sm gh" data-a="del" data-id="${esc(s.id)}">Delete</button></div></div>`;
        }).join("")
      : qv
        ? '<p class="note">No match for that search.</p>'
        : '<p class="note">Nothing here yet. Add your first one.</p>';
    const up = live
      .map((s) => ({ s, n: next(s) }))
      .filter((x) => x.n && (x.n - TODAY) / 864e5 <= 30)
      .sort((a, b) => a.n - b.n);
    $("upTot").textContent = up.length
      ? `${rs(up.reduce((a, x) => a + x.s.price, 0))} due in 30 days.`
      : "No charges coming up.";
    $("up").innerHTML = up
      .map(
        (x) =>
          `<li><span class="d">${pretty(d2s(x.n))}</span><span>${esc(x.s.name)}${state(x.s) === "dead" ? ' <span class="tag t-dead">unused</span>' : ""}</span><span class="p">${rs(x.s.price)}</span></li>`,
      )
      .join("");
    const cat = {};
    live.forEach((s) => (cat[s.cat] = (cat[s.cat] || 0) + yr(s)));
    const ce = Object.entries(cat).sort((a, b) => b[1] - a[1]),
      cm = ce[0]?.[1] || 1;
    $("cats").innerHTML =
      ce
        .map(
          ([k, v]) =>
            `<div class="bar"><span>${esc(k)}</span><div class="tr"><div class="fl" style="width:${((100 * v) / cm).toFixed(1)}%"></div></div><em>${rs(v)}</em></div>`,
        )
        .join("") || '<p class="note">Nothing yet.</p>';
    $("wasteBig").textContent = rs(D) + " / yr";
    $("inst").innerHTML = D
      ? [
          [250, "plates of biryani"],
          [300, "movie tickets"],
          [4000, "weekend trips"],
          [1800, "pairs of shoes"],
        ]
          .map(([p, t]) => `<div><b>${Math.floor(D / p).toLocaleString("en-IN")}</b> ${t}</div>`)
          .join("")
      : "<div>Nothing wasted.</div>";
    $("rest").innerHTML = gone.length
      ? gone
          .map(
            (s) =>
              `<div><b>${esc(s.name)}</b> · saves ${rs(yr(s))}/yr${s.gone ? " · cancelled " + pretty(s.gone) : ""} <button class="sm gh" data-a="revive" data-id="${esc(s.id)}" style="margin-left:6px">Revive</button></div>`,
          )
          .join("")
      : '<p class="note">Nothing cancelled yet.</p>';
    save();
  }


  // ==========================================================
  // SMALL POP-UP MESSAGE
  // Shows a message at the bottom, with Undo if fn is given.
  // ==========================================================
  function toast(msg, fn) {
    $("tMsg").textContent = msg;
    undo = fn;
    $("tUndo").hidden = !fn;
    $("toast").classList.add("on");
    clearTimeout(toast.t);
    toast.t = setTimeout(() => $("toast").classList.remove("on"), 5000);
  }
  $("tUndo").onclick = () => {
    if (undo) {
      undo();
      undo = null;
      render();
    }
    $("toast").classList.remove("on");
  };

  // A copy of the list, used for Undo
  const snap = () => JSON.parse(JSON.stringify(S));
  function leaveDemo() {
    if (demo) {
      demo = false;
    }
  }


  // ==========================================================
  // ADD / EDIT POPUP
  // The form for adding or editing a subscription.
  // ==========================================================
  $("chips").innerHTML = QUICK.map(
    ([n, k]) => `<button type="button" data-n="${esc(n)}" data-k="${esc(k)}">${esc(n)}</button>`,
  ).join("");
  $("chips").onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    $("fn").value = b.dataset.n;
    $("fk").value = b.dataset.k;
    $("fp").focus();
  };
  function resetForm() {
    $("f").reset();
    editId = null;
    $("fTitle").textContent = "Add a subscription";
    $("fSave").textContent = "Add";
    $("more").open = false;
  }
  resetForm();
  $("fCancel").onclick = () => {
    resetForm();
    closeD($("addD"));
  };

  // Save button: add a new subscription or update the one being edited
  $("f").onsubmit = (e) => {
    e.preventDefault();
    const o = {
      name: $("fn").value.trim(),
      price: +$("fp").value || 0,
      cyc: $("fc").value,
      renew: $("fr").value,
      cat: $("fk").value,
    };
    if (!o.name) return;
    if (editId) {
      Object.assign(
        S.find((s) => s.id === editId),
        o,
      );
    } else {
      S.push({
        id: "s" + Date.now().toString(36),
        status: "live",
        log: {},
        added: d2s(TODAY),
        ...o,
      });
      leaveDemo();
    }
    resetForm();
    render();
    closeD($("addD"));
  };

  // ==========================================================
  // BUTTONS ON EACH CARD
  // Edit, I cancelled it, Delete, Revive, and clicking a tombstone.
  // ==========================================================
  document.addEventListener("click", (e) => {
    const st = e.target.closest("[data-go]");
    if (st) {
      show("subscriptions");
      const c = $("c-" + st.dataset.go);
      if (c) {
        c.scrollIntoView({ behavior: "smooth", block: "center" });
        c.style.outline = "2px solid var(--red)";
        setTimeout(() => (c.style.outline = ""), 1600);
      }
      return;
    }
    const b = e.target.closest("[data-a]");
    if (!b) return;
    const s = S.find((x) => x.id === b.dataset.id);
    if (!s) return;
    const a = b.dataset.a,
      prev = snap();
    if (a === "edit") {
      editId = s.id;
      $("fn").value = s.name;
      $("fp").value = s.price;
      $("fc").value = s.cyc;
      $("more").open = true;
      $("fr").value = s.renew || "";
      $("fk").value = s.cat;
      $("fTitle").textContent = "Edit " + s.name;
      $("fSave").textContent = "Save changes";
      openD($("addD"));
      $("fn").focus();
    }
    if (a === "bury") {
      s.status = "gone";
      s.gone = d2s(TODAY);
      render();
      toast(`${s.name} laid to rest. Saving ${rs(yr(s))} a year.`, () => (S = prev));
    }
    // "Not using it": send it straight to the graveyard without waiting for check-ins
    if (a === "notusing") {
      s.notUsing = true;
      render();
      toast(`${s.name} moved to the graveyard.`, () => (S = prev));
    }
    // "Still using it": bring it back from the graveyard
    if (a === "using") {
      s.notUsing = false;
      render();
      toast(`${s.name} is back in use.`, () => (S = prev));
    }
    if (a === "revive") {
      s.status = "live";
      s.log = {};
      s.notUsing = false;
      s.added = d2s(TODAY);
      render();
    }
    if (a === "del") {
      S = S.filter((x) => x !== s);
      render();
      toast(`Deleted ${s.name}.`, () => (S = prev));
    }
  });

  // Clear all: removes every subscription (Undo is offered)
  $("clear").onclick = () => {
    const prev = snap(),
      pd = demo;
    S = [];
    demo = false;
    render();
    toast("Cleared everything.", () => {
      S = prev;
      demo = pd;
    });
  };

  // Copy a short text summary to the clipboard
  $("copy").onclick = async () => {
    const live = S.filter((s) => s.status !== "gone"),
      dead = live.filter((s) => state(s) === "dead");
    const t = [
      `My subscriptions: ${rs(live.reduce((a, s) => a + yr(s), 0))} a year`,
      `Unused (graveyard): ${dead.map((s) => s.name).join(", ") || "none"}, worth ${rs(dead.reduce((a, s) => a + yr(s), 0))} a year`,
      "Made with SubSaver",
    ].join("\n");
    try {
      await navigator.clipboard.writeText(t);
      $("copy").textContent = "Copied!";
    } catch (e) {
      $("bk").value = t;
      $("copy").textContent = "Summary is in the Backup box";
    }
    setTimeout(() => ($("copy").textContent = "Copy summary"), 2500);
  };


  // Search box: redraw the list as the user types
  $("q").addEventListener("input", render);


  // ==========================================================
  // TABS
  // show() displays one tab and hides the others.
  // ==========================================================
  const TABS = ["graveyard", "subscriptions", "spending", "cancelled"];
  function show(t, fromHash) {
    if (!TABS.includes(t)) t = "graveyard";
    document.querySelectorAll(".pane").forEach((p) => (p.hidden = p.dataset.tab !== t));
    document.querySelectorAll(".tabs [data-t]").forEach((b) => {
      const on = b.dataset.t === t;
      b.setAttribute("aria-selected", on);
      b.tabIndex = on ? 0 : -1;
      if (on) b.scrollIntoView({ block: "nearest", inline: "nearest" });
    });
    if (location.hash.slice(1) !== t) {
      try {
        history.replaceState(null, "", "#" + t);
      } catch (e) {}
    }
    window.scrollTo(0, 0);
  }
  document.querySelector(".tabs").addEventListener("click", (e) => {
    const b = e.target.closest("[data-t]");
    if (b) show(b.dataset.t);
  });
  document.querySelector(".tabs").addEventListener("keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const i = TABS.indexOf(location.hash.slice(1)),
      n = TABS[(Math.max(0, i) + (e.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length];
    show(n);
    document.querySelector(`.tabs [data-t="${n}"]`).focus();
  });

  // Open the Add popup
  const goForm = () => {
    show("subscriptions");
    resetForm();
    openD($("addD"));
    $("fn").focus();
  };
  $("goAdd").onclick = goForm;
  $("addBtn").onclick = goForm;
  $("fab").onclick = goForm;

  // Open or close a popup window
  const openD = (d) => {
    try {
      d.showModal();
    } catch (e) {
      d.setAttribute("open", "");
    }
  };
  const closeD = (d) => {
    try {
      d.close();
    } catch (e) {
      d.removeAttribute("open");
    }
  };

  // ==========================================================
  // WEEKLY CHECK-IN (FLASHCARDS)
  // pending(): subscriptions still waiting for an answer this week.
  // ciCard(): shows one flashcard at a time.
  // ==========================================================
  function pending() {
    const k = dueWeek();
    return S.filter((s) => eligible(s, k) && (s.log || {})[k] == null);
  }
  let CQ = [],
    CI = 0;
  function ciCard() {
    const box = $("ciList");
    if (CI >= CQ.length) {
      const dead = S.filter((s) => s.status !== "gone" && state(s) === "dead");
      box.innerHTML = `<div class="flash"><div class="fk">All done</div><div class="fn">See you next week</div><p class="note">${dead.length ? dead.length + " in the graveyard, wasting " + rs(dead.reduce((a, s) => a + yr(s), 0)) + " a year." : "Nothing in the graveyard. Nice."}</p></div>`;
      $("ciRes").textContent = "";
      $("ciDone").textContent = "Close";
      return;
    }
    const s = CQ[CI],
      v = (s.log || {})[dueWeek()];
    box.innerHTML = `<div class="flash"><div class="fk">${CI + 1} of ${CQ.length}</div><div class="fn">${esc(s.name)}</div><div class="note">${rs(yr(s))} a year</div><p style="margin:16px 0 10px">How many times did you use it from ${range(dueWeek())}?</p><div class="fbtn">${[
      [0, "Not at all"],
      [1, "Once"],
      [2, "2 or more"],
    ]
      .map(([n, t]) => `<button data-u="${n}" class="${v === n ? "" : "gh"}">${t}</button>`)
      .join("")}</div></div>`;
    $("ciRes").innerHTML =
      `<div class="dots">${CQ.map((_, i) => `<i class="${i < CI ? "on" : i === CI ? "cur" : ""}"></i>`).join("")}</div>`;
    $("ciDone").textContent = "Skip";
  }
  function startCI() {
    CQ = pending();
    if (!CQ.length) {
      toast("Next check-in opens on Sunday, " + pretty(nextSun()) + ".", null);
      return;
    }
    CI = 0;
    ciCard();
    openD($("ci"));
  }
  $("ciOpen").onclick = () => startCI();
  $("dueGo").onclick = () => startCI();
  $("ciList").onclick = (e) => {
    const b = e.target.closest("[data-u]");
    if (!b) return;
    const s = CQ[CI];
    s.log = s.log || {};
    s.log[dueWeek()] = +b.dataset.u;
    // Used it this week? Then it is clearly not "not in use" anymore
    if (+b.dataset.u > 0) s.notUsing = false;
    CI++;
    render();
    ciCard();
  };
  $("ciDone").onclick = () => {
    if (CI < CQ.length) {
      CI++;
      ciCard();
    } else closeD($("ci"));
  };

  // ==========================================================
  // BACKUP
  // Copy the list as text, or paste it back to restore.
  // ==========================================================
  $("bkCopy").onclick = async () => {
    const t = JSON.stringify({ app: "subgrave", S });
    try {
      await navigator.clipboard.writeText(t);
      $("bkMsg").textContent = "Copied. Save it somewhere safe.";
    } catch (e) {
      $("bk").value = t;
      $("bk").select();
      $("bkMsg").textContent = "Copy it from the box.";
    }
  };
  $("bkLoad").onclick = () => {
    try {
      const v = JSON.parse($("bk").value);
      if (!Array.isArray(v.S)) throw 0;
      const prev = snap();
      S = v.S;
      demo = false;
      render();
      $("bkMsg").textContent = `Restored ${S.length} subscriptions.`;
      toast("Backup restored.", () => (S = prev));
    } catch (e) {
      $("bkMsg").textContent = "That is not a valid backup.";
    }
  };

  // ==========================================================
  // INSTALL AS AN APP
  // Shows the install banner when the browser allows it (needs https, e.g. Netlify).
  // On iPhone it explains how to add the app to the home screen.
  // ==========================================================
  let dp = null;
  const standalone =
    matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  let instX = false;
  try {
    instX = localStorage.getItem("subgrave.instx") === "1";
  } catch (e) {}
  function instUI() {
    const show = !standalone && !instX && (dp || ios);
    $("instBar").hidden = !show;
    if (!dp && ios) {
      $("instTxt").textContent = "On iPhone, tap Share, then Add to Home Screen.";
      $("instGo").hidden = true;
    } else $("instGo").hidden = false;
  }
  addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    dp = e;
    $("install").hidden = false;
    instUI();
  });
  addEventListener("appinstalled", () => {
    dp = null;
    $("install").hidden = true;
    $("instBar").hidden = true;
  });
  $("instX").onclick = () => {
    instX = true;
    try {
      localStorage.setItem("subgrave.instx", "1");
    } catch (e) {}
    instUI();
  };
  $("instGo").onclick = () => $("install").click();
  instUI();

  // Quietly ask the browser not to delete our saved data
  if (navigator.storage && navigator.storage.persist) {
    navigator.storage
      .persisted()
      .then((p) => {
        if (!p) return navigator.storage.persist();
      })
      .catch(() => {});
  }
  $("install").onclick = async () => {
    if (!dp) return;
    dp.prompt();
    try {
      await dp.userChoice;
    } catch (e) {}
    dp = null;
    $("install").hidden = true;
    instUI();
  };

  // Offline support: register sw.js (only on a real https site)
  if (
    "serviceWorker" in navigator &&
    location.protocol === "https:" &&
    !/claude\.ai|claudeusercontent/.test(location.host)
  ) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }

  // ==========================================================
  // TEST MODE
  // Add ?test to the link to get a "Skip 1 week" button.
  // ==========================================================
  if (/[?&]test/.test(location.search)) {
    const t = document.createElement("div");
    t.style.cssText =
      "position:fixed;left:12px;bottom:12px;z-index:9;display:flex;gap:6px;align-items:center;background:#2a2417;border:1px solid #4a3d1c;border-radius:12px;padding:6px 10px;font-size:13px";
    t.innerHTML = `<span>Test: today is ${pretty(d2s(TODAY))}</span><button class="sm" id="skipW">Skip 1 week</button><button class="sm gh" id="resetW">Reset</button>`;
    document.body.appendChild(t);
    $("skipW").onclick = () => {
      try {
        localStorage.setItem("subgrave.off", OFF + 7);
      } catch (e) {}
      location.reload();
    };
    $("resetW").onclick = () => {
      try {
        localStorage.removeItem("subgrave.off");
      } catch (e) {}
      location.reload();
    };
  }

  // ==========================================================
  // START THE APP
  // Draw everything and open the right tab.
  // ==========================================================
  render();
  show((location.hash || "").slice(1), true);
  addEventListener("hashchange", () => show(location.hash.slice(1), true));
  addEventListener("load", () => window.scrollTo(0, 0));

  // ==========================================================
  // PENNY'S GUIDE
  // Each step can switch to a tab (tab) and highlight an element (el).
  // ==========================================================
  const STEPS = [
    {
      t: "Hi, I'm Penny!",
      p: "I help you stop paying for things you don't use. Let me show you around.",
    },
    {
      tab: "graveyard",
      el: ".stats",
      t: "Your money at a glance",
      p: "What you spend each year and month, what is wasted, and what you saved.",
    },
    {
      tab: "graveyard",
      el: "#scene",
      t: "The Graveyard",
      p: "Subscriptions you stopped using rest here, with what they cost you each year.",
    },
    {
      tab: "graveyard",
      el: "#ciOpen",
      t: "Weekly check-in",
      p: "Every Sunday, tell me how much you used each one. Unused 2 weeks in a row? Off to the graveyard.",
    },
    {
      tab: "subscriptions",
      el: "#addBtn",
      t: "Add a subscription",
      p: "Any subscription at all. Just the name, price and how often you pay.",
    },
    { tab: "subscriptions", el: "#q", t: "Search", p: "Find any subscription in your list." },
    {
      tab: "subscriptions",
      el: "#list .sub-c",
      t: "Your cards",
      p: 'Each card shows the yearly cost. Not using one? Tap "Not using it". Cancelled it? Tap "Cancelled".',
    },
    {
      tab: "spending",
      el: ".three",
      t: "Spending",
      p: "What charges next, which categories cost most, and what wasted money could buy.",
    },
    {
      tab: "cancelled",
      el: "#rest",
      t: "Cancelled & backup",
      p: "Your savings live here. Below it, back up your list to move it to another device.",
    },
    { el: "#guideBtn", t: "Need me again?", p: "Tap Guide any time to replay this tour." },
    { t: "You're all set!", end: 1 },
  ];
  let TI = 0;

  // Position the highlight box and Penny's speech bubble
  function placeT() {
    const st = STEPS[TI],
      el = st.el && document.querySelector(st.el),
      sp = $("spot"),
      bb = $("bub"),
      W = innerWidth,
      H = innerHeight,
      bw = bb.offsetWidth,
      bh = bb.offsetHeight;
    if (el && el.offsetParent !== null) {
      const r = el.getBoundingClientRect(),
        p = 8;
      sp.classList.remove("none");
      Object.assign(sp.style, {
        left: r.left - p + "px",
        top: r.top - p + "px",
        width: r.width + 2 * p + "px",
        height: r.height + 2 * p + "px",
      });
      let top = r.bottom + p + 14;
      if (top + bh > H - 10) top = r.top - p - 14 - bh;
      if (top < 10) top = H - bh - 12;
      bb.style.left = Math.min(Math.max(12, r.left + r.width / 2 - bw / 2), W - bw - 12) + "px";
      bb.style.top = top + "px";
    } else {
      sp.classList.add("none");
      bb.style.left = (W - bw) / 2 + "px";
      bb.style.top = Math.max(12, (H - bh) / 2) + "px";
    }
  }

  // Go to step i of the guide
  function goT(i) {
    TI = i;
    const st = STEPS[i];
    if (st.tab) show(st.tab);
    const el = st.el && document.querySelector(st.el);
    if (el) el.scrollIntoView({ block: "center" });
    const last = i === STEPS.length - 1,
      ex = demo;
    const p = st.end
      ? REAL && REAL.length
        ? "That was example data. Your own list is back now."
        : "That was example data. Your own list starts empty. Add your first subscription!"
      : st.p;
    $("bub").innerHTML =
      `<svg viewBox="0 0 40 44" width="64" height="70" aria-hidden="true"><use href="#ghost"/></svg><h4>${esc(st.t)}</h4><p>${esc(p)}</p><div class="bn">${st.end ? (REAL && REAL.length ? '<div><button data-tg="done">Done</button></div>' : '<div><button data-tg="start">Add my first one</button><button data-tg="done" class="lk">Later</button></div>') : `<button class="lk" data-tg="skip">Skip guide</button><div>${i ? `<span class="ct">${i} of ${STEPS.length - 2}</span>` : ""}${i ? '<button data-tg="back" class="lk">Back</button>' : ""}<button data-tg="next">${i ? "Next" : "Let's go"}</button></div>`}</div>`;
    requestAnimationFrame(() => setTimeout(placeT, 30));
    const nb = $("bub").querySelector("[data-tg=next],[data-tg=start],[data-tg=done]");
    if (nb) nb.focus({ preventScroll: true });
  }

  // Start the guide: keep the real list aside and show example data
  function startTour() {
    closeD($("addD"));
    closeD($("ci"));
    if (!touring) {
      REAL = S;
      touring = true;
      S = demoData();
      demo = true;
      render();
    }
    $("tour").classList.add("on");
    goT(0);
  }

  // End the guide: put the real list back
  function endTour() {
    $("tour").classList.remove("on");
    if (touring) {
      S = REAL || [];
      touring = false;
      demo = false;
      render();
    }
    try {
      localStorage.setItem("subgrave.tour", "1");
    } catch (e) {}
  }
  $("bub").addEventListener("click", (e) => {
    const b = e.target.closest("[data-tg]");
    if (!b) return;
    const a = b.dataset.tg;
    if (a === "next") goT(TI + 1);
    else if (a === "back") goT(TI - 1);
    else {
      endTour();
      if (a === "start") goForm();
      else show("graveyard");
    }
  });
  document.addEventListener("keydown", (e) => {
    if (!$("tour").classList.contains("on")) return;
    if (e.key === "Escape") {
      endTour();
    }
    if (e.key === "ArrowRight" && TI < STEPS.length - 1) goT(TI + 1);
    if (e.key === "ArrowLeft" && TI > 0) goT(TI - 1);
  });
  addEventListener("resize", () => {
    if ($("tour").classList.contains("on")) placeT();
  });
  $("guideBtn").onclick = startTour;

  // Show the guide automatically on the first visit only
  let seen = false;
  try {
    seen = localStorage.getItem("subgrave.tour") === "1";
  } catch (e) {}
  if (!seen) setTimeout(() => startTour(), 400);
}
