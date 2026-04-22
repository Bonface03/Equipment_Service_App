import { initializeApp } from "https://www.gstatic.com/firebasejs/10.5.0/firebase-app.js";
import { getFirestore, collection, onSnapshot, getDocs } from "https://www.gstatic.com/firebasejs/10.5.0/firebase-firestore.js";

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

const equipmentRef = collection(db, "equipment");
const notesRef = collection(db, "equipmentNotes");

let chartInstance = null;
let aiChartInstance = null;
let aiModel = null;

// --- AI Predictive Maintenance Logic ---

// Build and train the TensorFlow.js model dynamically using synthetic historical patterns
async function trainPredictiveModel() {
  const model = tf.sequential();
  // Input: [daysLeftToService, totalMaintenanceCost, partsReplacedCount]
  model.add(tf.layers.dense({ units: 16, activation: 'relu', inputShape: [3] }));
  model.add(tf.layers.dense({ units: 8, activation: 'relu' }));
  model.add(tf.layers.dense({ units: 1, activation: 'sigmoid' })); // Output: 0 to 1 (probability)

  model.compile({ optimizer: tf.train.adam(0.01), loss: 'meanSquaredError' });

  // Generate synthetic training data representing correlation between factors and failure
  const numSamples = 300;
  const features = [];
  const labels = [];

  for (let i = 0; i < numSamples; i++) {
    // Randomize scenarios
    const daysLeft = Math.floor(Math.random() * 240) - 60; // -60 to 180
    const totalCost = Math.floor(Math.random() * 2500); // 0 to 2500
    const partsReplaced = Math.floor(Math.random() * 6); // 0 to 5

    features.push([daysLeft, totalCost, partsReplaced]);

    // Hidden correlation formula representing "ground truth" risk
    let risk = 0.05; // Base risk 5%
    if (daysLeft < 0) {
      risk += Math.min(Math.abs(daysLeft) * 0.01, 0.6); // Up to 60% extra risk if overdue
    } else if (daysLeft < 30) {
      risk += 0.2; // 20% extra risk if due soon
    }

    if (totalCost > 1000) risk += 0.1;
    if (partsReplaced >= 3) risk += 0.15;

    risk = Math.min(Math.max(risk, 0.02), 0.98); // Clamp between 2% and 98%
    labels.push([risk]);
  }

  const xs = tf.tensor2d(features);
  const ys = tf.tensor2d(labels);

  await model.fit(xs, ys, { epochs: 40, shuffle: true, verbose: 0 });
  
  xs.dispose();
  ys.dispose();

  aiModel = model;
}

function renderAIRiskUI(predictions) {
  const tableBody = document.querySelector("#aiRiskTable tbody");
  tableBody.innerHTML = "";

  // Sort by highest risk first
  predictions.sort((a, b) => b.riskScore - a.riskScore);

  const chartLabels = [];
  const chartData = [];
  const chartColors = [];

  predictions.forEach((item, index) => {
    const tr = document.createElement("tr");
    
    const nameTd = document.createElement("td");
    nameTd.textContent = item.name;
    
    const snTd = document.createElement("td");
    snTd.textContent = item.serialNumber;
    
    const riskPercentage = (item.riskScore * 100).toFixed(1);
    const scoreTd = document.createElement("td");
    scoreTd.textContent = `${riskPercentage}%`;
    scoreTd.style.fontWeight = "bold";

    let severity = "Low";
    let color = "#4caf50";
    if (item.riskScore > 0.7) {
      severity = "Critical";
      color = "#f44336";
    } else if (item.riskScore > 0.4) {
      severity = "Warning";
      color = "#ff9800";
    }

    scoreTd.style.color = color;

    const severityTd = document.createElement("td");
    const badge = document.createElement("span");
    badge.textContent = severity;
    badge.style.backgroundColor = color;
    badge.style.color = "white";
    badge.style.padding = "4px 8px";
    badge.style.borderRadius = "12px";
    badge.style.fontSize = "0.85em";
    severityTd.appendChild(badge);

    tr.appendChild(nameTd);
    tr.appendChild(snTd);
    tr.appendChild(scoreTd);
    tr.appendChild(severityTd);
    tableBody.appendChild(tr);

    // Take top 5 for chart
    if (index < 5) {
      chartLabels.push(item.name.substring(0, 15));
      chartData.push(riskPercentage);
      chartColors.push(color);
    }
  });

  // Render AI Risk Bar Chart
  const ctx = document.getElementById('aiRiskChart').getContext('2d');
  if (aiChartInstance) aiChartInstance.destroy();

  aiChartInstance = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: chartLabels,
      datasets: [{
        label: 'Failure Probability (%)',
        data: chartData,
        backgroundColor: chartColors,
        borderRadius: 4
      }]
    },
    options: {
      responsive: true,
      scales: {
        y: { beginAtZero: true, max: 100 }
      },
      plugins: {
        legend: { display: false },
        title: { display: true, text: 'Top 5 High-Risk Equipment' }
      }
    }
  });
}

