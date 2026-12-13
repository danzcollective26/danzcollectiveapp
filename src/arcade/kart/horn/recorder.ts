import { MAX_HORN_MS } from './store.ts'

const TYPES = ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/mp4', 'audio/webm']
export const canRecordHorn = () => typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia) && typeof MediaRecorder !== 'undefined'

/** Records one short clip. The mic is released as soon as the take ends; nothing is uploaded here. */
export async function recordHorn(onTick?: (left: number) => void, ms = MAX_HORN_MS): Promise<{ bytes: ArrayBuffer; mime: string }> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true, channelCount: 1 } })
  try {
    const mimeType = TYPES.find(t => MediaRecorder.isTypeSupported?.(t))
    const recorder = new MediaRecorder(stream, { ...(mimeType ? { mimeType } : {}), audioBitsPerSecond: 48000 }), chunks: Blob[] = []
    recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data) }
    const done = new Promise<void>((resolve, reject) => { recorder.onstop = () => resolve(); recorder.onerror = () => reject(new Error('La grabación se ha cortado')) })
    recorder.start(); const started = performance.now()
    const tick = window.setInterval(() => onTick?.(Math.max(0, ms-(performance.now()-started))), 100)
    window.setTimeout(() => { if (recorder.state !== 'inactive') recorder.stop() }, ms)
    try { await done } finally { window.clearInterval(tick) }
    const mime = (recorder.mimeType || mimeType || 'audio/webm').split(';')[0]
    return { bytes: await new Blob(chunks, { type: mime }).arrayBuffer(), mime }
  } finally { for (const track of stream.getTracks()) track.stop() }
}
