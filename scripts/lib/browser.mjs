import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';

const PREVIEW_URL = 'http://localhost:4173';

/**
 * Lanza Chromium con Playwright. En este entorno WSL faltan algunas librerías
 * del sistema; si están extraídas en /tmp/opencode/syslibs se añaden al
 * LD_LIBRARY_PATH del navegador. En una instalación normal no hace falta.
 */
export async function launchChromium() {
  const { chromium } = await import('playwright');
  const env = { ...process.env };
  const localLibs = '/tmp/opencode/syslibs/usr/lib/x86_64-linux-gnu';
  if (existsSync(localLibs)) {
    env.LD_LIBRARY_PATH = env.LD_LIBRARY_PATH ? `${localLibs}:${env.LD_LIBRARY_PATH}` : localLibs;
  }
  return chromium.launch({ env });
}

async function serverAlive() {
  try {
    const response = await fetch(PREVIEW_URL, { signal: AbortSignal.timeout(800) });
    return response.ok;
  } catch {
    return false;
  }
}

/**
 * Garantiza que `vite preview` esté sirviendo dist/ en el puerto 4173.
 * Devuelve una función para detenerlo si lo hemos arrancado nosotros.
 */
export async function ensurePreview() {
  if (await serverAlive()) {
    return async () => {};
  }

  // Lanzamos Vite directamente (sin npm de por medio) en su propio grupo de
  // procesos para poder detenerlo entero y no dejar el script colgado.
  const child = spawn(
    process.execPath,
    ['node_modules/vite/bin/vite.js', 'preview', '--port', '4173', '--strictPort'],
    {
      cwd: process.cwd(),
      stdio: ['ignore', 'pipe', 'pipe'],
      detached: true,
    },
  );
  child.unref();
  let log = '';
  child.stdout?.on('data', (chunk) => {
    log += chunk.toString();
  });
  child.stderr?.on('data', (chunk) => {
    log += chunk.toString();
  });

  const stop = async () => {
    try {
      process.kill(-child.pid, 'SIGTERM');
    } catch {
      // ya estaba detenido
    }
    await new Promise((resolve) => setTimeout(resolve, 180));
  };

  for (let i = 0; i < 60; i++) {
    await new Promise((resolve) => setTimeout(resolve, 200));
    if (await serverAlive()) return stop;
    if (child.exitCode !== null) break;
  }
  await stop();
  throw new Error(`No se pudo arrancar vite preview.\n${log}`);
}

export { PREVIEW_URL };
