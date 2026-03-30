import { getFirestore, collection, addDoc, onSnapshot } from "firebase/firestore";

const db = getFirestore();
const hospitalsRef = collection(db, "hospitals");

function addHospital() {
  const input = document.getElementById("hospitalInput");
  const name = input.value.trim();
  if (!name) return;

  addDoc(hospitalsRef, {
    name,
    createdAt: new Date().toISOString()
  });

  input.value = "";
}

onSnapshot(hospitalsRef, (snapshot) => {
  const list = document.getElementById("hospitalList");
  list.innerHTML = "";

  const hospitals = [];
  snapshot.forEach(doc => hospitals.push({ id: doc.id, ...doc.data() }));
  hospitals.sort((a, b) => a.name.localeCompare(b.name));

  hospitals.forEach(hospital => {
    const li = document.createElement("li");
    const link = document.createElement("a");
    link.href = `machines.html?hospitalId=${hospital.id}`;
    link.textContent = hospital.name;
    li.appendChild(link);
    list.appendChild(li);
  });
});
