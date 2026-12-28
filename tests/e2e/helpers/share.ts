import type { Page } from '@playwright/test'

/** Stands in for the phone's share sheet and remembers what was sent, also when a game inside a frame asks for it. */
export const fakeShare = () => {
  const sent: ShareData[] = []; Object.assign(window, { sent })
  Object.defineProperty(navigator, 'share', { configurable: true, value: async (data: ShareData) => { sent.push(data) } })
}
export const stubShare = (page: Page) => page.addInitScript(fakeShare)
/** The link that went out last, as a path of this site. */
export const sentLink = (page: Page) => page.evaluate(() => { const url = (window as unknown as { sent: ShareData[] }).sent.at(-1)?.url; return url ? url.replace(location.origin, '') : '' })
