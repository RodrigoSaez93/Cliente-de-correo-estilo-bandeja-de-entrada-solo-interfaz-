import assert from 'node:assert/strict';
import { ensurePreview, launchChromium, PREVIEW_URL } from './lib/browser.mjs';

const stopPreview = await ensurePreview();
const browser = await launchChromium();
const pageErrors = [];
const results = [];
try {
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1,
});

function watch(page) {
  page.on('pageerror', (error) => pageErrors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') pageErrors.push(`console: ${message.text()}`);
  });
}

const page = await context.newPage();
watch(page);

const wait = (ms) => page.waitForTimeout(ms);
const summary = () => page.locator('[data-testid="list-summary"]').innerText();
const countInbox = () => page.locator('[data-testid="count-inbox"]').innerText();
const countArchived = () => page.locator('[data-testid="count-archived"]').innerText();
const countStarred = () => page.locator('[data-testid="count-starred"]').innerText();
const blurFocus = () => page.evaluate(() => (document.activeElement instanceof HTMLElement ? document.activeElement.blur() : undefined));

async function waitReady() {
  await page.waitForSelector('[data-message-row]', { timeout: 8000 });
  await page.waitForSelector('[data-testid="loading-state"]', { state: 'detached', timeout: 8000 });
  await wait(120);
}

async function fresh() {
  await page.goto(PREVIEW_URL, { waitUntil: 'domcontentloaded' });
  await waitReady();
}

async function rowsInfo() {
  return page.evaluate(() => {
    const list = document.querySelector('[data-testid="message-list"]');
    const listRect = list?.getBoundingClientRect();
    const rows = [...document.querySelectorAll('[data-message-row]')].map((row) => {
      const rect = row.getBoundingClientRect();
      return {
        id: row.dataset.messageId,
        index: Number(row.dataset.index),
        active: row.dataset.active === 'true',
        selected: row.dataset.selected === 'true',
        unread: row.dataset.unread === 'true',
        visibleInList: Boolean(listRect && rect.bottom > listRect.top + 1 && rect.top < listRect.bottom - 1),
        text: row.textContent ?? '',
      };
    });
    return {
      rows,
      domRows: rows.length,
      indices: rows.map((row) => row.index),
      visibleCount: rows.filter((row) => row.visibleInList).length,
      scrollTop: list?.scrollTop ?? 0,
      activeEl: document.activeElement?.tagName ?? null,
    };
  });
}

async function runGroup(name, fn) {
  try {
    await fn();
    results.push({ name, ok: true });
    console.log(`✓ ${name}`);
  } catch (error) {
    results.push({ name, ok: false, error: error.message });
    console.log(`✗ ${name}\n    ${error.message.split('\n').join('\n    ')}`);
    await page.screenshot({ path: `/tmp/opencode/verify-fail-${results.length}.png` }).catch(() => {});
  }
}

/* ------------------------------------------------------------------ */
/* 1. Carga, esqueleto y datos                                          */
/* ------------------------------------------------------------------ */
await runGroup('Carga: esqueleto diseñado → 10.000 mensajes reales', async () => {
  await page.goto(PREVIEW_URL, { waitUntil: 'domcontentloaded' });
  const loading = page.locator('[data-testid="loading-state"]');
  await loading.waitFor({ state: 'visible', timeout: 4000 });
  assert.equal(await loading.getAttribute('aria-busy'), 'true');
  assert.equal(await page.locator('.skeleton-row').count(), 8, 'deben verse 8 filas de esqueleto');
  assert.ok((await page.locator('.skeleton-reader .shimmer').count()) > 12, 'el lector también tiene esqueleto');
  assert.ok((await page.locator('.nav-count-skeleton').count()) > 10, 'los contadores laterales cargan con esqueleto');

  await page.waitForSelector('[data-message-row]', { timeout: 6000 });
  assert.equal(await loading.count(), 0);
  await wait(120);

  assert.equal(await summary(), '10.000 mensajes');
  assert.equal(await countInbox(), '10.000');
  assert.equal(await page.locator('.message-row').count(), await page.locator('[data-message-row]').count());
  const info = await page.evaluate(() => ({
    total: Number(document.querySelector('[data-testid="list-spacer"]')?.getAttribute('data-total-rows')),
    spacerHeight: document.querySelector('[data-testid="list-spacer"]')?.getBoundingClientRect().height,
    domCount: document.querySelector('[data-testid="dom-row-count"]')?.textContent,
    domRows: document.querySelectorAll('[data-message-row]').length,
    activeId: document.querySelector('[data-message-row][data-active="true"]')?.getAttribute('data-message-id'),
    readerId: document.querySelector('[data-testid="reader-article"]')?.getAttribute('data-message-id'),
    firstId: document.querySelector('[data-message-row]')?.getAttribute('data-message-id'),
  }));
  assert.equal(info.total, 10000);
  assert.equal(info.spacerHeight, 1040000);
  assert.ok(info.domRows >= 10 && info.domRows <= 24, `filas DOM inesperadas: ${info.domRows}`);
  assert.equal(info.domCount, String(info.domRows));
  assert.equal(info.firstId, 'in-00001');
  assert.equal(info.activeId, 'in-00001');
  assert.equal(info.readerId, 'in-00001');
});

