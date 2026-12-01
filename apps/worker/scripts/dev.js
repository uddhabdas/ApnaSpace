const { spawn, execSync } = require('child_process');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');

console.log('[worker:dev] Compiling TypeScript with decorator metadata...');
try {
  execSync('npx tsc -p tsconfig.build.json', { cwd: rootDir, stdio: 'inherit' });
} catch (e) {
  console.error('[worker:dev] Initial build failed:', e.message);
}

console.log('[worker:dev] Watching TypeScript files...');
const tsc = spawn('npx', ['tsc', '-w', '-p', 'tsconfig.build.json', '--preserveWatchOutput'], {
  cwd: rootDir,
  stdio: 'inherit',
  shell: true,
});

console.log('[worker:dev] Starting worker with node --watch...');
const server = spawn('node', ['--watch', 'dist/worker/src/main.js'], {
  cwd: rootDir,
  stdio: 'inherit',
});

function cleanup() {
  try {
    tsc.kill();
  } catch {}
  try {
    server.kill();
  } catch {}
  process.exit(0);
}

process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);
process.on('exit', cleanup);
