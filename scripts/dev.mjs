import { spawn } from 'node:child_process';
import path from 'node:path';

const root = process.cwd();
const nodeDir = path.dirname(process.execPath);
const npmBin = process.platform === 'win32' ? path.join(nodeDir, 'npm.cmd') : 'npm';

const server = spawn(npmBin, ['--prefix', path.join(root, 'server'), 'run', 'dev'], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
});

const client = spawn(npmBin, ['--prefix', path.join(root, 'client'), 'run', 'dev'], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
});

function shutdown() {
  server.kill();
  client.kill();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
