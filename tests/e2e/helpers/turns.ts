import type { BrowserContext, Page } from '@playwright/test'
import { supabaseHost } from './supabase'

/** Stands in for the live queue (migration danz_live_turns): one match at a time, or as many as `places`. */
export class Turns {
  playing = new Set<string>(); waiting: string[] = []; places: number
  constructor(places = 99) { this.places = places }
  async serve(where: BrowserContext | Page) {
    await where.route(`${supabaseHost}/rest/v1/rpc/danz_live_*`, route => {
      const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }
      if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers })
      const key = (route.request().postDataJSON() as { p_key: string }).p_key
      if (route.request().url().endsWith('leave')) { this.playing.delete(key); this.waiting = this.waiting.filter(k => k !== key); return route.fulfill({ status: 204, headers }) }
      if (!this.playing.has(key) && !this.waiting.includes(key)) this.waiting.push(key)
      if (this.waiting[0] === key && this.playing.size < this.places) { this.waiting.shift(); this.playing.add(key) }
      return route.fulfill({ headers, json: this.playing.has(key) ? { state: 'in' } : { state: 'wait', place: this.waiting.indexOf(key) + 1 } })
    })
  }
}
