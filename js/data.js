/* PolarOps — simulated seed data for the prototype.
 * All records below are fictional sample data used for demonstration only.
 * Entity names mirror the class diagram in the project report.
 */
window.SEED = {
  users: [
    { id: "U01", name: "Adithya Patil", role: "admin" },
    { id: "U02", name: "Adithya Jayakumar", role: "coordinator" },
    { id: "U03", name: "R. Menon", role: "logistics" },
    { id: "U04", name: "S. Kulkarni", role: "station" },
    { id: "U05", name: "Dr. A. Rao", role: "researcher" },
    { id: "U06", name: "K. Iyer", role: "emergency" }
  ],

  stations: [
    { id: "ST-BHA", name: "Bharati Station", region: "Antarctica", lat: -69.41, lon: 76.19, capacity: 47 },
    { id: "ST-MAI", name: "Maitri Station", region: "Antarctica", lat: -70.77, lon: 11.73, capacity: 40 },
    { id: "ST-HIM", name: "Himadri Station", region: "Arctic (Svalbard)", lat: 78.92, lon: 11.93, capacity: 8 }
  ],

  personnel: [
    { id: "P01", name: "Dr. A. Rao", role: "Glaciologist", affiliation: "NCPOR", station: "ST-BHA" },
    { id: "P02", name: "Dr. M. Shah", role: "Atmospheric Scientist", affiliation: "IITM", station: "ST-BHA" },
    { id: "P03", name: "V. Nair", role: "Field Engineer", affiliation: "NCPOR", station: "ST-BHA" },
    { id: "P04", name: "Dr. P. Das", role: "Medical Officer", affiliation: "AFMS", station: "ST-BHA" },
    { id: "P05", name: "T. Singh", role: "Vehicle Technician", affiliation: "NCPOR", station: "ST-MAI" },
    { id: "P06", name: "Dr. L. Fernandes", role: "Geologist", affiliation: "GSI", station: "ST-MAI" },
    { id: "P07", name: "H. Bhat", role: "Communication Officer", affiliation: "NCPOR", station: "ST-MAI" },
    { id: "P08", name: "Dr. N. Verma", role: "Marine Biologist", affiliation: "NIO", station: "ST-BHA" },
    { id: "P09", name: "S. Kulkarni", role: "Station Manager", affiliation: "NCPOR", station: "ST-BHA" },
    { id: "P10", name: "J. Thomas", role: "Chef / Support", affiliation: "NCPOR", station: "ST-MAI" }
  ],

  expeditions: [
    { id: "EXP-2026-001", name: "46th Indian Scientific Expedition to Antarctica — Summer Team", station: "ST-BHA",
      start: "2026-11-10", end: "2027-01-09", status: "Active", leader: "P01",
      members: ["P01", "P02", "P03", "P04", "P08", "P09"],
      objectives: "Ice-core sampling, atmospheric monitoring, coastal marine survey." },
    { id: "EXP-2026-002", name: "Maitri Geological Traverse", station: "ST-MAI",
      start: "2026-12-01", end: "2027-02-15", status: "Active", leader: "P06",
      members: ["P05", "P06", "P07", "P10"], objectives: "Schirmacher Oasis rock sampling and seismic station servicing." },
    { id: "EXP-2027-003", name: "Winter-over Team Rotation", station: "ST-BHA",
      start: "2027-02-20", end: "2028-02-10", status: "Approved", leader: "P09",
      members: ["P09", "P04"], objectives: "Year-round station operations and long-term observations." },
    { id: "EXP-2027-004", name: "Himadri Arctic Summer Campaign", station: "ST-HIM",
      start: "2027-06-01", end: "2027-08-30", status: "Planned", leader: "P02",
      members: ["P02"], objectives: "Kongsfjorden aerosol and fjord ecology study." },
    { id: "EXP-2025-009", name: "45th ISEA — Bharati Resupply", station: "ST-BHA",
      start: "2025-11-15", end: "2026-03-01", status: "Completed", leader: "P09",
      members: ["P09", "P03"], objectives: "Annual resupply and infrastructure maintenance." }
  ],

  shipments: [
    { id: "SHP-26-0141", expedition: "EXP-2026-001", origin: "NCPOR, Goa", destination: "ST-BHA", mode: "Ship",
      weightKg: 4820, status: "In Transit", stage: 2, eta: "2026-12-14", manifest: true,
      packages: [
        { id: "PKG-0141-01", contents: "Food supplies (dry rations)", item: "INV-FOOD", qty: 300, owner: "Station Ops" },
        { id: "PKG-0141-02", contents: "Medical kits", item: "INV-MED", qty: 12, owner: "Medical Officer" },
        { id: "PKG-0141-03", contents: "Ice-core drill spares", item: null, qty: 1, owner: "Dr. A. Rao" }
      ] },
    { id: "SHP-26-0138", expedition: "EXP-2026-001", origin: "NCPOR, Goa", destination: "ST-BHA", mode: "Ship",
      weightKg: 9100, status: "Arrived at Destination", stage: 3, eta: "2026-12-05", manifest: true,
      packages: [
        { id: "PKG-0138-01", contents: "Diesel fuel drums", item: "INV-DIESEL", qty: 2000, owner: "Station Ops" },
        { id: "PKG-0138-02", contents: "Drinking water (packaged)", item: "INV-WATER", qty: 400, owner: "Station Ops" }
      ] },
    { id: "SHP-26-0152", expedition: "EXP-2026-002", origin: "NCPOR, Goa", destination: "ST-MAI", mode: "Aircraft",
      weightKg: 760, status: "Delayed", stage: 1, eta: "2026-12-11", manifest: true,
      packages: [
        { id: "PKG-0152-01", contents: "Seismometer units", item: null, qty: 2, owner: "Dr. L. Fernandes" },
        { id: "PKG-0152-02", contents: "Satellite phone batteries", item: "INV-BATT", qty: 40, owner: "Comms" }
      ] },
    { id: "SHP-26-0160", expedition: "EXP-2027-003", origin: "NCPOR, Goa", destination: "ST-BHA", mode: "Ship",
      weightKg: 0, status: "Draft", stage: 0, eta: "2027-02-01", manifest: false, packages: [] }
  ],

  trackingEvents: [
    { shipment: "SHP-26-0141", time: "2026-11-02 10:20", location: "NCPOR, Goa", status: "Packed", note: "Manifest verified, 3 packages sealed." },
    { shipment: "SHP-26-0141", time: "2026-11-06 08:00", location: "Mormugao Port", status: "Dispatched", note: "Loaded to container MSKU-772." },
    { shipment: "SHP-26-0141", time: "2026-11-24 16:45", location: "Cape Town (Transit Hub)", status: "At Transit Hub", note: "Transferred to expedition vessel." },
    { shipment: "SHP-26-0141", time: "2026-11-27 07:10", location: "Southern Ocean", status: "In Transit", note: "Vessel departed for Larsemann Hills." },
    { shipment: "SHP-26-0138", time: "2026-10-28 09:00", location: "NCPOR, Goa", status: "Packed", note: "Fuel & water consignment." },
    { shipment: "SHP-26-0138", time: "2026-11-01 11:30", location: "Mormugao Port", status: "Dispatched", note: "" },
    { shipment: "SHP-26-0138", time: "2026-11-20 13:00", location: "Cape Town (Transit Hub)", status: "At Transit Hub", note: "" },
    { shipment: "SHP-26-0138", time: "2026-12-05 18:20", location: "Bharati Station", status: "Arrived at Destination", note: "Awaiting station verification." },
    { shipment: "SHP-26-0152", time: "2026-11-29 14:00", location: "NCPOR, Goa", status: "Packed", note: "" },
    { shipment: "SHP-26-0152", time: "2026-12-03 06:00", location: "Cape Town (Transit Hub)", status: "Delayed", note: "Flight held — weather window closed." }
  ],

  inventory: [
    { id: "INV-WATER", name: "Drinking water", category: "Water", station: "ST-BHA", qty: 500, unit: "L", min: 200, expiry: null },
    { id: "INV-MED", name: "Medical kits", category: "Medicine", station: "ST-BHA", qty: 8, unit: "kits", min: 10, expiry: "2027-08-31" },
    { id: "INV-DIESEL", name: "Diesel fuel (polar grade)", category: "Fuel", station: "ST-BHA", qty: 1500, unit: "L", min: 500, expiry: null },
    { id: "INV-FOOD", name: "Food supplies (dry rations)", category: "Food", station: "ST-BHA", qty: 100, unit: "kg", min: 150, expiry: "2027-06-30" },
    { id: "INV-BATT", name: "Sat-phone batteries", category: "Equipment consumable", station: "ST-MAI", qty: 22, unit: "pcs", min: 15, expiry: null },
    { id: "INV-JETA1", name: "Aviation fuel (Jet A-1)", category: "Fuel", station: "ST-MAI", qty: 3200, unit: "L", min: 1000, expiry: null },
    { id: "INV-FA", name: "First-aid refills", category: "Medicine", station: "ST-MAI", qty: 30, unit: "packs", min: 20, expiry: "2027-03-15" },
    { id: "INV-REAG", name: "Lab reagents (sampling)", category: "Scientific supplies", station: "ST-BHA", qty: 46, unit: "units", min: 25, expiry: "2027-01-20" }
  ],

  stockTransactions: [
    { time: "2026-12-04 09:10", item: "INV-FOOD", type: "Issued", qty: -35, by: "S. Kulkarni", note: "Weekly galley issue" },
    { time: "2026-12-03 17:30", item: "INV-DIESEL", type: "Consumed", qty: -220, by: "V. Nair", note: "Generator run" },
    { time: "2026-12-02 11:00", item: "INV-MED", type: "Issued", qty: -2, by: "Dr. P. Das", note: "Field team kits" }
  ],

  assets: [
    { id: "AST001", name: "Snow Vehicle 1 (PistenBully)", type: "Vehicle", station: "ST-BHA", status: "Assigned", condition: "Good", assignedTo: "INC-0042", nextService: "2027-01-15" },
    { id: "AST002", name: "Snow Vehicle 2 (PistenBully)", type: "Vehicle", station: "ST-BHA", status: "Under Maintenance", condition: "Hydraulic leak", assignedTo: null, nextService: "2026-12-08" },
    { id: "AST003", name: "Iridium Communication Unit", type: "Communication", station: "ST-BHA", status: "Assigned", condition: "Good", assignedTo: "EXP-2026-001", nextService: "2027-03-01" },
    { id: "AST004", name: "Ice-core Drill Rig", type: "Scientific", station: "ST-BHA", status: "Available", condition: "Good", assignedTo: null, nextService: "2027-02-10" },
    { id: "AST005", name: "Skidoo SK-3", type: "Vehicle", station: "ST-MAI", status: "Assigned", condition: "Good", assignedTo: "EXP-2026-002", nextService: "2026-12-20" },
    { id: "AST006", name: "Portable Generator 10kVA", type: "Power", station: "ST-MAI", status: "Damaged", condition: "Alternator failure", assignedTo: null, nextService: "—" },
    { id: "AST007", name: "Automatic Weather Station", type: "Scientific", station: "ST-MAI", status: "Available", condition: "Good", assignedTo: null, nextService: "2027-01-05" }
  ],

  maintenance: [
    { asset: "AST002", date: "2026-12-04", type: "Corrective", by: "T. Singh", note: "Hydraulic line replacement in progress" },
    { asset: "AST001", date: "2026-10-15", type: "Preventive", by: "T. Singh", note: "Track tension & engine service" },
    { asset: "AST006", date: "2026-12-01", type: "Inspection", by: "V. Nair", note: "Alternator failure — part requested" }
  ],

  movements: [
    { id: "MOV-301", person: "P01", from: "ST-BHA", destination: "Field Location Alpha (Ice Shelf)", lat: -69.62, lon: 75.6,
      departure: "2026-12-06 09:00", expectedReturn: "2026-12-06 16:00", status: "On Field", lastCheckIn: "2026-12-06 12:40", checkInEveryMin: 120 },
    { id: "MOV-302", person: "P03", from: "ST-BHA", destination: "Fuel Farm Survey", lat: -69.45, lon: 76.6,
      departure: "2026-12-06 07:30", expectedReturn: "2026-12-06 12:00", status: "On Field", lastCheckIn: "2026-12-06 07:40", checkInEveryMin: 90 },
    { id: "MOV-303", person: "P06", from: "ST-MAI", destination: "Schirmacher Oasis Site 4", lat: -70.9, lon: 12.9,
      departure: "2026-12-05 08:00", expectedReturn: "2026-12-07 18:00", status: "On Field", lastCheckIn: "2026-12-06 12:10", checkInEveryMin: 240 },
    { id: "MOV-298", person: "P08", from: "ST-BHA", destination: "Coastal Sampling Point B", lat: -69.38, lon: 76.0,
      departure: "2026-12-05 09:00", expectedReturn: "2026-12-05 15:00", status: "Returned", lastCheckIn: "2026-12-05 14:40", checkInEveryMin: 120 }
  ],

  incidents: [
    { id: "INC-0042", type: "Vehicle Breakdown", severity: "High", location: "Schirmacher Oasis Site 4", lat: -70.9, lon: 12.9,
      reportedBy: "P06", affected: ["P06"], status: "Assigned", reportedAt: "2026-12-06 08:42", responder: "P05",
      actions: [
        { time: "2026-12-06 08:42", by: "Dr. L. Fernandes", text: "Reported: Skidoo engine stalled, team safe, temp −14 °C." },
        { time: "2026-12-06 08:50", by: "K. Iyer", text: "Acknowledged by Emergency Coordinator." },
        { time: "2026-12-06 09:05", by: "K. Iyer", text: "Assigned T. Singh with Snow Vehicle 1 (AST001)." }
      ] },
    { id: "INC-0039", type: "Communication Failure", severity: "Medium", location: "Bharati Station", lat: -69.41, lon: 76.19,
      reportedBy: "P09", affected: [], status: "Resolved", reportedAt: "2026-12-02 21:10", responder: "P07",
      actions: [
        { time: "2026-12-02 21:10", by: "S. Kulkarni", text: "VSAT link down." },
        { time: "2026-12-02 23:40", by: "H. Bhat", text: "Modem reset, link restored." }
      ] }
  ],

  notifications: [
    { type: "emergency", title: "Emergency reported", msg: "INC-0042 · Vehicle Breakdown at Schirmacher Oasis Site 4", time: "2026-12-06 08:42" },
    { type: "warning", title: "Shipment delayed", msg: "SHP-26-0152 held at Cape Town — weather window closed", time: "2026-12-03 06:00" },
    { type: "info", title: "Maintenance due", msg: "AST002 Snow Vehicle 2 service due 2026-12-08", time: "2026-12-04 09:00" }
  ],

  audit: [
    { time: "2026-12-06 09:05", user: "K. Iyer", action: "Assigned responder to INC-0042" },
    { time: "2026-12-05 18:20", user: "R. Menon", action: "Updated SHP-26-0138 → Arrived at Destination" },
    { time: "2026-12-04 09:10", user: "S. Kulkarni", action: "Issued 35 kg INV-FOOD" }
  ]
};
