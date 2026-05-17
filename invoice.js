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
const invoiceDateInput = document.getElementById("invoiceDate");
const billToNameInput = document.getElementById("billToName");
const billToAddressInput = document.getElementById("billToAddress");

const inventorySelect = document.getElementById("inventorySelect");
const partQtyInput = document.getElementById("partQty");
const addPartBtn = document.getElementById("addPartBtn");
const selectedPartsTableBody = document.getElementById("selectedPartsTableBody");
const totalPartsCostDisplay = document.getElementById("totalPartsCost");
const partsCostInput = document.getElementById("partsCost");

const customDescInput = document.getElementById("customDesc");
const customPriceInput = document.getElementById("customPrice");
const addCustomBtn = document.getElementById("addCustomBtn");
const customItemsTableBody = document.getElementById("customItemsTableBody");
const totalCustomCostDisplay = document.getElementById("totalCustomCost");

const laborCostInput = document.getElementById("laborCost");
const generatePdfBtn = document.getElementById("generatePdfBtn");

let equipmentName = "";
let serialNumber = "";
let inventoryItems = [];
let selectedParts = [];
let originalSavedParts = [];
let customItems = [];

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

// Update Custom Items UI
function updateCustomItemsUI() {
  customItemsTableBody.innerHTML = "";
  let totalCustomCost = 0;

  customItems.forEach((item, index) => {
    const tr = document.createElement("tr");
    tr.style.borderBottom = "1px solid #eee";

    const descTd = document.createElement("td");
    descTd.style.padding = "8px";
    descTd.textContent = item.description;

    const priceTd = document.createElement("td");
    priceTd.style.padding = "8px";
    priceTd.style.textAlign = "right";
    priceTd.textContent = `$${parseFloat(item.price).toFixed(2)}`;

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
      customItems.splice(index, 1);
      updateCustomItemsUI();
    };
    actionTd.appendChild(removeBtn);

    tr.appendChild(descTd);
    tr.appendChild(priceTd);
    tr.appendChild(actionTd);

    customItemsTableBody.appendChild(tr);
    totalCustomCost += parseFloat(item.price);
  });

  totalCustomCostDisplay.textContent = totalCustomCost.toFixed(2);
}

