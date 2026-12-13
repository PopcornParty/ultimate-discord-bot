const { spawn } = require('node:child_process');

const runtime = process.execPath;
const children = [];

function launch(label, args) {
  const child = spawn(runtime, args, {
    cwd: process.cwd(),
    env: process.env,
    stdio: 'inherit',
  });
  children.push({ label, child });
  child.on('error', (error) => {
    console.error(`[${label}] failed to start:`, error);
  });
  child.on('exit', (code, signal) => {
    console.log(`[${label}] exited (code=${code}, signal=${signal || 'none'}).`);
    if (label === 'bot') {
      for (const entry of children) {
        if (entry.label !== 'bot' && !entry.child.killed) entry.child.kill('SIGTERM');
      }
      process.exitCode = code || (signal ? 1 : 0);
    }
  });
  return child;
}

const dashboardConfigured = [
  'DASHBOARD_SECRET',
  'CLIENT_ID',
  'CLIENT_SECRET',
  'REDIRECT_URI',
].every((key) => Boolean(process.env[key]));

if (dashboardConfigured) {
  launch('dashboard', ['dashboard/dist/server.js']);
} else {
  console.warn('[dashboard] Not started: set DASHBOARD_SECRET, CLIENT_ID, CLIENT_SECRET and REDIRECT_URI to enable it.');
}

launch('bot', ['dist/index.js']);

function shutdown(signal) {
  for (const { child } of children) {
    if (!child.killed) child.kill(signal);
  }
}
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
