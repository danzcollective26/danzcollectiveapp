/** TEKNO K.O. — the pictures of the crowd and the DJ. The fight never waits for them: each one shows up when it arrives. */
const seen = new Map<string, { image: HTMLImageElement; ready: boolean; done: Promise<boolean> }>()
export function pictureOf(name: string) {
  let p = seen.get(name)
  if (!p) {
    const image = new Image(), made = { image, ready: false, done: Promise.resolve(false) }; image.src = `/arcade/tekno-ko/${name}.webp`
    made.done = image.decode().then(() => made.ready = true, () => { seen.delete(name); return false }); seen.set(name, p = made)
  }
  return p
}
/** For a photo, which does need the whole club there. */
export const loadCrowd = (place?: string) => Promise.all((place === 'pista' || !place ? ['publico', 'dj'] : ['publico']).map(n => pictureOf(n).done))
