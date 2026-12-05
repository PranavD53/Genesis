import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RotateCcw, Home } from 'lucide-react';

interface Props {
  children: ReactNode;
  /** Shown instead of the full-page error screen, for a part of the page that can fail on its own. */
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Genesis Application Error Boundary caught:', error, errorInfo);
    this.setState({ error, errorInfo });
  }

  private handleReset = () => {
    window.location.href = window.location.origin;
  };

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback !== undefined) return this.props.fallback;
      return (
        <div className="min-h-screen bg-canvas text-ink flex flex-col items-center justify-center p-6 text-center">
          <div className="max-w-md w-full p-8 rounded-3xl bg-surface border border-negative/30 shadow-2xl space-y-6">
            <div className="w-14 h-14 mx-auto rounded-full bg-negative/10 border border-negative/20 flex items-center justify-center text-negative">
              <AlertTriangle className="w-7 h-7" />
            </div>

            <div className="space-y-2">
              <span className="text-xs text-negative font-bold">
                Application state recovery
              </span>
              <h2 className="font-display text-xl font-bold text-ink tracking-tight">
                Something went wrong
              </h2>
              <p className="text-sm text-muted leading-relaxed">
                {this.state.error?.message || 'An unexpected rendering error occurred. You can safely reset back to the Genesis workspace.'}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                onClick={this.handleReset}
                className="flex-1 py-3 px-4 rounded-xl text-sm font-bold bg-brand text-on-brand hover:bg-brand-hover transition-all flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                Reload Genesis
              </button>
              <button
                onClick={() => {
                  window.location.hash = '';
                  this.setState({ hasError: false, error: null, errorInfo: null });
                }}
                className="py-3 px-4 rounded-xl text-sm font-medium text-muted bg-ink/5 hover:bg-ink/10 border border-ink/10 transition-colors flex items-center justify-center gap-2"
              >
                <Home className="w-4 h-4" />
                Retry
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
