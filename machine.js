import { initializeApp } from "https://www.gstatic.com/firebasejs/10.5.0/firebase-app.js";
import {
  getFirestore, collection, addDoc, onSnapshot, deleteDoc, doc, query, where, updateDoc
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
const hospitalId = new URLSearchParams(window.location.search).get("hospitalId");
const hospitalIdDisplay = document.getElementById("hospitalIdDisplay");
const loadingSpinner = document.getElementById("loadingSpinner");
const addBtn = document.getElementById("addEquipmentBtn");
const equipmentTableBody = document.querySelector("#equipmentTable tbody");
const formFeedback = document.getElementById("formFeedback");
const equipmentForm = document.getElementById("equipmentForm");
const searchInput = document.getElementById("searchInput");
const exportBtn = document.getElementById("exportBtn");

// Toast notification
function showToast(message, duration = 3000) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.style.display = "block";
  setTimeout(() => {
    toast.style.display = "none";
  }, duration);
}

// User Role
const userRole = localStorage.getItem("userRole") || "admin";
if (userRole !== "admin") {
  document.getElementById("equipmentForm").parentElement.style.display = "none";
}



// Hospital ID check
if (!hospitalId) {
  hospitalIdDisplay.textContent = "Hospital ID not found in URL.";
  addBtn.disabled = true;
} else {
  setTimeout(() => {
    hospitalIdDisplay.textContent = `Managing equipment for hospital ID: ${hospitalId}`;
    loadingSpinner.style.display = "none";
  }, 1000);

  setupEquipmentPage();
}

