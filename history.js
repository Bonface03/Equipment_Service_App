import { initializeApp } from "https://www.gstatic.com/firebasejs/10.5.0/firebase-app.js";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc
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
const notesArea = document.getElementById("notesArea");
const saveBtn = document.getElementById("saveNotesBtn");
const downloadBtn = document.getElementById("downloadDocBtn");
const statusMessage = document.getElementById("statusMessage");
const equipmentTitle = document.getElementById("equipmentTitle");
const imageUpload = document.getElementById("imageUpload");
const imagePreview = document.getElementById("imagePreview");

let equipmentName = "";
let serialNumber = "";
let existingImageUrl = "";

// Load equipment details and notes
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
      equipmentTitle.textContent = `History for: ${equipmentName} (Serial: ${serialNumber})`;
    } else {
      equipmentTitle.textContent = "Equipment not found.";
    }

    // Get notes
    const notesRef = doc(db, "equipmentNotes", equipmentId);
    const notesSnap = await getDoc(notesRef);

    if (notesSnap.exists()) {
      const data = notesSnap.data();
      notesArea.value = data.notes || "";
      existingImageUrl = data.imageUrl || "";

      if (data.imageUrl) {
        imagePreview.innerHTML = `
          <p><strong>Uploaded Photo:</strong></p>
          <img src="${data.imageUrl}" alt="Equipment Photo">
        `;
      }
    }
  } catch (error) {
    console.error("Error loading data:", error);
    equipmentTitle.textContent = "Error loading equipment details.";
  }
}

loadData();

// Compress image to Base64 to bypass Storage requirements and CORS
function compressImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = event => {
      const img = new Image();
      img.src = event.target.result;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        const MAX_WIDTH = 800; // Keep payload small to fit in Firestore 1MB limit
        
        if (width > MAX_WIDTH) {
          height = Math.round((height * MAX_WIDTH) / width);
          width = MAX_WIDTH;
        }
        
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        
        // Convert to high-compression JPEG
        const dataUrl = canvas.toDataURL('image/jpeg', 0.6);
        resolve(dataUrl);
      };
      img.onerror = error => reject(error);
    };
    reader.onerror = error => reject(error);
  });
}

// Save notes and upload image
saveBtn.addEventListener("click", async () => {
  const notes = notesArea.value.trim();
  const imageFile = imageUpload.files[0];
  let imageUrl = existingImageUrl;

  if (!equipmentId) {
    statusMessage.textContent = "Missing equipment ID.";
    statusMessage.style.color = "red";
    return;
  }

  try {
    // Process and save image directly as Base64 format if selected
    if (imageFile) {
      statusMessage.textContent = "Processing and bundling photo...";
      statusMessage.style.color = "var(--primary)";
      imageUrl = await compressImage(imageFile);
      existingImageUrl = imageUrl;
    }

    // Save notes and image URL
    await setDoc(doc(db, "equipmentNotes", equipmentId), {
      notes,
      equipmentName,
      serialNumber,
      imageUrl,
      updatedAt: new Date().toISOString()
    });

    statusMessage.textContent = "Notes saved successfully!";
    statusMessage.style.color = "green";

    // Show uploaded image
    if (imageUrl) {
      imagePreview.innerHTML = `
        <p><strong>Uploaded Photo:</strong></p>
        <img src="${imageUrl}" alt="Equipment Photo">
      `;
    }
  } catch (error) {
    statusMessage.textContent = `Error saving notes: ${error.message}`;
    statusMessage.style.color = "red";
    console.error("Save error:", error);
  }
});

// Download notes as Word document
downloadBtn.addEventListener("click", () => {
  const content = notesArea.value;
  const htmlContent = `
    <html xmlns:o='urn:schemas-microsoft-com:office:office'
          xmlns:w='urn:schemas-microsoft-com:office:word'
          xmlns='http://www.w3.org/TR/REC-html40'>
    <head><meta charset='utf-8'><title>Equipment Notes</title></head>
    <body>
      <h2>Equipment: ${equipmentName}</h2>
      <h3>Serial Number: ${serialNumber}</h3>
      <p>${content.replace(/\n/g, "<br>")}</p>
      ${existingImageUrl ? `<br><img src="${existingImageUrl}" style="max-width: 500px;" alt="Attached Photo"/>` : ""}
    </body>
    </html>
  `;

  const blob = new Blob([htmlContent], {
    type: "application/vnd.ms-word"
  });

  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `${equipmentName}_notes.doc`;
  link.click();
});
