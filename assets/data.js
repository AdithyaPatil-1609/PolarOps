/* Synthetic sample data for the PolarOps website.
   Every person, number and shipment here is made up for demonstration. */
window.SAMPLE = function () {
  return {
    clock: "2026-12-06T09:00",
    stations: [
      { id: "BHA", name: "Bharati Station", place: "Larsemann Hills, East Antarctica", people: 25 },
      { id: "MAI", name: "Maitri Station", place: "Schirmacher Oasis, East Antarctica", people: 18 }
    ],
    trips: [
      { id: "EXP-2026-001", name: "Summer Science Team", station: "BHA", start: "10 Nov 2026", end: "9 Jan 2027", team: 12, status: "Active", goal: "Ice samples and weather readings" },
      { id: "EXP-2026-002", name: "Rock Sampling Trip", station: "MAI", start: "1 Dec 2026", end: "15 Feb 2027", team: 6, status: "Active", goal: "Collect rock samples near the oasis" },
      { id: "EXP-2027-003", name: "Winter Team Change-over", station: "BHA", start: "20 Feb 2027", end: "10 Feb 2028", team: 8, status: "Approved", goal: "Keep the station running all year" }
    ],
    shipments: [
      { id: "SHP-0138", to: "BHA", what: "Diesel fuel and drinking water", items: [{ supply: "diesel", qty: 2000 }, { supply: "water", qty: 400 }], stage: 3, by: "Ship", eta: "Arrived" },
      { id: "SHP-0152", to: "MAI", what: "Satellite phone batteries", items: [{ supply: "batt", qty: 40 }], stage: 1, by: "Aircraft", eta: "11 Dec", delayed: true }
    ],
    supplies: [
      { id: "food", station: "BHA", name: "Food (dry rations)", icon: "🍚", qty: 450, unit: "kg", min: 150, perDay: 15 },
      { id: "water", station: "BHA", name: "Drinking water", icon: "💧", qty: 500, unit: "litres", min: 200, perDay: 40 },
      { id: "diesel", station: "BHA", name: "Diesel fuel", icon: "⛽", qty: 1500, unit: "litres", min: 500, perDay: 110 },
      { id: "med", station: "BHA", name: "Medical kits", icon: "🩺", qty: 12, unit: "kits", min: 10, perDay: 0.3 },
      { id: "batt", station: "MAI", name: "Satellite phone batteries", icon: "🔋", qty: 22, unit: "pieces", min: 15, perDay: 1 },
      { id: "mfood", station: "MAI", name: "Food (dry rations)", icon: "🍚", qty: 380, unit: "kg", min: 120, perDay: 11 }
    ],
    equipment: [
      { id: "AST001", name: "Snow Vehicle 1", icon: "🚜", station: "BHA", status: "Ready", note: "Fully serviced" },
      { id: "AST002", name: "Snow Vehicle 2", icon: "🚜", station: "BHA", status: "Being repaired", note: "Hydraulic leak — back on 8 Dec" },
      { id: "AST003", name: "Satellite radio", icon: "📡", station: "BHA", status: "In use", note: "With the Summer Science Team" },
      { id: "AST004", name: "Ice-core drill", icon: "🧊", station: "BHA", status: "Ready", note: "" },
      { id: "AST005", name: "Skidoo", icon: "🛷", station: "MAI", status: "In use", note: "With the Rock Sampling Trip" }
    ],
    people: [
      { id: "MOV-1", name: "Dr. Anita Rao", role: "Ice scientist", station: "BHA", place: "Nearby lake (2 km)", every: 120, last: "2026-12-06T08:30", back: "2026-12-06T13:00", status: "Out" },
      { id: "MOV-2", name: "Vikram Nair", role: "Field engineer", station: "BHA", place: "Fuel storage area", every: 90, last: "2026-12-06T08:45", back: "2026-12-06T11:00", status: "Out" }
    ],
    help: [
      { id: "HR-0039", title: "Radio link down at Bharati", place: "Bharati Station", who: "Station manager", stage: 3, helper: "H. Bhat (radio officer)", log: ["Reported: radio link not working", "Seen by emergency coordinator", "Help sent: radio officer", "Solved: modem restarted"] }
    ],
    alertsSeen: []
  };
};
