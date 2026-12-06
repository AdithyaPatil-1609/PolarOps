# PolarOps — Smart Polar Expedition Logistics & Asset Management System

OOM Mini Project · B.M.S. College of Engineering · Dept. of CSE · 2026-2027
Problem statement: **SIH26062 — Integrated Polar Expedition Logistics and Asset Management System** (MoES / NCPOR)

**Team:** Adithya Patil (1WA24CS016), Adithya Jayakumar (1WA24CS015)
**Guide:** Dr. Pavithra M N

PolarOps is a web-based command centre for polar research expeditions. It brings expedition planning, cargo tracking, station inventory, asset management, personnel movement / check-ins and emergency response into one connected system.

> All data in this prototype is **simulated sample data**. Positions are simulated coordinates. Nothing here is connected to real GPS, satellite or NCPOR systems.

## Run it

No installation or build step. Open `index.html` in Chrome, Edge, Firefox or Safari.

1. Type any user ID, a password of 4+ characters, and pick a role.
2. Each role sees only its own modules (role-based access control).

Shortcut for demos: `index.html#role=admin&view=cargo` opens a role and screen directly.
To restore the original sample data: **Administration → Reset demo data**.

## Modules

| Module | What it does |
|---|---|
| Dashboard | Active expeditions, personnel, emergencies, low stock, fuel, vehicles, pending cargo, map and "Action required" list |
| Expeditions | Create (auto-generated unique ID, date validation), assign team, Planned → Approved → Active → Completed / Cancelled |
| Cargo Tracking | Register shipment, add packages, generate manifest, advance stages Goa → Cape Town → station, mark delays, tracking timeline |
| Inventory | Stock per station, minimum levels, receive / issue transactions, low-stock alerts |
| Assets | Asset register, assign / release, maintenance, repair history |
| Personnel | Field movements, check-ins, overdue detection, raise missed-check-in incident |
| Map View | Antarctica map with stations, field teams, overdue teams and incidents |
| Emergency Centre | Report → Acknowledge → Assign responder & asset → In progress → Resolved → Closed, with activity timeline |
| Reports | Consumption, asset availability, cargo, incidents, expeditions |
| Administration | Users, role-permission matrix, audit log |

## Business rules implemented

- Every expedition, shipment, package and asset gets a unique ID.
- A shipment cannot be dispatched without a cargo manifest.
- **Confirming cargo receipt automatically adds the quantities to station inventory** and logs stock transactions.
- A low-stock alert is raised when quantity reaches or falls below the minimum.
- Assets that are under maintenance or damaged cannot be assigned.
- A field movement becomes Overdue when no check-in arrives within its interval or the return time passes.
- Incidents follow a fixed state machine; closing an incident releases its assigned assets.
- Important actions are written to the audit log.

## Try the key integration

1. Sign in as **Station Manager** → **Cargo Tracking** → select `SHP-26-0138` → **Verify & receive**.
2. Open **Inventory**: diesel and drinking water have increased, with new stock transactions.
3. Sign in as **Logistics Officer** and try **Advance stage** on a Draft shipment without a manifest: it is blocked.

## Project structure

```
index.html        app shell and login
css/styles.css    dark navy / icy-blue mission-control theme
js/data.js        simulated seed data (mirrors the class diagram)
js/app.js         views, role permissions and business rules
docs/             report (Word), UML diagram images and their source files
```

## Planned full-stack design (future scope)

React + TypeScript front end, Node.js/Express REST API, PostgreSQL with Prisma, Leaflet/OpenStreetMap maps, offline check-in queue. Real GPS / satellite, IoT sensors and forecasting are future enhancements and are not part of this prototype.
