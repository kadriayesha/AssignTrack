import net from 'node:net';
import { spawn } from 'node:child_process';

const ports = { api: 5000, frontend: 5173 };
const running = (port) => new Promise((resolve) => {
  const socket = net.createConnection({ host: '127.0.0.1', port });
  socket.once('connect', () => { socket.destroy(); resolve(true); });
  socket.once('error', () => resolve(false));
});

const children = [];
const start = (label, command, args) => {
  console.log(`${label} is not running; starting it.`);
  const child = spawn(command, args, { stdio: 'inherit', shell: false, env: globalThis.process.env });
  children.push(child);
};

const apiRunning = await running(ports.api);
const frontendRunning = await running(ports.frontend);

if (apiRunning) console.log(`AssignTrack API already running on http://localhost:${ports.api}`);
else start('API', 'npm', ['run', 'server']);

if (frontendRunning) console.log(`AssignTrack frontend already running on http://localhost:${ports.frontend}`);
else start('Frontend', 'npm', ['run', 'dev']);

if (!children.length) {
  console.log('AssignTrack is already running. No duplicate servers were started.');
  process.exit(0);
}

const stop = () => children.forEach((child) => child.kill('SIGTERM'));
globalThis.process.on('SIGINT', stop);
globalThis.process.on('SIGTERM', stop);
await new Promise((resolve) => children.forEach((child) => child.once('exit', resolve)));
