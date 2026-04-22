import { initializeApp } from "https://www.gstatic.com/firebasejs/10.5.0/firebase-app.js";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  query,
  where,
  getDocs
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
const equipmentId = new URLSearchParams(window.location.search).get("equipmentId");
const saveBtn = document.getElementById("saveInvoiceBtn");
const statusMessage = document.getElementById("statusMessage");
const equipmentTitle = document.getElementById("equipmentTitle");
const invoiceNumberInput = document.getElementById("invoiceNumber");
const partsCostInput = document.getElementById("partsCost");

const inventorySelect = document.getElementById("inventorySelect");
const partQtyInput = document.getElementById("partQty");
const addPartBtn = document.getElementById("addPartBtn");
const selectedPartsTableBody = document.getElementById("selectedPartsTableBody");
const totalPartsCostDisplay = document.getElementById("totalPartsCost");

const laborCostInput = document.getElementById("laborCost");
const generatePdfBtn = document.getElementById("generatePdfBtn");

let equipmentName = "";
let serialNumber = "";
let inventoryItems = [];
let selectedParts = [];
let originalSavedParts = [];

// Load inventory logic
async function loadInventory() {
  try {
    const inventoryRef = collection(db, "equipment");
    const q = query(inventoryRef, where("type", "==", "inventory_part"));
    const querySnapshot = await getDocs(q);
    
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      inventoryItems.push({ id: doc.id, ...data });
      const option = document.createElement("option");
      option.value = doc.id;
      option.textContent = `${data.name} ($${parseFloat(data.cost).toFixed(2)})`;
      inventorySelect.appendChild(option);
    });
  } catch (error) {
    console.error("Error loading inventory:", error);
  }
}

// Update Selected Parts UI
function updateSelectedPartsUI() {
  selectedPartsTableBody.innerHTML = "";
  let totalPartsCost = 0;

  selectedParts.forEach((part, index) => {
    const tr = document.createElement("tr");
    tr.style.borderBottom = "1px solid #eee";

    const nameTd = document.createElement("td");
    nameTd.style.padding = "8px";
    nameTd.textContent = part.name;

    const qtyTd = document.createElement("td");
    qtyTd.style.padding = "8px";
    qtyTd.style.textAlign = "center";
    qtyTd.textContent = part.qty;

    const priceTd = document.createElement("td");
    priceTd.style.padding = "8px";
    priceTd.style.textAlign = "right";
    priceTd.textContent = `$${parseFloat(part.cost).toFixed(2)}`;

    const totalTd = document.createElement("td");
    totalTd.style.padding = "8px";
    totalTd.style.textAlign = "right";
    const lineTotal = parseFloat(part.cost) * part.qty;
    totalTd.textContent = `$${lineTotal.toFixed(2)}`;

    const actionTd = document.createElement("td");
    actionTd.style.padding = "8px";
    actionTd.style.textAlign = "center";
    const removeBtn = document.createElement("button");
    removeBtn.textContent = "❌";
    removeBtn.style.background = "none";
    removeBtn.style.border = "none";
    removeBtn.style.cursor = "pointer";
    removeBtn.style.color = "red";
    removeBtn.onclick = () => {
      selectedParts.splice(index, 1);
      updateSelectedPartsUI();
    };
    actionTd.appendChild(removeBtn);

    tr.appendChild(nameTd);
    tr.appendChild(qtyTd);
    tr.appendChild(priceTd);
    tr.appendChild(totalTd);
    tr.appendChild(actionTd);

    selectedPartsTableBody.appendChild(tr);

    totalPartsCost += lineTotal;
  });

  partsCostInput.value = totalPartsCost;
  totalPartsCostDisplay.textContent = totalPartsCost.toFixed(2);
}

