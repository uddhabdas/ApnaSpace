const { spawn, execSync } = require('child_process');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');

console.log('[api:dev] Compiling TypeScript with decorator metadata...');
try {
  execSync('npx tsc -p tsconfig.build.json', { cwd: rootDir, stdio: 'inherit' });
} catch (e) {
  console.error('[api:dev] Initial build failed:', e.message);
}

console.log('[api:dev] Watching TypeScript files...');
const tsc = spawn('npx', ['tsc', '-w', '-p', 'tsconfig.build.json', '--preserveWatchOutput'], {
  cwd: rootDir,
  stdio: 'inherit',
  shell: true,
});

console.log('[api:dev] Starting server with node --watch...');
const server = spawn('node', ['--watch', '--watch-path=dist', 'dist/main.js'], {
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
