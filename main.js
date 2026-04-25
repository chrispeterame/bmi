const { app, BrowserWindow, Tray, Menu, Notification } = require('electron');
const path = require('path');

let mainWindow;
let tray;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 800,
    height: 600,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  mainWindow.loadFile('index.html');

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  mainWindow.on('minimize', (event) => {
    event.preventDefault();
    mainWindow.hide();
  });
}

function createTray() {
  try {
    const nativeImage = require('electron').nativeImage;
    const iconPath = path.join(__dirname, 'assets', 'icon.png');
    
    let icon;
    try {
      icon = nativeImage.createFromPath(iconPath);
      if (icon.isEmpty()) {
        throw new Error('Icon is empty');
      }
    } catch {
      icon = nativeImage.createEmpty();
    }
    
    tray = new Tray(icon);
    
    const contextMenu = Menu.buildFromTemplate([
      {
        label: '显示应用',
        click: () => {
          mainWindow.show();
        }
      },
      {
        label: '退出',
        click: () => {
          app.isQuiting = true;
          app.quit();
        }
      }
    ]);

    tray.setToolTip('体重记录应用');
    tray.setContextMenu(contextMenu);

    tray.on('double-click', () => {
      mainWindow.show();
    });
  } catch (error) {
    console.log('Failed to create tray:', error.message);
  }
}

function showStartupNotification() {
  if (Notification.isSupported()) {
    try {
      const nativeImage = require('electron').nativeImage;
      const iconPath = path.join(__dirname, 'assets', 'icon.png');
      
      let icon;
      try {
        icon = nativeImage.createFromPath(iconPath);
        if (icon.isEmpty()) {
          icon = undefined;
        }
      } catch {
        icon = undefined;
      }
      
      const notificationOptions = {
        title: '体重记录',
        body: '记录你的今日体重'
      };
      
      if (icon) {
        notificationOptions.icon = icon;
      }
      
      const notification = new Notification(notificationOptions);

      notification.show();

      notification.on('click', () => {
        mainWindow.show();
      });
    } catch (error) {
      console.log('Failed to show notification:', error.message);
    }
  }
}

function setupAutoLaunch() {
  const isAutoLaunchEnabled = app.getLoginItemSettings().openAtLogin;
  
  if (!isAutoLaunchEnabled) {
    app.setLoginItemSettings({
      openAtLogin: true,
      openAsHidden: false
    });
    console.log('已设置开机自启动');
  }
}

app.whenReady().then(() => {
  setupAutoLaunch();
  createWindow();
  createTray();
  
  setTimeout(() => {
    showStartupNotification();
  }, 1000);

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  app.isQuiting = true;
});