// Add Part Button Logic
addPartBtn.addEventListener("click", () => {
  const partId = inventorySelect.value;
  const qty = parseInt(partQtyInput.value) || 1;
  if (!partId) return;

  const inventoryPart = inventoryItems.find(p => p.id === partId);
  if (inventoryPart) {
    const existing = selectedParts.find(p => p.id === partId);
    if (existing) {
      existing.qty += qty;
    } else {
      selectedParts.push({ ...inventoryPart, qty: qty });
    }
    partQtyInput.value = 1; // Reset qty input
    updateSelectedPartsUI();
  }
});

// Load equipment details and invoice
async function loadData() {
  if (!equipmentId) {
    equipmentTitle.textContent = "Equipment ID not found.";
    return;
  }

  try {
    // Get equipment details
    const equipmentRef = doc(db, "equipment", equipmentId);
    const equipmentSnap = await getDoc(equipmentRef);

    if (equipmentSnap.exists()) {
      const data = equipmentSnap.data();
      equipmentName = data.name || "Unnamed";
      serialNumber = data.serialNumber || "Unknown";
      equipmentTitle.textContent = `Invoice for: ${equipmentName} (Serial: ${serialNumber})`;
    } else {
      equipmentTitle.textContent = "Equipment not found.";
    }

    // Get current invoice data if any
    const notesRef = doc(db, "equipmentNotes", equipmentId);
    const notesSnap = await getDoc(notesRef);

    if (notesSnap.exists()) {
      const data = notesSnap.data();
      invoiceNumberInput.value = data.invoiceNumber || "";
      partsCostInput.value = data.partsCost || "0";
      laborCostInput.value = data.laborCost || "";
      
      if (data.selectedParts) {
        selectedParts = JSON.parse(JSON.stringify(data.selectedParts));
        originalSavedParts = JSON.parse(JSON.stringify(data.selectedParts));
        updateSelectedPartsUI();
      }
    }
  } catch (error) {
    console.error("Error loading data:", error);
    equipmentTitle.textContent = "Error loading equipment details.";
  }
}

loadData();
loadInventory();

// Save invoice elements
saveBtn.addEventListener("click", async () => {
  if (!equipmentId) {
    statusMessage.textContent = "Missing equipment ID.";
    statusMessage.style.color = "red";
    return;
  }

  try {
    statusMessage.textContent = "Saving invoice and updating inventory...";
    statusMessage.style.color = "blue";
    
    // Inventory Synchronization
    // Deduct newly added parts
    for (const part of selectedParts) {
      const originalPart = originalSavedParts.find(p => p.id === part.id);
      const originalQty = originalPart ? originalPart.qty : 0;
      const netDeduction = part.qty - originalQty;

      if (netDeduction !== 0) {
        const partRef = doc(db, "equipment", part.id);
        const partSnap = await getDoc(partRef);
        if (partSnap.exists()) {
          const currentStock = partSnap.data().quantity;
          await updateDoc(partRef, {
            quantity: currentStock - netDeduction
          });
        }
      }
    }

    // Refund removed parts
    for (const origPart of originalSavedParts) {
      const stillExists = selectedParts.find(p => p.id === origPart.id);
      if (!stillExists) {
        const partRef = doc(db, "equipment", origPart.id);
        const partSnap = await getDoc(partRef);
        if (partSnap.exists()) {
          const currentStock = partSnap.data().quantity;
          await updateDoc(partRef, {
            quantity: currentStock + origPart.qty
          });
        }
      }
    }

    const invoiceNumber = invoiceNumberInput.value.trim();
    // Save invoice and costs
    await setDoc(doc(db, "equipmentNotes", equipmentId), {
      invoiceNumber,
      partsCost: parseFloat(partsCostInput.value) || 0,
      selectedParts,
      laborCost: parseFloat(laborCostInput.value) || 0,
      updatedAt: new Date().toISOString()
    }, { merge: true });

    // Update baseline
    originalSavedParts = JSON.parse(JSON.stringify(selectedParts));

    statusMessage.textContent = "Invoice saved & Inventory deducted successfully!";
    statusMessage.style.color = "green";
  } catch (error) {
    statusMessage.textContent = `Error saving invoice: ${error.message}`;
    statusMessage.style.color = "red";
    console.error("Save error:", error);
  }
});

