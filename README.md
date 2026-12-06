# PolarOps — Polar expeditions, supplied and safe

OOM Mini Project · B.M.S. College of Engineering · Dept. of CSE · 2026-2027
Based on Smart India Hackathon problem **SIH26062 — Integrated Polar Expedition Logistics and Asset Management System** (Ministry of Earth Sciences / NCPOR)

**Team:** Adithya Patil (1WA24CS016), Adithya Jayakumar (1WA24CS015) · **Guide:** Dr. Pavithra M N

PolarOps keeps Indian polar research expeditions supplied and safe. It puts trips, shipments, station supplies, equipment and safety check-ins in one simple place, so that:

- unloading a shipment **updates station stock automatically**,
- low stock **raises a warning** before it runs out,
- broken equipment **cannot be sent out**,
- a missed check-in **becomes an emergency with help assigned**.

> All names, numbers and places in this project are **made-up sample data**. Nothing is connected to real NCPOR systems or real GPS.

## Open the website

No installation. Open **`index.html`** in any browser (Chrome, Edge, Safari, Firefox).

Press **▶ Watch demo** for a 3-minute guided story (14 steps). It plans a trip, ships supplies from Goa to Bharati Station, updates stock, warns about low food, blocks a broken vehicle, catches a missed check-in and sends help. Tick **Auto-play** to let it run by itself.

| Page | What it shows |
|---|---|
| Stations | People at each station and how many days of food, water and fuel are left |
| Trips | Expeditions with station, dates, team and status |
| Shipments | The journey: Packed in Goa → Cape Town → On the ship → At the station → Unloaded |
| Supplies | Stock with safe minimums and warnings |
| Equipment | Ready / In use / Being repaired. Only Ready items can be sent out |
| Check-ins | People outside the station and alarms for missed check-ins |
| Emergencies | Help requests: Reported → Seen → Help on the way → Solved |

Use **Reset sample data** at the bottom of the page to start fresh.

## What is in this repository

```
index.html, assets/          Simple public website with the guided demo (start here)
command-centre/              Detailed role-based prototype used for the report's UI chapter
docs/
  PolarOps Project Explanation.pdf   Why we built it, SIH26062, every diagram explained, SDGs, customers
  PolarOps OOM Mini Project Report   The submitted report (.docx and .pdf)
  diagrams/                  UML diagrams (StarUML style)
  diagram-source/            Code that draws the diagrams
  screenshots/               Command-centre screenshots
  website-screenshots/       Simple website and demo screenshots
```

## Business rules implemented

1. Every trip, shipment, package and piece of equipment has a unique ID.
2. A shipment cannot leave without a packing list (manifest).
3. Unloading a shipment adds its contents to the station's stock automatically.
4. A warning is raised when stock reaches its safe minimum.
5. Equipment under repair cannot be sent out.
6. A missed check-in raises an alarm, and the emergency can be tracked to "Solved".
7. Closing an emergency frees the vehicle it used.

## Sustainable Development Goals

Primary: **SDG 13 Climate Action** (supports polar climate research). Supporting: SDG 9 (research infrastructure), SDG 14 (ocean research), SDG 8 target 8.8 (safe working conditions).

## Future scope

Real server and database, offline check-ins that sync later, GPS / satellite trackers for field teams, weather data, and supply forecasting.
