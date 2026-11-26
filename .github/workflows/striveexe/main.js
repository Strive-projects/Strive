const { app, BrowserWindow, Menu, shell } = require("electron");
const path = require("path");

app.setAppUserModelId("com.strive.app"); // нужно Windows для уведомлений

if (!app.requestSingleInstanceLock()) app.quit();

let win;
function createWindow() {
  win = new BrowserWindow({
    width: 520,
    height: 860,
    minWidth: 380,
    minHeight: 600,
    backgroundColor: "#0b1e4a",
    icon: path.join(__dirname, "icon-512.png"),
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false }
  });
  Menu.setApplicationMenu(null);
  win.loadFile("index.html");
  // внешние ссылки открываем в браузере
  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: "deny" };
  });
}

app.on("second-instance", () => {
  if (win) { if (win.isMinimized()) win.restore(); win.focus(); }
});
app.whenReady().then(createWindow);
app.on("window-all-closed", () => app.quit());
