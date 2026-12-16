// Travel through the same map list a player uses. The pin number is shown on the map.
export async function traslado(page, pin) {
  if (!(await page.locator('#mapPanel').isVisible())) await page.keyboard.press('m')
  await page.click('#filtros [data-cat="todo"]')
  await page.click('#dest [data-to="' + (pin - 1) + '"]')
  await page.waitForSelector('#mapPanel', { state: 'hidden' })
}
