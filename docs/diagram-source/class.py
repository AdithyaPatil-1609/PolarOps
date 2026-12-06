# Class diagram via Graphviz in StarUML style (white boxes, black lines, orthogonal edges)
import subprocess
C = {
 "User": ([], "-userId: String|-name: String|-role: Role|-passwordHash: String", "+login(id: String, pwd: String): Boolean|+logout(): void|+hasPermission(action: String): Boolean"),
 "Role": (["«enumeration»"], "ADMIN|EXPEDITION_COORDINATOR|LOGISTICS_OFFICER|STATION_MANAGER|RESEARCHER|EMERGENCY_COORDINATOR", None),
 "Station": ([], "-stationId: String|-name: String|-latitude: Double|-longitude: Double|-capacity: Integer", "+getInventory(): List&lt;InventoryItem&gt;|+getAssets(): List&lt;Asset&gt;"),
 "Expedition": ([], "-expeditionId: String|-name: String|-startDate: Date|-endDate: Date|-status: ExpeditionStatus|-objectives: String", "+addMember(p: Personnel): Boolean|+updateStatus(s: ExpeditionStatus): Boolean|+getShipments(): List&lt;CargoShipment&gt;"),
 "Personnel": ([], "-personId: String|-name: String|-designation: String|-affiliation: String", ""),
 "CargoShipment": ([], "-shipmentId: String|-origin: String|-transportMode: String|-weightKg: Double|-status: ShipmentStatus|-manifestGenerated: Boolean", "+addPackage(pkg: CargoPackage): void|+generateManifest(): Manifest|+dispatch(): Boolean|+updateStatus(s, location): void|+confirmReceipt(): Boolean"),
 "CargoPackage": ([], "-packageId: String|-contents: String|-quantity: Integer|-owner: String", ""),
 "CargoTrackingEvent": ([], "-timestamp: DateTime|-location: String|-status: ShipmentStatus|-note: String", ""),
 "InventoryItem": ([], "-itemId: String|-name: String|-category: String|-quantity: Double|-minimumLevel: Double|-expiryDate: Date", "+receive(qty: Double): void|+issue(qty: Double): Boolean|+isBelowMinimum(): Boolean"),
 "StockTransaction": ([], "-timestamp: DateTime|-type: String|-quantity: Double", ""),
 "Asset": ([], "-assetId: String|-name: String|-type: String|-status: AssetStatus|-condition: String", "+assign(e: Expedition): Boolean|+sendForMaintenance(): void|+isAvailable(): Boolean"),
 "MaintenanceRecord": ([], "-date: Date|-type: String|-technician: String|-notes: String", ""),
 "PersonnelMovement": ([], "-movementId: String|-destination: String|-departure: DateTime|-expectedReturn: DateTime|-checkInIntervalMin: Integer", "+submitCheckIn(lat, lon): CheckIn|+isOverdue(now: DateTime): Boolean|+markReturned(): void"),
 "CheckIn": ([], "-timestamp: DateTime|-latitude: Double|-longitude: Double", ""),
 "Incident": ([], "-incidentId: String|-category: String|-severity: String|-location: String|-status: IncidentStatus", "+acknowledge(): void|+assignResponder(p, a): void|+resolve(): void|+close(): void"),
 "IncidentAction": ([], "-timestamp: DateTime|-description: String", ""),
 "NotificationService": ([], "", "+notify(role, type, msg): void|+checkLowStock(item): void|+scanOverdueCheckIns(): void"),
 "AuditLog": ([], "-timestamp: DateTime|-action: String", "+record(user, action): void"),
}
def node(n, st, attrs, ops):
    rows = "".join(f'<TR><TD>{s}</TD></TR>' for s in st)
    head = f'<TR><TD SIDES="B" BORDER="1" CELLPADDING="5">{"<FONT POINT-SIZE='10'>" + st[0] + "</FONT><BR/>" if st else ""}<B>{n}</B></TD></TR>'
    def comp(txt, last=False):
        items = [t for t in (txt or "").split("|") if t]
        inner = "<BR ALIGN='LEFT'/>".join(items) + ("<BR ALIGN='LEFT'/>" if items else " ")
        return f'<TR><TD ALIGN="LEFT" BALIGN="LEFT" CELLPADDING="5" {"" if last else "SIDES=\"B\" BORDER=\"1\""}>{inner}</TD></TR>'
    body = comp(attrs, last=(ops is None)) + ("" if ops is None else comp(ops, last=True))
    return f'"{n}" [label=<<TABLE BORDER="1" CELLBORDER="0" CELLSPACING="0" BGCOLOR="white" COLOR="black">{head}{body}</TABLE>>];'
