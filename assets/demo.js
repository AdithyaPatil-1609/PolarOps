/* Guided demo: walks through one expedition season and explains each step in plain words.
   Back/Next restore a saved copy of the data, so every step can be replayed. */
(function () {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  let i = 0, token = 0, autoTimer = null, snaps = [], ctx = {};

  function spot(sel, flash) {
    document.querySelectorAll(".spot").forEach((n) => n.classList.remove("spot"));
    const el = sel && document.querySelector(sel);
    if (!el) return;
    el.classList.add("spot");
    if (flash) el.classList.add("flash");
    el.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  const steps = [
    {
      title: "Welcome to PolarOps",
      text: "Indian scientists spend months at research stations in Antarctica. This demo follows one season at Bharati Station and shows how PolarOps keeps the team supplied and safe.",
      behind: "Everything you will see uses made-up sample data. Press Next, or tick Auto-play and just watch.",
      run: async () => { PO.go("home"); spot(".hero"); }
    },
    {
      title: "1. See every station at a glance",
      text: "This page shows each station: how many people are there and how many days the food, water and fuel will last. Green means fine.",
      behind: "Days left = stock ÷ how much the station uses each day. It updates whenever stock changes.",
      run: async () => { PO.go("overview"); await wait(300); spot("#station-BHA"); }
    },
    {
      title: "2. Plan a new trip",
      text: "A trip planner creates a new expedition: a 4-person 'Coastal Ice Survey' at Bharati Station.",
      behind: "PolarOps gives the trip its own ID, links it to the station and the team, and marks it Planned until it is approved.",
      run: async () => {
        PO.go("trips");
        const t = PO.A.addTrip({ name: "Coastal Ice Survey", station: "BHA", team: 4, goal: "Measure how the coastal ice is changing" });
        ctx.trip = t.id; await wait(300); spot("#trip-" + t.id, true);
      }
    },
    {
      title: "3. Send supplies for the trip",
      text: "The logistics officer packs 300 kg of food and 6 medical kits in Goa and sends them to Bharati.",
      behind: "PolarOps creates a shipment ID and a packing list (manifest). A shipment cannot leave without one.",
      run: async () => {
        PO.go("shipments");
        const s = PO.A.addShipment({ to: "BHA", what: "Food and medical kits for the Coastal Ice Survey", items: [{ supply: "food", qty: 300 }, { supply: "med", qty: 6 }] });
        ctx.ship = s.id; await wait(300); spot("#ship-" + s.id, true);
      }
    },
    {
      title: "4. Follow the journey",
      text: "Watch the shipment move: Goa → Cape Town → on the ship → Bharati Station. Each move is recorded, so the station always knows where its supplies are.",
      behind: "Every update is saved with the time and place. If a shipment is late, it is marked Delayed and the station is warned.",
      wait: 6000,
      run: async (my) => {
        PO.go("shipments"); spot("#ship-" + ctx.ship);
        for (let k = 0; k < 3; k++) {
          await wait(1300); if (my !== token) return;
          PO.A.advance(60 * 24 * 6); PO.A.moveShipment(ctx.ship); spot("#ship-" + ctx.ship);
        }
      }
    },
    {
      title: "5. Unload — stock updates by itself",
      text: "At the station, the manager checks the boxes and presses 'Unload and count'. Food goes from 450 kg to 750 kg without anyone typing it in again.",
      behind: "Receiving a shipment automatically adds every item to that station's supplies and keeps a record of the change.",
      run: async (my) => {
        PO.go("shipments"); spot("#ship-" + ctx.ship);
        await wait(1200); if (my !== token) return;
        const sh = PO.state.shipments.find((x) => x.id === ctx.ship);
        while (sh && sh.stage < 3) PO.A.moveShipment(ctx.ship);   // in case the journey step was skipped
        const added = PO.A.unloadShipment(ctx.ship) || [];
        PO.toast("Stock updated automatically: " + added.join(", "));
        await wait(1300); if (my !== token) return;
        PO.go("supplies"); await wait(300); spot("#supply-food", true);
      }
    },
    {
      title: "6. Supplies get used — early warning",
      text: "Six weeks pass and the team eats 620 kg of food. Only 130 kg is left, which is below the safe minimum of 150 kg. PolarOps warns the station manager straight away.",
      behind: "After every change, stock is compared with its safe minimum. At or below the minimum → a warning appears in 'Needs attention'.",
      run: async (my) => {
        PO.go("supplies"); spot("#supply-food");
        await wait(900); if (my !== token) return;
        PO.A.advance(60 * 24 * 41); PO.A.useSupply("food", 620);
        await wait(200); spot("#supply-food", true); spot("#alert-pill");
        await wait(1200); if (my !== token) return; spot("#supply-food");
      }
    },
    {
      title: "7. Broken equipment is blocked",
      text: "Someone tries to send out Snow Vehicle 2, but it is being repaired. PolarOps stops it, so nobody drives off in a vehicle with a leak.",
      behind: "Before anything is sent out, PolarOps checks its status. Only equipment marked Ready is allowed.",
      run: async (my) => {
        PO.go("equipment"); await wait(400); spot("#eq-AST002");
        await wait(900); if (my !== token) return;
        const r = PO.A.sendEquipment("AST002"); spot("#eq-AST002", true);
        PO.toast(`🚫 ${r.e.name} can't be sent: it is ${r.e.status.toLowerCase()}.`);
      }
    },
    {
      title: "8. A scientist goes outside",
      text: "Dr. Anita Rao walks to the ice shelf, 6 km away. She must check in by radio every 2 hours.",
      behind: "PolarOps records where she went, when she left, when she should be back and how often she must check in.",
      run: async () => {
        PO.go("people");
        const p = PO.A.sendOut({ name: "Dr. Anita Rao", role: "Ice scientist", station: "BHA", place: "Ice shelf (6 km away)", every: 120, hours: 6 });
        ctx.person = p.id; await wait(300); spot("#person-" + p.id, true);
      }
    },
    {
      title: "9. She misses a check-in",
      text: "Two and a half hours pass and no call comes. Her card turns red and the alarm count at the top goes up.",
      behind: "PolarOps keeps comparing the time since the last check-in with the allowed gap. When the gap is passed, it raises an alarm automatically.",
      run: async (my) => {
        PO.go("people"); spot("#person-" + ctx.person);
        await wait(1000); if (my !== token) return;
        PO.A.advance(150); spot("#person-" + ctx.person, true);
      }
    },
    {
      title: "10. A help request is raised",
      text: "A help request is created for the missed check-in, and the emergency coordinator sees it immediately.",
      behind: "The request is linked to the person and the place. It moves through four steps: Reported → Seen → Help on the way → Solved.",
      run: async (my) => {
        const h = PO.A.reportHelp({ title: "Missed check-in: Dr. Anita Rao", place: "Ice shelf (6 km away)", who: "PolarOps (automatic)" });
        ctx.help = h.id; PO.go("help"); await wait(300); spot("#help-" + h.id, true);
        await wait(1300); if (my !== token) return;
        PO.A.advance(5); PO.A.helpNext(ctx.help); spot("#help-" + ctx.help, true);
      }
    },
    {
      title: "11. Help is sent",
      text: "The coordinator sends T. Singh with Snow Vehicle 1 — the vehicle that is Ready. Snow Vehicle 2 is not offered because it is under repair.",
      behind: "The vehicle's status changes to 'In use' so nobody else can take it, and every action is written into the request's history.",
      run: async () => {
        PO.go("help"); PO.A.advance(10);
        const hr = PO.state.help.find((x) => x.id === ctx.help);
        if (hr && hr.stage < 1) PO.A.helpNext(ctx.help);
        PO.A.helpNext(ctx.help, { helper: "T. Singh (vehicle technician)", vehicle: "AST001" });
        await wait(300); spot("#help-" + ctx.help, true);
      }
    },
    {
      title: "12. Solved — everyone is safe",
      text: "Dr. Rao is found safe: her radio battery had died. The request is closed, she is marked as back, and the vehicle is free again.",
      behind: "Closing a request automatically releases the vehicle and updates the person's status, so the records stay correct without extra work.",
      run: async () => {
        PO.go("help"); PO.A.advance(90);
        PO.A.helpNext(ctx.help, { note: "Dr. Rao found safe — radio battery had died", person: ctx.person });
        await wait(300); spot("#help-" + ctx.help, true);
      }
    },
    {
      title: "That's PolarOps",
      text: "One place for trips, shipments, supplies, equipment and safety. Two things are still open: food at Bharati is low and a battery shipment to Maitri is delayed — exactly the kind of reminders a station manager needs. Close this panel to try everything yourself.",
      behind: "Use 'Reset sample data' at the bottom of the page to start fresh. The buttons on each page do the same things you saw in this demo.",
      run: async () => { PO.go("overview"); await wait(300); spot("#attention"); }
    }
  ];

  function show() {
    const s = steps[i];
    $("#demo-step").textContent = `Demo · step ${i + 1} of ${steps.length}`;
    $("#demo-progress").style.width = ((i + 1) / steps.length) * 100 + "%";
    $("#demo-title").textContent = s.title;
    $("#demo-text").textContent = s.text;
    $("#demo-behind").textContent = s.behind;
    $("#demo-back").disabled = i === 0;
    $("#demo-next").textContent = i === steps.length - 1 ? "Finish" : "Next →";
  }

  async function play() {
    const my = ++token;
    clearTimeout(autoTimer);
    if (!snaps[i]) snaps[i] = JSON.parse(JSON.stringify({ state: PO.state, ctx }));
    show();
    await steps[i].run(my);
    if (my !== token) return;
    if ($("#demo-auto").checked && i < steps.length - 1) autoTimer = setTimeout(next, steps[i].wait || 7000);
  }

  function restore(k) {
    const sn = JSON.parse(JSON.stringify(snaps[k]));
    PO.setState(sn.state); ctx = sn.ctx;
  }
  function next() {
    if (i >= steps.length - 1) { exit(); return; }
    i++; snaps.length = Math.min(snaps.length, i + 1);
    if (snaps[i]) restore(i);
    play();
  }
  function back() {
    if (i === 0) return;
    i--; restore(i); snaps.length = i + 1; play();
  }
  function start() {
    PO.closeModal();
    PO.reset();
    // the demo season starts with everyone inside the station
    PO.state.people = [];
    PO.render();
    i = 0; snaps = []; ctx = {};
    $("#demo").classList.remove("hidden");
    play();
  }
  function exit() {
    token++; clearTimeout(autoTimer);
    document.querySelectorAll(".spot").forEach((n) => n.classList.remove("spot"));
    $("#demo").classList.add("hidden");
    PO.toast("Demo closed — the data from the demo is still here, so you can keep exploring.");
  }

  $("#demo-start").addEventListener("click", start);
  $("#demo-next").addEventListener("click", next);
  $("#demo-back").addEventListener("click", back);
  $("#demo-exit").addEventListener("click", exit);
  $("#demo-auto").addEventListener("change", () => { if ($("#demo-auto").checked) { clearTimeout(autoTimer); autoTimer = setTimeout(next, 2500); } else clearTimeout(autoTimer); });
  window.Demo = { start, next, back, exit, get step() { return i; } };
  if (/[?&#]demo\b/.test(location.href)) setTimeout(start, 400);
})();
