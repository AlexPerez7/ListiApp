import { expect, test, type Page } from '@playwright/test'
import { fakeSupabase } from './fakeSupabase.ts'

async function signIn(page: Page, url = './') {
  await page.goto(url)
  await page.getByLabel(/correo/i).fill('demo@ejemplo.invalid')
  await page.getByLabel(/^contraseña/i).fill('clave-de-prueba')
  await page.locator('form button[type="submit"]').click()
  await expect(page.getByRole('heading', { name: 'Mis listas' })).toBeVisible()
}

async function createList(page: Page, name: string) {
  // En una cuenta nueva el botón es «Crear lista»; después, «Nueva lista».
  await page.getByRole('button', { name: /^(crear|nueva) (mi primera )?lista/i }).first().click()
  await page.getByLabel('Nombre de la lista').fill(name)
  await page.getByLabel('Nombre de la lista').press('Enter')
  await expect(page.getByRole('heading', { name })).toBeVisible()
}

async function addItem(page: Page, name: string) {
  const sheet = page.getByRole('dialog')
  if (!await sheet.isVisible()) await page.getByRole('button', { name: /agregar/i }).first().click()
  await page.getByLabel('Nombre del ítem').fill(name)
  await page.getByLabel('Nombre del ítem').press('Enter')
}

const check = (page: Page, name: string) => page.getByRole('checkbox', { name: new RegExp(`^${name}\\b`) }).click()

const closeSheet = async (page: Page) => {
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
}

test('crea una lista, agrega, marca y finaliza la compra', async ({ page }) => {
  const server = await fakeSupabase(page)
  await signIn(page)
  await createList(page, 'Semana')
  await addItem(page, 'Leche')
  await addItem(page, 'Pan')
  await closeSheet(page)
  await check(page, 'Leche')
  await expect.poll(() => server.table('items').map((item) => [item.name, item.done]))
    .toEqual([['Leche', true], ['Pan', false]])

  await page.getByRole('button', { name: 'Finalizar compra' }).click()
  const sheet = page.getByRole('dialog')
  await sheet.getByRole('checkbox', { name: /incompleto/i }).check()
  await sheet.getByRole('button', { name: 'Guardar en historial' }).click()

  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByText('Semana', { exact: true }).first()).toBeVisible()
  await expect.poll(() => server.table('purchase_history').map((row) => row.purchased_count)).toEqual([1])
  expect(server.table('lists')[0].archived_at).not.toBeNull()
})

test('sugiere el producto escrito y al tocarlo lo agrega', async ({ page }) => {
  const server = await fakeSupabase(page)
  await signIn(page)
  await createList(page, 'Panadería')
  await addItem(page, 'Pan')
  await closeSheet(page)
  await check(page, 'Pan')
  await page.getByRole('button', { name: /agregar/i }).first().click()
  const sheet = page.getByRole('dialog')
  await page.getByLabel('Nombre del ítem').fill('pan')
  await sheet.getByRole('button', { name: 'Pan', exact: true }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  // Ya estaba comprado: vuelve a pendientes en vez de duplicarse.
  await expect.poll(() => server.table('items').map((item) => [item.name, item.done])).toEqual([['Pan', false]])
})

test('sin conexión se puede seguir usando, recargar y sincronizar al volver', async ({ page, context }) => {
  const server = await fakeSupabase(page)
  await signIn(page)
  await createList(page, 'Feria')
  await expect.poll(() => server.table('lists')).toHaveLength(1)
  // El service worker tiene que controlar la página para poder recargar sin red.
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Feria' })).toBeVisible()

  await context.setOffline(true)
  await addItem(page, 'Tomates')
  await closeSheet(page)
  await check(page, 'Tomates')
  await page.reload()
  await expect(page.getByRole('checkbox', { name: /^Tomates/ })).toBeVisible()
  expect(server.table('items')).toHaveLength(0)

  await context.setOffline(false)
  await expect.poll(() => server.table('items').map((item) => [item.name, item.done])).toEqual([['Tomates', true]])
})

test('la app para Android avisa cuando hay un APK más nuevo', async ({ page }) => {
  await fakeSupabase(page)
  await page.route('https://api.github.com/**', (route) => route.fulfill({
    headers: { 'access-control-allow-origin': '*' }, json: { tag_name: 'android-v1.0.3' },
  }))
  await signIn(page, './?apk=1.0.2')
  await expect(page.getByText('Nueva app para Android (v1.0.3)')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Descargar' })).toHaveAttribute('href', /listiapp\.apk$/)
  expect(new URL(page.url()).search).toBe('')

  // Cerrado el aviso no vuelve al recargar, pero Ajustes sigue ofreciendo la descarga.
  await page.getByRole('button', { name: 'Ahora no' }).click()
  await page.reload()
  await page.getByRole('button', { name: 'Ajustes' }).click()
  await expect(page.getByText('Versión 1.0.3: descárgala')).toBeVisible()
  await expect(page.getByText('Nueva app para Android (v1.0.3)')).toHaveCount(0)
})
