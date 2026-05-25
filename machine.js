import { initializeApp } from "https://www.gstatic.com/firebasejs/10.5.0/firebase-app.js";
import {
  getFirestore, collection, addDoc, onSnapshot,
  deleteDoc, doc, query, where, updateDoc, getDoc
} from "https://www.gstatic.com/firebasejs/10.5.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyABUZ00nHSbhp0FA4WQ_plnb3sXHfhSoZQ",
  authDomain: "equipmentserviceapp-31e43.firebaseapp.com",
  projectId: "equipmentserviceapp-31e43",
  storageBucket: "equipmentserviceapp-31e43.firebasestorage.app",
  messagingSenderId: "802816482063",
  appId: "1:802816482063:web:54876b3f2d87d20ce4bc7a",
  measurementId: "G-NT2XBJSTWZ"
};

const app = initializeApp(firebaseConfig);
const db  = getFirestore(app);

// ── DOM refs ──────────────────────────────────────────────────────
const hospitalId        = new URLSearchParams(window.location.search).get("hospitalId");
const hospitalIdDisplay = document.getElementById("hospitalIdDisplay");
const loadingSpinner    = document.getElementById("loadingSpinner");
const equipmentForm     = document.getElementById("equipmentForm");
const formFeedback      = document.getElementById("formFeedback");
const searchInput       = document.getElementById("searchInput");
const exportBtn         = document.getElementById("exportBtn");
const equipmentTableBody = document.querySelector("#equipmentTable tbody");
const equipTableWrapper = document.getElementById("equipTableWrapper");
const equipmentEmpty    = document.getElementById("equipmentEmpty");
const equipmentCount    = document.getElementById("equipmentCount");

const userRole = localStorage.getItem("userRole") || "admin";
const isAdmin  = userRole === "admin";

// ── Toast ─────────────────────────────────────────────────────────
function showToast(message, duration = 3000) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.style.display = "block";
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => { toast.style.display = "none"; }, duration);
}

// ── Sanitise HTML ────────────────────────────────────────────────
function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// ── Hospital ID guard ─────────────────────────────────────────────
if (!hospitalId) {
  hospitalIdDisplay.textContent = "⚠️ Hospital ID not found in URL.";
  loadingSpinner.style.display = "none";
} else {
  // Fetch real hospital name
  getDoc(doc(db, "hospitals", hospitalId)).then(snap => {
    if (snap.exists()) {
      const name = snap.data().name;
      hospitalIdDisplay.innerHTML = `🏥 <strong>${escHtml(name)}</strong>`;
      document.title = `${name} — Equipment`;
    } else {
      hospitalIdDisplay.textContent = `Hospital ID: ${hospitalId}`;
    }
    loadingSpinner.style.display = "none";
  }).catch(() => {
    hospitalIdDisplay.textContent = `Hospital ID: ${hospitalId}`;
    loadingSpinner.style.display = "none";
  });

  setupEquipmentPage();
}

// ── Add Equipment form toggle (admin only) ────────────────────────
function setupEquipmentPage() {
  if (isAdmin) {
    const toggleBtn  = document.getElementById("toggleAddEquipmentBtn");
    const formWrapper = document.getElementById("addEquipmentFormWrapper");
    const cancelBtn  = document.getElementById("cancelEquipmentBtn");

    toggleBtn.style.display = "inline-flex";

    toggleBtn.addEventListener("click", () => {
      const open = formWrapper.style.display !== "none" && formWrapper.style.display !== "";
      formWrapper.style.display = open ? "none" : "block";
      if (!open) document.getElementById("equipmentName").focus();
    });

    cancelBtn.addEventListener("click", () => {
      formWrapper.style.display = "none";
      equipmentForm.reset();
      formFeedback.textContent = "";
    });
  } else {
    // Non-admins: hide the entire add card
    document.getElementById("addEquipmentCard").style.display = "none";
  }

  // ── Form submit ───────────────────────────────────────────────
  equipmentForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name     = document.getElementById("equipmentName").value.trim();
    const serial   = document.getElementById("serialNumber").value.trim();
    const lastDate = document.getElementById("lastServiceDate").value;
    const nextDate = document.getElementById("nextServiceDate").value;

    if (!name || !serial || !lastDate || !nextDate) {
      formFeedback.textContent = "Please fill in all fields.";
      return;
    }

    const submitBtn = document.getElementById("addEquipmentBtn");
    try {
      submitBtn.disabled = true;
      await addDoc(collection(db, "equipment"), {
        hospitalId, name, serialNumber: serial,
        lastServiceDate: lastDate, nextServiceDate: nextDate,
        addedAt: new Date().toISOString()
      });
      equipmentForm.reset();
      formFeedback.textContent = "";
      document.getElementById("addEquipmentFormWrapper").style.display = "none";
      showToast("✅ Equipment added successfully!");
    } catch (error) {
      formFeedback.style.color = "red";
      formFeedback.textContent = "Error adding equipment.";
      console.error("Add error:", error);
    } finally {
      submitBtn.disabled = false;
    }
  });

  // ── Live data ─────────────────────────────────────────────────
  const equipmentQuery = query(
    collection(db, "equipment"),
    where("hospitalId", "==", hospitalId)
  );

  onSnapshot(equipmentQuery, (snapshot) => {
    const items = [];
    snapshot.forEach(docSnap => items.push({ id: docSnap.id, ...docSnap.data() }));
    renderTable(items);
  });

  // ── Search ────────────────────────────────────────────────────
  searchInput.addEventListener("input", () => {
    const term = searchInput.value.trim().toLowerCase();
    equipmentTableBody.querySelectorAll("tr").forEach(row => {
      const match = row.dataset.name.includes(term) || row.dataset.serial.includes(term);
      row.style.display = match ? "" : "none";
    });
  });

  // ── Export CSV ────────────────────────────────────────────────
  exportBtn.addEventListener("click", () => {
    let csv = "Name,Serial Number,Last Service,Next Service\n";
    equipmentTableBody.querySelectorAll("tr").forEach(row => {
      const cells   = row.querySelectorAll("td");
      const name    = cells[1].querySelector(".equip-name-text")?.textContent.trim() ?? "";
      const serial  = cells[2].textContent.trim();
      const lastInp = cells[3].querySelector("input");
      const nextInp = cells[4].querySelector("input");
      csv += `"${name}","${serial}","${lastInp?.value ?? ""}","${nextInp?.value ?? ""}"\n`;
    });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    link.download = "equipment.csv";
    link.click();
  });
}

