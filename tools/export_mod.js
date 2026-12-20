// Builds the mod and packs it for the Steam version of the game.
// Run with: npm run export-mod
//
// Output: export/resources/app/            the mod loader (mod/app) and this mod in mods/<id>/
//         export/Install Mod.cmd, export/Uninstall Mod.cmd
//         export/<id>-<version>.zip        all of the above, zipped
// To install, copy everything in export/ (or the zip's contents) into the game's folder (Steam >
// right-click the game > Manage > Browse local files), letting "resources" merge, then run Install Mod.cmd.
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const MOD = path.join(ROOT, 'mod');
const EXPORT = path.join(ROOT, 'export');
const CLI = path.join(ROOT, 'node_modules', 'dendrynexus', 'lib', 'cli', 'main.js');

const info = JSON.parse(fs.readFileSync(path.join(MOD, 'mod.json'), 'utf8'));
if (!/^[A-Za-z0-9_-]+$/.test(info.id || '')) {
  console.error('mod/mod.json needs an "id" made of letters, numbers, _ or -');
  process.exit(1);
}

const build = spawnSync(process.execPath, ['--no-warnings', CLI, 'make-html', '--force'], { cwd: ROOT, encoding: 'utf8' });
if (build.status !== 0) {
  console.error('BUILD FAILED\n' + (build.stderr || build.error));
  process.exit(1);
}

const app = path.join(EXPORT, 'resources', 'app');
const dest = path.join(app, 'mods', info.id);
fs.rmSync(EXPORT, { recursive: true, force: true });
fs.mkdirSync(dest, { recursive: true });
fs.cpSync(path.join(MOD, 'app'), app, { recursive: true });
fs.copyFileSync(path.join(MOD, 'mod.json'), path.join(dest, 'mod.json'));
fs.copyFileSync(path.join(ROOT, 'out', 'game.json'), path.join(dest, 'game.json'));
if (fs.existsSync(path.join(MOD, 'img'))) {
  fs.cpSync(path.join(MOD, 'img'), path.join(dest, 'img'), { recursive: true });
}
for (const script of ['Install Mod.cmd', 'Uninstall Mod.cmd']) {
  fs.copyFileSync(path.join(MOD, script), path.join(EXPORT, script));
}
console.log('Mod exported to ' + EXPORT);

const zip = path.join(EXPORT, info.id + '-' + info.version + '.zip');
// Windows' own tar can write zips (Git's tar, which may come first on PATH, can't).
const tarCmd = process.platform === 'win32'
  ? path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe')
  : 'tar';
const tar = spawnSync(tarCmd, ['-a', '-c', '-f', zip, 'resources', 'Install Mod.cmd', 'Uninstall Mod.cmd'], { cwd: EXPORT, encoding: 'utf8' });
if (tar.status === 0) {
  console.log('Zipped to ' + zip);
} else {
  console.log('Could not make a zip (tar not found); share the files in export/ instead.');
}
