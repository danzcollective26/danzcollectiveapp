import type { Page } from '@playwright/test'

/** Stands in for the phone's share sheet and remembers what was sent, also when a game inside a frame asks for it. */
export const fakeShare = () => {
  const sent: ShareData[] = []; Object.assign(window, { sent })
  Object.defineProperty(navigator, 'share', { configurable: true, value: async (data: ShareData) => { sent.push(data) } })
}
export const stubShare = (page: Page) => page.addInitScript(fakeShare)
/** The link that went out last, as a path of this site. It goes out a moment after the tap, once the room is open. */
export const sentLink = async (page: Page) => {
  const sent = await page.waitForFunction(() => (window as unknown as { sent: ShareData[] }).sent.at(-1)?.url, null, { timeout: 15_000 })
  return (await sent.jsonValue())!.replace(new URL(page.url()).origin, '')
}