// Add Custom Item Logic
addCustomBtn.addEventListener("click", () => {
  const desc = customDescInput.value.trim();
  const price = parseFloat(customPriceInput.value);
  if (!desc || isNaN(price) || price < 0) return;

  customItems.push({ description: desc, price: price });
  customDescInput.value = "";
  customPriceInput.value = "";
  updateCustomItemsUI();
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
      
      // Default to today if no date saved
      invoiceDateInput.value = data.invoiceDate || new Date().toISOString().split('T')[0];
      billToNameInput.value = data.billToName || "";
      billToAddressInput.value = data.billToAddress || "";
      
      partsCostInput.value = data.partsCost || "0";
      laborCostInput.value = data.laborCost || "";
      
      if (data.selectedParts) {
        selectedParts = JSON.parse(JSON.stringify(data.selectedParts));
        originalSavedParts = JSON.parse(JSON.stringify(data.selectedParts));
        updateSelectedPartsUI();
      }
      
      if (data.customItems) {
        customItems = JSON.parse(JSON.stringify(data.customItems));
        updateCustomItemsUI();
      }
    } else {
      invoiceDateInput.value = new Date().toISOString().split('T')[0];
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
    for (const part of selectedParts) {
      const originalPart = originalSavedParts.find(p => p.id === part.id);
      const originalQty = originalPart ? originalPart.qty : 0;
      const netDeduction = part.qty - originalQty;

      if (netDeduction !== 0) {
        const partRef = doc(db, "equipment", part.id);
        const partSnap = await getDoc(partRef);
        if (partSnap.exists()) {
          const currentStock = partSnap.data().quantity;
          await updateDoc(partRef, { quantity: currentStock - netDeduction });
        }
      }
    }

    for (const origPart of originalSavedParts) {
      const stillExists = selectedParts.find(p => p.id === origPart.id);
      if (!stillExists) {
        const partRef = doc(db, "equipment", origPart.id);
        const partSnap = await getDoc(partRef);
        if (partSnap.exists()) {
          const currentStock = partSnap.data().quantity;
          await updateDoc(partRef, { quantity: currentStock + origPart.qty });
        }
      }
    }

    // Save invoice
    await setDoc(doc(db, "equipmentNotes", equipmentId), {
      invoiceNumber: invoiceNumberInput.value.trim(),
      invoiceDate: invoiceDateInput.value,
      billToName: billToNameInput.value.trim(),
      billToAddress: billToAddressInput.value.trim(),
      partsCost: parseFloat(partsCostInput.value) || 0,
      selectedParts,
      customItems,
      laborCost: parseFloat(laborCostInput.value) || 0,
      updatedAt: new Date().toISOString()
    }, { merge: true });

    originalSavedParts = JSON.parse(JSON.stringify(selectedParts));

    statusMessage.textContent = "Invoice saved successfully!";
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
  const pageHeight = doc.internal.pageSize.getHeight();
  
  // Customization
  const hardcodedAddress = "15 Skymaster Drive\nTel: +263 774 671 296";
  const bankName = "First Capital Bank";
  const bankAccount = "0123 4567 8901";
  const contactEmail = "hello@equipmentservice.app";

  // Background geometric shapes (matching the provided image style)
  doc.setFillColor(245, 245, 245);
  doc.triangle(0, 0, 80, 0, 0, 80, 'F');
  
  doc.setFillColor(235, 235, 235);
  doc.triangle(0, 0, 50, 0, 0, 50, 'F');
  
  doc.setFillColor(225, 225, 225);
  doc.triangle(0, 20, 60, 0, 0, 60, 'F');

  // Company logo proxy & details (Top Right)
  doc.setFillColor(150, 150, 150);
  doc.triangle(pageWidth - 25, 18, pageWidth - 15, 18, pageWidth - 20, 25, 'F');
  doc.setFillColor(100, 100, 100);
  doc.triangle(pageWidth - 20, 12, pageWidth - 10, 12, pageWidth - 15, 19, 'F');

  doc.setFont("helvetica", "bold");
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(16);
  doc.text("Equipment Service App", pageWidth - 15, 35, { align: "right" });
  
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(100, 100, 100);
  let yAddr = 42;
  hardcodedAddress.split('\n').forEach(line => {
    doc.text(line, pageWidth - 15, yAddr, { align: "right" });
    yAddr += 5;
  });

  // INVOICE title
  doc.setFont("helvetica", "normal");
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(36);
  doc.text("INVOICE", 15, 75);
  
  // Underline for INVOICE
  doc.setLineWidth(1.5);
  doc.line(15, 80, 75, 80);

  // Left & Right Details Section
  let yDetails = 95;
  doc.setFontSize(10);
  
  // Left side: Invoice No and Bill To
  doc.setFont("helvetica", "bold");
  doc.text("Invoice No:", 15, yDetails);
  doc.setFont("helvetica", "normal");
  doc.text(invoiceNumberInput.value || "—", 40, yDetails);

  yDetails += 10;
  doc.setFont("helvetica", "bold");
  doc.text("Bill to:", 15, yDetails);
  doc.setFont("helvetica", "normal");
  
  const bName = billToNameInput.value || "Walk-in Customer";
  const bAddr = billToAddressInput.value || "Address Not Provided";
  
  doc.text(bName, 40, yDetails);
  const bAddrLines = doc.splitTextToSize(bAddr, 60);
  doc.text(bAddrLines, 40, yDetails + 5);

  // Right side: Date
  doc.setFont("helvetica", "bold");
  doc.text("Date:", pageWidth - 70, 95);
  doc.setFont("helvetica", "normal");
  
  let rawDate = invoiceDateInput.value;
  let formattedDate = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  if (rawDate) {
    formattedDate = new Date(rawDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  }
  doc.text(formattedDate, pageWidth - 50, 95);

  // Table setup
  let yTable = yDetails + 10 + (bAddrLines.length * 5);
  
  // Dotted Top Line
  doc.setLineDashPattern([1, 1], 0);
  doc.setLineWidth(0.5);
  doc.line(15, yTable, pageWidth - 15, yTable);
  
  // Table Headers
  yTable += 6;
  doc.setFont("helvetica", "bold");
  doc.text("Item", 20, yTable);
  doc.text("Description", 45, yTable);
  doc.text("Price", pageWidth - 55, yTable, { align: "right" });
  doc.text("Amount", pageWidth - 20, yTable, { align: "right" });
  
  yTable += 4;
  doc.line(15, yTable, pageWidth - 15, yTable);
  doc.setLineDashPattern([], 0); // reset solid
  
  // Items iteration
  yTable += 8;
  doc.setFont("helvetica", "normal");
  let totalAmount = 0;
  let index = 1;

  const renderRow = (desc, price, amount) => {
    // Check page break
    if (yTable > pageHeight - 60) {
      doc.addPage();
      yTable = 20;
    }
    
    doc.text(`${index}.`, 20, yTable);
    const descLines = doc.splitTextToSize(desc, 80);
    doc.text(descLines, 45, yTable);
    
    doc.text(`$${parseFloat(price).toFixed(2)}`, pageWidth - 55, yTable, { align: "right" });
    doc.text(`$${parseFloat(amount).toFixed(2)}`, pageWidth - 20, yTable, { align: "right" });
    
    totalAmount += parseFloat(amount);
    yTable += (descLines.length * 5) + 3;
    index++;
  };

  // Labor
  const lCost = parseFloat(laborCostInput.value) || 0;
  if (lCost > 0) {
    renderRow(`Labor / Service for ${equipmentName}`, lCost, lCost);
  }

  // Inventory Parts
  selectedParts.forEach(part => {
    const p = parseFloat(part.cost) || 0;
    const amount = p * (part.qty || 1);
    renderRow(`${part.name} (Qty: ${part.qty || 1})`, p, amount);
  });

  // Custom Line Items
  customItems.forEach(item => {
    renderRow(item.description, item.price, item.price);
  });

  // Dotted Bottom Line
  doc.setLineDashPattern([1, 1], 0);
  doc.line(15, yTable, pageWidth - 15, yTable);
  doc.setLineDashPattern([], 0);

  // Total
  yTable += 12;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text("Total", pageWidth - 70, yTable, { align: "right" });
  doc.text(`$${totalAmount.toFixed(2)}`, pageWidth - 20, yTable, { align: "right" });

  // Footer (Bank details & Contact)
  const yFooter = pageHeight - 40;
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.text("Bank Name:", 15, yFooter);
  doc.setFont("helvetica", "normal");
  doc.text(bankName, 45, yFooter);

  doc.setFont("helvetica", "bold");
  doc.text("Bank Account:", 15, yFooter + 6);
  doc.setFont("helvetica", "normal");
  doc.text(bankAccount, 45, yFooter + 6);

  // Dotted line before very bottom footer
  doc.setLineDashPattern([1, 1], 0);
  doc.line(15, yFooter + 15, pageWidth - 15, yFooter + 15);
  doc.setLineDashPattern([], 0);

  doc.setFontSize(8);
  doc.setTextColor(150, 150, 150);
  doc.text("Mediocrity is immorality and excellence is not optional", pageWidth / 2, yFooter + 22, { align: "center" });

  // Save PDF
  let pdfName = `${equipmentName.replace(/\s+/g, '_')}_Invoice`;
  if (invoiceNumberInput.value) pdfName += `_${invoiceNumberInput.value.trim()}`;
  doc.save(`${pdfName}.pdf`);
});
