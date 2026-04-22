import { initializeApp } from "https://www.gstatic.com/firebasejs/10.5.0/firebase-app.js";
import { getFirestore, collection, addDoc, onSnapshot, updateDoc, doc, deleteDoc } from "https://www.gstatic.com/firebasejs/10.5.0/firebase-firestore.js";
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

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);
import { query, where } from "https://www.gstatic.com/firebasejs/10.5.0/firebase-firestore.js";
const inventoryRef = collection(db, "equipment");
const inventoryQuery = query(inventoryRef, where("type", "==", "inventory_part"));

onAuthStateChanged(auth, (user) => {
  if (!user) {
    window.location.href = "index.html";
  }
});

const userRole = localStorage.getItem("userRole") || "admin";

if (userRole !== "admin") {
  document.getElementById("adminOnlyInventorySection").style.display = "none";
  document.querySelectorAll('.admin-only').forEach(el => el.style.display = 'none');
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.style.display = "block";
  setTimeout(() => toast.style.display = "none", 3000);
}

document.getElementById("inventoryForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  
  const name = document.getElementById("partName").value;
  const quantity = parseInt(document.getElementById("partQuantity").value);
  const threshold = parseInt(document.getElementById("partThreshold").value);
  const cost = parseFloat(document.getElementById("partCost").value);

  try {
    await addDoc(inventoryRef, { 
      type: "inventory_part",
      name, 
      quantity, 
      threshold, 
      cost 
    });
    showToast("Part added successfully");
    e.target.reset();
  } catch (err) {
    console.error("Error adding part: ", err);
    alert("Error saving part: " + err.message);
    showToast("Error adding part");
  }
});

onSnapshot(inventoryQuery, (snapshot) => {
  const tbody = document.querySelector("#inventoryTable tbody");
  tbody.innerHTML = "";

  snapshot.forEach(docSnap => {
    const data = docSnap.data();
    const tr = document.createElement("tr");

    tr.innerHTML = `
      <td>${data.name}</td>
      <td>${data.quantity}</td>
      <td>${data.threshold}</td>
      <td>$${data.cost.toFixed(2)}</td>
    `;

    if (data.quantity <= data.threshold) {
      tr.style.backgroundColor = "rgba(229, 57, 53, 0.1)"; // light red
      tr.style.borderLeft = "4px solid var(--danger)";
      // Emulate alert/email sending
      console.warn(`[ALERT] Stock for ${data.name} is low (${data.quantity} left). Sending email to procurement...`);
    }

    if (userRole === "admin") {
      const actionsCell = document.createElement("td");
      
      const restockBtn = document.createElement("button");
      restockBtn.className = "action-btn";
      restockBtn.textContent = "+10 Stock";
      restockBtn.onclick = async () => {
        await updateDoc(doc(db, "equipment", docSnap.id), { quantity: data.quantity + 10 });
        showToast(`Added 10 units to ${data.name}`);
      };

      const delBtn = document.createElement("button");
      delBtn.className = "action-btn delete-btn";
      delBtn.textContent = "Delete";
      delBtn.onclick = async () => {
        if (confirm("Delete this part?")) {
          await deleteDoc(doc(db, "equipment", docSnap.id));
        }
      };

      actionsCell.appendChild(restockBtn);
      actionsCell.appendChild(delBtn);
      tr.appendChild(actionsCell);
    }

    tbody.appendChild(tr);
  });
});