// --- Main Data Listener ---

onSnapshot(equipmentRef, async (snapshot) => {
  let overdue = 0;
  let dueSoon = 0;
  let healthy = 0;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const riskTableBody = document.querySelector("#riskTable tbody");
  riskTableBody.innerHTML = "";

  // Fetch all notes to get historical costs and parts replaced
  const notesSnap = await getDocs(notesRef);
  const notesData = {};
  notesSnap.forEach(doc => {
    notesData[doc.id] = doc.data();
  });

  const equipmentList = [];

  snapshot.forEach(doc => {
    const data = doc.data();
    if (!data.nextServiceDate) return;

    const nextService = new Date(data.nextServiceDate);
    const daysLeft = Math.round((nextService - today) / (1000 * 60 * 60 * 24));

    // Basic analytics logic
    if (daysLeft < 0) {
      overdue++;
      addToRiskTable(data, `OVERDUE by ${Math.abs(daysLeft)} days`, "var(--danger)");
    } else if (daysLeft <= 7) {
      dueSoon++;
      addToRiskTable(data, `Due in ${daysLeft} days`, "#ff9800");
    } else {
      healthy++;
    }

    // Prepare data for AI Inference
    const eqNotes = notesData[doc.id] || {};
    const partsCost = parseFloat(eqNotes.partsCost) || 0;
    const laborCost = parseFloat(eqNotes.laborCost) || 0;
    const totalCost = partsCost + laborCost;
    const partsReplaced = eqNotes.selectedParts ? eqNotes.selectedParts.length : 0;

    equipmentList.push({
      id: doc.id,
      name: data.name,
      serialNumber: data.serialNumber || "N/A",
      features: [daysLeft, totalCost, partsReplaced]
    });
  });

  renderChart(overdue, dueSoon, healthy);

  // Train and Predict AI
  if (equipmentList.length > 0) {
    if (!aiModel) {
      document.querySelector("#aiRiskTable tbody").innerHTML = '<tr><td colspan="4" style="text-align: center; color: #888;">Training AI Model...</td></tr>';
      await trainPredictiveModel();
    }

    const inputFeatures = equipmentList.map(eq => eq.features);
    const tensorFeatures = tf.tensor2d(inputFeatures);
    const predictionsTensor = aiModel.predict(tensorFeatures);
    const predictionsData = await predictionsTensor.data();
    
    tensorFeatures.dispose();
    predictionsTensor.dispose();

    const predictions = equipmentList.map((eq, i) => ({
      ...eq,
      riskScore: predictionsData[i]
    }));

    renderAIRiskUI(predictions);
  } else {
    document.querySelector("#aiRiskTable tbody").innerHTML = '<tr><td colspan="4" style="text-align: center; color: #888;">No equipment data found.</td></tr>';
  }
});

function addToRiskTable(data, statusText, color) {
  const tr = document.createElement("tr");
  const nameTd = document.createElement("td");
  nameTd.textContent = data.name;
  
  const snTd = document.createElement("td");
  snTd.textContent = data.serialNumber || "N/A";
  
  const statusTd = document.createElement("td");
  statusTd.textContent = statusText;
  statusTd.style.color = color;
  statusTd.style.fontWeight = "bold";

  tr.appendChild(nameTd);
  tr.appendChild(snTd);
  tr.appendChild(statusTd);
  document.querySelector("#riskTable tbody").appendChild(tr);
}

function renderChart(overdue, dueSoon, healthy) {
  const ctx = document.getElementById('maintenanceChart').getContext('2d');
  
  if (chartInstance) {
    chartInstance.destroy();
  }

  chartInstance = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['Overdue', 'Due Soon (<= 7 days)', 'Healthy'],
      datasets: [{
        data: [overdue, dueSoon, healthy],
        backgroundColor: [
          '#f44336', // red
          '#ff9800', // orange
          '#4caf50'  // green
        ]
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: {
          position: 'bottom',
        }
      }
    }
  });
}