// ── Render Table ──────────────────────────────────────────────────
function renderTable(items) {
  equipmentCount.textContent = `${items.length} item${items.length !== 1 ? 's' : ''}`;

  if (items.length === 0) {
    equipmentTableBody.innerHTML = "";
    equipTableWrapper.style.display = "none";
    equipmentEmpty.style.display   = "flex";
    return;
  }

  equipTableWrapper.style.display = "";
  equipmentEmpty.style.display    = "none";
  equipmentTableBody.innerHTML    = "";

  items.forEach((data, index) => {
    const tr = document.createElement("tr");
    tr.dataset.name   = (data.name || "").toLowerCase();
    tr.dataset.serial = (data.serialNumber || "").toLowerCase();

    // ── Service status ──────────────────────────────────────────
    const today      = new Date(); today.setHours(0, 0, 0, 0);
    const nextSvc    = new Date(data.nextServiceDate); nextSvc.setHours(0, 0, 0, 0);
    const daysLeft   = Math.round((nextSvc - today) / (1000 * 60 * 60 * 24));

    let statusClass, rowClass;
    if (daysLeft < 0) {
      statusClass = "status-overdue";
      rowClass    = "row-overdue";
    } else if (daysLeft <= 7) {
      statusClass = "status-due-soon";
      rowClass    = "row-due-soon";
    } else {
      statusClass = "status-ok";
      rowClass    = "";
    }

    if (rowClass) tr.classList.add(rowClass);

    // ── # ───────────────────────────────────────────────────────
    const numCell = document.createElement("td");
    numCell.className = "col-num row-num";
    numCell.textContent = index + 1;

    // ── Equipment Name (contentEditable for admins) ─────────────
    const nameCell = document.createElement("td");
    const nameText = document.createElement("span");
    nameText.className = "equip-name-text";
    nameText.textContent = data.name;
    if (isAdmin) nameText.contentEditable = "true";

    const badgeSpan = document.createElement("span");
    badgeSpan.className = `status-badge ${statusClass}`;
    badgeSpan.textContent = daysLeft < 0 ? "Overdue" : daysLeft <= 7 ? "Due Soon" : "OK";

    const nameCellWrap = document.createElement("div");
    nameCellWrap.className = "equip-name-cell";
    nameCellWrap.appendChild(nameText);
    nameCellWrap.appendChild(badgeSpan);
    nameCell.appendChild(nameCellWrap);

    // ── Serial Number (contentEditable for admins) ──────────────
    const serialCell = document.createElement("td");
    serialCell.className = "serial-cell col-serial";
    serialCell.textContent = data.serialNumber || "";
    if (isAdmin) serialCell.contentEditable = "true";

    // ── Last Service Date ───────────────────────────────────────
    const lastDateCell = document.createElement("td");
    lastDateCell.className = "col-date";
    const lastInput = document.createElement("input");
    lastInput.type  = "date";
    lastInput.value = data.lastServiceDate || "";
    lastInput.className = "date-input";
    if (!isAdmin) lastInput.disabled = true;
    lastDateCell.appendChild(lastInput);

    // ── Next Service Date ───────────────────────────────────────
    const nextDateCell = document.createElement("td");
    nextDateCell.className = "col-date";
    const nextInput = document.createElement("input");
    nextInput.type  = "date";
    nextInput.value = data.nextServiceDate || "";
    nextInput.className = "date-input";
    if (daysLeft < 0)    nextInput.classList.add("date-overdue");
    else if (daysLeft <= 7) nextInput.classList.add("date-due-soon");
    if (!isAdmin) nextInput.disabled = true;
    nextDateCell.appendChild(nextInput);

    // ── Actions ─────────────────────────────────────────────────
    const actionsCell = document.createElement("td");
    actionsCell.className = "col-eq-actions";
    const actionsWrap = document.createElement("div");
    actionsWrap.className = "actions-wrap";

    // History
    const historyBtn = document.createElement("button");
    historyBtn.className = "icon-btn history-iBtn";
    historyBtn.innerHTML = "📋 History";
    historyBtn.title = "View service history";
    historyBtn.onclick = () => window.location.href = `history.html?equipmentId=${data.id}`;

    // Invoice
    const invoiceBtn = document.createElement("button");
    invoiceBtn.className = "icon-btn invoice-iBtn";
    invoiceBtn.innerHTML = "🧾 Invoice";
    invoiceBtn.title = "Create / view invoice";
    invoiceBtn.onclick = () => window.location.href = `invoice.html?equipmentId=${data.id}`;

    // Print QR
    const qrBtn = document.createElement("button");
    qrBtn.className = "icon-btn qr-iBtn";
    qrBtn.innerHTML = "🔲 Print QR";
    qrBtn.title = "Generate & print QR code";
    qrBtn.onclick = () => openQrModal(data);

    actionsWrap.appendChild(historyBtn);
    actionsWrap.appendChild(invoiceBtn);
    actionsWrap.appendChild(qrBtn);

    if (isAdmin) {
      // Save
      const saveBtn = document.createElement("button");
      saveBtn.className = "icon-btn save-iBtn";
      saveBtn.innerHTML = "💾 Save";
      saveBtn.title = "Save inline edits";
      saveBtn.onclick = async () => {
        try {
          saveBtn.disabled = true;
          await updateDoc(doc(db, "equipment", data.id), {
            name: nameText.textContent.trim(),
            serialNumber: serialCell.textContent.trim(),
            lastServiceDate: lastInput.value,
            nextServiceDate: nextInput.value
          });
          showToast("✅ Saved successfully");
        } catch (err) {
          showToast("❌ Error saving changes.");
          console.error("Save error:", err);
        } finally {
          saveBtn.disabled = false;
        }
      };

      // Delete
      const deleteBtn = document.createElement("button");
      deleteBtn.className = "icon-btn del-btn";
      deleteBtn.innerHTML = "🗑 Delete";
      deleteBtn.title = "Delete this equipment record";
      deleteBtn.onclick = async () => {
        const confirmed = confirm(`Delete "${data.name}"?\n\nThis action cannot be undone.`);
        if (!confirmed) return;
        try {
          await deleteDoc(doc(db, "equipment", data.id));
          showToast(`🗑 "${data.name}" deleted`);
        } catch (err) {
          showToast("❌ Error deleting equipment.");
          console.error("Delete error:", err);
        }
      };

      actionsWrap.appendChild(saveBtn);
      actionsWrap.appendChild(deleteBtn);
    }

    actionsCell.appendChild(actionsWrap);

    tr.appendChild(numCell);
    tr.appendChild(nameCell);
    tr.appendChild(serialCell);
    tr.appendChild(lastDateCell);
    tr.appendChild(nextDateCell);
    tr.appendChild(actionsCell);
    equipmentTableBody.appendChild(tr);
  });

  // Re-apply active search after re-render
  const term = searchInput.value.trim().toLowerCase();
  if (term) {
    equipmentTableBody.querySelectorAll("tr").forEach(row => {
      const match = row.dataset.name.includes(term) || row.dataset.serial.includes(term);
      row.style.display = match ? "" : "none";
    });
  }
}

