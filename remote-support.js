// Telehealth variables
let peer;
let currentCall;
let localStream;
let currentFacingMode = "environment";

// DOM Elements
const localVideo = document.getElementById("localVideo");
const remoteVideo = document.getElementById("remoteVideo");
const myIdDisplay = document.getElementById("myIdDisplay");
const remoteIdInput = document.getElementById("remoteIdInput");
const callBtn = document.getElementById("callBtn");
const hangupBtn = document.getElementById("hangupBtn");
const statusOutput = document.getElementById("statusOutput");
const flipCameraBtn = document.getElementById("flipCameraBtn");

function updateStatus(msg, isError = false) {
  statusOutput.textContent = msg;
  statusOutput.style.color = isError ? "var(--danger)" : "#673ab7";
}

// 1. Get local video/audio with preferred facingMode for mobile
async function initializeMedia(isFlipping = false) {
  const videoConstraints = {
    facingMode: currentFacingMode,
    width: { ideal: 640, max: 1280 },
    height: { ideal: 480, max: 720 },
    frameRate: { ideal: 15, max: 24 }
  };

  try {
    if (!isFlipping) updateStatus("Requesting camera and microphone permissions...");
    
    // Stop old tracks BEFORE requesting new ones (crucial for mobile)
    if (isFlipping && localStream) {
      localStream.getTracks().forEach(track => track.stop());
    }
    
    const newStream = await navigator.mediaDevices.getUserMedia({
      video: videoConstraints,
      audio: { echoCancellation: true, noiseSuppression: true }
    });
    
    localStream = newStream;
    localVideo.srcObject = localStream;
    
    if (!isFlipping) {
        updateStatus("Camera activated. Ready to connect.");
        initializePeer();
    } else {
        // Replace track in active call
        if (currentCall && currentCall.peerConnection) {
            const videoTrack = localStream.getVideoTracks()[0];
            const sender = currentCall.peerConnection.getSenders().find(s => s.track && s.track.kind === 'video');
            if (sender && videoTrack) {
                sender.replaceTrack(videoTrack);
            }
        }
    }
  } catch (err) {
    console.warn("Camera request failed.", err);
    if (!isFlipping) {
        updateStatus("Failed to access camera/microphone. Please check permissions.", true);
        initializePeer();
    } else {
        updateStatus("Failed to switch camera. It might be locked.", true);
    }
  }
}

// Flip Camera Event
if (flipCameraBtn) {
  flipCameraBtn.addEventListener("click", () => {
    currentFacingMode = currentFacingMode === "environment" ? "user" : "environment";
    initializeMedia(true);
  });
}

// 2. Setup PeerJS
function initializePeer() {
  peer = new Peer();

  peer.on("open", (id) => {
    myIdDisplay.textContent = id;
    updateStatus("Online and ready to receive calls.");
  });

  peer.on("call", (call) => {
    if (localStream) call.answer(localStream);
    else call.answer(); // answer without stream if no camera
    handleCallEvents(call);
    updateStatus("Incoming remote call received and answered.");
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

// 3. Outgoing Call Logic
callBtn.addEventListener("click", () => {
  const remoteId = remoteIdInput.value.trim();
  if (!remoteId) {
    updateStatus("Please enter a valid Desktop Technician ID to call.", true);
    return;
  }
  if (!peer || !localStream) {
    updateStatus("Network or camera not ready yet.", true);
    return;
  }

  updateStatus(`Calling remote ID: ${remoteId}...`);
  const call = peer.call(remoteId, localStream);
  handleCallEvents(call);
});

// 4. Hangup Logic
hangupBtn.addEventListener("click", () => {
  if (currentCall) {
    currentCall.close();
  }
  endCallUI();
});

// 5. Shared Call Event Handling
function handleCallEvents(call) {
  if (currentCall) {
    currentCall.close();
  }
  
  currentCall = call;
  callBtn.disabled = true;
  hangupBtn.disabled = false;

  call.on("stream", (remoteStream) => {
    remoteVideo.srcObject = remoteStream;
    updateStatus("2-Way Call connected successfully!");
  });

  call.on("close", () => {
    endCallUI();
    updateStatus("Remote party disconnected.", true);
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
  updateStatus("Call ended. Waiting for connection.");
}

// Start immediately
initializeMedia();
