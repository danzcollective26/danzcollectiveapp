import { useEffect, useState } from 'react'
import { paintCard, type Card } from './card'

/** What goes out: a picture and a text that ends in the link. */
export interface ShareJob { card: Card; text: string; link: string }
/** The picture is painted as soon as there is something to tell: phones only open their share sheet right after the tap. */
export function useClashShare(job: ShareJob | null) {
  const [image, setImage] = useState<File | null>(null), [note, setNote] = useState(''), key = job ? JSON.stringify(job.card) + job.link : ''
  useEffect(() => {
    setImage(null); setNote(''); if (!job) return
    let gone = false
    // The fight ends first; painting waits for a quiet moment.
    const t = window.setTimeout(() => { void paintCard(job.card).then(blob => { if (!gone && blob) setImage(new File([blob], 'tekno-ko.jpg', { type: 'image/jpeg' })) }).catch(() => undefined) }, 700)
    return () => { gone = true; window.clearTimeout(t) }
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  const send = async () => {
    if (!job) return
    const text = `${job.text} ${job.link}`, files = image ? [image] : []
    try {
      if (files.length && navigator.canShare?.({ files, text })) { await navigator.share({ files, text }); return }
      if (navigator.share) { await navigator.share({ text: job.text, url: job.link }); return }
    } catch (e) { if ((e as Error)?.name === 'AbortError') return }
    // A computer: the link goes to the clipboard and the picture to the downloads.
    let copied = false
    try { await navigator.clipboard.writeText(text); copied = true } catch { /* Said below. */ }
    if (image) { const url = URL.createObjectURL(image), a = document.createElement('a'); a.href = url; a.download = image.name; a.click(); window.setTimeout(() => URL.revokeObjectURL(url), 2000) }
    setNote(copied ? image ? 'Enlace copiado e imagen guardada.' : 'Enlace copiado. Pégalo donde quieras.' : image ? 'Imagen guardada.' : 'No se ha podido compartir desde aquí.')
  }
  return { send, note }
}
