// Runs the game's own preload.js (from vanilla.asar, see main.js) (Steam, cloud saves, achievements), then:
// - adds a "Mods" link to the top menu that lists the installed mods,
// - if a mod has a game.json, loads it in place of the built-in game (main.js serves the file),
// - keeps the modded game's saves apart from the normal game's (local and Steam Cloud).
const path = require('node:path');
const fs = require('node:fs');

const GAME_DIR = ['vanilla.asar', 'app.asar'].map(n => path.join(process.resourcesPath, n)).find(p => fs.existsSync(p));
require(path.join(GAME_DIR, 'preload.js'));

const MODS_DIR = path.join(__dirname, 'mods');
const BASE_SAVE_PREFIX = 'SocialDemocracyAnAlternateHistory';

function readMods() {
  let names = [];
  try {
    names = fs.readdirSync(MODS_DIR, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name).sort();
  } catch (e) {
    return [];
  }
  const mods = [];
  for (const name of names) {
    const dir = path.join(MODS_DIR, name);
    try {
      const info = JSON.parse(fs.readFileSync(path.join(dir, 'mod.json'), 'utf8'));
      info.id = info.id || name;
      info.hasGame = fs.existsSync(path.join(dir, 'game.json'));
      mods.push(info);
    } catch (e) {
      console.error('mod loader: could not read ' + name + '/mod.json', e);
    }
  }
  return mods;
}

const mods = readMods();
// main.js serves the last mod's game.json, so that is the one being played.
const gameMod = mods.filter(m => m.hasGame).pop();
window.loadedMods = mods;

function buildModsOverlay() {
  const overlay = document.createElement('div');
  overlay.id = 'mods_overlay';
  overlay.className = 'overlay options';
  overlay.style.display = 'none';
  const top = document.createElement('div');
  top.className = 'overlay_top';
  top.style.textAlign = 'left';
  overlay.appendChild(top);

  const header = document.createElement('h3');
  header.textContent = 'Mods';
  header.style.textAlign = 'center';
  top.appendChild(header);

  if (mods.length === 0) {
    const p = document.createElement('p');
    p.textContent = 'No mods installed.';
    top.appendChild(p);
  }
  for (const mod of mods) {
    const block = document.createElement('div');
    block.style.marginBottom = '1em';
    const title = document.createElement('p');
    const name = document.createElement('b');
    name.textContent = mod.name || mod.id;
    title.appendChild(name);
    if (mod.version) title.appendChild(document.createTextNode(' v' + mod.version));
    if (mod.author) title.appendChild(document.createTextNode(' - ' + mod.author));
    block.appendChild(title);
    if (mod.description) {
      const desc = document.createElement('p');
      desc.textContent = mod.description;
      block.appendChild(desc);
    }
    if (mod === gameMod) {
      const active = document.createElement('p');
      active.textContent = 'Loaded (English only).';
      block.appendChild(active);
    }
    top.appendChild(block);
  }

  const close = document.createElement('button');
  close.className = 'close_button';
  close.textContent = 'Close';
  close.onclick = () => { overlay.style.display = 'none'; };
  top.appendChild(close);
  return overlay;
}

window.addEventListener('DOMContentLoaded', () => {
  const overlay = buildModsOverlay();
  document.body.appendChild(overlay);
  window.showMods = function() {
    if (window.hideOptions) window.hideOptions();
    overlay.style.display = overlay.style.display === 'none' ? 'block' : 'none';
    return false;
  };

  const links = document.getElementById('header-links');
  if (links) {
    const link = document.createElement('a');
    link.id = 'mods-link';
    link.href = '#';
    link.textContent = 'Mods';
    link.onclick = () => window.showMods();
    links.insertBefore(link, document.getElementById('options-link'));
  }

  if (gameMod) {
    // The mod is English only: the language setting loads it either way. This doesn't call loadEnglish, which
    // would also overwrite the normal game's saved language setting.
    window.loadGerman = () => window.dendryUI.loadGame('game.json');
  }
});

// The game's window.onload sets the save prefix (after a short delay), then shows the built-in game.
// Once it has, switch to the mod's save prefix and load the mod's game.json.
window.addEventListener('load', () => {
  if (!gameMod) return;
  const started = Date.now();
  const timer = setInterval(() => {
    const ui = window.dendryUI;
    if (ui && ui.save_prefix === BASE_SAVE_PREFIX && window.loadEnglish) {
      clearInterval(timer);
      ui.save_prefix = BASE_SAVE_PREFIX + '_mod_' + gameMod.id;
      window.loadEnglish();
      if (window.populateCloudSaves) window.populateCloudSaves();
    } else if (Date.now() - started > 15000) {
      clearInterval(timer);
      console.error('mod loader: the game did not start, so the mod was not loaded');
    }
  }, 50);
});
