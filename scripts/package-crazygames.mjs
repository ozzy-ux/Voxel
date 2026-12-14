import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const dist = path.resolve('dist');
const releaseDir = path.resolve('release');
const zipPath = path.join(releaseDir, 'voxel-party-crazygames.zip');

fs.mkdirSync(releaseDir, { recursive: true });

const folder = path.join(releaseDir, 'crazygames');
fs.rmSync(folder, { recursive: true, force: true });
fs.cpSync(dist, folder, { recursive: true });
console.log(`Upload the folder ${folder}`);

if (fs.existsSync(zipPath)) fs.rmSync(zipPath);
const zip = spawnSync('zip', ['-r', '-X', zipPath, '.'], { cwd: dist, stdio: 'inherit' });
if (zip.error && zip.error.code === 'ENOENT') {
  console.log('Skipped backup zip (zip command not available). CrazyGames uses the folder above.');
} else if (zip.status !== 0) {
  process.exit(zip.status ?? 1);
} else {
  console.log('CrazyGames rejects zip uploads. The zip is only a backup and has index.html at its root.');
}
