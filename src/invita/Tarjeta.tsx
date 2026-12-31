import type { Destino } from '../invitacion'

/** The card written for one person. The same one is seen while writing it and on arrival. */
export default function Tarjeta({ para, de, title: Title = 'p' }: { para: string; de: string; a?: Destino; title?: 'p' | 'h1' }) {
  return <div className="inv-card">
    <div className="inv-card-top"><img src="/brand/danz-flower.svg" alt="" width="34" height="34"/><span>Invitación personal</span></div>
    <Title className="inv-card-name">{para || 'Para ti'}</Title>
    <p className="inv-card-from">{de ? <><b>{de}</b> te invita a DANZ.</> : 'Te invitan a DANZ.'}</p>
  </div>
}
