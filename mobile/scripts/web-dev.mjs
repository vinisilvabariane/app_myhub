import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const scriptsDirectory = path.dirname(fileURLToPath(import.meta.url));
const projectDirectory = path.resolve(scriptsDirectory, '..');
const expoCli = path.join(projectDirectory, 'node_modules', 'expo', 'bin', 'cli');
const proxyScript = path.join(scriptsDirectory, 'web-proxy.mjs');
const expoPort = String(process.env.EXPO_PORT ?? 8081);
const proxyPort = String(process.env.PROXY_PORT ?? 8080);

const children = new Set();
let isShuttingDown = false;

function start(name, script, args = []) {
  const child = spawn(process.execPath, [script, ...args], {
    cwd: projectDirectory,
    env: process.env,
    stdio: 'inherit'
  });

  children.add(child);

  child.once('error', error => {
    console.error(`Nao foi possivel iniciar ${name}: ${error.message}`);
    shutdown(1);
  });

  child.once('exit', (code, signal) => {
    children.delete(child);
    if (isShuttingDown) return;

    const reason = signal ? `sinal ${signal}` : `codigo ${code ?? 1}`;
    console.error(`${name} encerrou inesperadamente (${reason}).`);
    shutdown(code || 1);
  });

  return child;
}

function shutdown(exitCode) {
  if (isShuttingDown) return;
  isShuttingDown = true;

  for (const child of children) {
    if (!child.killed) child.kill();
  }

  const forceExit = setTimeout(() => {
    for (const child of children) {
      if (!child.killed) child.kill('SIGKILL');
    }
    process.exit(exitCode);
  }, 2_000);

  forceExit.unref();

  if (children.size === 0) process.exit(exitCode);

  for (const child of children) {
    child.once('exit', () => {
      if (children.size === 0) process.exit(exitCode);
    });
  }
}

process.once('SIGINT', () => shutdown(130));
process.once('SIGTERM', () => shutdown(143));

console.log(`Iniciando Expo em http://localhost:${expoPort}`);
console.log(`Abra o app em http://localhost:${proxyPort}\n`);

start('Expo', expoCli, ['start', '--web', '--port', expoPort]);
start('Proxy web', proxyScript);