function setupEquipmentPage() {
  equipmentForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const name = document.getElementById("equipmentName").value.trim();
    const serial = document.getElementById("serialNumber").value.trim();
    const lastDate = document.getElementById("lastServiceDate").value;
    const nextDate = document.getElementById("nextServiceDate").value;

    if (!name || !serial || !lastDate || !nextDate) {
      formFeedback.textContent = "Please fill in all fields.";
      return;
    }

    try {
      await addDoc(collection(db, "equipment"), {
        hospitalId,
        name,
        serialNumber: serial,
        lastServiceDate: lastDate,
        nextServiceDate: nextDate,
        addedAt: new Date().toISOString()
      });

      formFeedback.style.color = "green";
      formFeedback.textContent = "Equipment added successfully!";
      equipmentForm.reset();
      showToast("Equipment added!");
    } catch (error) {
      formFeedback.style.color = "red";
      formFeedback.textContent = "Error adding equipment.";
      console.error("Add error:", error);
    }
  });

  const equipmentQuery = query(collection(db, "equipment"), where("hospitalId", "==", hospitalId));

  onSnapshot(equipmentQuery, (snapshot) => {
    equipmentTableBody.innerHTML = "";

    snapshot.forEach(docSnap => {
      const data = docSnap.data();
      const tr = document.createElement("tr");

      const nameCell = document.createElement("td");
      nameCell.contentEditable = true;
      nameCell.textContent = data.name;

      const serialCell = document.createElement("td");
      serialCell.contentEditable = true;
      serialCell.textContent = data.serialNumber || "";

      const lastDateCell = document.createElement("td");
      const lastInput = document.createElement("input");
      lastInput.type = "date";
      lastInput.value = data.lastServiceDate || "";
      lastDateCell.appendChild(lastInput);

      const nextDateCell = document.createElement("td");
      const nextInput = document.createElement("input");
      nextInput.type = "date";
      nextInput.value = data.nextServiceDate || "";
      nextDateCell.appendChild(nextInput);

      const actionsCell = document.createElement("td");

      const historyBtn = document.createElement("button");
      historyBtn.className = "action-btn history-btn";
      historyBtn.textContent = "History";
      historyBtn.onclick = () => {
        window.location.href = `history.html?equipmentId=${docSnap.id}`;
      };

      const invoiceBtn = document.createElement("button");
      invoiceBtn.className = "action-btn invoice-btn";
      invoiceBtn.textContent = "Invoice";
      invoiceBtn.style.backgroundColor = "#ff9800"; // Orange color for distinction
      invoiceBtn.onclick = () => {
        window.location.href = `invoice.html?equipmentId=${docSnap.id}`;
      };

      const deleteBtn = document.createElement("button");
      deleteBtn.className = "action-btn delete-btn";
      deleteBtn.textContent = "Delete";
      deleteBtn.onclick = async () => {
        const confirmed = confirm(`Delete "${data.name}"?`);
        if (confirmed) {
          try {
            await deleteDoc(doc(db, "equipment", docSnap.id));
            showToast("Deleted successfully.");
          } catch (error) {
            showToast("Error deleting equipment.");
            console.error("Delete error:", error);
          }
        }
      };

      const saveBtn = document.createElement("button");
      saveBtn.className = "action-btn";
      saveBtn.textContent = "Save";
      saveBtn.onclick = async () => {
        try {
          await updateDoc(doc(db, "equipment", docSnap.id), {
            name: nameCell.textContent.trim(),
            serialNumber: serialCell.textContent.trim(),
            lastServiceDate: lastInput.value,
            nextServiceDate: nextInput.value
          });
          showToast("Saved!");
        } catch (error) {
          showToast("Error saving changes.");
          console.error("Save error:", error);
        }
      };

      // Service reminder highlight
      const today = new Date();
      const nextService = new Date(data.nextServiceDate);
      const daysLeft = (nextService - today) / (1000 * 60 * 60 * 24);
      
      if (daysLeft < 0) {
        tr.style.backgroundColor = "#ffebee";
        tr.style.borderLeft = "4px solid var(--danger)";
        tr.title = "Service OVERDUE!";
        
        nameCell.style.color = "var(--danger)";
        nameCell.style.fontWeight = "bold";
        
        nextInput.style.color = "var(--danger)";
        nextInput.style.fontWeight = "bold";
        nextInput.style.borderColor = "var(--danger)";
        nextInput.style.backgroundColor = "rgba(229, 57, 53, 0.1)";
      } else if (daysLeft <= 7) {
        tr.style.backgroundColor = "#fff3e0";
        tr.style.borderLeft = "4px solid #ff9800";
        tr.title = "Service due soon!";
        
        nameCell.style.color = "#e65100";
        nameCell.style.fontWeight = "bold";
        
        nextInput.style.color = "#e65100";
        nextInput.style.fontWeight = "bold";
        nextInput.style.borderColor = "#ff9800";
        nextInput.style.backgroundColor = "rgba(255, 152, 0, 0.1)";
      }



      // QR Code Print Button
      const qrBtn = document.createElement("button");
      qrBtn.className = "action-btn";
      qrBtn.textContent = "Print QR";
      qrBtn.style.backgroundColor = "#673ab7"; // Purple color for distinction
      qrBtn.onclick = () => {
        const modal = document.getElementById("qrModal");
        const previewArea = document.getElementById("qrPreviewArea");
        const previewText = document.getElementById("qrPreviewText");
        const confirmPrintBtn = document.getElementById("confirmPrintBtn");
        
        previewArea.innerHTML = "";
        previewText.textContent = `${data.name} (SN: ${data.serialNumber})`;
        
        new QRCode(previewArea, {
          text: `https://equipmentserviceapp-31e43.web.app/history.html?equipmentId=${docSnap.id}`,
          width: 128,
          height: 128
        });

        modal.style.display = "block";

        const closeModal = () => modal.style.display = "none";
        document.getElementById("closeQrModal").onclick = closeModal;

        // Cleanup old listeners and bind new print sequence
        confirmPrintBtn.onclick = () => {
          const qrCanvas = previewArea.querySelector("canvas");
          if (!qrCanvas) return;
          const qrDataUrl = qrCanvas.toDataURL();
          
          const printWindow = window.open('', '_blank');
          printWindow.document.write(`
            <html>
              <style>
                body { text-align: center; font-family: sans-serif; padding-top: 50px; }
                img { width: 200px; height: 200px; }
              </style>
              <body>
                <h2>${data.name}</h2>
                <p>SN: ${data.serialNumber}</p>
                <img src="${qrDataUrl}" />
                <script>window.onload = function() { window.print(); window.close(); }</script>
              </body>
            </html>
          `);
          printWindow.document.close();
          closeModal();
        };
      };

      actionsCell.appendChild(historyBtn);
      actionsCell.appendChild(invoiceBtn);
      actionsCell.appendChild(qrBtn);
      
      if (userRole === "admin") {
        actionsCell.appendChild(deleteBtn);
        actionsCell.appendChild(saveBtn);
      }

      tr.appendChild(nameCell);
      tr.appendChild(serialCell);
      tr.appendChild(lastDateCell);
      tr.appendChild(nextDateCell);
      tr.appendChild(actionsCell);

      equipmentTableBody.appendChild(tr);
    });
  });

  // Search filter
  searchInput.addEventListener("input", (e) => {
    const term = e.target.value.toLowerCase();
    const rows = equipmentTableBody.querySelectorAll("tr");

    rows.forEach(row => {
      const name = row.children[0].textContent.toLowerCase();
      const serial = row.children[1].textContent.toLowerCase();
      row.style.display = name.includes(term) || serial.includes(term) ? "" : "none";
    });
  });

  // Export to CSV
  exportBtn.addEventListener("click", () => {
    let csv = "Name,Serial Number,Last Service,Next Service\n";
    const rows = equipmentTableBody.querySelectorAll("tr");

    rows.forEach(row => {
      const cells = row.querySelectorAll("td");
      const name = cells[0].textContent.trim();
      const serial = cells[1].textContent.trim();
      const last = cells[2].querySelector("input").value;
      const next = cells[3].querySelector("input").value;
      csv += `"${name}","${serial}","${last}","${next}"\n`;
    });

    const blob = new Blob([csv], { type: "text/csv" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "equipment.csv";
    link.click();
  });
}
