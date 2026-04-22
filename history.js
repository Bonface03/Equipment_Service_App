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
const imagePreview = document.getElementById("imagePreview");
const goToInvoiceBtn = document.getElementById("goToInvoiceBtn");

let equipmentName = "";
let serialNumber = "";
let existingImageUrls = []; // Array of Base64 Images

goToInvoiceBtn.addEventListener("click", () => {
  window.location.href = `invoice.html?equipmentId=${equipmentId}`;
});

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
      // Load array securely handling legacy individual image parameters smoothly
      existingImageUrls = data.imageUrls || [];
      if (data.imageUrl && !existingImageUrls.includes(data.imageUrl)) {
        existingImageUrls.push(data.imageUrl);
      }
      
      renderImages();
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

// Native Renderer for Multi-Photos
function renderImages() {
  imagePreview.innerHTML = "";
  existingImageUrls.forEach((baseImg, index) => {
    imagePreview.innerHTML += `
      <div style="position: relative; display: inline-block;">
         <img src="${baseImg}" style="max-height: 120px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
         <button onclick="window.removeImageAt(${index})" style="position: absolute; top: -5px; right: -5px; background: red; color: white; border: none; border-radius: 50%; width: 25px; height: 25px; cursor: pointer; font-weight: bold;">X</button>
      </div>
    `;
  });
}

// Global deletion bind
window.removeImageAt = async (index) => {
  if (confirm("Permanently delete this photo?")) {
    existingImageUrls.splice(index, 1);
    renderImages();
    try {
      await setDoc(doc(db, "equipmentNotes", equipmentId), { imageUrls: existingImageUrls }, { merge: true });
      statusMessage.textContent = "Photo successfully deleted.";
      statusMessage.style.color = "orange";
    } catch (err) {
      console.error(err);
    }
  }
};

// Save notes and upload images
saveBtn.addEventListener("click", async () => {
  const notes = notesArea.value.trim();

  if (!equipmentId) {
    statusMessage.textContent = "Missing equipment ID.";
    statusMessage.style.color = "red";
    return;
  }

  try {
    const files = imageUpload.files;
    if (files.length > 0) {
       if (existingImageUrls.length + files.length > 4) {
          statusMessage.textContent = "Error: Maximum of 4 photos allowed.";
          statusMessage.style.color = "red";
          return;
       }
       
       statusMessage.textContent = "Compressing and bundling photos (Please wait)...";
       statusMessage.style.color = "var(--primary)";
       
       for (const file of files) {
         const compressedBase64 = await compressImage(file);
         existingImageUrls.push(compressedBase64);
       }
    }

    // Save notes, and images Array securely nullifying legacy strings
    await setDoc(doc(db, "equipmentNotes", equipmentId), {
      notes,
      equipmentName,
      serialNumber,
      imageUrls: existingImageUrls,
      imageUrl: null, // Wipe legacy layout string
      updatedAt: new Date().toISOString()
    }, { merge: true });

    statusMessage.textContent = "Notes & Photos saved successfully!";
    statusMessage.style.color = "green";
    
    // Refresh Image Input and Panel
    imageUpload.value = "";
    renderImages();

  } catch (error) {
    statusMessage.textContent = `Error saving notes: ${error.message}`;
    statusMessage.style.color = "red";
    console.error("Save error:", error);
  }
});

// Legacy individual deletion button completely removed to resolve null reference crash

// Reactivated Download Notes Generator unifying Base64 Images + Written Notes
downloadBtn.addEventListener("click", () => {
    statusMessage.textContent = "Generating PDF...";
    statusMessage.style.color = "var(--primary)";
    
    try {
        const { jsPDF } = window.jspdf;
        const docObj = new jsPDF();
        
        docObj.setFontSize(22);
        docObj.text("Equipment Service Log", 20, 20);
        
        docObj.setFontSize(12);
        docObj.setTextColor(100);
        docObj.text(`System Generated: ${new Date().toLocaleDateString()}`, 20, 30);
        
        docObj.setTextColor(0);
        docObj.setFontSize(14);
        docObj.text(`Equipment Name: ${equipmentName}`, 20, 45);
        docObj.text(`Serial Number: ${serialNumber || "N/A"}`, 20, 52);
        
        docObj.text("Service Notes:", 20, 65);
        docObj.setFontSize(11);
        
        const notesContent = notesArea.value.trim() || "No specialized notes were recorded.";
        const splitNotes = docObj.splitTextToSize(notesContent, 170);
        docObj.text(splitNotes, 20, 72);
        
        let yOffset = 72 + (splitNotes.length * 6) + 15;
        
        // Loop over the array formatting cleanly to the PDF paper
        if (existingImageUrls.length > 0) {
          docObj.setFontSize(14);
          docObj.text("Attached System Photos:", 20, yOffset);
          yOffset += 10;
          
          existingImageUrls.forEach((imgBase64, index) => {
             // If we hit the bottom of the page vertically, cleanly break to a brand new paper sheet
             if (yOffset > 180) {
                docObj.addPage();
                yOffset = 20;
             }
             try {
                // Squeeze to scaled proportions fitting gracefully 120 x 90 blocks
                docObj.addImage(imgBase64, 'JPEG', 20, yOffset, 120, 90);
                yOffset += 100; // Increment space allocated for next possible image
             } catch (e) {
                console.log("Image compression unsupported by jsPDF locally", e);
             }
          });
        }
        
        docObj.save(`Service_Log_${equipmentName.replace(/\s+/g, '_')}.pdf`);
        statusMessage.textContent = "PDF generated successfully!";
        statusMessage.style.color = "green";
    } catch(err) {
        console.error(err);
        statusMessage.textContent = "Failed to generate PDF.";
        statusMessage.style.color = "red";
    }
});
