import { createWriteStream, existsSync, mkdirSync } from 'fs';
import { resolve } from 'path';
import { execSync } from 'child_process';

const distDir = resolve(process.cwd(), 'dist');
const releaseDir = resolve(process.cwd(), 'release');

if (!existsSync(distDir)) {
  console.error('dist/ directory not found. Run npm run build first.');
  process.exit(1);
}

if (!existsSync(releaseDir)) {
  mkdirSync(releaseDir, { recursive: true });
}

const zipPath = resolve(releaseDir, 'smart-table-checkbox-selector-v1.0.0.zip');

if (process.platform === 'win32') {
  execSync(
    `powershell -NoProfile -Command "Compress-Archive -Path '${distDir}\\*' -DestinationPath '${zipPath}' -Force"`,
    { stdio: 'inherit' }
  );
} else {
  execSync(`cd "${distDir}" && zip -r "${zipPath}" .`, { stdio: 'inherit' });
}

console.log(`Packaged extension to: ${zipPath}`);
