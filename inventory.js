import { initializeApp } from "https://www.gstatic.com/firebasejs/10.5.0/firebase-app.js";
import {
  getFirestore, collection, addDoc, onSnapshot,
  updateDoc, doc, deleteDoc, query, where
} from "https://www.gstatic.com/firebasejs/10.5.0/firebase-firestore.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.5.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyABUZ00nHSbhp0FA4WQ_plnb3sXHfhSoZQ",
  authDomain: "equipmentserviceapp-31e43.firebaseapp.com",
  projectId: "equipmentserviceapp-31e43",
  storageBucket: "equipmentserviceapp-31e43.appspot.com",
  messagingSenderId: "802816482063",
  appId: "1:802816482063:web:54876b3f2d87d20ce4bc7a",
  measurementId: "G-NT2XBJSTWZ"
};

const app  = initializeApp(firebaseConfig);
const db   = getFirestore(app);
const auth = getAuth(app);

const inventoryRef   = collection(db, "equipment");
const inventoryQuery = query(inventoryRef, where("type", "==", "inventory_part"));

const userRole = localStorage.getItem("userRole") || "admin";

// ── Auth guard ────────────────────────────────────────────────────
onAuthStateChanged(auth, (user) => {
  if (!user) window.location.href = "index.html";
});

// ── Role-based UI ─────────────────────────────────────────────────
if (userRole === "admin") {
  document.getElementById("toggleAddPartBtn").style.display = "";
} else {
  document.querySelectorAll(".admin-only").forEach(el => el.style.display = "none");
}

// ── Add-form toggle ───────────────────────────────────────────────
const toggleBtn      = document.getElementById("toggleAddPartBtn");
const formWrapper    = document.getElementById("addPartFormWrapper");
const cancelBtn      = document.getElementById("cancelAddPartBtn");

toggleBtn.addEventListener("click", () => {
  const isOpen = formWrapper.style.display !== "none";
  formWrapper.style.display = isOpen ? "none" : "block";
  toggleBtn.textContent     = isOpen ? "＋ Add Part" : "✕ Close";
});

cancelBtn.addEventListener("click", () => {
  formWrapper.style.display = "none";
  toggleBtn.textContent     = "＋ Add Part";
  document.getElementById("inventoryForm").reset();
});

// ── Add Part form ─────────────────────────────────────────────────
document.getElementById("inventoryForm").addEventListener("submit", async (e) => {
  e.preventDefault();

  const name      = document.getElementById("partName").value.trim();
  const quantity  = parseInt(document.getElementById("partQuantity").value);
  const threshold = parseInt(document.getElementById("partThreshold").value);
  const cost      = parseFloat(document.getElementById("partCost").value);

  try {
    await addDoc(inventoryRef, { type: "inventory_part", name, quantity, threshold, cost });
    showToast("Part added successfully");
    e.target.reset();
    formWrapper.style.display = "none";
    toggleBtn.textContent     = "＋ Add Part";
  } catch (err) {
    console.error("Error adding part:", err);
    showToast("Error adding part");
  }
});

// ── Search ────────────────────────────────────────────────────────
let allParts = [];
document.getElementById("invSearch").addEventListener("input", () => renderTable(allParts));

// ── Snapshot listener ─────────────────────────────────────────────
onSnapshot(inventoryQuery, (snapshot) => {
  allParts = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));

  // KPI calculations
  const totalParts  = allParts.length;
  const lowOrOut    = allParts.filter(p => p.quantity <= p.threshold).length;
  const totalValue  = allParts.reduce((sum, p) => sum + (p.quantity * (p.cost || 0)), 0);

  document.getElementById("kpiParts").textContent   = totalParts;
  document.getElementById("kpiLowStock").textContent = lowOrOut;
  document.getElementById("kpiValue").textContent   = "$" + totalValue.toFixed(2);

  renderTable(allParts);
});