// Generate PDF Invoice
generatePdfBtn.addEventListener("click", () => {
  const { window } = globalThis;
  if (!window.jspdf) {
    alert("PDF library is still loading. Please try again in a few seconds.");
    return;
  }
  
  const doc = new window.jspdf.jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  
  // Header
  // Setting colors for aesthetic matching
  doc.setFillColor(0, 150, 136); // #009688
  doc.rect(0, 0, pageWidth, 40, 'F');
  
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.text("SERVICE INVOICE", pageWidth / 2, 25, { align: 'center' });
  
  // App/Hospital Info
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(12);
  doc.text("Equipment Service App", 15, 55);
  doc.setFontSize(10);
  doc.text(`Date: ${new Date().toLocaleDateString()}`, 15, 62);
  
  const invoiceNum = invoiceNumberInput.value.trim();
  if (invoiceNum) {
    doc.text(`Invoice #: ${invoiceNum}`, 15, 68);
  }
  
  // Equipment Info
  doc.setFontSize(14);
  doc.text("Equipment Details", 15, 80);
  doc.setFontSize(10);
  doc.text(`Equipment Name: ${equipmentName}`, 15, 87);
  doc.text(`Serial Number: ${serialNumber}`, 15, 93);
  
  // Costs Table Header
  let y = 105;
  doc.setFillColor(240, 240, 240);
  doc.rect(15, y, pageWidth - 30, 10, 'F');
  doc.setFont(undefined, 'bold');
  doc.text("Item", 20, y + 7);
  doc.text("Cost", pageWidth - 40, y + 7, { align: 'right' });
  
  // Cost Items
  y += 15;
  doc.setFont(undefined, 'normal');
  const lCost = parseFloat(laborCostInput.value) || 0;
  let pCost = 0;
  
  if (selectedParts.length > 0) {
    doc.text("Spare Parts & Materials", 20, y);
    y += 7;
    selectedParts.forEach(part => {
      const p = parseFloat(part.cost) || 0;
      const lineCost = p * (part.qty || 1);
      doc.text(`- ${part.name} (x${part.qty || 1} @ $${p.toFixed(2)})`, 25, y);
      doc.text(`$${lineCost.toFixed(2)}`, pageWidth - 40, y, { align: 'right' });
      pCost += lineCost;
      y += 7;
    });
    y += 3; // Add extra spacing after parts
  } else {
    // Legacy support if partsCost is populated without selectedParts
    pCost = parseFloat(partsCostInput.value) || 0;
    doc.text("Spare Parts & Materials", 20, y);
    doc.text(`$${pCost.toFixed(2)}`, pageWidth - 40, y, { align: 'right' });
    y += 10;
  }
  
  doc.setFont(undefined, 'bold');
  doc.text("Labor & Services", 20, y);
  doc.setFont(undefined, 'normal');
  doc.text(`$${lCost.toFixed(2)}`, pageWidth - 40, y, { align: 'right' });
  
  // Total Line
  y += 10;
  doc.setLineWidth(0.5);
  doc.line(15, y, pageWidth - 15, y);
  y += 7;
  
  // Total Row
  doc.setFontSize(12);
  doc.setFont(undefined, 'bold');
  const total = pCost + lCost;
  doc.text("TOTAL DUE", 20, y);
  doc.text(`$${total.toFixed(2)}`, pageWidth - 40, y, { align: 'right' });
  
  doc.setLineWidth(0.0);
  doc.setFont(undefined, 'normal');

  // Quality Statement
  y += 30;
  doc.setFont(undefined, 'italic');
  doc.setTextColor(100, 100, 100);
  doc.text("where quality meets expectation", pageWidth / 2, y, { align: 'center' });

  // No service notes included to fulfill criteria "seperately without having to print history of machine on invoice"
  // Download
  let pdfName = `${equipmentName.replace(/\s+/g, '_')}_Invoice`;
  if (invoiceNum) pdfName += `_${invoiceNum}`;
  doc.save(`${pdfName}.pdf`);
});
