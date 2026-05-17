import { initializeApp } from "https://www.gstatic.com/firebasejs/10.5.0/firebase-app.js";
import {
  getFirestore,
  doc,
  getDoc,
  collection,
  getDocs,
  onSnapshot
} from "https://www.gstatic.com/firebasejs/10.5.0/firebase-firestore.js";

// Firebase config
const firebaseConfig = {
  apiKey: "AIzaSyABUZ00nHSbhp0FA4WQ_plnb3sXHfhSoZQ",
  authDomain: "equipmentserviceapp-31e43.firebaseapp.com",
  projectId: "equipmentserviceapp-31e43",
  storageBucket: "equipmentserviceapp-31e43.appspot.com",
  messagingSenderId: "802816482063",
  appId: "1:802816482063:web:54876b3f2d87d20ce4bc7a",
  measurementId: "G-NT2XBJSTWZ"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// DOM elements
const equipmentSelect = document.getElementById("equipmentSelect");
const jobCardPreview = document.getElementById("jobCardPreview");
const previewEqName = document.getElementById("previewEqName");
const previewEqSerial = document.getElementById("previewEqSerial");
const previewCustomerName = document.getElementById("previewCustomerName");
const previewCustomerAddress = document.getElementById("previewCustomerAddress");
const previewNotes = document.getElementById("previewNotes");
const previewItemsBody = document.getElementById("previewItemsBody");
const generatePdfBtn = document.getElementById("generatePdfBtn");
const statusMessage = document.getElementById("statusMessage");

let allEquipment = {};
let currentNotesData = null;

function loadEquipmentList() {
  statusMessage.textContent = "Loading equipment records...";
  const equipmentRef = collection(db, "equipment");
  
  onSnapshot(equipmentRef, (snapshot) => {
    equipmentSelect.innerHTML = '<option value="">-- Select an Equipment Record --</option>';
    allEquipment = {};
    let count = 0;
    
    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      if (data.type !== "inventory_part") {
        allEquipment[docSnap.id] = data;
        const option = document.createElement("option");
        option.value = docSnap.id;
        option.textContent = `${data.name} (Serial: ${data.serialNumber || 'N/A'})`;
        equipmentSelect.appendChild(option);
        count++;
      }
    });
    
    statusMessage.textContent = `Loaded ${count} equipment records.`;
    if (count === 0) {
      statusMessage.textContent = "No equipment found. Add equipment first.";
    }
  }, (error) => {
    console.error("Error loading equipment list:", error);
    statusMessage.textContent = "Error loading equipment.";
    statusMessage.style.color = "red";
    alert("Error loading equipment list: " + error.message);
  });
}

loadEquipmentList();

equipmentSelect.addEventListener("change", async (e) => {
  const eqId = e.target.value;
  if (!eqId) {
    jobCardPreview.style.display = "none";
    currentNotesData = null;
    return;
  }

  statusMessage.textContent = "Fetching records...";
  statusMessage.style.color = "blue";
  
  try {
    const eqData = allEquipment[eqId];
    previewEqName.value = eqData.name || "Unknown";
    previewEqSerial.value = eqData.serialNumber || "N/A";

    const notesRef = doc(db, "equipmentNotes", eqId);
    const notesSnap = await getDoc(notesRef);

    currentNotesData = notesSnap.exists() ? notesSnap.data() : {};

    previewCustomerName.value = currentNotesData.billToName || "Walk-in Customer";
    previewCustomerAddress.value = currentNotesData.billToAddress || "Address Not Provided";
    previewNotes.value = currentNotesData.notes || "No service history notes recorded.";

    // Combine Parts and Custom Items
    previewItemsBody.innerHTML = "";
    
    const parts = currentNotesData.selectedParts || [];
    const customItems = currentNotesData.customItems || [];
    
    if (parts.length === 0 && customItems.length === 0) {
       const tr = document.createElement("tr");
       tr.innerHTML = `<td colspan="2" style="text-align:center; padding:10px; color:#888;">No materials recorded.</td>`;
       previewItemsBody.appendChild(tr);
    } else {
       parts.forEach(part => {
         const tr = document.createElement("tr");
         tr.innerHTML = `<td style="padding: 8px;">${part.name}</td><td style="padding: 8px; text-align: center;">${part.qty || 1}</td>`;
         previewItemsBody.appendChild(tr);
       });
       customItems.forEach(item => {
         const tr = document.createElement("tr");
         tr.innerHTML = `<td style="padding: 8px;">${item.description}</td><td style="padding: 8px; text-align: center;">1</td>`;
         previewItemsBody.appendChild(tr);
       });
    }

    jobCardPreview.style.display = "block";
    statusMessage.textContent = "";
  } catch (error) {
    console.error("Error fetching notes:", error);
    statusMessage.textContent = "Failed to load history notes.";
    statusMessage.style.color = "red";
  }
});