// ── Render table ──────────────────────────────────────────────────
function renderTable(parts) {
  const searchTerm = document.getElementById("invSearch").value.trim().toLowerCase();
  const filtered   = searchTerm
    ? parts.filter(p => (p.name || "").toLowerCase().includes(searchTerm))
    : parts;

  const tbody      = document.querySelector("#inventoryTable tbody");
  const tableWrap  = document.getElementById("invTableWrapper");
  const emptyState = document.getElementById("invEmpty");
  const countBadge = document.getElementById("invCount");

  tbody.innerHTML  = "";
  countBadge.textContent = `${filtered.length} part${filtered.length !== 1 ? "s" : ""}`;

  if (filtered.length === 0) {
    tableWrap.style.display  = "none";
    emptyState.style.display = "";
    return;
  }

  tableWrap.style.display  = "";
  emptyState.style.display = "none";

  filtered.forEach((part, index) => {
    const qty        = part.quantity ?? 0;
    const threshold  = part.threshold ?? 0;
    const cost       = part.cost ?? 0;
    const totalVal   = qty * cost;

    let badgeClass, badgeText;
    if (qty === 0) {
      badgeClass = "status-overdue";
      badgeText  = "Out of Stock";
    } else if (qty <= threshold) {
      badgeClass = "status-due-soon";
      badgeText  = "Low Stock";
    } else {
      badgeClass = "status-ok";
      badgeText  = "In Stock";
    }

    const tr = document.createElement("tr");
    if (qty === 0)          tr.classList.add("row-overdue");
    else if (qty <= threshold) tr.classList.add("row-due-soon");

    tr.innerHTML = `
      <td class="col-num row-num">${index + 1}</td>
      <td>
        <span class="equip-name-text">${escHtml(part.name)}</span>
        <span class="status-badge ${badgeClass}" style="margin-left:0.5rem;">${badgeText}</span>
      </td>
      <td class="col-inv-qty">${qty}</td>
      <td class="col-inv-thresh">${threshold}</td>
      <td class="col-inv-cost">$${cost.toFixed(2)}</td>
      <td class="col-inv-cost">$${totalVal.toFixed(2)}</td>
      ${userRole === "admin" ? `<td class="col-eq-actions admin-only" id="actions-${part.id}"></td>` : ""}
    `;

    tbody.appendChild(tr);

    if (userRole === "admin") {
      buildActionsCell(part, qty, tr.querySelector(`#actions-${part.id}`));
    }
  });
}

// ── Actions cell (restock + delete) ──────────────────────────────
function buildActionsCell(part, qty, cell) {
  // Restock widget
  const restockWrap = document.createElement("div");
  restockWrap.className = "actions-wrap";
  restockWrap.style.cssText = "display:flex;align-items:center;gap:0.4rem;flex-wrap:wrap;";

  const restockInput = document.createElement("input");
  restockInput.type        = "number";
  restockInput.min         = "1";
  restockInput.placeholder = "Enter qty";
  restockInput.style.cssText = "width:72px;padding:0.3rem 0.4rem;border:1px solid var(--border);border-radius:6px;font-size:0.8rem;";

  const applyBtn = document.createElement("button");
  applyBtn.className = "icon-btn save-iBtn";
  applyBtn.title     = "Add stock";
  applyBtn.textContent = "＋ Add";
  applyBtn.style.cssText = "font-size:0.78rem;padding:0.3rem 0.6rem;";
  applyBtn.onclick = async () => {
    const addQty = parseInt(restockInput.value);
    if (!addQty || addQty < 1) { showToast("Enter a valid quantity"); return; }
    try {
      await updateDoc(doc(db, "equipment", part.id), { quantity: qty + addQty });
      showToast(`Added ${addQty} unit${addQty !== 1 ? "s" : ""} to ${part.name}`);
    } catch (err) {
      showToast("Error updating stock");
    }
  };

  // Delete button
  const delBtn = document.createElement("button");
  delBtn.className   = "icon-btn del-btn";
  delBtn.title       = "Delete part";
  delBtn.textContent = "🗑";
  delBtn.style.cssText = "font-size:0.85rem;";
  delBtn.onclick = async () => {
    if (confirm(`Delete "${part.name}"? This cannot be undone.`)) {
      try {
        await deleteDoc(doc(db, "equipment", part.id));
        showToast("Part deleted");
      } catch (err) {
        showToast("Error deleting part");
      }
    }
  };

  restockWrap.appendChild(restockInput);
  restockWrap.appendChild(applyBtn);
  restockWrap.appendChild(delBtn);
  cell.appendChild(restockWrap);
}

// ── Toast ─────────────────────────────────────────────────────────
function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent     = message;
  toast.style.display   = "block";
  toast.style.opacity   = "1";
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => { toast.style.display = "none"; }, 3000);
}

// ── XSS helper ────────────────────────────────────────────────────
function escHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