/* ------------------------------------------------------------------ */
/* 2. Virtualización propia                                             */
/* ------------------------------------------------------------------ */
await runGroup('Virtualización: 10.000 filas, siempre ≤ 24 nodos en el DOM', async () => {
  const list = page.locator('[data-testid="message-list"]');
  await list.evaluate((el) => {
    el.scrollTop = 500000;
  });
  await wait(160);
  let info = await rowsInfo();
  assert.ok(info.domRows <= 24, `demasiadas filas montadas: ${info.domRows}`);
  const first = Math.min(...info.indices);
  const last = Math.max(...info.indices);
  assert.ok(first >= 4790 && first <= 4810, `primer índice tras saltar a 500.000 px: ${first}`);
  assert.ok(last < 5100, `último índice: ${last}`);
  assert.ok(info.visibleCount >= 5, `filas visibles: ${info.visibleCount}`);

  await list.evaluate((el) => {
    el.scrollTop = el.scrollHeight;
  });
  await wait(160);
  info = await rowsInfo();
  assert.ok(info.domRows <= 24, `demasiadas filas al final: ${info.domRows}`);
  assert.equal(Math.max(...info.indices), 9999);
  const lastRowVisible = info.rows.some((row) => row.index === 9999 && row.visibleInList);
  assert.ok(lastRowVisible, 'la fila 10.000 debe quedar visible al llegar al final');

  for (const position of [0, 999999, 123456, 777777]) {
    await list.evaluate((el, top) => {
      el.scrollTop = top;
    }, position);
    await wait(100);
    info = await rowsInfo();
    assert.ok(info.domRows <= 24, `filas DOM en ${position}: ${info.domRows}`);
    assert.ok(info.visibleCount >= 4, `sin filas visibles en ${position}`);
  }

  await list.evaluate((el) => {
    el.scrollTop = 0;
  });
  await wait(140);
  info = await rowsInfo();
  assert.equal(Math.min(...info.indices), 0);
  assert.equal(info.rows.find((row) => row.active)?.id, 'in-00001');
});