generatePdfBtn.addEventListener("click", () => {
  const { window } = globalThis;
  if (!window.jspdf) {
    alert("PDF library is still loading. Please try again in a few seconds.");
    return;
  }
  
  const doc = new window.jspdf.jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  
  // Customization - Hardcoded as requested
  const hardcodedAddress = "15 Skymaster Drive\nTel: +263 774 671 296";
  const bankName = "First Capital Bank";
  const appName = "Equipment Service App"; // or Salford & Co

  // Background geometric shapes
  doc.setFillColor(240, 240, 240);
  doc.rect(0, 0, pageWidth, 30, 'F');

  // Top Left: Title
  doc.setFont("helvetica", "bold");
  doc.setTextColor(0, 121, 107); // Primary color
  doc.setFontSize(28);
  doc.text("JOB CARD", 15, 20);

  // Top Right: Hardcoded Personal Details
  doc.setFont("helvetica", "bold");
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(14);
  doc.text(appName, pageWidth - 15, 15, { align: "right" });
  
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(100, 100, 100);
  let yAddr = 22;
  hardcodedAddress.split('\n').forEach(line => {
    doc.text(line, pageWidth - 15, yAddr, { align: "right" });
    yAddr += 5;
  });

  // Main Info Section
  let ySection = 45;
  
  // Left: Customer Details
  doc.setFont("helvetica", "bold");
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(11);
  doc.text("Customer Details:", 15, ySection);
  
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(previewCustomerName.value, 15, ySection + 6);
  const custAddrLines = doc.splitTextToSize(previewCustomerAddress.value, 80);
  doc.text(custAddrLines, 15, ySection + 11);

  // Right: Equipment Details
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("Equipment Details:", pageWidth - 90, ySection);
  
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  const eqLines = doc.splitTextToSize(`Name: ${previewEqName.value}`, 75);
  doc.text(eqLines, pageWidth - 90, ySection + 6);
  doc.text(`Serial: ${previewEqSerial.value}`, pageWidth - 90, ySection + 6 + (eqLines.length * 5));
  
  doc.text(`Date: ${new Date().toLocaleDateString('en-GB')}`, pageWidth - 90, ySection + 6 + (eqLines.length * 5) + 6);

  // History / Service Notes
  ySection += Math.max(custAddrLines.length * 5 + 20, eqLines.length * 5 + 20);
  
  doc.setFillColor(245, 245, 245);
  doc.rect(15, ySection, pageWidth - 30, 8, 'F');
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("Service Notes / History:", 20, ySection + 6);
  
  ySection += 15;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  const notesContent = previewNotes.value || "No service history notes recorded.";
  const splitNotes = doc.splitTextToSize(notesContent, pageWidth - 30);
  doc.text(splitNotes, 15, ySection);

  ySection += (splitNotes.length * 5) + 10;

  // Materials & Parts
  if (ySection > pageHeight - 60) {
    doc.addPage();
    ySection = 20;
  }

  doc.setFillColor(245, 245, 245);
  doc.rect(15, ySection, pageWidth - 30, 8, 'F');
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("Materials & Parts Used:", 20, ySection + 6);

  ySection += 15;
  
  const parts = currentNotesData.selectedParts || [];
  const customItems = currentNotesData.customItems || [];
  
  if (parts.length === 0 && customItems.length === 0) {
    doc.setFont("helvetica", "italic");
    doc.setTextColor(150, 150, 150);
    doc.text("No materials recorded.", 15, ySection);
  } else {
    doc.setFont("helvetica", "bold");
    doc.setTextColor(0, 0, 0);
    doc.text("Description", 20, ySection);
    doc.text("Qty", pageWidth - 30, ySection, { align: "right" });
    
    ySection += 6;
    doc.setFont("helvetica", "normal");
    
    parts.forEach(part => {
      doc.text(part.name, 20, ySection);
      doc.text(`${part.qty || 1}`, pageWidth - 30, ySection, { align: "right" });
      ySection += 6;
    });
    
    customItems.forEach(item => {
      doc.text(item.description, 20, ySection);
      doc.text(`1`, pageWidth - 30, ySection, { align: "right" });
      ySection += 6;
    });
  }

  // Footer
  const yFooter = pageHeight - 20;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(150, 150, 150);
  
  // Hardcoded bank name in footer as requested
  doc.text(`Bank: ${bankName} | Mediocrity is immorality and excellence is not optional`, pageWidth / 2, yFooter, { align: "center" });

  doc.save(`Job_Card_${previewEqName.value.replace(/\s+/g, '_')}.pdf`);
});
