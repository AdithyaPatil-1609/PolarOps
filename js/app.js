/* PolarOps — front-end prototype logic.
 * Plain JavaScript, no build step. State is kept in memory and saved to
 * localStorage (when available) so a demo survives a page refresh.
 * Business rules implemented here match Chapter 2 of the report.
 */
(function () {
  "use strict";

  const STORE_KEY = "polarops-state-v1";

  /* ------------------------------------------------------------------
   * State
   * ------------------------------------------------------------------ */
  let S = loadState();
  let currentUser = null;
  let currentView = "dashboard";

  // Simulated mission clock: starts at 06 Dec 2026, 13:30 (station time)
  // and advances in real time, so check-in overdue logic is reproducible.
  const MISSION_START = new Date("2026-12-06T13:30:00");
  const pageLoadedAt = Date.now();
  const now = () => new Date(MISSION_START.getTime() + (Date.now() - pageLoadedAt));

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function loadState() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { /* storage unavailable — fall back to seed */ }
    return clone(window.SEED);
  }
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); } catch (e) { /* ignore */ }
  }
  function resetDemo() {
    try { localStorage.removeItem(STORE_KEY); } catch (e) { /* ignore */ }
    S = clone(window.SEED);
    toast("Demo data reset to the original sample set.");
    render();
  }

  /* ------------------------------------------------------------------
   * Roles and permissions (RBAC)
   * ------------------------------------------------------------------ */
  const ROLE_LABEL = {
    admin: "System Administrator", coordinator: "Expedition Coordinator", logistics: "Logistics Officer",
    station: "Station Manager", researcher: "Researcher / Field Member", emergency: "Emergency Coordinator"
  };
  const ROLE_USER = { admin: "U01", coordinator: "U02", logistics: "U03", station: "U04", researcher: "U05", emergency: "U06" };

  const VIEWS = {
    dashboard:   { label: "Dashboard",        roles: "*" },
    expeditions: { label: "Expeditions",      roles: ["admin", "coordinator", "station"] },
    cargo:       { label: "Cargo Tracking",   roles: ["admin", "logistics", "station", "coordinator"] },
    inventory:   { label: "Inventory",        roles: ["admin", "station", "logistics"] },
    assets:      { label: "Assets",           roles: ["admin", "station", "emergency", "coordinator"] },
    personnel:   { label: "Personnel",        roles: "*" },
    map:         { label: "Map View",         roles: "*" },
    emergency:   { label: "Emergency Centre", roles: "*" },
    reports:     { label: "Reports",          roles: ["admin", "coordinator", "logistics", "station", "emergency"] },
    admin:       { label: "Administration",   roles: ["admin"] }
  };
  // Fine-grained write permissions
  const CAN = {
    createExpedition: ["admin", "coordinator"],
    manageCargo: ["admin", "logistics"],
    receiveCargo: ["admin", "station"],
    manageInventory: ["admin", "station"],
    manageAssets: ["admin", "station"],
    manageMovements: ["admin", "coordinator", "station"],
    checkIn: ["admin", "researcher", "station", "coordinator"],
    reportIncident: "*",
    coordinateIncident: ["admin", "emergency"]
  };
  const can = (perm) => CAN[perm] === "*" || CAN[perm].includes(currentUser.role);
  const canView = (v) => VIEWS[v].roles === "*" || VIEWS[v].roles.includes(currentUser.role);

  const ICONS = {
    dashboard: '<path d="M3 13h8V3H3zm0 8h8v-6H3zm10 0h8V11h-8zm0-18v6h8V3z"/>',
    expeditions: '<path d="M14 6l-3.75 5 2.85 3.8-1.6 1.2C9.81 13.75 7 10 7 10l-6 8h22z"/>',
    cargo: '<path d="M20 8h-3V4H3a2 2 0 0 0-2 2v11h2a3 3 0 0 0 6 0h6a3 3 0 0 0 6 0h2v-5zM6 18.5A1.5 1.5 0 1 1 7.5 17 1.5 1.5 0 0 1 6 18.5zm13.5-9 1.96 2.5H17V9.5zM18 18.5a1.5 1.5 0 1 1 1.5-1.5 1.5 1.5 0 0 1-1.5 1.5z"/>',
    inventory: '<path d="M20 2H4a2 2 0 0 0-2 2v3.01c0 .72.43 1.34 1 1.69V20a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8.7c.57-.35 1-.97 1-1.69V4a2 2 0 0 0-2-2zm-5 12H9v-2h6zm5-7H4V4h16z"/>',
    assets: '<path d="M22.7 19l-9.1-9.1c.9-2.3.4-5-1.5-6.9-2-2-5-2.4-7.4-1.3L9 6 6 9 1.6 4.7C.4 7.1.9 10.1 2.9 12.1c1.9 1.9 4.6 2.4 6.9 1.5l9.1 9.1c.4.4 1 .4 1.4 0l2.3-2.3c.5-.4.5-1.1.1-1.4z"/>',
    personnel: '<path d="M16 11a3 3 0 1 0-3-3 3 3 0 0 0 3 3zm-8 0a3 3 0 1 0-3-3 3 3 0 0 0 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5C15 14.17 10.33 13 8 13zm8 0c-.29 0-.62.02-.97.05A4.22 4.22 0 0 1 17 16.5V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/>',
    map: '<path d="M20.5 3l-.16.03L15 5.1 9 3 3.36 4.9a.5.5 0 0 0-.36.48V20.5a.5.5 0 0 0 .5.5l.16-.03L9 18.9l6 2.1 5.64-1.9a.5.5 0 0 0 .36-.48V3.5a.5.5 0 0 0-.5-.5zM15 19l-6-2.11V5l6 2.11z"/>',
    emergency: '<path d="M1 21h22L12 2zm12-3h-2v-2h2zm0-4h-2v-4h2z"/>',
    reports: '<path d="M19 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2zM9 17H7v-7h2zm4 0h-2V7h2zm4 0h-2v-4h2z"/>',
    admin: '<path d="M12 1 3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5zm0 10.99h7c-.53 4.12-3.28 7.79-7 8.94V12H5V6.3l7-3.11z"/>'
  };

  /* ------------------------------------------------------------------
   * Helpers
   * ------------------------------------------------------------------ */
  const $ = (sel) => document.querySelector(sel);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pad = (n) => String(n).padStart(2, "0");
  const fmt = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const parse = (s) => new Date(String(s).replace(" ", "T"));
  const stationName = (id) => (S.stations.find((s) => s.id === id) || {}).name || id;
  const person = (id) => S.personnel.find((p) => p.id === id) || { name: id };
  const userName = () => (S.users.find((u) => u.id === ROLE_USER[currentUser.role]) || {}).name || "User";

  function badge(status) {
    const map = {
      Active: "b-green", Available: "b-green", Good: "b-green", Received: "b-green", Resolved: "b-green", Closed: "b-blue", Completed: "b-blue", Returned: "b-blue",
      Approved: "b-blue", Planned: "b-yellow", Draft: "b-yellow", Packed: "b-blue", Dispatched: "b-blue", "In Transit": "b-blue", "At Transit Hub": "b-blue",
      "Arrived at Destination": "b-yellow", Assigned: "b-blue", "On Field": "b-blue", Acknowledged: "b-yellow", Reported: "b-red", "Response in Progress": "b-orange",
      Delayed: "b-orange", Low: "b-orange", "Under Maintenance": "b-orange", Overdue: "b-red", Damaged: "b-red", Critical: "b-red", High: "b-red", Medium: "b-orange",
      Retired: "", Cancelled: "", Missing: "b-red"
    };
    return `<span class="badge ${map[status] || ""}">${esc(status)}</span>`;
  }

  function toast(msg, kind) {
    const t = $("#toast");
    t.className = "toast" + (kind ? " " + kind : "");
    t.innerHTML = msg;
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.add("hidden"), 3800);
  }

  function audit(action) {
    S.audit.unshift({ time: fmt(now()), user: userName(), action });
  }
  function notify(type, title, msg) {
    // De-duplicate identical unread alerts
    if (S.notifications.some((n) => n.title === title && n.msg === msg)) return;
    S.notifications.unshift({ type, title, msg, time: fmt(now()) });
  }

  function openModal(html) { $("#modal-card").innerHTML = html; $("#modal").classList.remove("hidden"); }
  function closeModal() { $("#modal").classList.add("hidden"); }
  $("#modal").addEventListener("click", (e) => { if (e.target.id === "modal" || e.target.dataset.close !== undefined) closeModal(); });

  /* ------------------------------------------------------------------
   * Business rules
   * ------------------------------------------------------------------ */
  function stockLevel(item) {
    if (item.qty <= item.min * 0.5) return "Critical";
    if (item.qty <= item.min) return "Low";
    return "Good";
  }
  // BR: low-stock alert when quantity reaches or falls below minimum
  function checkThreshold(item) {
    if (item.qty <= item.min) {
      notify("warning", "Low inventory", `${item.name} at ${stationName(item.station)}: ${item.qty} ${item.unit} (min ${item.min})`);
    }
  }

  function movementState(m) {
    if (m.status === "Returned") return "Returned";
    const t = now();
    const sinceCheck = (t - parse(m.lastCheckIn)) / 60000;
    if (sinceCheck > m.checkInEveryMin || t > parse(m.expectedReturn)) return "Overdue";
    return "On Field";
  }
  function scanOverdue() {
    S.movements.forEach((m) => {
      if (movementState(m) === "Overdue") {
        notify("emergency", "Overdue check-in", `${person(m.person).name} (${m.id}) — last check-in ${m.lastCheckIn} at ${m.destination}`);
      }
    });
  }

  const SHIP_STAGES = ["Packed", "Dispatched", "At Transit Hub", "Arrived at Destination", "Received"];
  const SHIP_STAGE_LOC = (s) => ["NCPOR, Goa", "Mormugao Port", "Cape Town (Transit Hub)", stationName(s.destination), stationName(s.destination)];

  // Incident state machine — allowed forward transitions
  const INC_FLOW = { Reported: ["Acknowledged"], Acknowledged: ["Assigned"], Assigned: ["Response in Progress"], "Response in Progress": ["Resolved"], Resolved: ["Closed"], Closed: [] };

  function nextId(prefix, list, width) {
    let n = 1;
    const nums = list.map((x) => parseInt(String(x.id).replace(/\D/g, "").slice(-width), 10)).filter((x) => !isNaN(x));
    if (nums.length) n = Math.max(...nums) + 1;
    return prefix + String(n).padStart(width, "0");
  }

  /* ------------------------------------------------------------------
   * Shell rendering
   * ------------------------------------------------------------------ */
  function renderNav() {
    const openInc = S.incidents.filter((i) => !["Resolved", "Closed"].includes(i.status)).length;
    $("#nav").innerHTML = Object.keys(VIEWS).filter(canView).map((v) =>
      `<button class="nav-item ${v === currentView ? "active" : ""}" data-view="${v}">
        <svg viewBox="0 0 24 24" fill="currentColor">${ICONS[v]}</svg>${VIEWS[v].label}
        ${v === "emergency" && openInc ? `<span class="nav-badge">${openInc}</span>` : ""}
      </button>`).join("");
  }
  $("#nav").addEventListener("click", (e) => {
    const b = e.target.closest("[data-view]");
    if (b) { currentView = b.dataset.view; render(); }
  });

  function renderBell() {
    $("#bell-count").textContent = S.notifications.length;
    const icon = { emergency: "b-red", warning: "b-orange", info: "b-blue" };
    $("#notif-panel").innerHTML = S.notifications.length
      ? `<div class="notif"><div class="row"><b>Notifications</b><span class="spacer"></span><button class="btn btn-sm" id="clear-notifs">Clear all</button></div></div>` +
        S.notifications.map((n) => `<div class="notif"><div class="notif-title"><span class="badge ${icon[n.type]}">${n.type}</span>${esc(n.title)}</div>
          <div class="notif-msg">${esc(n.msg)}</div><div class="notif-time">${esc(n.time)}</div></div>`).join("")
      : `<div class="empty">No notifications</div>`;
  }
  $("#bell").addEventListener("click", () => $("#notif-panel").classList.toggle("hidden"));
  $("#notif-panel").addEventListener("click", (e) => {
    if (e.target.id === "clear-notifs") { S.notifications = []; save(); renderBell(); }
  });

  function tick() { $("#clock").innerHTML = `MISSION TIME (SIMULATED)<br><b style="color:var(--text)">${fmt(now())}</b>`; }

  function render() {
    if (!canView(currentView)) currentView = "dashboard";
    scanOverdue();
    renderNav();
    renderBell();
    $("#page-title").textContent = VIEWS[currentView].label;
    const subs = {
      dashboard: "Unified operational picture across polar stations",
      expeditions: "Plan, approve and monitor expeditions",
      cargo: "Shipments, manifests and multi-stage tracking",
      inventory: "Consumable stock per station with threshold alerts",
      assets: "Reusable equipment, vehicles and maintenance",
      personnel: "Team assignments, field movements and check-ins",
      map: "Last reported locations (simulated coordinates)",
      emergency: "Report, coordinate and close incidents",
      reports: "Operational analytics",
      admin: "Users, roles and audit log"
    };
    $("#page-sub").textContent = subs[currentView];
    $("#view").innerHTML = VIEW_RENDER[currentView]();
    save();
  }

  /* ------------------------------------------------------------------
   * Views
   * ------------------------------------------------------------------ */
  const VIEW_RENDER = {};

  VIEW_RENDER.dashboard = function () {
    const activeExp = S.expeditions.filter((e) => e.status === "Active");
    const onStation = S.personnel.length;
    const low = S.inventory.filter((i) => i.qty <= i.min);
    const pendingCargo = S.shipments.filter((s) => !["Received", "Cancelled", "Draft"].includes(s.status));
    const openInc = S.incidents.filter((i) => !["Resolved", "Closed"].includes(i.status));
    const vehicles = S.assets.filter((a) => a.type === "Vehicle");
    const vehAvail = vehicles.filter((a) => a.status === "Available").length;
    const overdue = S.movements.filter((m) => movementState(m) === "Overdue");
    const fuel = S.inventory.filter((i) => i.category === "Fuel").reduce((a, b) => a + b.qty, 0);

    const alerts = [
      ...openInc.map((i) => `<div class="alert alert-red"><div><b>${esc(i.id)} · ${esc(i.type)} (${esc(i.severity)})</b>${esc(i.location)} — ${badge(i.status)}</div></div>`),
      ...overdue.map((m) => `<div class="alert alert-red"><div><b>Overdue check-in · ${esc(person(m.person).name)}</b>${esc(m.destination)} · last ${esc(m.lastCheckIn)}</div></div>`),
      ...low.map((i) => `<div class="alert alert-orange"><div><b>Low stock · ${esc(i.name)}</b>${esc(stationName(i.station))}: ${i.qty} ${esc(i.unit)} (min ${i.min})</div></div>`),
      ...S.shipments.filter((s) => s.status === "Delayed").map((s) => `<div class="alert alert-orange"><div><b>Shipment delayed · ${esc(s.id)}</b>Bound for ${esc(stationName(s.destination))}, ETA ${esc(s.eta)}</div></div>`),
      ...S.assets.filter((a) => a.status === "Under Maintenance").map((a) => `<div class="alert alert-blue"><div><b>Under maintenance · ${esc(a.name)}</b>${esc(a.condition)} · service ${esc(a.nextService)}</div></div>`)
    ];

    return `
      <div class="grid grid-4">
        <div class="card stat"><div class="stat-label">Active expeditions</div><div class="stat-value">${activeExp.length}</div><div class="stat-foot">${S.expeditions.length} total on record</div></div>
        <div class="card stat"><div class="stat-label">Registered personnel</div><div class="stat-value">${onStation}</div><div class="stat-foot">${S.movements.filter((m) => m.status !== "Returned").length} currently on field movement</div></div>
        <div class="card stat ${openInc.length ? "red" : "green"}"><div class="stat-label">Active emergencies</div><div class="stat-value">${openInc.length}</div><div class="stat-foot">${overdue.length} overdue check-in(s)</div></div>
        <div class="card stat ${low.length ? "orange" : "green"}"><div class="stat-label">Low-stock items</div><div class="stat-value">${low.length}</div><div class="stat-foot">of ${S.inventory.length} tracked items</div></div>
      </div>
      <div class="grid grid-4">
        <div class="card stat"><div class="stat-label">Fuel inventory</div><div class="stat-value">${fuel.toLocaleString()} L</div><div class="stat-foot">Diesel + aviation fuel, all stations</div></div>
        <div class="card stat"><div class="stat-label">Vehicles available</div><div class="stat-value">${vehAvail}/${vehicles.length}</div><div class="stat-foot">${vehicles.filter((v) => v.status === "Under Maintenance").length} under maintenance</div></div>
        <div class="card stat"><div class="stat-label">Pending cargo</div><div class="stat-value">${pendingCargo.length}</div><div class="stat-foot">${S.shipments.filter((s) => s.status === "Delayed").length} delayed</div></div>
        <div class="card stat"><div class="stat-label">Drinking water</div><div class="stat-value">${(S.inventory.find((i) => i.id === "INV-WATER") || { qty: 0 }).qty} L</div><div class="stat-foot">Bharati Station</div></div>
      </div>
      <div class="grid grid-2-1">
        <div class="card">
          <div class="card-head"><div><div class="card-title">Operational map</div><div class="card-sub">Stations, field teams and incidents</div></div>
          <button class="btn btn-sm" data-go="map">Open map</button></div>
          ${mapSVG(true)}
        </div>
        <div class="card">
          <div class="card-head"><div class="card-title">Action required</div><span class="badge b-red">${alerts.length}</span></div>
          <div class="alert-list">${alerts.join("") || '<div class="empty">All clear</div>'}</div>
        </div>
      </div>
      <div class="grid grid-2">
        <div class="card"><div class="card-head"><div class="card-title">Active expeditions</div></div>
          <div class="table-wrap"><table><tr><th>ID</th><th>Station</th><th>Team</th><th>Ends</th><th>Status</th></tr>
          ${activeExp.map((e) => `<tr><td class="mono">${e.id}</td><td>${esc(stationName(e.station))}</td><td>${e.members.length}</td><td>${e.end}</td><td>${badge(e.status)}</td></tr>`).join("")}
          </table></div></div>
        <div class="card"><div class="card-head"><div class="card-title">Cargo in the pipeline</div></div>
          <div class="table-wrap"><table><tr><th>Shipment</th><th>Destination</th><th>ETA</th><th>Status</th></tr>
          ${pendingCargo.map((s) => `<tr><td class="mono">${s.id}</td><td>${esc(stationName(s.destination))}</td><td>${s.eta}</td><td>${badge(s.status)}</td></tr>`).join("")}
          </table></div></div>
      </div>`;
  };

  /* ---------- Expeditions ---------- */
  VIEW_RENDER.expeditions = function () {
    const f = VIEW_RENDER.expeditions.filter || "All";
    const list = S.expeditions.filter((e) => f === "All" || e.status === f);
    return `
      <div class="card">
        <div class="card-head">
          <div class="toolbar">
            ${["All", "Planned", "Approved", "Active", "Completed", "Cancelled"].map((s) => `<button class="btn btn-sm ${s === f ? "btn-primary" : ""}" data-expfilter="${s}">${s}</button>`).join("")}
          </div>
          ${can("createExpedition") ? `<button class="btn btn-primary" data-action="new-exp">+ New Expedition</button>` : ""}
        </div>
        <div class="table-wrap"><table>
          <tr><th>Expedition ID</th><th>Name</th><th>Destination</th><th>Dates</th><th>Leader</th><th>Team</th><th>Status</th><th></th></tr>
          ${list.map((e) => `<tr>
            <td class="mono">${e.id}</td><td>${esc(e.name)}</td><td>${esc(stationName(e.station))}</td>
            <td>${e.start} → ${e.end}</td><td>${esc(person(e.leader).name)}</td><td>${e.members.length}</td><td>${badge(e.status)}</td>
            <td><button class="btn btn-sm" data-action="view-exp" data-id="${e.id}">Details</button></td></tr>`).join("")}
        </table></div>
      </div>`;
  };

  function expeditionForm() {
    const id = nextId("EXP-2027-", S.expeditions, 3);
    openModal(`<h2>Create Expedition</h2><p class="muted">A unique expedition ID is generated automatically.</p>
      <form id="exp-form" class="form-grid">
        <label>Expedition ID<input value="${id}" disabled /></label>
        <label>Destination station<select name="station">${S.stations.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join("")}</select></label>
        <label class="full">Expedition name<input name="name" required placeholder="e.g. Coastal Ice Dynamics Survey" /></label>
        <label>Start date<input type="date" name="start" required value="2027-01-10" /></label>
        <label>Expected end date<input type="date" name="end" required value="2027-03-10" /></label>
        <label>Expedition leader<select name="leader">${S.personnel.map((p) => `<option value="${p.id}">${esc(p.name)} — ${esc(p.role)}</option>`).join("")}</select></label>
        <label>Initial status<select name="status"><option>Planned</option><option>Approved</option></select></label>
        <label class="full">Team members (Ctrl/Cmd-click to select several)
          <select name="members" multiple size="5">${S.personnel.map((p) => `<option value="${p.id}">${esc(p.name)} — ${esc(p.role)}</option>`).join("")}</select></label>
        <label class="full">Scientific objectives<textarea name="objectives" rows="2" placeholder="Objectives and required cargo / equipment"></textarea></label>
        <div class="form-actions full"><button type="button" class="btn" data-close>Cancel</button><button class="btn btn-primary">Save Expedition</button></div>
      </form>`);
    $("#exp-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      if (fd.get("end") <= fd.get("start")) { toast("End date must be after the start date.", "err"); return; }
      const members = fd.getAll("members");
      if (!members.includes(fd.get("leader"))) members.unshift(fd.get("leader"));
      const exp = { id, name: fd.get("name").trim(), station: fd.get("station"), start: fd.get("start"), end: fd.get("end"),
        status: fd.get("status"), leader: fd.get("leader"), members, objectives: fd.get("objectives") };
      S.expeditions.unshift(exp);
      audit(`Created expedition ${id}`);
      notify("info", "Expedition created", `${id} · ${exp.name} (${stationName(exp.station)})`);
      closeModal(); toast(`Expedition <b>${id}</b> created.`); render();
    });
  }

  function expeditionDetails(id) {
    const e = S.expeditions.find((x) => x.id === id);
    const ships = S.shipments.filter((s) => s.expedition === id);
    const assets = S.assets.filter((a) => a.assignedTo === id);
    const NEXT = { Planned: ["Approved", "Cancelled"], Approved: ["Active", "Cancelled"], Active: ["Completed", "Cancelled"], Completed: [], Cancelled: [] };
    openModal(`<div class="row"><h2>${esc(e.name)}</h2><span class="spacer"></span>${badge(e.status)}</div>
      <p class="mono">${e.id}</p>
      <dl class="kv">
        <dt>Destination</dt><dd>${esc(stationName(e.station))}</dd>
        <dt>Duration</dt><dd>${e.start} → ${e.end}</dd>
        <dt>Leader</dt><dd>${esc(person(e.leader).name)}</dd>
        <dt>Team (${e.members.length})</dt><dd>${e.members.map((m) => esc(person(m).name)).join(", ")}</dd>
        <dt>Objectives</dt><dd>${esc(e.objectives || "—")}</dd>
        <dt>Shipments</dt><dd>${ships.map((s) => `<span class="mono">${s.id}</span> ${badge(s.status)}`).join("<br>") || "—"}</dd>
        <dt>Assigned assets</dt><dd>${assets.map((a) => esc(a.name)).join(", ") || "—"}</dd>
      </dl>
      <div class="form-actions">
        ${can("createExpedition") ? NEXT[e.status].map((s) => `<button class="btn ${s === "Cancelled" ? "btn-danger" : "btn-primary"}" data-action="exp-status" data-id="${e.id}" data-to="${s}">Mark ${s}</button>`).join("") : ""}
        <button class="btn" data-close>Close</button>
      </div>`);
  }

  /* ---------- Cargo ---------- */
  VIEW_RENDER.cargo = function () {
    const sel = VIEW_RENDER.cargo.selected || S.shipments[0].id;
    const s = S.shipments.find((x) => x.id === sel) || S.shipments[0];
    const events = S.trackingEvents.filter((t) => t.shipment === s.id);
    const stageIdx = s.status === "Received" ? 4 : s.stage;
    return `
      <div class="card">
        <div class="card-head"><div class="card-title">Shipments</div>
          ${can("manageCargo") ? `<button class="btn btn-primary" data-action="new-ship">+ Register Shipment</button>` : ""}</div>
        <div class="table-wrap"><table>
          <tr><th>Shipment ID</th><th>Expedition</th><th>Route</th><th>Mode</th><th>Packages</th><th>Weight</th><th>ETA</th><th>Manifest</th><th>Status</th></tr>
          ${S.shipments.map((x) => `<tr style="cursor:pointer;${x.id === s.id ? "background:rgba(56,189,248,.07)" : ""}" data-action="sel-ship" data-id="${x.id}">
            <td class="mono">${x.id}</td><td class="mono">${x.expedition}</td><td>${esc(x.origin)} → ${esc(stationName(x.destination))}</td>
            <td>${x.mode}</td><td>${x.packages.length}</td><td>${x.weightKg.toLocaleString()} kg</td><td>${x.eta}</td>
            <td>${x.manifest ? badge("Approved").replace("Approved", "Generated") : badge("Draft").replace("Draft", "Missing")}</td><td>${badge(x.status)}</td></tr>`).join("")}
        </table></div>
      </div>
      <div class="card">
        <div class="card-head"><div><div class="card-title">Cargo journey · <span class="mono">${s.id}</span></div><div class="card-sub">Illustrative route; actual routes vary by expedition</div></div>
          <div class="row">
            ${can("manageCargo") ? `
              <button class="btn btn-sm" data-action="add-pkg" data-id="${s.id}" ${["Draft", "Packed"].includes(s.status) ? "" : "disabled"}>+ Package</button>
              <button class="btn btn-sm" data-action="gen-manifest" data-id="${s.id}" ${s.packages.length && !s.manifest ? "" : "disabled"}>Generate manifest</button>
              <button class="btn btn-sm btn-primary" data-action="advance-ship" data-id="${s.id}" ${stageIdx < 3 && s.status !== "Cancelled" ? "" : "disabled"}>Advance stage →</button>
              <button class="btn btn-sm" data-action="delay-ship" data-id="${s.id}" ${stageIdx < 3 && s.status !== "Draft" ? "" : "disabled"}>Mark delayed</button>` : ""}
            ${can("receiveCargo") ? `<button class="btn btn-sm btn-primary" data-action="receive-ship" data-id="${s.id}" ${s.status === "Arrived at Destination" ? "" : "disabled"}>Verify &amp; receive</button>` : ""}
          </div></div>
        <div class="stepper">
          ${SHIP_STAGES.map((st, i) => `<div class="step ${i < stageIdx || (i === stageIdx && s.status === "Received") ? "done" : i === stageIdx && s.status !== "Draft" ? "current" : ""}">
            <div class="step-dot">${i < stageIdx || s.status === "Received" ? "✓" : i + 1}</div><div class="step-label">${st}</div><div class="step-sub">${esc(SHIP_STAGE_LOC(s)[i])}</div></div>`).join("")}
        </div>
      </div>
      <div class="grid grid-2">
        <div class="card"><div class="card-head"><div class="card-title">Manifest &amp; packages</div>${badge(s.status)}</div>
          ${s.packages.length ? `<div class="table-wrap"><table><tr><th>Package ID</th><th>Contents</th><th>Qty</th><th>Owner</th></tr>
          ${s.packages.map((p) => `<tr><td class="mono">${p.id}</td><td>${esc(p.contents)}</td><td>${p.qty}</td><td>${esc(p.owner)}</td></tr>`).join("")}</table></div>`
          : '<div class="empty">No packages registered yet. A manifest is required before dispatch.</div>'}
        </div>
        <div class="card"><div class="card-head"><div class="card-title">Tracking timeline</div></div>
          <div class="timeline">${events.slice().reverse().map((ev, i) => `<div class="tl-item ${ev.status === "Delayed" ? "warn" : "done"}"><span class="tl-dot"></span>
            <div class="tl-title">${esc(ev.status)} · ${esc(ev.location)}</div><div class="tl-meta">${esc(ev.time)}${ev.note ? " — " + esc(ev.note) : ""}</div></div>`).join("") || '<div class="empty">No tracking events yet</div>'}</div>
        </div>
      </div>`;
  };

  function shipmentForm() {
    const id = nextId("SHP-26-", S.shipments, 4);
    openModal(`<h2>Register Shipment</h2><p class="muted">Shipment ID <span class="mono">${id}</span> will be generated.</p>
      <form id="ship-form" class="form-grid">
        <label>Expedition<select name="expedition">${S.expeditions.filter((e) => !["Completed", "Cancelled"].includes(e.status)).map((e) => `<option value="${e.id}">${e.id}</option>`).join("")}</select></label>
        <label>Destination<select name="destination">${S.stations.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join("")}</select></label>
        <label>Origin<input name="origin" value="NCPOR, Goa" required /></label>
        <label>Transport mode<select name="mode"><option>Ship</option><option>Aircraft</option><option>Truck</option><option>Helicopter</option><option>Snow vehicle</option></select></label>
        <label>Gross weight (kg)<input type="number" name="weight" min="1" value="500" required /></label>
        <label>Expected arrival<input type="date" name="eta" value="2027-01-20" required /></label>
        <div class="form-actions full"><button type="button" class="btn" data-close>Cancel</button><button class="btn btn-primary">Register</button></div>
      </form>`);
    $("#ship-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      S.shipments.unshift({ id, expedition: fd.get("expedition"), origin: fd.get("origin"), destination: fd.get("destination"), mode: fd.get("mode"),
        weightKg: Number(fd.get("weight")), status: "Draft", stage: 0, eta: fd.get("eta"), manifest: false, packages: [] });
      audit(`Registered shipment ${id}`);
      VIEW_RENDER.cargo.selected = id;
      closeModal(); toast(`Shipment <b>${id}</b> registered as Draft. Add packages and generate a manifest.`); render();
    });
  }

  function packageForm(sid) {
    const s = S.shipments.find((x) => x.id === sid);
    const pid = `PKG-${sid.slice(-4)}-${pad(s.packages.length + 1)}`;
    const items = S.inventory.filter((i) => i.station === s.destination);
    openModal(`<h2>Add Package</h2><p class="muted">Package ID <span class="mono">${pid}</span></p>
      <form id="pkg-form" class="form-grid">
        <label class="full">Contents<input name="contents" required placeholder="e.g. Medical kits" /></label>
        <label>Links to inventory item<select name="item"><option value="">— Not a consumable (asset / personal) —</option>${items.map((i) => `<option value="${i.id}">${esc(i.name)} (${i.unit})</option>`).join("")}</select></label>
        <label>Quantity<input type="number" name="qty" min="1" value="10" required /></label>
        <label class="full">Owner / consignee<input name="owner" required value="Station Ops" /></label>
        <div class="form-actions full"><button type="button" class="btn" data-close>Cancel</button><button class="btn btn-primary">Add</button></div>
      </form>`);
    $("#pkg-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      s.packages.push({ id: pid, contents: fd.get("contents"), item: fd.get("item") || null, qty: Number(fd.get("qty")), owner: fd.get("owner") });
      s.manifest = false; // manifest must be regenerated after a change
      audit(`Added package ${pid} to ${sid}`);
      closeModal(); toast(`Package ${pid} added.`); render();
    });
  }

  /* ---------- Inventory ---------- */
  VIEW_RENDER.inventory = function () {
    const st = VIEW_RENDER.inventory.station || "All";
    const list = S.inventory.filter((i) => st === "All" || i.station === st);
    const tx = S.stockTransactions.slice(0, 8);
    return `
      <div class="card">
        <div class="card-head">
          <div class="toolbar"><select id="inv-station"><option value="All">All stations</option>${S.stations.map((s) => `<option value="${s.id}" ${s.id === st ? "selected" : ""}>${esc(s.name)}</option>`).join("")}</select></div>
          <div class="row"><span class="badge b-orange">${list.filter((i) => i.qty <= i.min).length} below minimum</span></div>
        </div>
        <div class="table-wrap"><table>
          <tr><th>Item ID</th><th>Item</th><th>Category</th><th>Station</th><th>Available</th><th>Minimum</th><th>Level</th><th>Expiry</th><th>Status</th>${can("manageInventory") ? "<th></th>" : ""}</tr>
          ${list.map((i) => {
            const lvl = stockLevel(i);
            const pct = Math.min(100, Math.round((i.qty / (i.min * 2.5)) * 100));
            return `<tr><td class="mono">${i.id}</td><td>${esc(i.name)}</td><td>${esc(i.category)}</td><td>${esc(stationName(i.station))}</td>
              <td><b>${i.qty.toLocaleString()}</b> ${esc(i.unit)}</td><td>${i.min.toLocaleString()} ${esc(i.unit)}</td>
              <td><div class="bar ${lvl === "Low" ? "low" : lvl === "Critical" ? "crit" : ""}"><span style="width:${pct}%"></span></div></td>
              <td>${i.expiry || "—"}</td><td>${badge(lvl)}</td>
              ${can("manageInventory") ? `<td class="row"><button class="btn btn-sm" data-action="stock" data-id="${i.id}" data-mode="Received">+ Receive</button><button class="btn btn-sm" data-action="stock" data-id="${i.id}" data-mode="Issued">− Issue</button></td>` : ""}</tr>`;
          }).join("")}
        </table></div>
      </div>
      <div class="card"><div class="card-head"><div class="card-title">Recent stock transactions</div></div>
        <div class="table-wrap"><table><tr><th>Time</th><th>Item</th><th>Type</th><th>Quantity</th><th>By</th><th>Note</th></tr>
        ${tx.map((t) => `<tr><td class="mono">${t.time}</td><td>${esc((S.inventory.find((i) => i.id === t.item) || {}).name || t.item)}</td><td>${badge(t.type === "Received" ? "Received" : t.type)}</td>
          <td style="color:${t.qty < 0 ? "var(--orange)" : "var(--green)"}">${t.qty > 0 ? "+" : ""}${t.qty}</td><td>${esc(t.by)}</td><td class="muted">${esc(t.note)}</td></tr>`).join("")}
        </table></div></div>`;
  };

  function stockForm(id, mode) {
    const i = S.inventory.find((x) => x.id === id);
    openModal(`<h2>${mode === "Received" ? "Receive" : "Issue"} stock</h2><p class="muted">${esc(i.name)} · ${esc(stationName(i.station))} · available ${i.qty} ${esc(i.unit)}</p>
      <form id="stock-form" class="form-grid">
        <label>Quantity (${esc(i.unit)})<input type="number" name="qty" min="1" required value="10" /></label>
        <label>Transaction type<select name="type">${mode === "Received" ? "<option>Received</option><option>Adjusted</option>" : "<option>Issued</option><option>Consumed</option><option>Transferred</option>"}</select></label>
        <label class="full">Note<input name="note" placeholder="Reason / reference" /></label>
        <div class="form-actions full"><button type="button" class="btn" data-close>Cancel</button><button class="btn btn-primary">Confirm transaction</button></div>
      </form>`);
    $("#stock-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const q = Number(fd.get("qty"));
      if (mode !== "Received" && q > i.qty) { toast("Cannot issue more than the available quantity.", "err"); return; }
      const delta = mode === "Received" ? q : -q;
      i.qty += delta;   // BR: inventory changes only through a confirmed transaction
      S.stockTransactions.unshift({ time: fmt(now()), item: i.id, type: fd.get("type"), qty: delta, by: userName(), note: fd.get("note") });
      audit(`${fd.get("type")} ${q} ${i.unit} of ${i.id}`);
      checkThreshold(i);
      closeModal();
      toast(i.qty <= i.min ? `Stock updated. <b>Low-stock alert</b> raised for ${esc(i.name)}.` : "Stock updated.", i.qty <= i.min ? "warn" : "");
      render();
    });
  }

  /* ---------- Assets ---------- */
  VIEW_RENDER.assets = function () {
    return `
      <div class="grid grid-4">
        ${["Available", "Assigned", "Under Maintenance", "Damaged"].map((st) => `<div class="card stat ${st === "Damaged" ? "red" : st === "Under Maintenance" ? "orange" : ""}"><div class="stat-label">${st}</div><div class="stat-value">${S.assets.filter((a) => a.status === st).length}</div></div>`).join("")}
      </div>
      <div class="card">
        <div class="card-head"><div class="card-title">Asset register</div>
          ${can("manageAssets") ? `<button class="btn btn-primary" data-action="new-asset">+ Register Asset</button>` : ""}</div>
        <div class="table-wrap"><table>
          <tr><th>Asset ID</th><th>Asset</th><th>Type</th><th>Location</th><th>Condition</th><th>Assigned to</th><th>Next service</th><th>Status</th>${can("manageAssets") ? "<th></th>" : ""}</tr>
          ${S.assets.map((a) => `<tr><td class="mono">${a.id}</td><td>${esc(a.name)}</td><td>${esc(a.type)}</td><td>${esc(stationName(a.station))}</td>
            <td>${esc(a.condition)}</td><td class="mono">${a.assignedTo || "—"}</td><td>${a.nextService}</td><td>${badge(a.status)}</td>
            ${can("manageAssets") ? `<td class="row">
              ${a.status === "Available" ? `<button class="btn btn-sm" data-action="assign-asset" data-id="${a.id}">Assign</button><button class="btn btn-sm" data-action="maint-asset" data-id="${a.id}">Send to maintenance</button>` : ""}
              ${a.status === "Assigned" ? `<button class="btn btn-sm" data-action="release-asset" data-id="${a.id}">Release</button>` : ""}
              ${a.status === "Under Maintenance" || a.status === "Damaged" ? `<button class="btn btn-sm" data-action="fix-asset" data-id="${a.id}">Complete repair</button>` : ""}
            </td>` : ""}</tr>`).join("")}
        </table></div>
      </div>
      <div class="card"><div class="card-head"><div class="card-title">Maintenance records</div></div>
        <div class="table-wrap"><table><tr><th>Date</th><th>Asset</th><th>Type</th><th>Technician</th><th>Notes</th></tr>
        ${S.maintenance.map((m) => `<tr><td class="mono">${m.date}</td><td>${esc((S.assets.find((a) => a.id === m.asset) || {}).name || m.asset)}</td><td>${esc(m.type)}</td><td>${esc(m.by)}</td><td class="muted">${esc(m.note)}</td></tr>`).join("")}
        </table></div></div>`;
  };

  function assignAssetForm(id) {
    const a = S.assets.find((x) => x.id === id);
    // BR: only assets with status Available can be assigned
    if (a.status !== "Available") { toast(`${esc(a.name)} is ${a.status} and cannot be assigned.`, "err"); return; }
    openModal(`<h2>Assign asset</h2><p class="muted">${esc(a.name)} (${a.id})</p>
      <form id="assign-form" class="form-grid"><label class="full">Expedition<select name="exp">${S.expeditions.filter((e) => ["Approved", "Active"].includes(e.status)).map((e) => `<option value="${e.id}">${e.id} — ${esc(e.name)}</option>`).join("")}</select></label>
      <div class="form-actions full"><button type="button" class="btn" data-close>Cancel</button><button class="btn btn-primary">Assign</button></div></form>`);
    $("#assign-form").addEventListener("submit", (e) => {
      e.preventDefault();
      a.status = "Assigned"; a.assignedTo = new FormData(e.target).get("exp");
      audit(`Assigned ${a.id} to ${a.assignedTo}`); closeModal(); toast(`${esc(a.name)} assigned to ${a.assignedTo}.`); render();
    });
  }

  function newAssetForm() {
    const id = nextId("AST", S.assets, 3);
    openModal(`<h2>Register asset</h2><p class="muted">Asset ID <span class="mono">${id}</span></p>
      <form id="asset-form" class="form-grid">
        <label class="full">Name<input name="name" required placeholder="e.g. Ground-penetrating radar" /></label>
        <label>Type<select name="type"><option>Vehicle</option><option>Scientific</option><option>Communication</option><option>Power</option><option>Medical</option></select></label>
        <label>Station<select name="station">${S.stations.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join("")}</select></label>
        <label>Next service<input type="date" name="next" value="2027-03-01" /></label>
        <div class="form-actions full"><button type="button" class="btn" data-close>Cancel</button><button class="btn btn-primary">Register</button></div>
      </form>`);
    $("#asset-form").addEventListener("submit", (e) => {
      e.preventDefault(); const fd = new FormData(e.target);
      S.assets.push({ id, name: fd.get("name"), type: fd.get("type"), station: fd.get("station"), status: "Available", condition: "Good", assignedTo: null, nextService: fd.get("next") });
      audit(`Registered asset ${id}`); closeModal(); toast(`Asset ${id} registered.`); render();
    });
  }

  /* ---------- Personnel ---------- */
  VIEW_RENDER.personnel = function () {
    const mine = currentUser.role === "researcher" ? S.movements.filter((m) => m.person === "P01") : S.movements;
    return `
      <div class="card">
        <div class="card-head"><div><div class="card-title">Field movements &amp; check-ins</div><div class="card-sub">Overdue = no check-in within the configured interval, or past expected return</div></div>
          ${can("manageMovements") ? `<button class="btn btn-primary" data-action="new-move">+ Register Movement</button>` : ""}</div>
        <div class="table-wrap"><table>
          <tr><th>Movement</th><th>Person</th><th>From</th><th>Destination</th><th>Departure</th><th>Expected return</th><th>Last check-in</th><th>Interval</th><th>Status</th><th></th></tr>
          ${mine.map((m) => {
            const st = movementState(m);
            return `<tr><td class="mono">${m.id}</td><td>${esc(person(m.person).name)}</td><td>${esc(stationName(m.from))}</td><td>${esc(m.destination)}</td>
              <td class="mono">${m.departure}</td><td class="mono">${m.expectedReturn}</td><td class="mono">${m.lastCheckIn}</td><td>${m.checkInEveryMin} min</td><td>${badge(st)}</td>
              <td class="row">${st !== "Returned" && can("checkIn") ? `<button class="btn btn-sm btn-primary" data-action="checkin" data-id="${m.id}">Check in</button><button class="btn btn-sm" data-action="returned" data-id="${m.id}">Returned</button>` : ""}
              ${st === "Overdue" && can("reportIncident") ? `<button class="btn btn-sm btn-danger" data-action="raise-missed" data-id="${m.id}">Raise incident</button>` : ""}</td></tr>`;
          }).join("")}
        </table></div>
      </div>
      <div class="card"><div class="card-head"><div class="card-title">Personnel directory</div><div class="card-sub">${S.personnel.length} registered</div></div>
        <div class="table-wrap"><table><tr><th>ID</th><th>Name</th><th>Role</th><th>Affiliation</th><th>Station</th><th>Expeditions</th></tr>
        ${S.personnel.map((p) => `<tr><td class="mono">${p.id}</td><td>${esc(p.name)}</td><td>${esc(p.role)}</td><td>${esc(p.affiliation)}</td><td>${esc(stationName(p.station))}</td>
          <td>${S.expeditions.filter((e) => e.members.includes(p.id) && !["Completed", "Cancelled"].includes(e.status)).map((e) => `<span class="mono">${e.id}</span>`).join(", ") || "—"}</td></tr>`).join("")}
        </table></div></div>`;
  };

  function movementForm() {
    const id = nextId("MOV-", S.movements, 3);
    const dep = now(); const ret = new Date(dep.getTime() + 6 * 3600000);
    openModal(`<h2>Register field movement</h2><p class="muted">Movement <span class="mono">${id}</span> · an expected return time is mandatory.</p>
      <form id="move-form" class="form-grid">
        <label>Person<select name="person">${S.personnel.map((p) => `<option value="${p.id}">${esc(p.name)}</option>`).join("")}</select></label>
        <label>From station<select name="from">${S.stations.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join("")}</select></label>
        <label class="full">Destination<input name="destination" required placeholder="e.g. Field Location Bravo" /></label>
        <label>Latitude (simulated)<input type="number" step="0.01" name="lat" value="-69.55" /></label>
        <label>Longitude (simulated)<input type="number" step="0.01" name="lon" value="76.40" /></label>
        <label>Expected return<input type="datetime-local" name="ret" value="${fmt(ret).replace(" ", "T")}" required /></label>
        <label>Check-in interval (min)<input type="number" name="every" min="15" value="120" required /></label>
        <div class="form-actions full"><button type="button" class="btn" data-close>Cancel</button><button class="btn btn-primary">Register</button></div>
      </form>`);
    $("#move-form").addEventListener("submit", (e) => {
      e.preventDefault(); const fd = new FormData(e.target);
      const t = fmt(now());
      S.movements.unshift({ id, person: fd.get("person"), from: fd.get("from"), destination: fd.get("destination"), lat: Number(fd.get("lat")), lon: Number(fd.get("lon")),
        departure: t, expectedReturn: fd.get("ret").replace("T", " "), status: "On Field", lastCheckIn: t, checkInEveryMin: Number(fd.get("every")) });
      audit(`Registered movement ${id}`); closeModal(); toast(`Movement ${id} registered.`); render();
    });
  }

  /* ---------- Map ---------- */
  function project(lat, lon, cx, cy, k) {
    // South-polar azimuthal projection; 0° longitude points up
    const rho = (90 + lat) * k;
    const a = (lon * Math.PI) / 180;
    return [cx + rho * Math.sin(a), cy - rho * Math.cos(a)];
  }
  function mapSVG(compact) {
    const W = 640, H = compact ? 380 : 520, cx = W / 2, cy = H / 2, k = compact ? 7.2 : 10;
    const coast = [[0, -70], [20, -69.8], [40, -68.5], [60, -67], [70, -68.5], [75, -69.5], [85, -66.5], [100, -65.8], [120, -66.2], [140, -66.8], [160, -70], [170, -72], [180, -78],
      [-170, -78.5], [-155, -77.5], [-140, -75.5], [-120, -73.8], [-100, -73], [-85, -72.8], [-75, -71], [-68, -67], [-63, -64], [-58, -63.2], [-60, -66], [-62, -70], [-55, -75], [-45, -77.8], [-35, -77], [-25, -74], [-15, -71.5], [-5, -70.5]];
    const pts = coast.map(([lon, lat]) => project(lat, lon, cx, cy, k).map((v) => v.toFixed(1)).join(",")).join(" ");
    const grid = [60, 70, 80].map((lat) => `<circle cx="${cx}" cy="${cy}" r="${(90 - lat) * k}" fill="none" stroke="#1e3a5c" stroke-dasharray="3 4"/>`).join("") +
      [0, 30, 60, 90, 120, 150].map((lon) => { const [x1, y1] = project(-55, lon, cx, cy, k); const [x2, y2] = project(-55, lon + 180, cx, cy, k); return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#1e3a5c" stroke-dasharray="3 4"/>`; }).join("");
    const stations = S.stations.filter((s) => s.lat < 0).map((s) => { const [x, y] = project(s.lat, s.lon, cx, cy, k);
      return `<g><rect x="${x - 6}" y="${y - 6}" width="12" height="12" fill="#38bdf8" transform="rotate(45 ${x} ${y})"/><text x="${x + 12}" y="${y + 4}" fill="#e6f1fb" font-size="12" font-weight="700">${esc(s.name)}</text></g>`; }).join("");
    const teams = S.movements.filter((m) => m.status !== "Returned").map((m) => { const [x, y] = project(m.lat, m.lon, cx, cy, k); const od = movementState(m) === "Overdue";
      return `<g><circle cx="${x}" cy="${y}" r="5" fill="${od ? "#fb923c" : "#4ade80"}"/>${compact ? "" : `<text x="${x + 8}" y="${y - 6}" fill="#8ba7c4" font-size="11">${esc(person(m.person).name)}</text>`}</g>`; }).join("");
    const incs = S.incidents.filter((i) => !["Resolved", "Closed"].includes(i.status)).map((i) => { const [x, y] = project(i.lat, i.lon, cx, cy, k);
      return `<g><circle class="pulse" cx="${x}" cy="${y}" r="6" fill="none" stroke="#f87171" stroke-width="2"/><circle cx="${x}" cy="${y}" r="6" fill="#f87171"/>${compact ? "" : `<text x="${x + 10}" y="${y + 16}" fill="#f87171" font-size="11" font-weight="700">${esc(i.id)}</text>`}</g>`; }).join("");
    return `<svg class="map" viewBox="0 0 ${W} ${H}" role="img" aria-label="Map of Antarctica with stations, teams and incidents">
      ${grid}<polygon points="${pts}" fill="#dbeafe" fill-opacity=".9" stroke="#bfdbfe" stroke-width="1.5"/>
      <circle cx="${cx}" cy="${cy}" r="2.5" fill="#64748b"/><text x="${cx + 6}" y="${cy - 6}" fill="#475569" font-size="10">South Pole</text>
      ${stations}${teams}${incs}</svg>
      <div class="map-legend"><span><i class="dot" style="background:#38bdf8"></i>Research station</span><span><i class="dot" style="background:#4ade80"></i>Field team</span>
      <span><i class="dot" style="background:#fb923c"></i>Overdue check-in</span><span><i class="dot" style="background:#f87171"></i>Active incident</span><span>Coordinates are simulated</span></div>`;
  }
  VIEW_RENDER.map = function () {
    return `<div class="grid grid-2-1"><div class="card">${mapSVG(false)}</div>
      <div class="card"><div class="card-head"><div class="card-title">Last reported positions</div></div>
      <div class="alert-list">${S.movements.filter((m) => m.status !== "Returned").map((m) => `<div class="alert ${movementState(m) === "Overdue" ? "alert-orange" : "alert-blue"}"><div><b>${esc(person(m.person).name)}</b>
        ${esc(m.destination)}<br><span class="mono">${m.lat.toFixed(2)}°, ${m.lon.toFixed(2)}°</span> · ${badge(movementState(m))}<div class="muted">Last check-in ${m.lastCheckIn}</div></div></div>`).join("")}</div></div></div>`;
  };

  /* ---------- Emergency ---------- */
  VIEW_RENDER.emergency = function () {
    const sel = VIEW_RENDER.emergency.selected || (S.incidents[0] && S.incidents[0].id);
    const i = S.incidents.find((x) => x.id === sel);
    const coord = can("coordinateIncident");
    const nearAssets = S.assets.filter((a) => a.status === "Available");
    return `
      <div class="card">
        <div class="card-head"><div class="card-title">Incidents</div>
          ${can("reportIncident") ? `<button class="btn btn-danger" data-action="new-inc">⚠ Report Emergency</button>` : ""}</div>
        <div class="table-wrap"><table>
          <tr><th>Incident</th><th>Category</th><th>Severity</th><th>Location</th><th>Reported</th><th>Responder</th><th>Status</th></tr>
          ${S.incidents.map((x) => `<tr style="cursor:pointer;${i && x.id === i.id ? "background:rgba(248,113,113,.06)" : ""}" data-action="sel-inc" data-id="${x.id}">
            <td class="mono">${x.id}</td><td>${esc(x.type)}</td><td>${badge(x.severity)}</td><td>${esc(x.location)}</td><td class="mono">${x.reportedAt}</td>
            <td>${x.responder ? esc(person(x.responder).name) : "—"}</td><td>${badge(x.status)}</td></tr>`).join("")}
        </table></div>
      </div>
      ${i ? `<div class="grid grid-2">
        <div class="card"><div class="card-head"><div class="card-title">${esc(i.id)} · ${esc(i.type)}</div>${badge(i.status)}</div>
          <dl class="kv"><dt>Severity</dt><dd>${badge(i.severity)}</dd><dt>Location</dt><dd>${esc(i.location)} <span class="mono">(${i.lat}°, ${i.lon}°)</span></dd>
          <dt>Reported by</dt><dd>${esc(person(i.reportedBy).name)} at ${i.reportedAt}</dd><dt>Affected</dt><dd>${i.affected.map((p) => esc(person(p).name)).join(", ") || "—"}</dd>
          <dt>Responder</dt><dd>${i.responder ? esc(person(i.responder).name) : "Not assigned"}</dd>
          <dt>Available assets</dt><dd>${nearAssets.map((a) => esc(a.name)).join(", ") || "None"}</dd></dl>
          ${coord ? `<div class="form-actions">
            ${INC_FLOW[i.status].map((to) => to === "Assigned"
              ? `<button class="btn btn-primary" data-action="inc-assign" data-id="${i.id}">Assign responder</button>`
              : `<button class="btn btn-primary" data-action="inc-next" data-id="${i.id}" data-to="${to}">Mark ${to}</button>`).join("")}
            ${i.status !== "Closed" ? `<button class="btn" data-action="inc-note" data-id="${i.id}">Add update</button>` : ""}
          </div>` : `<p class="muted">Only Emergency Coordinators can progress incidents.</p>`}
        </div>
        <div class="card"><div class="card-head"><div class="card-title">Activity timeline</div></div>
          <div class="timeline">${i.actions.slice().reverse().map((a) => `<div class="tl-item done"><span class="tl-dot"></span><div class="tl-title">${esc(a.text)}</div><div class="tl-meta">${esc(a.time)} · ${esc(a.by)}</div></div>`).join("")}</div>
        </div></div>` : ""}`;
  };

  function incidentForm(prefill) {
    const id = nextId("INC-", S.incidents, 4);
    prefill = prefill || {};
    openModal(`<h2>Report Emergency</h2><p class="muted">Incident <span class="mono">${id}</span> will notify the Emergency Coordinator immediately.</p>
      <form id="inc-form" class="form-grid">
        <label>Category<select name="type">${["Medical Emergency", "Vehicle Breakdown", "Missing Personnel", "Missed Check-in", "Equipment Failure", "Severe Weather", "Communication Failure"]
          .map((t) => `<option ${t === prefill.type ? "selected" : ""}>${t}</option>`).join("")}</select></label>
        <label>Severity<select name="severity"><option>Low</option><option>Medium</option><option selected>High</option><option>Critical</option></select></label>
        <label class="full">Location<input name="location" required value="${esc(prefill.location || "")}" placeholder="Where is it happening?" /></label>
        <label>Latitude<input type="number" step="0.01" name="lat" value="${prefill.lat ?? -69.5}" /></label>
        <label>Longitude<input type="number" step="0.01" name="lon" value="${prefill.lon ?? 76.2}" /></label>
        <label class="full">Affected personnel<select name="affected" multiple size="4">${S.personnel.map((p) => `<option value="${p.id}" ${prefill.person === p.id ? "selected" : ""}>${esc(p.name)}</option>`).join("")}</select></label>
        <label class="full">Description<textarea name="desc" rows="2" required>${esc(prefill.desc || "")}</textarea></label>
        <div class="form-actions full"><button type="button" class="btn" data-close>Cancel</button><button class="btn btn-danger">Submit report</button></div>
      </form>`);
    $("#inc-form").addEventListener("submit", (e) => {
      e.preventDefault(); const fd = new FormData(e.target); const t = fmt(now());
      const inc = { id, type: fd.get("type"), severity: fd.get("severity"), location: fd.get("location"), lat: Number(fd.get("lat")), lon: Number(fd.get("lon")),
        reportedBy: currentUser.role === "researcher" ? "P01" : "P09", affected: fd.getAll("affected"), status: "Reported", reportedAt: t, responder: null,
        actions: [{ time: t, by: userName(), text: "Reported: " + fd.get("desc") }] };
      S.incidents.unshift(inc);
      notify("emergency", "Emergency reported", `${id} · ${inc.type} at ${inc.location}`);
      audit(`Reported incident ${id}`);
      VIEW_RENDER.emergency.selected = id; currentView = "emergency";
      closeModal(); toast(`<b>${id}</b> reported. Emergency Coordinator notified.`, "err"); render();
    });
  }

  function assignResponderForm(id) {
    const i = S.incidents.find((x) => x.id === id);
    openModal(`<h2>Assign responder</h2><p class="muted">${esc(i.id)} · ${esc(i.type)}</p>
      <form id="resp-form" class="form-grid">
        <label>Responder<select name="p">${S.personnel.filter((p) => !i.affected.includes(p.id)).map((p) => `<option value="${p.id}">${esc(p.name)} — ${esc(p.role)}</option>`).join("")}</select></label>
        <label>Dispatch asset (available only)<select name="a"><option value="">— none —</option>${S.assets.filter((a) => a.status === "Available").map((a) => `<option value="${a.id}">${esc(a.name)}</option>`).join("")}</select></label>
        <div class="form-actions full"><button type="button" class="btn" data-close>Cancel</button><button class="btn btn-primary">Assign</button></div>
      </form>`);
    $("#resp-form").addEventListener("submit", (e) => {
      e.preventDefault(); const fd = new FormData(e.target);
      i.responder = fd.get("p"); i.status = "Assigned";
      let txt = `Assigned ${person(i.responder).name}`;
      const a = S.assets.find((x) => x.id === fd.get("a"));
      if (a) { a.status = "Assigned"; a.assignedTo = i.id; txt += ` with ${a.name} (${a.id})`; }
      i.actions.push({ time: fmt(now()), by: userName(), text: txt + "." });
      audit(`Assigned responder to ${i.id}`); closeModal(); toast("Responder assigned."); render();
    });
  }

  /* ---------- Reports ---------- */
  VIEW_RENDER.reports = function () {
    const shipCounts = {};
    S.shipments.forEach((s) => { shipCounts[s.status] = (shipCounts[s.status] || 0) + 1; });
    const assetCounts = ["Available", "Assigned", "Under Maintenance", "Damaged"].map((st) => [st, S.assets.filter((a) => a.status === st).length]);
    const colors = ["#4ade80", "#38bdf8", "#fb923c", "#f87171"];
    const total = S.assets.length || 1;
    let acc = 0;
    const donut = assetCounts.map(([, n], idx) => { const frac = n / total; const dash = `${(frac * 100).toFixed(2)} ${(100 - frac * 100).toFixed(2)}`;
      const seg = `<circle r="15.915" cx="20" cy="20" fill="none" stroke="${colors[idx]}" stroke-width="6" stroke-dasharray="${dash}" stroke-dashoffset="${(25 - acc).toFixed(2)}"/>`; acc += frac * 100; return seg; }).join("");
    const cons = [["Jul", 410], ["Aug", 380], ["Sep", 455], ["Oct", 520], ["Nov", 610], ["Dec", 290]];
    const maxC = Math.max(...cons.map((c) => c[1]));
    const incByType = {}; S.incidents.forEach((i) => { incByType[i.type] = (incByType[i.type] || 0) + 1; });
    return `
      <div class="row"><span class="muted">Figures are computed live from the prototype's sample records.</span><span class="spacer"></span><button class="btn" onclick="window.print()">Export / Print report</button></div>
      <div class="grid grid-2">
        <div class="card"><div class="card-head"><div class="card-title">Diesel consumption · Bharati (L)</div><span class="card-sub">sample monthly data</span></div>
          <div class="chart-bars">${cons.map(([m, v]) => `<div class="chart-bar"><span class="val">${v}</span><div class="col" style="height:${(v / maxC) * 100}%"></div><span class="lbl">${m}</span></div>`).join("")}</div></div>
        <div class="card"><div class="card-head"><div class="card-title">Asset availability</div></div>
          <div class="donut-wrap"><svg viewBox="0 0 40 40" width="170" height="170">${donut}<text x="20" y="21.5" text-anchor="middle" font-size="6" font-weight="800" fill="#e6f1fb">${S.assets.length}</text><text x="20" y="27" text-anchor="middle" font-size="2.6" fill="#8ba7c4">assets</text></svg>
          <div class="legend">${assetCounts.map(([st, n], idx) => `<span><i class="dot" style="background:${colors[idx]}"></i>${st}: <b>${n}</b></span>`).join("")}</div></div></div>
      </div>
      <div class="grid grid-3">
        <div class="card"><div class="card-title" style="margin-bottom:12px">Cargo status</div><div class="table-wrap"><table>${Object.entries(shipCounts).map(([k, v]) => `<tr><td>${badge(k)}</td><td style="text-align:right"><b>${v}</b></td></tr>`).join("")}</table></div></div>
        <div class="card"><div class="card-title" style="margin-bottom:12px">Incidents by category</div><div class="table-wrap"><table>${Object.entries(incByType).map(([k, v]) => `<tr><td>${esc(k)}</td><td style="text-align:right"><b>${v}</b></td></tr>`).join("")}</table></div></div>
        <div class="card"><div class="card-title" style="margin-bottom:12px">Expeditions by status</div><div class="table-wrap"><table>${["Planned", "Approved", "Active", "Completed", "Cancelled"].map((st) => `<tr><td>${badge(st)}</td><td style="text-align:right"><b>${S.expeditions.filter((e) => e.status === st).length}</b></td></tr>`).join("")}</table></div></div>
      </div>`;
  };

  /* ---------- Admin ---------- */
  VIEW_RENDER.admin = function () {
    return `
      <div class="grid grid-2">
        <div class="card"><div class="card-head"><div class="card-title">Users &amp; roles</div></div>
          <div class="table-wrap"><table><tr><th>User ID</th><th>Name</th><th>Role</th></tr>
          ${S.users.map((u) => `<tr><td class="mono">${u.id}</td><td>${esc(u.name)}</td><td>${badge(ROLE_LABEL[u.role]).replace("badge ", "badge b-blue ")}</td></tr>`).join("")}</table></div></div>
        <div class="card"><div class="card-head"><div class="card-title">Role permissions</div></div>
          <div class="table-wrap"><table><tr><th>Module</th>${Object.keys(ROLE_LABEL).map((r) => `<th title="${ROLE_LABEL[r]}">${r.slice(0, 5)}</th>`).join("")}</tr>
          ${Object.keys(VIEWS).map((v) => `<tr><td>${VIEWS[v].label}</td>${Object.keys(ROLE_LABEL).map((r) => `<td>${VIEWS[v].roles === "*" || VIEWS[v].roles.includes(r) ? "✓" : "<span class='muted'>—</span>"}</td>`).join("")}</tr>`).join("")}</table></div></div>
      </div>
      <div class="card"><div class="card-head"><div class="card-title">Audit log</div><button class="btn btn-sm" data-action="reset">Reset demo data</button></div>
        <div class="table-wrap"><table><tr><th>Time</th><th>User</th><th>Action</th></tr>
        ${S.audit.slice(0, 15).map((a) => `<tr><td class="mono">${a.time}</td><td>${esc(a.user)}</td><td>${esc(a.action)}</td></tr>`).join("")}</table></div></div>`;
  };

  /* ------------------------------------------------------------------
   * Event delegation for actions
   * ------------------------------------------------------------------ */
  document.addEventListener("click", (e) => {
    const go = e.target.closest("[data-go]");
    if (go) { currentView = go.dataset.go; render(); return; }
    const ef = e.target.closest("[data-expfilter]");
    if (ef) { VIEW_RENDER.expeditions.filter = ef.dataset.expfilter; render(); return; }
    const el = e.target.closest("[data-action]");
    if (!el || el.disabled) return;
    const { action, id } = el.dataset;
    const ship = () => S.shipments.find((s) => s.id === id);
    const asset = () => S.assets.find((a) => a.id === id);
    const mov = () => S.movements.find((m) => m.id === id);
    const inc = () => S.incidents.find((i) => i.id === id);

    switch (action) {
      case "new-exp": expeditionForm(); break;
      case "view-exp": expeditionDetails(id); break;
      case "exp-status": {
        const ex = S.expeditions.find((x) => x.id === id); ex.status = el.dataset.to;
        audit(`Expedition ${id} → ${ex.status}`); notify("info", "Expedition schedule change", `${id} is now ${ex.status}`);
        closeModal(); toast(`${id} marked ${ex.status}.`); render(); break;
      }
      case "new-ship": shipmentForm(); break;
      case "sel-ship": VIEW_RENDER.cargo.selected = id; render(); break;
      case "add-pkg": packageForm(id); break;
      case "gen-manifest": { const s = ship(); s.manifest = true; if (s.status === "Draft") s.status = "Packed";
        S.trackingEvents.push({ shipment: s.id, time: fmt(now()), location: s.origin, status: "Packed", note: `Manifest generated (${s.packages.length} packages).` });
        audit(`Generated manifest for ${s.id}`); toast("Cargo manifest generated."); render(); break; }
      case "advance-ship": {
        const s = ship();
        // BR: a shipment must have a manifest before dispatch
        if (!s.manifest) { toast("A cargo manifest is required before dispatch.", "err"); break; }
        s.stage = Math.min(3, s.stage + 1);
        s.status = SHIP_STAGES[s.stage];
        S.trackingEvents.push({ shipment: s.id, time: fmt(now()), location: SHIP_STAGE_LOC(s)[s.stage], status: s.status, note: "" });
        audit(`Updated ${s.id} → ${s.status}`); toast(`${s.id} → ${s.status}`); render(); break;
      }
      case "delay-ship": { const s = ship(); s.status = "Delayed";
        S.trackingEvents.push({ shipment: s.id, time: fmt(now()), location: SHIP_STAGE_LOC(s)[s.stage], status: "Delayed", note: "Marked delayed by logistics." });
        notify("warning", "Shipment delayed", `${s.id} bound for ${stationName(s.destination)}`); audit(`Marked ${s.id} delayed`); toast(`${s.id} marked delayed. Station notified.`, "warn"); render(); break; }
      case "receive-ship": {
        // Cargo receipt automatically updates inventory (key integration)
        const s = ship(); const added = [];
        s.packages.forEach((p) => {
          const item = S.inventory.find((i) => i.id === p.item && i.station === s.destination);
          if (item) {
            item.qty += p.qty;
            S.stockTransactions.unshift({ time: fmt(now()), item: item.id, type: "Received", qty: p.qty, by: userName(), note: `Cargo ${s.id} / ${p.id}` });
            added.push(`${p.qty} ${item.unit} ${item.name}`);
          }
        });
        s.status = "Received"; s.stage = 4;
        S.trackingEvents.push({ shipment: s.id, time: fmt(now()), location: stationName(s.destination), status: "Received", note: "Packages verified by station manager." });
        audit(`Received ${s.id}; inventory updated`);
        toast(`<b>${s.id} received.</b> Inventory updated: ${added.join(", ") || "no consumables"}.`); render(); break;
      }
      case "stock": stockForm(id, el.dataset.mode); break;
      case "new-asset": newAssetForm(); break;
      case "assign-asset": assignAssetForm(id); break;
      case "maint-asset": { const a = asset(); a.status = "Under Maintenance"; a.condition = "Scheduled service";
        S.maintenance.unshift({ asset: a.id, date: fmt(now()).slice(0, 10), type: "Preventive", by: userName(), note: "Sent for maintenance" });
        notify("info", "Maintenance started", `${a.name} (${a.id})`); audit(`${a.id} → Under Maintenance`); render(); break; }
      case "release-asset": { const a = asset(); a.status = "Available"; a.assignedTo = null; audit(`Released ${a.id}`); render(); break; }
      case "fix-asset": { const a = asset(); a.status = "Available"; a.condition = "Good";
        S.maintenance.unshift({ asset: a.id, date: fmt(now()).slice(0, 10), type: "Corrective", by: userName(), note: "Repair completed, returned to service" });
        audit(`${a.id} repaired`); toast(`${esc(a.name)} is available again.`); render(); break; }
      case "new-move": movementForm(); break;
      case "checkin": { const m = mov(); m.lastCheckIn = fmt(now()); audit(`Check-in for ${m.id}`); toast(`Check-in recorded for ${esc(person(m.person).name)}.`); render(); break; }
      case "returned": { const m = mov(); m.status = "Returned"; m.lastCheckIn = fmt(now()); audit(`${m.id} returned`); toast("Movement closed — returned to station."); render(); break; }
      case "raise-missed": { const m = mov(); incidentForm({ type: "Missed Check-in", location: m.destination, lat: m.lat, lon: m.lon, person: m.person,
        desc: `${person(m.person).name} missed check-in. Last contact ${m.lastCheckIn}.` }); break; }
      case "new-inc": incidentForm(); break;
      case "sel-inc": VIEW_RENDER.emergency.selected = id; render(); break;
      case "inc-assign": assignResponderForm(id); break;
      case "inc-next": { const i = inc(); const to = el.dataset.to;
        if (!INC_FLOW[i.status].includes(to)) { toast("Invalid status transition.", "err"); break; }
        i.status = to; i.actions.push({ time: fmt(now()), by: userName(), text: `Status changed to ${to}.` });
        if (to === "Closed") S.assets.filter((a) => a.assignedTo === i.id).forEach((a) => { a.status = "Available"; a.assignedTo = null; });
        audit(`${i.id} → ${to}`); render(); break; }
      case "inc-note": { const i = inc();
        openModal(`<h2>Add update · ${esc(i.id)}</h2><form id="note-form"><label>Update<textarea name="t" rows="3" required></textarea></label>
          <div class="form-actions"><button type="button" class="btn" data-close>Cancel</button><button class="btn btn-primary">Add</button></div></form>`);
        $("#note-form").addEventListener("submit", (ev) => { ev.preventDefault(); i.actions.push({ time: fmt(now()), by: userName(), text: new FormData(ev.target).get("t") });
          closeModal(); render(); }); break; }
      case "reset": resetDemo(); break;
    }
  });
  document.addEventListener("change", (e) => {
    if (e.target.id === "inv-station") { VIEW_RENDER.inventory.station = e.target.value; render(); }
  });

  /* ------------------------------------------------------------------
   * Login / logout
   * ------------------------------------------------------------------ */
  function login(role) {
    currentUser = { role };
    $("#user-name").textContent = userName();
    $("#user-role").textContent = ROLE_LABEL[role];
    $("#user-avatar").textContent = userName().charAt(0);
    $("#login-screen").classList.add("hidden");
    $("#app").classList.remove("hidden");
    currentView = role === "emergency" ? "emergency" : "dashboard";
    try { sessionStorage.setItem("polarops-role", role); } catch (e) { /* ignore */ }
    render();
  }
  $("#login-form").addEventListener("submit", (e) => {
    e.preventDefault();
    if ($("#login-pass").value.length < 4) { toast("Password must be at least 4 characters.", "err"); return; }
    login($("#login-role").value);
  });
  $("#logout").addEventListener("click", () => {
    try { sessionStorage.removeItem("polarops-role"); } catch (e) { /* ignore */ }
    currentUser = null; $("#app").classList.add("hidden"); $("#login-screen").classList.remove("hidden");
  });

  // Deep-link support for demos/screenshots: index.html#role=admin&view=cargo
  const hash = new URLSearchParams(location.hash.slice(1));
  let savedRole = null;
  try { savedRole = sessionStorage.getItem("polarops-role"); } catch (e) { /* ignore */ }
  if (hash.get("role") && ROLE_LABEL[hash.get("role")]) {
    login(hash.get("role"));
    if (hash.get("view") && VIEWS[hash.get("view")]) { currentView = hash.get("view"); render(); }
  } else if (savedRole && ROLE_LABEL[savedRole]) {
    login(savedRole);
  }

  tick(); setInterval(tick, 1000);
  setInterval(() => { if (currentUser) { const before = S.notifications.length; scanOverdue(); if (S.notifications.length !== before) renderBell(); } }, 30000);
})();
