const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

const authDir = path.join(os.homedir(), '.study-pc');
const secretPath = path.join(authDir, 'nextauth-dev-secret');
fs.mkdirSync(authDir, { recursive: true, mode: 0o700 });

let secret = '';
try {
  secret = fs.readFileSync(secretPath, 'utf8').trim();
} catch {}
if (secret.length < 48) {
  secret = crypto.randomBytes(48).toString('base64url');
  fs.writeFileSync(secretPath, secret, { encoding: 'utf8', mode: 0o600 });
}
try { fs.chmodSync(secretPath, 0o600); } catch {}

process.env.NEXTAUTH_SECRET = secret;
process.env.NEXTAUTH_URL ||= 'http://localhost:3000';
const nextBin = path.join(process.cwd(), 'node_modules', 'next', 'dist', 'bin', 'next');
const child = spawn(process.execPath, [nextBin, ...process.argv.slice(2)], {
  stdio: 'inherit',
  env: process.env,
});
child.on('error', error => {
  console.error('Não foi possível iniciar o Next.js:', error.message);
  process.exit(1);
});
child.on('exit', (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  else process.exit(code ?? 0);
});