/* ------------------------------------------------------------------ */
/* 3. Teclado: j/k, Enter, /, Esc, ?                                    */
/* ------------------------------------------------------------------ */
await runGroup('Teclado: j/k mueven el foco, Enter abre, / busca, Esc y ? funcionan', async () => {
  await fresh();
  await blurFocus();
  await page.keyboard.press('j');
  await wait(100);
  let info = await rowsInfo();
  assert.equal(info.rows.find((row) => row.active)?.id, 'in-00002');
  assert.equal(await page.locator('[data-testid="reader-article"]').getAttribute('data-message-id'), 'in-00001', 'j no debe abrir el lector');
  assert.equal(info.rows.find((row) => row.id === 'in-00002')?.unread, true);

  await page.keyboard.press('j');
  await wait(90);
  assert.equal((await rowsInfo()).rows.find((row) => row.active)?.id, 'in-00003');
  await page.keyboard.press('k');
  await wait(90);
  assert.equal((await rowsInfo()).rows.find((row) => row.active)?.id, 'in-00002');

  await page.keyboard.press('Enter');
  await wait(140);
  assert.equal(await page.locator('[data-testid="reader-article"]').getAttribute('data-message-id'), 'in-00002');
  assert.ok((await page.locator('.reader-subject').innerText()).includes('extracto de diciembre'));
  info = await rowsInfo();
  assert.equal(info.rows.find((row) => row.id === 'in-00002')?.unread, false, 'Enter marca como leído');

  await page.keyboard.press('/');
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-testid')), 'search-input');
  await page.keyboard.type('Marina');
  await wait(260);
  const searchSummary = await summary();
  assert.match(searchSummary, /resultados? para «Marina»/);
  assert.ok((await page.locator('[data-message-row]').count()) <= 24);
  assert.ok((await page.locator('[data-testid="message-list"]').innerText()).includes('Marina Ortiz'));

  await page.keyboard.press('Escape');
  await wait(220);
  assert.equal(await page.locator('[data-testid="search-input"]').inputValue(), '');
  assert.equal(await summary(), '10.000 mensajes');

  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-testid')), null, 'el segundo Esc quita el foco del buscador');
  await page.keyboard.press('Shift+/');
  await wait(150);
  assert.equal(await page.locator('[data-testid="shortcuts-modal"]').isVisible(), true);
  await page.keyboard.press('Escape');
  await wait(120);
  assert.equal(await page.locator('[data-testid="shortcuts-modal"]').count(), 0);

  await page.keyboard.press('Escape');
  await wait(150);
  assert.equal(await page.locator('[data-testid="empty-reader"]').isVisible(), true, 'Esc cierra el lector');
  await page.keyboard.press('Enter');
  await wait(140);
  assert.ok(await page.locator('[data-testid="reader-article"]').isVisible(), 'Enter reabre el mensaje enfocado');
});

/* ------------------------------------------------------------------ */
/* 4. Archivar + deshacer + temporizador                                */
/* ------------------------------------------------------------------ */
await runGroup('Archivar: toast con cuenta atrás, deshacer y expiración a los 8 s', async () => {
  await fresh();
  await blurFocus();
  await page.keyboard.press('j');
  await wait(80);
  await page.keyboard.press('e');
  await wait(160);

  assert.equal(await summary(), '9999 mensajes');
  assert.equal(await countInbox(), '9999');
  assert.equal(await countArchived(), '43');
  assert.equal(await page.locator('[data-testid="toast-message"]').innerText(), '1 mensaje archivado');
  assert.equal(await page.locator('[data-testid="toast-undo"]').isVisible(), true);
  const timer1 = Number((await page.locator('[data-testid="toast-timer"]').innerText()).replace(/\D/g, ''));
  assert.ok(timer1 >= 7 && timer1 <= 8, `temporizador inicial inesperado: ${timer1}`);
  assert.equal((await rowsInfo()).rows.find((row) => row.active)?.id, 'in-00003', 'el foco pasa al siguiente mensaje');

  await wait(1300);
  const timer2 = Number((await page.locator('[data-testid="toast-timer"]').innerText()).replace(/\D/g, ''));
  assert.ok(timer2 < timer1, `la cuenta atrás debe bajar (${timer1} → ${timer2})`);
  assert.equal(await page.locator('[data-testid="toast"]').isVisible(), true);

  await page.locator('[data-testid="toast-undo"]').click();
  await wait(220);
  assert.equal(await summary(), '10.000 mensajes');
  assert.equal(await countArchived(), '42');
  assert.equal(await page.locator('[data-testid="toast"]').count(), 0);
  assert.equal((await rowsInfo()).rows.find((row) => row.active)?.id, 'in-00002', 'deshacer restaura el foco');

  // Segunda archivación: dejamos vencer el temporizador.
  await page.keyboard.press('e');
  await wait(200);
  assert.equal(await summary(), '9999 mensajes');
  await wait(8400);
  assert.equal(await page.locator('[data-testid="toast"]').count(), 0, 'el toast debe desaparecer al vencer');
  assert.equal(await summary(), '9999 mensajes', 'la acción ya estaba aplicada');
  await page.keyboard.press('Control+z');
  await wait(150);
  assert.equal(await summary(), '9999 mensajes', 'sin toast activo no hay nada que deshacer');
});