// ── QR Modal ──────────────────────────────────────────────────────
function openQrModal(data) {
  const modal        = document.getElementById("qrModal");
  const previewArea  = document.getElementById("qrPreviewArea");
  const previewText  = document.getElementById("qrPreviewText");
  const printBtn     = document.getElementById("confirmPrintBtn");
  const closeBtn     = document.getElementById("closeQrModal");

  previewArea.innerHTML = "";
  previewText.textContent = `${data.name}  ·  SN: ${data.serialNumber || "—"}`;

  new QRCode(previewArea, {
    text: `https://equipmentserviceapp-31e43.web.app/history.html?equipmentId=${data.id}`,
    width: 140,
    height: 140
  });

  modal.style.display = "block";

  const closeModal = () => { modal.style.display = "none"; };
  closeBtn.onclick = closeModal;
  modal.onclick = (e) => { if (e.target === modal) closeModal(); };

  printBtn.onclick = () => {
    const qrCanvas = previewArea.querySelector("canvas");
    if (!qrCanvas) return;
    const qrDataUrl = qrCanvas.toDataURL();
    const win = window.open("", "_blank");
    win.document.write(`
      <html>
        <style>
          body { text-align:center; font-family:sans-serif; padding-top:50px; }
          img  { width:200px; height:200px; }
          h2   { margin-bottom:4px; }
        </style>
        <body>
          <h2>${escHtml(data.name)}</h2>
          <p>SN: ${escHtml(data.serialNumber || "—")}</p>
          <img src="${qrDataUrl}" />
          <script>window.onload = function(){ window.print(); window.close(); }<\/script>
        </body>
      </html>
    `);
    win.document.close();
    closeModal();
  };
}
