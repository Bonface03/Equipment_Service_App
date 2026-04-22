// Import Firebase modules
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.5.0/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/10.5.0/firebase-analytics.js";
import { getAuth, signInWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/10.5.0/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc } from "https://www.gstatic.com/firebasejs/10.5.0/firebase-firestore.js";

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyABUZ00nHSbhp0FA4WQ_plnb3sXHfhSoZQ",
  authDomain: "equipmentserviceapp-31e43.firebaseapp.com",
  projectId: "equipmentserviceapp-31e43",
  storageBucket: "equipmentserviceapp-31e43.firebasestorage.app",
  messagingSenderId: "802816482063",
  appId: "1:802816482063:web:54876b3f2d87d20ce4bc7a",
  measurementId: "G-NT2XBJSTWZ"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const auth = getAuth(app);
const db = getFirestore(app);

// Expose login function globally
window.login = function () {
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  if (!email || !password) {
    alert("Please enter both email and password.");
    return;
  }

  signInWithEmailAndPassword(auth, email, password)
    .then(async (userCredential) => {
      const user = userCredential.user;
      console.log("Login successful:", user.email);

      // Fetch or create user role in Firestore
      try {
        const userDocRef = doc(db, "users", user.uid);
        const userDoc = await getDoc(userDocRef);
        let role = "admin"; // default

        // Permanently force the restricted technician scope (overriding any previously cached admin permissions)
        if (user.email === "technician@user.com") {
           role = "technician";
           try {
             await setDoc(userDocRef, { email: user.email, role: "technician" }, { merge: true });
           } catch(e) { console.log('Ignored rules write bypass'); }
        } else {
          if (userDoc.exists()) {
            role = userDoc.data().role || "admin";
          } else {
            // If no doc exists, create it and default to admin
            await setDoc(userDocRef, { email: user.email, role: "admin" });
          }
        }
        
        localStorage.setItem("userRole", role);
        console.log("User role set to:", role);
      } catch (err) {
        console.error("Error fetching role:", err);
        const fallbackRole = (user.email === "technician@user.com") ? "technician" : "admin";
        localStorage.setItem("userRole", fallbackRole); 
      }

      // Create popup message
      const popup = document.createElement("div");
      popup.textContent = "✅ Login successful! Redirecting...";
      popup.style.position = "fixed";
      popup.style.top = "20px";
      popup.style.right = "20px";
      popup.style.background = "#00796b";
      popup.style.color = "white";
      popup.style.padding = "1rem";
      popup.style.borderRadius = "8px";
      popup.style.boxShadow = "0 4px 12px rgba(0,0,0,0.2)";
      popup.style.zIndex = "1000";
      document.body.appendChild(popup);

      // Redirect after 2 seconds
      setTimeout(() => {
        window.location.href = "dashboard.html";
      }, 2000);
    })
    .catch((error) => {
      console.error("Login failed:", error.code, error.message);

      switch (error.code) {
        case "auth/user-not-found":
          alert("No account found with that email.");
          break;
        case "auth/wrong-password":
          alert("Incorrect password.");
          break;
        case "auth/invalid-email":
          alert("Invalid email format.");
          break;
        default:
          alert("Login failed: " + error.message);
      }
    });
};