E = [
 # (a, b, kind, label, mult_a, mult_b)   kind: assoc (arrow at b), agg (hollow diamond at a), comp (filled diamond at a), dep (dashed arrow at b)
 ("User","Role","assoc","","","1"),
 ("User","AuditLog","assoc","generates","1","*"),
 ("Station","InventoryItem","agg","stocks","1","*"),
 ("Station","Asset","agg","holds","1","*"),
 ("Expedition","Station","assoc","destination","*","1"),
 ("Expedition","Personnel","agg","members","1","1..*"),
 ("Expedition","CargoShipment","assoc","requires","1","*"),
 ("Expedition","Asset","assoc","assigned","1","*"),
 ("CargoShipment","CargoPackage","comp","contains","1","1..*"),
 ("CargoShipment","CargoTrackingEvent","comp","history","1","*"),
 ("CargoPackage","InventoryItem","dep","«replenishes»","",""),
 ("InventoryItem","StockTransaction","comp","ledger","1","*"),
 ("Asset","MaintenanceRecord","comp","service history","1","*"),
 ("Personnel","PersonnelMovement","assoc","makes","1","*"),
 ("PersonnelMovement","CheckIn","comp","reports","1","*"),
 ("Incident","IncidentAction","comp","timeline","1","*"),
 ("Incident","Personnel","assoc","affects","*","*"),
 ("Incident","Asset","dep","«dispatches»","",""),
 ("NotificationService","InventoryItem","dep","«monitors»","",""),
 ("NotificationService","PersonnelMovement","dep","«monitors»","",""),
 ("NotificationService","User","dep","«alerts»","",""),
]
out = ['digraph G { graph [rankdir=TB, splines=ortho, nodesep=0.55, ranksep=0.75, bgcolor=white, pad=0.3, fontname="Liberation Sans", forcelabels=true];',
       'node [shape=plain, fontname="Liberation Sans", fontsize=11];',
       'edge [color=black, penwidth=1, fontname="Liberation Sans", fontsize=10, arrowsize=0.9, labelfontsize=10, labeldistance=1.6, labelangle=35];']
for n, (st, a, o) in C.items(): out.append(node(n, st, a, o))
for a, b, k, lab, ma, mb in E:
    if k in ("agg", "comp"):
        # draw whole <- part so the diamond sits on the whole (a)
        out.append(f'"{a}" -> "{b}" [dir=back, arrowtail={"odiamond" if k=="agg" else "diamond"}, arrowhead=none, xlabel="{lab}", taillabel="{ma}", headlabel="{mb}"];')
        continue
    at = {"assoc": 'arrowhead=vee', "dep": 'arrowhead=vee, style=dashed'}[k]
    out.append(f'"{a}" -> "{b}" [{at}, xlabel="{lab}", taillabel="{ma}", headlabel="{mb}"];')
out.append('{rank=same; "Expedition"; "Incident"; "NotificationService";}')
out.append('{rank=same; "CargoShipment"; "Station"; "Personnel"; "User";}')
out.append("}")
open("class.dot","w").write("\n".join(out))
subprocess.run(["dot","-Tpng","-Gdpi=150","class.dot","-o","class.png"])
