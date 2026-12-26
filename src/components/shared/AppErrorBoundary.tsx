import { Component, type ErrorInfo, type ReactNode } from "react";
import { logLmsError } from "../../lib/logger";

type Props = { children: ReactNode };
type State = { failed: boolean; errorId: string };

export class AppErrorBoundary extends Component<Props, State> {
  state: State = { failed: false, errorId: "" };

  static getDerivedStateFromError(): State {
    return { failed: true, errorId: `ERR-${Date.now().toString(36).toUpperCase()}` };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    logLmsError("REACT_RENDER_FAILURE", error, {
      componentStack: info.componentStack?.slice(0, 500) ?? "unavailable",
    });
  }

  private recover = () => {
    this.setState({ failed: false, errorId: "" });
  };

  render() {
    if (this.state.failed) {
      return (
        <main className="app-error-screen" role="alert">
          <section className="app-error-card">
            <span className="app-error-eyebrow">APPLICATION ERROR</span>
            <h1>Something went wrong</h1>
            <p>The application encountered an unexpected problem. Your previously saved data has not been intentionally cleared.</p>
            <code>{this.state.errorId}</code>
            <div className="app-error-actions">
              <button className="button primary" onClick={this.recover}>Try again</button>
              <button className="button secondary" onClick={() => window.location.reload()}>Reload application</button>
            </div>
          </section>
        </main>
      );
    }
    return this.props.children;
  }
}
