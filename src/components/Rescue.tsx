import { Component, type ReactNode } from 'react';

/** If a page ever breaks, this stands in its place with a way out, and not an empty screen. */
export class Rescue extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError() { return { broken: true }; }
  render() {
    if (!this.state.broken) return this.props.children;
    // Forgetting which page was open makes the app start on the street again.
    const again = () => { try { sessionStorage.removeItem('hearthmade.tab'); } catch { /* blocked here */ } location.reload(); };
    return <div className="opening stuck" role="alert"><b>Something went wrong.</b><p>Your saved projects are still here.</p><button type="button" className="main" onClick={again}>Open the app again</button></div>;
  }
}
