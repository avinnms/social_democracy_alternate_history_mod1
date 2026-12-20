// Mod loader for the Steam version of Social Democracy: An Alternate History.
//
// Installed as <game folder>/resources/app. Electron only loads resources/app when there is no
// resources/app.asar, so "Install Mod.cmd" renames the game's app.asar to vanilla.asar (and
// app.asar.unpacked to vanilla.asar.unpacked). This then runs instead of the game's own main.js. It opens
// the original game from vanilla.asar unchanged, and serves files from installed mods in place of the game's:
//   resources/app/mods/<mod id>/game.json       replaces the game's game.json
//   resources/app/mods/<mod id>/img/...         adds or replaces images (img/... paths in scenes)
// "Uninstall Mod.cmd" restores the unmodded game.
const { app, BrowserWindow, protocol, net } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL, fileURLToPath } = require('node:url');

// vanilla.asar once installed; app.asar if Steam has put a fresh copy back (then this doesn't run anyway).
const GAME_DIR = ['vanilla.asar', 'app.asar'].map(n => path.join(process.resourcesPath, n)).find(p => fs.existsSync(p));
const MODS_DIR = path.join(__dirname, 'mods');

// Each mod is a folder in mods/ with a mod.json. Folders are read in name order; a later mod's files win.
function readModDirs() {
  let names = [];
  try {
    names = fs.readdirSync(MODS_DIR, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name).sort();
  } catch (e) {
    return [];
  }
  return names.map(n => path.join(MODS_DIR, n)).filter(dir => fs.existsSync(path.join(dir, 'mod.json')));
}
const modDirs = readModDirs();

// The mod file that replaces the game file at rel (a path relative to app.asar), or null.
function findOverride(rel) {
  for (let i = modDirs.length - 1; i >= 0; i--) {
    const file = path.join(modDirs[i], rel);
    if (file.startsWith(modDirs[i] + path.sep) && fs.existsSync(file) && fs.statSync(file).isFile()) {
      return file;
    }
  }
  return null;
}

// Same as the game's own main.js from here on, except the paths point into app.asar.
const steamworks = require(path.join(GAME_DIR, 'node_modules', 'steamworks.js'));

function createWindow() {
  const mainWindow = new BrowserWindow({
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: false,
      nodeIntegration: true
    }
  });
  mainWindow.loadFile(path.join(GAME_DIR, 'index.html'));
  mainWindow.maximize();
}

app.whenReady().then(() => {
  protocol.handle('file', (request) => {
    try {
      const rel = path.relative(GAME_DIR, fileURLToPath(request.url));
      if (rel && !rel.startsWith('..') && !path.isAbsolute(rel)) {
        const override = findOverride(rel);
        if (override) {
          return net.fetch(pathToFileURL(override).toString(), { bypassCustomProtocolHandlers: true });
        }
      }
    } catch (e) {
      console.error('mod loader:', e);
    }
    return net.fetch(request, { bypassCustomProtocolHandlers: true });
  });

  createWindow();

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', function () {
  if (process.platform !== 'darwin') app.quit();
});

steamworks.electronEnableSteamOverlay();
app.commandLine.appendSwitch("in-process-gpu");
app.commandLine.appendSwitch("disable-direct-composition");
app.allowRendererProcessReuse = false;
