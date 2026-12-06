/* PolarOps website — simple, plain-language prototype.
   State lives in memory (and in browser storage when available). */
(function () {
  "use strict";
  const KEY = "polarops-simple-v1";
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  let S = load();
  let view = "home";

  function load() {
    try { const r = localStorage.getItem(KEY); if (r) return JSON.parse(r); } catch (e) { /* storage off */ }
    return window.SAMPLE();
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ } }
  function reset() { S = window.SAMPLE(); try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ } render(); }

  /* ---------------- time helpers ---------------- */
  const now = () => new Date(S.clock);
  const pad = (n) => String(n).padStart(2, "0");
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const hhmm = (s) => { const d = new Date(s); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const niceTime = () => { const d = now(); return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }) + ", " + hhmm(S.clock); };
  function ago(s) {
    const m = Math.round((now() - new Date(s)) / 60000);
    if (m < 1) return "just now";
    if (m < 60) return `${m} min ago`;
    if (m >= 48 * 60) return `${Math.round(m / 1440)} days ago`;
    const h = Math.floor(m / 60), r = m % 60;
    return `${h} h ${r ? r + " min " : ""}ago`;
  }
  function advance(minutes) { S.clock = iso(new Date(now().getTime() + minutes * 60000)); }

  /* ---------------- derived information ---------------- */
  const station = (id) => S.stations.find((s) => s.id === id) || { name: id };
  const supply = (id) => S.supplies.find((x) => x.id === id);
  const daysLeft = (x) => (x.perDay ? Math.floor(x.qty / x.perDay) : 99);
  const level = (x) => (x.qty <= x.min * 0.5 ? "crit" : x.qty <= x.min ? "low" : "ok");
  function personState(p) {
    if (p.status === "Back") return "back";
    const late = (now() - new Date(p.last)) / 60000 > p.every || now() > new Date(p.back);
    return late ? "late" : "ok";
  }
  function alerts() {
    const a = [];
    S.help.filter((h) => h.stage < 3).forEach((h) => a.push({ kind: "red", key: "help-" + h.id, text: `Help request: ${h.title} (${h.place})`, go: "help" }));
    S.people.filter((p) => personState(p) === "late").forEach((p) => a.push({ kind: "red", key: "late-" + p.id, text: `${p.name} has missed a check-in (last heard ${ago(p.last)})`, go: "people" }));
    S.supplies.filter((x) => level(x) !== "ok").forEach((x) => a.push({ kind: "orange", key: "low-" + x.id, text: `${x.name} at ${station(x.station).name} is running low: ${Math.round(x.qty)} ${x.unit} left (should be at least ${x.min})`, go: "supplies" }));
    S.shipments.filter((s) => s.delayed && s.stage < 4).forEach((s) => a.push({ kind: "orange", key: "delay-" + s.id, text: `Shipment ${s.id} to ${station(s.to).name} is delayed`, go: "shipments" }));
    return a;
  }

  /* ---------------- UI helpers ---------------- */
  function toast(msg, ms) {
    const t = $("#toast"); t.innerHTML = msg; t.classList.remove("hidden");
    clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.add("hidden"), ms || 3500);
  }
  function modal(html) { $("#modal-card").innerHTML = html; $("#modal").classList.remove("hidden"); }
  function closeModal() { $("#modal").classList.add("hidden"); }
  $("#modal").addEventListener("click", (e) => { if (e.target.id === "modal" || e.target.dataset.close !== undefined) closeModal(); });
  const pill = (txt, c) => `<span class="pill ${c || ""}">${esc(txt)}</span>`;

  /* ---------------- actions (also used by the guided demo) ---------------- */
  const A = {
    addTrip(t) {
      const n = S.trips.length + 2;
      const trip = Object.assign({ id: `EXP-2027-${pad(n).padStart(3, "0")}`, status: "Planned", start: "15 Jan 2027", end: "20 Mar 2027" }, t);
      S.trips.unshift(trip); render(); return trip;
    },
    addShipment(sh) {
      const id = "SHP-0" + (160 + S.shipments.length);
      const s = Object.assign({ id, stage: 0, by: "Ship", eta: "In about 3 weeks" }, sh);
      S.shipments.unshift(s); render(); return s;
    },
    moveShipment(id) {
      const s = S.shipments.find((x) => x.id === id);
      if (s.stage < 3) { s.stage++; s.delayed = false; if (s.stage === 3) s.eta = "Arrived"; }
      render(); return s;
    },
    unloadShipment(id) {
      const s = S.shipments.find((x) => x.id === id);
      if (s.stage !== 3) return null;
      const added = [];
      s.items.forEach((it) => { const x = supply(it.supply); if (x) { x.qty += it.qty; added.push(`${it.qty} ${x.unit} of ${x.name.toLowerCase()}`); } });
      s.stage = 4; render(); return added;
    },
    useSupply(id, qty) { const x = supply(id); x.qty = Math.max(0, x.qty - qty); render(); return x; },
    addSupply(id, qty) { const x = supply(id); x.qty += qty; render(); return x; },
    sendEquipment(id, purpose) {
      const e = S.equipment.find((x) => x.id === id);
      if (e.status !== "Ready") return { ok: false, e };
      e.status = "In use"; e.note = purpose || "Sent out"; render(); return { ok: true, e };
    },
    equipmentReady(id) { const e = S.equipment.find((x) => x.id === id); e.status = "Ready"; e.note = "Checked and ready"; render(); return e; },
    sendOut(p) {
      const id = "MOV-" + (S.people.length + 1);
      const back = new Date(now().getTime() + (p.hours || 4) * 3600000);
      const m = Object.assign({ id, station: "BHA", every: 120, last: S.clock, back: iso(back), status: "Out" }, p);
      S.people.unshift(m); render(); return m;
    },
    checkIn(id) { const p = S.people.find((x) => x.id === id); p.last = S.clock; render(); return p; },
    returned(id) { const p = S.people.find((x) => x.id === id); p.status = "Back"; p.last = S.clock; render(); return p; },
    advance(min) { advance(min); render(); },
    reportHelp(h) {
      const id = "HR-00" + (40 + S.help.length);
      const r = Object.assign({ id, stage: 0, helper: "", log: [`Reported at ${hhmm(S.clock)}: ${h.title}`] }, h);
      S.help.unshift(r); render(); return r;
    },
    helpNext(id, opt) {
      const h = S.help.find((x) => x.id === id);
      if (h.stage >= 3) return h;
      h.stage++;
      if (h.stage === 1) h.log.push(`Seen by emergency coordinator at ${hhmm(S.clock)}`);
      if (h.stage === 2) {
        h.helper = (opt && opt.helper) || "Rescue team";
        const v = opt && opt.vehicle && S.equipment.find((e) => e.id === opt.vehicle);
        if (v && v.status === "Ready") { v.status = "In use"; v.note = "Helping with " + h.id; h.vehicle = v.id; }
        h.log.push(`Help on the way: ${h.helper}${v ? " with " + v.name : ""}`);
      }
      if (h.stage === 3) {
        h.log.push(`Solved at ${hhmm(S.clock)}${opt && opt.note ? ": " + opt.note : ""}`);
        const v = S.equipment.find((e) => e.id === h.vehicle);
        if (v) { v.status = "Ready"; v.note = "Back at station"; }
        if (opt && opt.person) { const p = S.people.find((x) => x.id === opt.person); if (p) { p.status = "Back"; p.last = S.clock; } }
      }
      render(); return h;
    }
  };

  /* ---------------- views ---------------- */
  const V = {};
  const HELP_STAGES = ["Reported", "Seen by coordinator", "Help on the way", "Solved"];
  const SHIP_STAGES = [["📦", "Packed in Goa"], ["🛳️", "Reached Cape Town"], ["🌊", "On the ship"], ["🏔️", "At the station"], ["✅", "Unloaded & counted"]];

  V.home = () => `
    <section class="hero">
      <h1>PolarOps keeps polar research expeditions supplied and safe.</h1>
      <p>Indian scientists live and work at research stations in Antarctica for months. PolarOps puts their trips, supplies, equipment and safety check-ins in one simple place, so problems are spotted early.</p>
      <div class="row">
        <button class="btn big" data-demo>▶ Watch the 3-minute demo</button>
        <button class="btn ghost big" data-go="overview">Look around myself</button>
      </div>
    </section>
    <h2 class="section-title">What PolarOps does, in three steps</h2>
    <div class="grid g3">
      <div class="card step-card"><div class="num">1</div><h3>Plan the trip</h3><p class="muted">Create an expedition, choose the station, the dates and the team.</p></div>
      <div class="card step-card"><div class="num">2</div><h3>Send and track supplies</h3><p class="muted">Follow every shipment from Goa to the station. When it is unloaded, the station's stock updates by itself.</p></div>
      <div class="card step-card"><div class="num">3</div><h3>Keep people safe</h3><p class="muted">People going outside check in regularly. If someone misses a check-in, PolarOps raises the alarm and help is sent.</p></div>
    </div>
    <div class="why"><b>Why this matters:</b> in Antarctica a missing box of medicine or a missed radio call is serious, because help can take days to arrive. Keeping everything in one place means nothing gets lost between spreadsheets, emails and phone calls.</div>
    <h2 class="section-title">Who would use it</h2>
    <div class="grid g4">
      <div class="card"><h3>🧭 Trip planners</h3><p class="muted">Create trips and pick the team.</p></div>
      <div class="card"><h3>📦 Logistics staff</h3><p class="muted">Send and track shipments.</p></div>
      <div class="card"><h3>🏔️ Station managers</h3><p class="muted">Watch supplies and equipment.</p></div>
      <div class="card"><h3>🚨 Safety coordinators</h3><p class="muted">Handle missed check-ins and emergencies.</p></div>
    </div>`;

  V.overview = () => {
    const al = alerts();
    return `
    <div class="page-head"><h1>Stations today</h1><p>A quick look at each research station: how many people are there and how long the main supplies will last.</p></div>
    <div class="grid g2">
      ${S.stations.map((st) => {
        const sup = S.supplies.filter((x) => x.station === st.id);
        const eq = S.equipment.filter((e) => e.station === st.id);
        return `<div class="card" id="station-${st.id}">
          <div class="spread"><div><h3>${esc(st.name)}</h3><div class="muted">${esc(st.place)}</div></div>${pill(st.people + " people", "blue")}</div>
          ${sup.map((x) => { const lv = level(x); const pct = Math.min(100, (x.qty / (x.min * 3)) * 100);
            return `<div class="mt"><div class="spread"><span>${x.icon} ${esc(x.name)}</span><b>${daysLeft(x) >= 99 ? "plenty" : daysLeft(x) + " days left"}</b></div>
            <div class="bar ${lv === "low" ? "low" : lv === "crit" ? "crit" : ""}"><span style="width:${pct}%"></span></div></div>`; }).join("")}
          <div class="mt muted">Equipment ready: <b>${eq.filter((e) => e.status === "Ready").length} of ${eq.length}</b></div>
        </div>`; }).join("")}
    </div>
    <h2 class="section-title">Needs attention</h2>
    <div class="card" id="attention">${al.length ? al.map((a) => `<div class="alert-box ${a.kind} mt" style="margin-top:8px"><span>${a.kind === "red" ? "🚨" : "⚠️"}</span><div class="grow">${esc(a.text)}</div><button class="btn small ghost" data-go="${a.go}">Open</button></div>`).join("")
      : `<div class="alert-box green">✅ Everything looks fine right now.</div>`}</div>`;
  };

  V.trips = () => `
    <div class="page-head spread"><div><h1>Trips</h1><p>Each research trip (expedition) has a station, dates, a team and a goal. PolarOps gives every trip its own ID.</p></div>
      <button class="btn" data-act="new-trip">+ Plan a trip</button></div>
    <div class="grid g3" id="trip-list">${S.trips.map((t) => `
      <div class="card" id="trip-${t.id}">
        <div class="spread"><span class="muted">${t.id}</span>${pill(t.status, t.status === "Active" ? "green" : t.status === "Planned" ? "orange" : "blue")}</div>
        <h3 class="mt">${esc(t.name)}</h3>
        <p class="muted">${esc(t.goal)}</p>
        <div>📍 ${esc(station(t.station).name)}</div><div>📅 ${esc(t.start)} → ${esc(t.end)}</div><div>👥 ${t.team} people</div>
      </div>`).join("")}</div>`;

  V.shipments = () => `
    <div class="page-head spread"><div><h1>Shipments</h1><p>Supplies travel from NCPOR in Goa, through Cape Town, by ship to the station. Every step is recorded so everyone knows where things are.</p></div>
      <button class="btn" data-act="new-ship">+ Send a shipment</button></div>
    <div class="grid" id="ship-list">${S.shipments.map((s) => `
      <div class="card" id="ship-${s.id}">
        <div class="spread"><div><span class="muted">${s.id} · by ${s.by}</span><h3>${esc(s.what)}</h3><div class="muted">To ${esc(station(s.to).name)}</div></div>
          ${s.stage === 4 ? pill("Delivered", "green") : s.delayed ? pill("Delayed", "orange") : pill(s.stage === 3 ? "Waiting to unload" : "On its way", "blue")}</div>
        <div class="journey">${SHIP_STAGES.map(([ic, lb], i) => `<div class="jstep ${i < s.stage || s.stage === 4 ? "done" : i === s.stage ? "now" : ""}"><div class="dot">${i < s.stage || s.stage === 4 ? "✓" : ic}</div>${lb}</div>`).join("")}</div>
        <div class="row" style="justify-content:flex-end">
          ${s.stage < 3 ? `<button class="btn small ghost" data-act="move-ship" data-id="${s.id}">Move to next step</button>` : ""}
          ${s.stage === 3 ? `<button class="btn small green" data-act="unload" data-id="${s.id}">Unload and count</button>` : ""}
        </div>
      </div>`).join("")}</div>`;

  V.supplies = () => `
    <div class="page-head"><h1>Supplies</h1><p>Food, water, fuel and medicine at each station. Every item has a safe minimum. If stock drops to that level, PolarOps warns the station manager.</p></div>
    ${S.stations.map((st) => `<div class="card mt" id="supplies-${st.id}"><h3>${esc(st.name)}</h3>
      ${S.supplies.filter((x) => x.station === st.id).map((x) => { const lv = level(x); const pct = Math.min(100, (x.qty / (x.min * 3)) * 100);
        return `<div class="item" id="supply-${x.id}"><div class="icon">${x.icon}</div><div class="grow">
          <div class="spread"><b>${esc(x.name)}</b>${lv === "ok" ? pill("OK", "green") : pill(lv === "crit" ? "Very low" : "Low", lv === "crit" ? "red" : "orange")}</div>
          <div class="bar ${lv === "low" ? "low" : lv === "crit" ? "crit" : ""}"><span style="width:${pct}%"></span></div>
          <div class="muted">${Math.round(x.qty)} ${x.unit} · safe minimum ${x.min} · about ${daysLeft(x) >= 99 ? "many" : daysLeft(x)} days left</div></div>
          <div class="row"><button class="btn small ghost" data-act="use" data-id="${x.id}">Use some</button><button class="btn small ghost" data-act="add" data-id="${x.id}">Add</button></div></div>`; }).join("")}
    </div>`).join("")}`;

  V.equipment = () => `
    <div class="page-head"><h1>Equipment</h1><p>Vehicles, radios and scientific tools. Only equipment marked <b>Ready</b> can be sent out — broken equipment is blocked so nobody takes it by mistake.</p></div>
    <div class="grid g3">${S.equipment.map((e) => `
      <div class="card" id="eq-${e.id}">
        <div class="spread"><div class="icon">${e.icon}</div>${pill(e.status, e.status === "Ready" ? "green" : e.status === "In use" ? "blue" : "orange")}</div>
        <h3 class="mt">${esc(e.name)}</h3><div class="muted">${esc(station(e.station).name)}${e.note ? " · " + esc(e.note) : ""}</div>
        <div class="row mt">
          <button class="btn small ghost" data-act="send-eq" data-id="${e.id}">Send out</button>
          ${e.status !== "Ready" ? `<button class="btn small ghost" data-act="eq-ready" data-id="${e.id}">${e.status === "In use" ? "Mark returned" : "Repair done"}</button>` : ""}
        </div>
      </div>`).join("")}</div>`;

  V.people = () => `
    <div class="page-head spread"><div><h1>Check-ins: people outside the station</h1><p>Anyone who leaves the station must check in regularly by radio or phone. If a check-in is missed, PolarOps raises an alarm straight away.</p></div>
      <button class="btn" data-act="send-out">+ Someone is going out</button></div>
    <div class="grid g2" id="people-list">${S.people.map((p) => { const st = personState(p);
      return `<div class="card" id="person-${p.id}">
        <div class="spread"><div><h3>${esc(p.name)}</h3><div class="muted">${esc(p.role)} · ${esc(station(p.station).name)}</div></div>
          ${st === "back" ? pill("Back safely", "green") : st === "late" ? pill("Missed check-in", "red") : pill("Outside · OK", "blue")}</div>
        <div class="mt">📍 ${esc(p.place)}</div>
        <div>⏱️ Must check in every ${p.every / 60 >= 1 ? p.every / 60 + " hours" : p.every + " min"} · back by ${hhmm(p.back)}</div>
        <div>📻 Last check-in: <b>${ago(p.last)}</b></div>
        ${st !== "back" ? `<div class="row mt"><button class="btn small" data-act="checkin" data-id="${p.id}">Check in now</button><button class="btn small ghost" data-act="returned" data-id="${p.id}">Back at station</button>
          ${st === "late" ? `<button class="btn small red" data-act="raise" data-id="${p.id}">Ask for help</button>` : ""}</div>` : ""}
      </div>`; }).join("")}</div>`;

  V.help = () => `
    <div class="page-head spread"><div><h1>Emergencies</h1><p>Emergencies such as an injury, a broken-down vehicle or a missed check-in. Each request moves through four clear steps until it is solved.</p></div>
      <button class="btn red" data-act="report">⚠ Report a problem</button></div>
    <div class="grid" id="help-list">${S.help.map((h) => `
      <div class="card" id="help-${h.id}">
        <div class="spread"><div><span class="muted">${h.id}</span><h3>${esc(h.title)}</h3><div class="muted">📍 ${esc(h.place)} · reported by ${esc(h.who)}</div></div>${h.stage === 3 ? pill("Solved", "green") : pill(HELP_STAGES[h.stage], "red")}</div>
        <div class="stages">${HELP_STAGES.map((s, i) => `<span class="${i <= h.stage ? "on" : ""}">${i + 1}. ${s}</span>`).join("")}</div>
        <ul class="timeline">${h.log.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>
        ${h.stage < 3 ? `<div class="row mt" style="justify-content:flex-end"><button class="btn small" data-act="help-next" data-id="${h.id}">${h.stage === 0 ? "Mark as seen" : h.stage === 1 ? "Send help" : "Mark solved"}</button></div>` : ""}
      </div>`).join("")}</div>`;

  /* ---------------- render ---------------- */
  function render() {
    $("#view").innerHTML = V[view]();
    document.querySelectorAll("#tabs button").forEach((b) => b.classList.toggle("active", b.dataset.go === view));
    $("#clock").textContent = niceTime();
    const n = alerts().length;
    $("#alert-count").textContent = n;
    $("#alert-pill").lastChild.textContent = n === 1 ? " needs attention" : " need attention";
    $("#alert-pill").classList.toggle("on", n > 0);
    save();
  }
  function go(v) { view = v; render(); window.scrollTo({ top: 0, behavior: "smooth" }); }

  /* ---------------- clicks ---------------- */
  document.addEventListener("click", (e) => {
    const g = e.target.closest("[data-go]");
    if (g) { go(g.dataset.go); return; }
    if (e.target.closest("[data-demo]")) { window.Demo && window.Demo.start(); return; }
    const b = e.target.closest("[data-act]");
    if (!b) return;
    const id = b.dataset.id;
    switch (b.dataset.act) {
      case "new-trip":
        modal(`<h2>Plan a trip</h2><p class="muted">PolarOps will give it an ID automatically.</p>
          <label>Trip name<input id="f-name" value="Coastal Ice Survey"></label>
          <label>Station<select id="f-st">${S.stations.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join("")}</select></label>
          <label>Number of people<input id="f-team" type="number" min="1" value="4"></label>
          <label>Goal<input id="f-goal" value="Measure how the coastal ice is changing"></label>
          <div class="row"><button class="btn ghost" data-close>Cancel</button><button class="btn" id="f-ok">Save trip</button></div>`);
        $("#f-ok").onclick = () => { const t = A.addTrip({ name: $("#f-name").value || "New trip", station: $("#f-st").value, team: +$("#f-team").value || 1, goal: $("#f-goal").value }); closeModal(); toast(`Trip <b>${t.id}</b> saved.`); };
        break;
      case "new-ship":
        modal(`<h2>Send a shipment</h2>
          <label>Station<select id="f-to">${S.stations.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join("")}</select></label>
          <label>What is in it?<select id="f-sup">${S.supplies.map((x) => `<option value="${x.id}">${esc(x.name)} (${station(x.station).name})</option>`).join("")}</select></label>
          <label>How much?<input id="f-qty" type="number" min="1" value="200"></label>
          <div class="row"><button class="btn ghost" data-close>Cancel</button><button class="btn" id="f-ok">Send</button></div>`);
        $("#f-ok").onclick = () => { const x = supply($("#f-sup").value); const q = +$("#f-qty").value || 1;
          const s = A.addShipment({ to: x.station, what: `${x.name} (${q} ${x.unit})`, items: [{ supply: x.id, qty: q }] }); closeModal(); toast(`Shipment <b>${s.id}</b> packed in Goa.`); };
        break;
      case "move-ship": { const s = A.moveShipment(id); toast(`${s.id}: ${SHIP_STAGES[s.stage][1]}`); break; }
      case "unload": { const added = A.unloadShipment(id); toast(`Unloaded. Stock updated automatically: ${added.join(", ")}.`, 5000); break; }
      case "use": case "add": {
        const x = supply(id);
        modal(`<h2>${b.dataset.act === "use" ? "Use" : "Add"} ${esc(x.name.toLowerCase())}</h2><p class="muted">Now: ${Math.round(x.qty)} ${x.unit}</p>
          <label>How much (${x.unit})?<input id="f-q" type="number" min="1" value="${Math.max(1, Math.round(x.perDay * 3))}"></label>
          <div class="row"><button class="btn ghost" data-close>Cancel</button><button class="btn" id="f-ok">Save</button></div>`);
        $("#f-ok").onclick = () => { const q = +$("#f-q").value || 0; const r = b.dataset.act === "use" ? A.useSupply(id, q) : A.addSupply(id, q); closeModal();
          toast(level(r) !== "ok" ? `⚠️ ${r.name} is now below its safe minimum. The station manager has been warned.` : "Saved."); };
        break;
      }
      case "send-eq": { const r = A.sendEquipment(id, "Sent out"); toast(r.ok ? `${r.e.name} sent out.` : `🚫 ${r.e.name} can't be sent: it is ${r.e.status.toLowerCase()}.`); break; }
      case "eq-ready": { const e2 = A.equipmentReady(id); toast(`${e2.name} is ready again.`); break; }
      case "send-out":
        modal(`<h2>Someone is going outside</h2>
          <label>Name<input id="f-n" value="Rahul Menon"></label>
          <label>Where?<input id="f-p" value="Weather mast (1 km)"></label>
          <label>Check in every<select id="f-e"><option value="60">1 hour</option><option value="120" selected>2 hours</option><option value="240">4 hours</option></select></label>
          <div class="row"><button class="btn ghost" data-close>Cancel</button><button class="btn" id="f-ok">Save</button></div>`);
        $("#f-ok").onclick = () => { A.sendOut({ name: $("#f-n").value, role: "Team member", place: $("#f-p").value, every: +$("#f-e").value }); closeModal(); toast("Saved. PolarOps will watch for check-ins."); };
        break;
      case "checkin": { const p = A.checkIn(id); toast(`📻 Check-in received from ${p.name}.`); break; }
      case "returned": { const p = A.returned(id); toast(`${p.name} is back safely.`); break; }
      case "raise": { const p = S.people.find((x) => x.id === id); A.reportHelp({ title: `Missed check-in: ${p.name}`, place: p.place, who: "PolarOps (automatic)" }); go("help"); toast("Help request created."); break; }
      case "report":
        modal(`<h2>Report a problem</h2>
          <label>What happened?<select id="f-t"><option>Injury or illness</option><option>Vehicle broke down</option><option>Person missing</option><option>Equipment failure</option><option>Bad weather</option></select></label>
          <label>Where?<input id="f-w" value="Near Bharati Station"></label>
          <div class="row"><button class="btn ghost" data-close>Cancel</button><button class="btn red" id="f-ok">Send report</button></div>`);
        $("#f-ok").onclick = () => { A.reportHelp({ title: $("#f-t").value, place: $("#f-w").value, who: "Field team" }); closeModal(); toast("🚨 Report sent. The emergency coordinator has been alerted."); };
        break;
      case "help-next": {
        const h = S.help.find((x) => x.id === id);
        const v = S.equipment.find((x) => x.status === "Ready" && /Vehicle|Skidoo/.test(x.name));
        A.helpNext(id, h.stage === 1 ? { helper: "Rescue team", vehicle: v && v.id } : {});
        break;
      }
    }
  });

  $("#reset").addEventListener("click", () => { reset(); toast("Sample data restored."); });

  window.PO = { A, go, render, reset, setState(o) { S = o; render(); }, get state() { return S; }, alerts, personState, toast, closeModal, get view() { return view; } };
  render();
})();
