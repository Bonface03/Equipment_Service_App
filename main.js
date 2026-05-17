const { app, BrowserWindow, ipcMain, Tray, Menu, Notification, nativeImage } = require('electron');
const path = require('path');
const cron = require('node-cron');

let mainWindow;
let tray = null;
let currentCronJob = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1000,
    height: 700,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false, // Required for ipcRenderer in renderer process
      webSecurity: false
    }
  });

  mainWindow.loadFile('index.html');

  // Grant camera and microphone permissions for WebRTC
  const { session } = mainWindow.webContents;
  
  session.setPermissionRequestHandler((webContents, permission, callback) => {
    if (permission === 'media' || permission === 'camera' || permission === 'microphone') {
      return callback(true);
    }
    callback(false);
  });

  session.setPermissionCheckHandler((webContents, permission) => {
    if (permission === 'camera' || permission === 'microphone') {
      return true;
    }
    return false;
  });

  // Prevent app from quitting when clicking 'X'
  mainWindow.on('close', (event) => {
    if (!app.isQuitting) {
      event.preventDefault();
      mainWindow.hide();
    }
    return false;
  });
}

function createTray() {
  // Use a fallback icon if icon.ico is missing or doesn't exist yet
  const iconPath = path.join(__dirname, 'assets', 'icon.ico'); 
  tray = new Tray(nativeImage.createEmpty()); // Ideally replace this with your actual app icon or iconPath
  
  const contextMenu = Menu.buildFromTemplate([
    { label: 'Show App', click: () => mainWindow.show() },
    { label: 'Quit', click: () => {
        app.isQuitting = true;
        app.quit();
      } 
    }
  ]);
  
  tray.setToolTip('Hospital Equipment Service App');
  tray.setContextMenu(contextMenu);
  
  tray.on('double-click', () => mainWindow.show());
}

app.whenReady().then(() => {
  createWindow();
  createTray();
  
  if (process.platform === 'win32') {
    app.setAppUserModelId(process.execPath); // Required for Windows notifications
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

// Alarm Scheduler (runs exactly at 8 AM daily)
ipcMain.on('set-alarms', (event, alarms) => {
  console.log("Setting alarms for", alarms.length, "items.");
  
  // Clear existing job
  if (currentCronJob) {
    currentCronJob.stop();
  }

  // Set the 8 AM Cron Job
  currentCronJob = cron.schedule("0 8 * * *", () => {
    console.log("⏰ Running 8 AM scheduled desktop alarms...");
    
    let notificationCount = 0;
    
    alarms.forEach(data => {
      const { name, hospitalId, daysLeft, status } = data;
      
      let title = "";
      let body = "";

      if (status === 'overdue') {
        title = `🚨 OVERDUE: Service for ${name}`;
        body = `Equipment is ${Math.abs(daysLeft)} days OVERDUE for maintenance.`;
      } else {
        title = `Reminder: Service for ${name}`;
        body = `Equipment service is due in ${daysLeft} days.`;
      }

      // Show Desktop Notification
      if (Notification.isSupported()) {
        new Notification({
          title: title,
          body: body,
          icon: path.join(__dirname, 'assets', 'icon.png')
        }).show();
        notificationCount++;
      }
    }, {
      timezone: "Africa/Harare",
    });

    if (notificationCount > 0) {
      app.setBadgeCount(notificationCount);
    }
  });

  console.log("Alarm Cron Job currently scheduled.");
});

// Update Badge count from renderer
ipcMain.on('update-badge', (event, count) => {
  if (app.setBadgeCount) {
    app.setBadgeCount(count);
  }
});
