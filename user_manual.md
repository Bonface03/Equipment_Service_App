# Hospital Equipment Service App: User Manual

Welcome to the **Hospital Equipment Service App**, an enterprise-grade platform designed to streamline hospital equipment maintenance, inventory management, and remote field support. This application consists of a powerful Desktop Hub for technicians and a responsive Mobile Web Portal for field workers.

---

## Table of Contents
1. [Getting Started & Authentication](#1-getting-started--authentication)
2. [Dashboard & Analytics](#2-dashboard--analytics)
3. [Equipment & QR Codes](#3-equipment--qr-codes)
4. [Inventory Management](#4-inventory-management)
5. [Document Generation (Job Cards & Invoices)](#5-document-generation-job-cards--invoices)
6. [Live Remote Support (Telemaintenance)](#6-live-remote-support-telemaintenance)
7. [Notifications & Alarms](#7-notifications--alarms)

---

## 1. Getting Started & Authentication

### Logging In
When you launch the Desktop application, you will be prompted to log in. The system utilizes **Role-Based Access Control (RBAC)** to ensure users only see what they are authorized to see:
- **Administrators**: Have full access to all modules, financial data, and user management.
- **Technicians**: Can view equipment, update service logs, generate job cards, and use the remote support portal, but may have restricted access to financial analytics.

### System Tray
The application runs in the background. If you close the main window by clicking the 'X', the app will minimize to your Windows System Tray (near the clock). Double-click the app icon in the tray to reopen the dashboard.

---

## 2. Dashboard & Analytics

### The Main Dashboard
The dashboard provides a high-level overview of your hospital's operational status:
- **Upcoming Services**: A quick-glance list of equipment that requires maintenance in the near future.
- **Overdue Alerts**: Critical warnings for equipment that has missed its scheduled service date.

### Analytics
Navigate to the **📊 Analytics** tab to view dynamic charts and graphs. This section breaks down maintenance costs, frequently repaired machines, and overall equipment health, allowing management to make data-driven decisions regarding equipment lifecycles.

---

## 3. Equipment & QR Codes

### Managing Machines
In the Equipment/Machines module, you can add new hospital equipment to the database. For each machine, you can record its serial number, location, last service date, and next scheduled service date.

### Service History & Notes
Clicking on a specific machine opens its **History Page**. Here, technicians can:
- Write detailed service log notes (symptoms, fixes, parts replaced).
- Upload up to **4 photo attachments** per service record to visually document damages or repairs.
- Download the complete service history as a PDF.

### QR Code Generation
The system can generate a unique **QR Code** for every piece of equipment. 
- **Print & Attach**: Print the QR code and attach it directly to the physical machine in the hospital.
- **Scan & Access**: When a field worker scans the QR code with their mobile phone, it instantly opens the Web App version of that specific machine's History Page, allowing them to review past notes or contact support while standing right in front of the machine.

---

## 4. Inventory Management

Navigate to the **📦 Inventory** tab to track spare parts and consumables.
- **Add/Edit Stock**: Manually add new parts, set their cost, and update current stock levels.
- **Low Stock Alerts**: The system will visually flag items that fall below their minimum required threshold, ensuring you never run out of critical replacement parts.

---

## 5. Document Generation (Job Cards & Invoices)

The platform features an automated, enterprise-grade PDF generation engine for billing and record-keeping.

### Job Cards
Generate technical Job Cards directly from a machine's service history. Job cards automatically pull customer details, machine serial numbers, and the technical notes written by the technician into a standardized PDF layout.

### Invoices
Generate highly polished, professional Invoice PDFs.
- **Dynamic Calculation**: Add line items, specify parts replaced, and input total costs. The system calculates percentages and totals automatically.
- **Branding**: Invoices include hardcoded company details, bank transfer information, and a professional footer quote.

---

## 6. Live Remote Support (Telemaintenance)

The app includes a powerful 2-way WebRTC video calling system, allowing Desktop Technicians to visually assist Field Workers in real-time.

### For the Desktop Technician
1. Navigate to the **🩺 Live Support** tab.
2. Ensure your camera is active. The system will generate a unique **Technician ID**.
3. Provide this ID to the field worker, and wait for the incoming call.

### For the Field Worker (Mobile Web App)
Field workers do not need to install the app. They simply navigate to the mobile support URL (e.g., `https://equipmentserviceapp-31e43.web.app/remote-support.html`) on their phone's browser.
1. The web app automatically activates the phone's **rear-facing camera** so the worker can easily point it at the broken equipment.
2. Enter the Desktop Technician's ID and press **Call**.
3. **Flip Camera**: Use the `🔄 Flip Camera` button to seamlessly switch between the selfie camera and the rear camera during the live call.
4. **Zero-Lag**: The video stream is heavily optimized (Standard Definition) to completely eliminate latency and buffering, even on weak 4G cellular networks.

---

## 7. Notifications & Alarms

### Automated Desktop Alarms
You do not need to manually check for overdue equipment. Every day at **8:00 AM**, a background task runs automatically:
- It scans the database for any equipment whose `Next Service Date` is approaching or overdue.
- It triggers native **Windows Desktop Notifications** to alert you immediately.
- The app icon in your taskbar will display a red badge with the number of unread alerts.

### Email Notifications
In addition to desktop alerts, the system integrates with a dedicated backend email server to securely dispatch critical alerts directly to the administration team's inboxes.

---

*For further technical support, please contact your system administrator or the hospital deployment team.*