/* ------------------------------------------------------------------ */
/* 5. Selección múltiple con Shift y acciones en lote                   */
/* ------------------------------------------------------------------ */
await runGroup('Selección: Shift+clic, Shift+J, Ctrl+A, archivo en lote y deshacer', async () => {
  await fresh();
  const rows = page.locator('[data-message-row]');
  await rows.nth(1).click();
  await wait(150);
  await rows.nth(4).click({ modifiers: ['Shift'] });
  await wait(150);

  assert.match(await page.locator('[data-testid="bulk-count"]').innerText(), /^4 seleccionados$/);
  let info = await rowsInfo();
  const selectedIds = info.rows.filter((row) => row.selected).map((row) => row.id);
  assert.deepEqual(selectedIds, ['in-00002', 'in-00003', 'in-00004', 'in-00005']);
  assert.equal(info.rows.find((row) => row.active)?.id, 'in-00005');
  assert.ok((await page.locator('[data-testid="selection-summary"]').innerText()).includes('4 mensajes seleccionados'));
  assert.ok(info.domRows <= 24);

  await page.keyboard.press('e');
  await wait(180);
  assert.equal(await summary(), '9996 mensajes');
  assert.equal(await countArchived(), '46');
  assert.equal(await page.locator('[data-testid="toast-message"]').innerText(), '4 mensajes archivados');
  assert.equal(await page.locator('[data-testid="bulk-bar"]').count(), 0);
  assert.equal(await page.locator('[data-testid="selection-summary"]').count(), 0);
  assert.equal(await page.locator('[data-testid="empty-reader"]').isVisible(), true, 'el lector abierto se archivó con el lote');

  await page.locator('[data-testid="toast-undo"]').click();
  await wait(240);
  assert.equal(await summary(), '10.000 mensajes');
  assert.equal(await countArchived(), '42');
  assert.match(await page.locator('[data-testid="bulk-count"]').innerText(), /^4 seleccionados$/);
  assert.ok((await page.locator('[data-testid="selection-summary"]').innerText()).includes('4 mensajes seleccionados'));
  assert.equal((await rowsInfo()).rows.find((row) => row.active)?.id, 'in-00005');

  await page.keyboard.press('Escape');
  await wait(120);
  assert.equal(await page.locator('[data-testid="bulk-bar"]').count(), 0);

  // Shift+J amplía la selección desde el ancla (fila 4 enfocada).
  await blurFocus();
  await page.keyboard.press('Shift+J');
  await wait(120);
  assert.match(await page.locator('[data-testid="bulk-count"]').innerText(), /^2 seleccionados$/);
  await page.keyboard.press('Shift+J');
  await wait(120);
  assert.match(await page.locator('[data-testid="bulk-count"]').innerText(), /^3 seleccionados$/);
  info = await rowsInfo();
  assert.deepEqual(info.rows.filter((row) => row.selected).map((row) => row.id), ['in-00005', 'in-00006', 'in-00007']);
  assert.equal(info.rows.find((row) => row.active)?.id, 'in-00007');

  await page.keyboard.press('Escape');
  await wait(120);
  // Acciones individuales con R y S, y deshacer con Z.
  await page.keyboard.press('r');
  await wait(150);
  assert.equal(await page.locator('[data-testid="toast-message"]').innerText(), '1 mensaje marcado como no leído');
  await page.keyboard.press('s');
  await wait(150);
  assert.equal(await page.locator('[data-testid="toast-message"]').innerText(), '1 mensaje destacado');
  assert.equal(await countStarred(), '663');
  await page.keyboard.press('z');
  await wait(180);
  assert.equal(await countStarred(), '662');
  assert.equal((await rowsInfo()).rows.find((row) => row.id === 'in-00007')?.unread, true);

  // Ctrl+A selecciona los 10.000 visibles sin montar más filas.
  await blurFocus();
  await page.keyboard.press('Control+a');
  await wait(180);
  assert.match(await page.locator('[data-testid="bulk-count"]').innerText(), /^10\.000 seleccionados$/);
  assert.ok((await rowsInfo()).domRows <= 24, 'seleccionar 10.000 no debe montar 10.000 nodos');
  assert.ok((await page.locator('[data-testid="selection-summary"]').innerText()).includes('10.000 mensajes seleccionados'));
  await page.keyboard.press('Escape');
  await wait(150);
  assert.equal(await page.locator('[data-testid="bulk-bar"]').count(), 0);
});

