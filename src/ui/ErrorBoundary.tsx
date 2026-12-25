import { Component, type ReactNode } from 'react'
import './errorBoundary.css'

type Props = { children: ReactNode; resetKey?: string; backLabel?: string; onBack?: () => void }

/** Keeps the rest of the app usable when one screen fails, instead of leaving a blank page. */
export default class ErrorBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() { return { failed: true } }

  componentDidCatch(error: unknown) {
    // React swallows caught errors; hand them to the global handler so monitoring still sees them.
    if (typeof window.reportError === 'function') window.reportError(error)
  }

  componentDidUpdate(previous: Props) {
    if (this.state.failed && previous.resetKey !== this.props.resetKey) this.setState({ failed: false })
  }

  render() {
    if (!this.state.failed) return this.props.children
    const { onBack, backLabel } = this.props
    return <section className="content error-screen" role="alert">
      <div className="eyebrow">DANZ COLLECTIVE / PAUSA TÉCNICA</div>
      <h1>Se ha ido la luz.</h1>
      <p>Esta pantalla ha fallado. Lo que ya estaba guardado sigue en su sitio.</p>
      <div className="error-screen-actions">
        <button type="button" className="primary-btn" onClick={() => window.location.reload()}>VOLVER A CARGAR</button>
        {onBack && <button type="button" className="outline-btn" onClick={onBack}>{backLabel}</button>}
      </div>
    </section>
  }
}
