const fs = require('fs');
const path = require('path');

const frontendDist = path.resolve(__dirname, '..', 'dist');
const projectDist = path.resolve(__dirname, '..', '..', 'dist');

if (!fs.existsSync(frontendDist)) {
  console.error('Expected frontend dist folder not found. Did the Vite build succeed?');
  process.exit(1);
}

if (fs.existsSync(projectDist)) {
  fs.rmSync(projectDist, { recursive: true, force: true });
}

fs.mkdirSync(projectDist, { recursive: true });
fs.cpSync(frontendDist, projectDist, { recursive: true });

console.log(`Copied frontend build to ${projectDist}`);
