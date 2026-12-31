/** Google refuses to sign anyone in from the browser that Instagram and other apps carry inside. */
const APPS: [RegExp, string][] = [[/Instagram/i, 'Instagram'], [/FBAN|FBAV|FB_IAB/, 'Facebook'], [/musical_ly|BytedanceWebview|TikTok/i, 'TikTok']]
export const inAppBrowser = (userAgent: string): string | null => APPS.find(([pattern]) => pattern.test(userAgent))?.[1] ?? null

/** On Android a page can ask for the phone's own browser. iPhone has no equivalent, so there it is explained instead. */
export function androidBrowserLink(userAgent: string, address: string): string | null {
  if (!/Android/i.test(userAgent)) return null
  const url = new URL(address)
  return url.protocol === 'https:' ? `intent://${url.host}${url.pathname}${url.search}${url.hash}#Intent;scheme=https;action=android.intent.action.VIEW;end` : null
}