/* ------------------------------------------------------------------ */
/* 6. Estados vacíos                                                    */
/* ------------------------------------------------------------------ */
await runGroup('Estados vacíos: papelera, filtro sin resultados y búsqueda sin resultados', async () => {
  await fresh();
  await page.locator('[data-testid="nav-trash"]').click();
  await wait(180);
  let empty = page.locator('[data-testid="empty-state"]');
  assert.equal(await empty.getAttribute('data-empty-kind'), 'trash');
  assert.ok((await empty.innerText()).includes('Papelera vacía'));
  assert.equal(await page.locator('[data-testid="message-list"]').count(), 0);
  await page.locator('[data-testid="empty-primary"]').click();
  await wait(220);
  assert.equal(await summary(), '10.000 mensajes');

  await page.locator('[data-testid="nav-spam"]').click();
  await wait(200);
  assert.equal(await summary(), '24 mensajes');
  await page.locator('[data-testid="filter-starred"]').click();
  await wait(220);
  empty = page.locator('[data-testid="empty-state"]');
  assert.equal(await empty.getAttribute('data-empty-kind'), 'filter');
  assert.ok((await empty.innerText()).includes('Ningún destacado en esta vista'));
  await page.locator('[data-testid="empty-primary"]').click();
  await wait(200);
  assert.equal(await summary(), '24 mensajes');
  await page.locator('[data-testid="nav-inbox"]').click();
  await wait(220);

  const search = page.locator('[data-testid="search-input"]');
  await search.fill('zzzz no existe');
  await wait(260);
  empty = page.locator('[data-testid="empty-state"]');
  assert.equal(await empty.getAttribute('data-empty-kind'), 'search');
  assert.ok((await empty.innerText()).includes('Sin resultados para «zzzz no existe»'));
  await page.locator('[data-testid="search-suggestion-Marina"]').click();
  await wait(280);
  assert.equal(await search.inputValue(), 'Marina');
  assert.match(await summary(), /resultados? para «Marina»/);
  assert.ok((await page.locator('[data-message-row]').count()) > 0);
  await page.keyboard.press('Escape');
  await wait(240);
  assert.equal(await summary(), '10.000 mensajes');

  await search.fill('otro texto imposible');
  await wait(260);
  await page.locator('[data-testid="empty-primary"]').click();
  await wait(260);
  assert.equal(await search.inputValue(), '');
  assert.equal(await summary(), '10.000 mensajes');
});

