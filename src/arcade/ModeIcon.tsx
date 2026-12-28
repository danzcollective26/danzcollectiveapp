import type { ReactNode } from 'react'

/** One drawing per way of playing, the same in every game: whoever learns "calendar = today's challenge" once knows it everywhere. */
const DRAWINGS = {
  /** Levels that open one after another. */
  levels: <><path d="M4 20v-5h5v-5h5V5h6"/><path d="M4 20h16"/></>,
  /** No end: beat your own record. */
  endless: <path d="M12 12c-2-3-3.6-4.5-5.5-4.500a4.5 4.5 0 0 0 0 9c1.9 0 3.5-1.5 5.5-4.500s3.6-4.5 5.5-4.500a4.5 4.5 0 0 1 0 9c-1.9 0-3.5-1.5-5.5-4.500z"/>,
  /** The same for everyone, new every night. */
  today: <><rect x="4" y="5.5" width="16" height="15" rx="2.5"/><path d="M4 10.500h16M8.5 3v4M15.5 3v4M9 15.500l2.2 2.2 4-4.2"/></>,
  obstacles: <><circle cx="6" cy="6" r="2.3"/><circle cx="18" cy="6" r="2.3"/><circle cx="12" cy="12" r="2.3"/><circle cx="6" cy="18" r="2.3"/><circle cx="18" cy="18" r="2.3"/></>,
  learn: <><path d="M2.5 9 12 4.5 21.5 9 12 13.500z"/><path d="M6.5 11.500V16c1.5 1.6 3.3 2.4 5.5 2.400s4-.8 5.5-2.400v-4.500M21.5 9v5.5"/></>,
  machine: <><rect x="4.5" y="8" width="15" height="11.5" rx="3"/><path d="M12 8V4.500M9 13v1.500M15 13v1.500M2 12.500v3M22 12.500v3"/><circle cx="12" cy="3.7" r=".8"/></>,
  /** Several people, one phone. */
  shared: <><rect x="8" y="3" width="8" height="18" rx="2"/><path d="M4.5 9.5 2 12l2.5 2.500M19.5 9.5 22 12l-2.5 2.500M11 18h2"/></>,
  race: <><path d="M5 21V4M5 4.500h14v9.500H5M12 4.500V14M5 9.200h14"/></>,
  clock: <><circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.500v4l2.7 1.700M9.5 2.500h5M12 2.500V6M18.5 6.500l1.3 1.3"/></>,
  cup: <><path d="M7 4h10v5.500a5 5 0 0 1-10 0zM7 5.500H3.500c0 3.3 1.3 5 3.8 5.300M17 5.500h3.500c0 3.3-1.3 5-3.8 5.300M12 14.500V18M8 20.500h8M9.5 18h5"/></>,
  retro: <><rect x="3" y="4" width="18" height="13" rx="2.5"/><path d="M8.5 20.500h7M7 8h3v3H7zM14 8h3"/></>,
  plug: <><path d="M8.5 3v5M15.5 3v5M6 8h12v3.500a6 6 0 0 1-12 0zM12 17.500V21"/></>,
  snake: <><path d="M4 19h9a3.5 3.5 0 0 0 0-7H9.500a3.5 3.5 0 0 1 0-7H18"/><circle cx="19" cy="5" r="1.5"/></>,
  maze: <><path d="M4 9V4h16v16H4v-6M9 20v-6h6M9 4v5h6v0"/></>,
  cut: <><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="1.5"/><path d="M3 21 21 3"/></>,
  scratch: <><circle cx="12" cy="12" r="3"/><path d="M4.5 12a7.5 7.5 0 0 1 12.8-5.300L19.5 9M19.5 4.500V9H15M19.5 12a7.5 7.5 0 0 1-12.8 5.300L4.5 15M4.5 19.500V15H9"/></>,
  aim: <><circle cx="12" cy="12" r="7"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/></>,
  home: <><path d="M3.5 11.5 12 4l8.5 7.500M6 9.500V20h12V9.500M10 20v-5.500h4V20"/></>,
} satisfies Record<string, ReactNode>
export type ModeIconName = keyof typeof DRAWINGS

export default function ModeIcon({ name }: { name: ModeIconName }) {
  return <svg className="mode-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{DRAWINGS[name]}</svg>
}
