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
const db  = getFirestore(app);

const equipmentRef = collection(db, "equipment");
const notesRef     = collection(db, "equipmentNotes");

let chartInstance   = null;
let aiChartInstance = null;
let aiModel         = null;

// ── AI Model ──────────────────────────────────────────────────────
async function trainPredictiveModel() {
  const model = tf.sequential();
  model.add(tf.layers.dense({ units: 16, activation: 'relu', inputShape: [3] }));
  model.add(tf.layers.dense({ units: 8,  activation: 'relu' }));
  model.add(tf.layers.dense({ units: 1,  activation: 'sigmoid' }));
  model.compile({ optimizer: tf.train.adam(0.01), loss: 'meanSquaredError' });

  const numSamples = 300;
  const features = [], labels = [];

  for (let i = 0; i < numSamples; i++) {
    const daysLeft     = Math.floor(Math.random() * 240) - 60;
    const totalCost    = Math.floor(Math.random() * 2500);
    const partsReplaced = Math.floor(Math.random() * 6);
    features.push([daysLeft, totalCost, partsReplaced]);

    let risk = 0.05;
    if (daysLeft < 0)       risk += Math.min(Math.abs(daysLeft) * 0.01, 0.6);
    else if (daysLeft < 30) risk += 0.2;
    if (totalCost > 1000)   risk += 0.1;
    if (partsReplaced >= 3) risk += 0.15;
    labels.push([Math.min(Math.max(risk, 0.02), 0.98)]);
  }

  const xs = tf.tensor2d(features);
  const ys = tf.tensor2d(labels);
  await model.fit(xs, ys, { epochs: 40, shuffle: true, verbose: 0 });
  xs.dispose();
  ys.dispose();

  aiModel = model;
}

