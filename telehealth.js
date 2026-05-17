const localVideo = document.getElementById("localVideo");
const remoteVideo = document.getElementById("remoteVideo");
const myIdDisplay = document.getElementById("myIdDisplay");
const remoteIdInput = document.getElementById("remoteIdInput");
const callBtn = document.getElementById("callBtn");
const hangupBtn = document.getElementById("hangupBtn");
const statusOutput = document.getElementById("statusOutput");

let peer = null;
let currentCall = null;
let localStream = null;

function updateStatus(msg, isError = false) {
  statusOutput.textContent = msg;
  statusOutput.style.color = isError ? "var(--danger, red)" : "var(--primary, #009688)";
}

// 1. Get Camera User Media Output
async function initializeMedia() {
  const videoConstraints = {
    width: { ideal: 640, max: 1280 },
    height: { ideal: 480, max: 720 },
    frameRate: { ideal: 15, max: 24 }
  };

  try {
    updateStatus("Requesting camera permissions...");
    localStream = await navigator.mediaDevices.getUserMedia({
      video: videoConstraints,
      audio: { echoCancellation: true, noiseSuppression: true }
    });
    localVideo.srcObject = localStream;
    updateStatus("Camera activated. Ready to connect.");
  } catch (err) {
    console.error("Camera error:", err);
    updateStatus("Camera/Mic in use by another app. You can still receive calls, but won't send video.", true);
  } finally {
    // Always initialize peer so they can still receive remote video!
    initializePeer();
  }
}

// 2. Initialize PeerJS Connection
function initializePeer() {
  updateStatus("Connecting to standard PeerJS signaling server...");
  // Using PeerJS defaults securely establishes cloud p2p bridging
  peer = new Peer();

  peer.on("open", (id) => {
    myIdDisplay.textContent = id;
    updateStatus("Online and completely ready to receive calls.");
  });

  // Handle incoming calls from remote technicians automatically
  peer.on("call", (call) => {
    // Send our local stream implicitly whenever they connect
    if (localStream) call.answer(localStream);
    else call.answer();
    handleCallEvents(call);
    updateStatus("Incoming technician call received and answered automatically.");
  });

  peer.on("disconnected", () => {
    updateStatus("Signaling server disconnected. Reconnecting...");
    peer.reconnect();
  });

  peer.on("error", (err) => {
    console.error("PeerJS Error:", err);
    updateStatus(`Connection Error: ${err.type}`, true);
  });
}

// 3. Initiate an outgoing call specifically
callBtn.addEventListener("click", () => {
  const remoteId = remoteIdInput.value.trim();
  if (!remoteId) {
    updateStatus("Please enter a valid Technician ID to call.", true);
    return;
  }
  if (!peer || !localStream) {
    updateStatus("Peer network or camera not ready yet.", true);
    return;
  }

  updateStatus(`Calling remote ID: ${remoteId}...`);
  // Place the outbound call
  const call = peer.call(remoteId, localStream);
  handleCallEvents(call);
});

// 4. Hang up the call directly
hangupBtn.addEventListener("click", () => {
  if (currentCall) {
    currentCall.close();
  }
  endCallUI();
});

// Manage Call Instance Lifecycle
function handleCallEvents(call) {
  if (currentCall) {
    // Clear out preexisting
    currentCall.close();
  }
  
  currentCall = call;
  callBtn.disabled = true;
  hangupBtn.disabled = false;

  // Render when technician's stream loads successfully
  call.on("stream", (remoteStream) => {
    remoteVideo.srcObject = remoteStream;
    updateStatus("2-Way Call connected successfully! Video and Audio active.");
  });

  call.on("close", () => {
    endCallUI();
    updateStatus("Remote party fully disconnected.", true);
  });

  call.on("error", (err) => {
    endCallUI();
    console.error("Call error:", err);
    updateStatus(`Call error: ${err.message}`, true);
  });
}

function endCallUI() {
  currentCall = null;
  remoteVideo.srcObject = null;
  callBtn.disabled = false;
  hangupBtn.disabled = true;
  updateStatus("Call manually ended. Waiting for next connection.");
}

// System sequence initializes implicitly upon loading document page
initializeMedia();
