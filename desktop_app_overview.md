# Equipment Service App: Complete System Overview

The **Equipment Service App** is a comprehensive, enterprise-level Electron desktop application designed to streamline the management, maintenance, and technical support of medical equipment across various hospital networks. It combines inventory control, precise billing, telehealth capabilities, and predictive maintenance analytics into one unified, visually striking interface powered locally by NodeJS and remotely by Firebase.

Here is a detailed breakdown of every feature and capability this application currently performs:

---

## 1. Centralized Dashboard (Hospital & Client Management)
The application opens into a main Dashboard (`dashboard.html`), serving as the central hub for managing entire healthcare facilities.
- **Add New Hospitals**: Users can input the name and location of a hospital to officially register it within the application network.
- **Facility Filtering & Access**: Searching capabilities let users filter hospitals by name. Selecting a hospital grants you localized access to manage the specific inventory assigned only to that branch.

---

## 2. Equipment Management (`machine.js`)
Once inside a specific hospital's profile, the app manages individual pieces of machinery.
- **Add Equipment**: Technicians or admins can register new equipment (e.g., MRI machines, oxygen sensors) featuring Name, Serial Number, Last Service Date, and Upcoming Next Service Date.
- **Role-Based Access Control (RBAC)**: Only registered "admin" users can delete equipment or overwrite structural metrics, while standard users can only view or generate actions.
- **Status Highlighting**: Using color-coding, the app warns operators of service deadlines:
  - **Red**: Service is already overdue.
  - **Orange**: Service is due within 7 days.
- **QR Code Generation**: At the click of a button, it locally generates a unique QR Code mapped directly to the equipment's digital profile, compiling it into an organized print-ready preview that technicians can print and stick onto physical hardware.
- **CSV Exports**: Allows exporting the entire equipment list natively to a CSV spreadsheet.

---

## 3. Maintenance Logistics & History (`history.html`)
The History section acts as the medical chart for the machine itself, tracking diagnostic operations.
- **Maintenance Notes Tabulation**: Provides a rich text field for field engineers to record symptoms, repairs made, or overall diagnostics.
- **Photo Uploads**: Uses native file uploading to attach and heavily compress diagnostic imagery (e.g., photos of broken motherboards) directly to the machine's cloud history profile (Base64 compression), keeping storage footprints negligible.

---

## 4. Advanced Itemized Billing (`invoice.html`)
A dedicated financial interface focused on accurate invoicing, mathematically synced with the physical parts cache.
- **Inventory Sourcing**: A drop-down menu automatically fetches available physical replacement parts and their prices from the database.
- **Dynamic Calculation & Deduction**: Technicians input quantities of parts used. The system auto-calculates total costs (Parts + Custom Labor inputs). Most importantly: upon hitting **Save**, the system algebraically determines net-new parts used and directly **deducts them from the central inventory**. If an invoice is edited to remove a part, it refunds that part back to the stockpile to eliminate digital shrinkage.
- **PDF Generation**: Pressing a button dynamically compiles the data locally—ignoring private maintenance history notes—and spits out a highly professional, branded PDF invoice document titled _Equipment Service App_ complete with an itemized receipt grid and quality statement footers.

---

## 5. Live Telehealth Support (`telehealth.html`)
A robust remote connectivity portal designed for hands-free or long-distance troubleshooting without external servers.
- **2-Way WebRTC P2P Video Call**: Activating the screen fires up the Desktop Web Camera. The app issues a unique calling ID (through PeerJS) acting as a direct phone number.
- **Technician Hotlines**: By entering a remote technician's ID and hitting call, an instant, low-latency 2-way Video and Audio stream is connected natively over the web, establishing a split-screen communication interface for remote guided repairs. 

---

## 6. Inventory Logistics Center (`inventory.html`)
A central stockpile command interface reserved strictly for Administrators.
- **Part Registration**: Admins load the database with raw parts (e.g., Screws, Lenses, Sensors), inputting total current quantity, unit cost, and a Low-Stock Threshold trigger point.
- **Predictive Notifications**: If parts fall below their designated threshold through technician invoicing, the row flashes red, and it simulates triggering automated emails for procurement.
- **1-Click Restocking**: A macro button designated to instantly add "+10 Stock" allowing admins to rapidly receive and catalogue inward shipments.

---

## 7. Predictive Analytics Dashboard (`analytics.html`)
A high-level oversight module primarily designed for fleet-wide maintenance logistics.
- **Maintenance Distribution Rings**: Renders a rich HTML canvas utilizing `Chart.js` displaying a doughnut graph splitting the network into visually digestible metrics (Overdue vs Due Soon vs Healthy).
- **High-Risk Prioritization Board**: Aggregates all network equipment matching "due soon" or "overdue" conditions and isolates them into an actionable, color-coded Hit-List table so managers know exactly what to tackle first.

---

### Core Under-the-Hood Stack
* **Frontend UI Framework**: Custom Vanilla HTML/CSS paired with raw JS.
* **Component Framework**: Utilizing ES Modules (`<script type="module">`).
* **Database & Authentication**: Heavily leveraging Firebase / Firestore NoSQL cloud database configurations allowing for real-time synchronization (`onSnapshot`) causing tables/charts to update on screens instantly across the globe without refresh.
* **Media & Reporting APIs**: Leveraging `jsPDF` for local vector document generation, `QRcode.js` for labeling, `Chart.js` for analytics, and standard `WebRTC`(PeerJS) for local media streaming.