/* ------------------------------------------------------------------ */
/* 7. Estados de carga y error                                          */
/* ------------------------------------------------------------------ */
await runGroup('Carga y error: menú de cuenta, reintentar y deep-link ?estado=error', async () => {
  await fresh();
  await page.locator('[data-testid="account-button"]').click();
  await wait(120);
  assert.equal(await page.locator('[data-testid="account-menu"]').isVisible(), true);
  await page.locator('[data-testid="demo-loading"]').click();
  await page.waitForSelector('[data-testid="loading-state"]', { timeout: 2000 });
  assert.equal(await page.locator('.skeleton-row').count(), 8);
  await waitReady();
  assert.equal(await summary(), '10.000 mensajes');

  await page.locator('[data-testid="account-button"]').click();
  await page.locator('[data-testid="demo-error"]').click();
  await page.waitForSelector('[data-testid="error-state"]', { timeout: 2000 });
  assert.ok((await page.locator('[data-testid="error-state"]').innerText()).includes('No pudimos abrir tu bandeja.'));
  await page.locator('[data-testid="error-details-toggle"]').click();
  await wait(150);
  assert.ok((await page.locator('[data-testid="error-details"]').innerText()).includes('ERR_MAIL_SYNC_503'));
  await page.locator('[data-testid="retry-button"]').click();
  await page.waitForSelector('[data-testid="loading-state"]', { timeout: 2000 });
  await waitReady();
  assert.equal(await summary(), '10.000 mensajes');

  const deep = await context.newPage();
  watch(deep);
  await deep.goto(`${PREVIEW_URL}/?estado=error`, { waitUntil: 'domcontentloaded' });
  await deep.waitForSelector('[data-testid="error-state"]', { timeout: 4000 });
  assert.equal(await deep.locator('[data-testid="loading-state"]').count(), 0);
  await deep.locator('[data-testid="retry-button"]').click();
  await deep.waitForSelector('[data-testid="loading-state"]', { timeout: 2000 });
  await deep.waitForSelector('[data-message-row]', { timeout: 6000 });
  assert.equal(await deep.locator('[data-testid="list-summary"]').innerText(), '10.000 mensajes');
  await deep.close();
});

/* ------------------------------------------------------------------ */
/* 8. Redactar, enviar y responder                                      */
/* ------------------------------------------------------------------ */
await runGroup('Redactar: validación, envío a Enviados y respuestas', async () => {
  await fresh();
  await blurFocus();
  await page.keyboard.press('c');
  await page.waitForSelector('[data-testid="compose-modal"]');
  await page.locator('[data-testid="compose-send"]').click();
  await wait(120);
  assert.ok((await page.locator('[data-testid="compose-error"]').innerText()).includes('destinatario'));
  await page.locator('[data-testid="compose-to"]').fill('Nora Prueba <nora@example.com>');
  await page.locator('[data-testid="compose-subject"]').fill('Hola desde la prueba');
  await page.locator('[data-testid="compose-body"]').fill('Un saludo de prueba.\n\nRosa');
  await page.keyboard.press('Control+Enter');
  await wait(220);
  assert.equal(await page.locator('[data-testid="compose-modal"]').count(), 0);
  assert.equal(await page.locator('[data-testid="toast-message"]').innerText(), 'Mensaje enviado a Nora Prueba');

  await page.locator('[data-testid="nav-sent"]').click();
  await wait(240);
  assert.equal(await summary(), '129 mensajes');
  assert.equal(await page.locator('[data-testid="count-sent"]').innerText(), '129');
  const firstRowText = await page.locator('[data-message-row]').first().innerText();
  assert.ok(firstRowText.includes('Para: Nora Prueba'));
  assert.ok(firstRowText.includes('Hola desde la prueba'));
  await page.locator('[data-message-row]').first().click();
  await wait(220);
  assert.equal(await page.locator('.reader-subject').innerText(), 'Hola desde la prueba');

  await page.locator('[data-testid="reply-button"]').click();
  await page.waitForSelector('[data-testid="compose-modal"]');
  assert.equal(await page.locator('[data-testid="compose-subject"]').inputValue(), 'Re: Hola desde la prueba');
  assert.ok((await page.locator('[data-testid="compose-to"]').inputValue()).includes('Nora Prueba'));
  await page.keyboard.press('Escape');
  await wait(120);
  assert.equal(await page.locator('[data-testid="compose-modal"]').count(), 0);
});

/* ------------------------------------------------------------------ */
/* Resultado final                                                      */
/* ------------------------------------------------------------------ */
} catch (error) {
  console.error('Fallo inesperado durante la verificación:', error);
  process.exitCode = 1;
} finally {
  await browser.close().catch(() => {});
  await stopPreview();
}

const failed = results.filter((result) => !result.ok);
console.log(`\n${results.length - failed.length}/${results.length} grupos superados.`);
if (pageErrors.length > 0) {
  console.log('Errores de página:', pageErrors);
}
if (failed.length > 0 || pageErrors.length > 0) {
  process.exitCode = 1;
} else {
  console.log('Sin errores de consola ni excepciones.');
}
process.exit(process.exitCode ?? 0);
