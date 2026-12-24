import { Component, type ErrorInfo, type ReactNode } from 'react';
import { STRINGS, type Lang } from '@/strings';
import { PanelOrnaments } from '@/ui/Ornaments';

interface ErrorBoundaryProps {
  lang: Lang;
  onRestart: () => void;
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  public state: ErrorBoundaryState = { hasError: false };

  public static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  public componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Handled gracefully with warm recovery screen
  }

  public render() {
    if (!this.state.hasError) {
      return this.props.children;
    }
    const copy = STRINGS[this.props.lang].error;
    return (
      <main
        className="loading-screen"
        style={{ padding: '24px', textAlign: 'center' }}
      >
        <div
          className="paper-panel"
          style={{
            maxWidth: '400px',
            padding: '32px 24px',
          }}
        >
          <PanelOrnaments />
          <h1
            style={{
              margin: '0 0 10px',
              fontFamily: 'var(--font-display-zh)',
              fontSize: '1.8rem',
              fontWeight: 400,
              color: 'var(--crimson)',
            }}
          >
            {copy.title}
          </h1>
          <p style={{ margin: '0 0 20px', lineHeight: 1.55, color: 'var(--ink)' }}>
            {copy.body}
          </p>
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              this.setState({ hasError: false });
              this.props.onRestart();
            }}
          >
            {copy.restart}
          </button>
        </div>
      </main>
    );
  }
}
