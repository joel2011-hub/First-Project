import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

function parseErrorMessage(error: Error): string {
  try {
    const parsed = JSON.parse(error.message) as { error?: string; operationType?: string; path?: string };
    if (parsed && parsed.error) {
      if (parsed.error.toLowerCase().includes('quota exceeded')) {
        return 'Database daily free quota was reached. Access resets tomorrow.';
      }
      if (parsed.error.toLowerCase().includes('permission') || parsed.error.toLowerCase().includes('insufficient')) {
        return `Permission check blocked an action${parsed.path ? ` (${parsed.path})` : ''}. Please sign out and sign back in or ask Joel to verify your access.`;
      }
      return parsed.error;
    }
  } catch {
    // Plain non-JSON error
  }
  return error.message || 'An unexpected application error occurred.';
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: parseErrorMessage(error),
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="ambient-canvas min-h-screen flex items-center justify-center p-6">
          <div className="glass-panel max-w-md w-full rounded-3xl p-8 text-center space-y-5">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 border border-red-200 text-red-600">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <div className="space-y-2">
              <h1 className="font-display text-xl font-bold text-slate-950">
                Something went wrong
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                {this.state.message}
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Reload App</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