// ── AI Risk UI ────────────────────────────────────────────────────
function renderAIRiskUI(predictions) {
  const tableBody = document.querySelector("#aiRiskTable tbody");
  tableBody.innerHTML = "";

  predictions.sort((a, b) => b.riskScore - a.riskScore);

  const chartLabels = [], chartData = [], chartColors = [];

  predictions.forEach((item, index) => {
    const pct = (item.riskScore * 100).toFixed(1);

    let severity, badgeClass, barColor;
    if (item.riskScore > 0.7) {
      severity   = "Critical";
      badgeClass = "ai-badge-critical";
      barColor   = "#E53935";
    } else if (item.riskScore > 0.4) {
      severity   = "Warning";
      badgeClass = "ai-badge-warning";
      barColor   = "#FF9800";
    } else {
      severity   = "Low";
      badgeClass = "ai-badge-low";
      barColor   = "#43A047";
    }

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><span class="equip-name-text">${escHtml(item.name)}</span></td>
      <td class="serial-cell">${escHtml(item.serialNumber)}</td>
      <td>
        <div class="risk-score-cell">
          <span class="risk-pct" style="color:${barColor}">${pct}%</span>
          <div class="risk-bar-track">
            <div class="risk-bar-fill" style="width:${pct}%;background:${barColor};"></div>
          </div>
        </div>
      </td>
      <td><span class="ai-badge ${badgeClass}">${severity}</span></td>
    `;
    tableBody.appendChild(tr);

    if (index < 5) {
      chartLabels.push(item.name.length > 18 ? item.name.substring(0, 16) + '…' : item.name);
      chartData.push(parseFloat(pct));
      chartColors.push(barColor);
    }
  });

  // Horizontal bar chart — easier to read long equipment names
  const ctx = document.getElementById('aiRiskChart').getContext('2d');
  if (aiChartInstance) aiChartInstance.destroy();

  aiChartInstance = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: chartLabels,
      datasets: [{
        label: 'Failure Probability (%)',
        data: chartData,
        backgroundColor: chartColors.map(c => c + 'CC'),
        borderColor: chartColors,
        borderWidth: 1.5,
        borderRadius: 6,
        borderSkipped: false,
      }]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      plugins: {
        legend: { display: false },
        title: {
          display: true,
          text: 'Top 5 High-Risk Equipment',
          font: { family: 'Outfit', size: 13, weight: '600' },
          color: '#475569',
          padding: { bottom: 12 }
        },
        tooltip: {
          callbacks: {
            label: ctx => ` ${ctx.parsed.x.toFixed(1)}% failure probability`
          }
        }
      },
      scales: {
        x: {
          beginAtZero: true,
          max: 100,
          ticks: { callback: v => v + '%', font: { family: 'Outfit' } },
          grid: { color: 'rgba(0,0,0,0.05)' }
        },
        y: {
          grid: { display: false },
          ticks: { font: { family: 'Outfit', size: 12 } }
        }
      }
    }
  });
}

// ── Main Listener ─────────────────────────────────────────────────
onSnapshot(equipmentRef, async (snapshot) => {
  let overdue = 0, dueSoon = 0, healthy = 0;
  const today = new Date(); today.setHours(0, 0, 0, 0);

  const riskTableBody  = document.querySelector("#riskTable tbody");
  const riskWrapper    = document.getElementById("riskTableWrapper");
  const riskEmpty      = document.getElementById("riskEmpty");
  riskTableBody.innerHTML = "";
  let riskRowCount = 0;

  const notesSnap = await getDocs(notesRef);
  const notesData = {};
  notesSnap.forEach(d => { notesData[d.id] = d.data(); });

  const equipmentList = [];

  snapshot.forEach(docSnap => {
    const data = docSnap.data();
    if (!data.nextServiceDate) return;

    const nextSvc  = new Date(data.nextServiceDate); nextSvc.setHours(0, 0, 0, 0);
    const daysLeft = Math.round((nextSvc - today) / (1000 * 60 * 60 * 24));

    if (daysLeft < 0) {
      overdue++;
      addToRiskTable(data, daysLeft, ++riskRowCount);
    } else if (daysLeft <= 7) {
      dueSoon++;
      addToRiskTable(data, daysLeft, ++riskRowCount);
    } else {
      healthy++;
    }

    const eqNotes      = notesData[docSnap.id] || {};
    const totalCost    = (parseFloat(eqNotes.partsCost) || 0) + (parseFloat(eqNotes.laborCost) || 0);
    const partsReplaced = eqNotes.selectedParts ? eqNotes.selectedParts.length : 0;

    equipmentList.push({
      id: docSnap.id,
      name: data.name,
      serialNumber: data.serialNumber || "N/A",
      features: [daysLeft, totalCost, partsReplaced]
    });
  });

  const total = overdue + dueSoon + healthy;

  // ── KPI cards ────────────────────────────────────────────────
  document.getElementById("kpiTotal").textContent   = total;
  document.getElementById("kpiOverdue").textContent  = overdue;
  document.getElementById("kpiDueSoon").textContent  = dueSoon;
  document.getElementById("kpiHealthy").textContent  = healthy;

  // ── Overview stats ───────────────────────────────────────────
  document.getElementById("overviewTotal").textContent = `${total} total`;
  document.getElementById("statOverdue").textContent   = overdue;
  document.getElementById("statDueSoon").textContent   = dueSoon;
  document.getElementById("statHealthy").textContent   = healthy;

  // ── Risk table visibility ────────────────────────────────────
  document.getElementById("riskCount").textContent = `${riskRowCount} item${riskRowCount !== 1 ? 's' : ''}`;
  if (riskRowCount > 0) {
    riskWrapper.style.display = "";
    riskEmpty.style.display   = "none";
  } else {
    riskWrapper.style.display = "none";
    riskEmpty.style.display   = "flex";
  }

  renderChart(overdue, dueSoon, healthy);

  // ── AI inference ─────────────────────────────────────────────
  if (equipmentList.length > 0) {
    if (!aiModel) {
      document.querySelector("#aiRiskTable tbody").innerHTML =
        `<tr><td colspan="4" class="ai-loading-cell"><span class="ai-spinner"></span><span>Training AI Model…</span></td></tr>`;
      await trainPredictiveModel();
    }

    const tensorFeatures    = tf.tensor2d(equipmentList.map(eq => eq.features));
    const predictionsTensor = aiModel.predict(tensorFeatures);
    const predictionsData   = await predictionsTensor.data();
    tensorFeatures.dispose();
    predictionsTensor.dispose();

    renderAIRiskUI(equipmentList.map((eq, i) => ({ ...eq, riskScore: predictionsData[i] })));
  } else {
    document.querySelector("#aiRiskTable tbody").innerHTML =
      `<tr><td colspan="4" class="ai-loading-cell" style="color:var(--text-light);">No equipment data found.</td></tr>`;
  }
});

// ── Risk Table Row ────────────────────────────────────────────────
function addToRiskTable(data, daysLeft, rowNum) {
  const isOverdue = daysLeft < 0;
  const badgeClass = isOverdue ? "status-overdue" : "status-due-soon";
  const statusText = isOverdue
    ? `Overdue by ${Math.abs(daysLeft)} day${Math.abs(daysLeft) !== 1 ? 's' : ''}`
    : `Due in ${daysLeft} day${daysLeft !== 1 ? 's' : ''}`;

  const tr = document.createElement("tr");
  if (isOverdue) tr.classList.add("row-overdue");
  else           tr.classList.add("row-due-soon");

  tr.innerHTML = `
    <td class="col-num row-num">${rowNum}</td>
    <td><span class="equip-name-text">${escHtml(data.name)}</span></td>
    <td class="serial-cell col-serial">${escHtml(data.serialNumber || "N/A")}</td>
    <td><span class="status-badge ${badgeClass}">${statusText}</span></td>
  `;
  document.querySelector("#riskTable tbody").appendChild(tr);
}

// ── Doughnut Chart ────────────────────────────────────────────────
function renderChart(overdue, dueSoon, healthy) {
  const ctx = document.getElementById('maintenanceChart').getContext('2d');
  if (chartInstance) chartInstance.destroy();

  const total = overdue + dueSoon + healthy;

  chartInstance = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['Overdue', 'Due Soon (≤7 days)', 'Healthy'],
      datasets: [{
        data: [overdue, dueSoon, healthy],
        backgroundColor: ['#E53935', '#FF9800', '#43A047'],
        borderColor: ['#fff', '#fff', '#fff'],
        borderWidth: 3,
        hoverOffset: 10
      }]
    },
    options: {
      responsive: true,
      cutout: '68%',
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: ctx => {
              const pct = total > 0 ? ((ctx.parsed / total) * 100).toFixed(1) : 0;
              return `  ${ctx.label}: ${ctx.parsed} (${pct}%)`;
            }
          },
          bodyFont: { family: 'Outfit' },
          titleFont: { family: 'Outfit' }
        }
      }
    }
  });
}

// ── Helper ────────────────────────────────────────────────────────
function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
