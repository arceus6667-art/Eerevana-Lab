import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode; scopeLabel?: string },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode; scopeLabel?: string }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Eerevna Labs ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="mx-auto my-16 max-w-xl border border-[#E2DFD7] bg-white p-8 text-[#0F172A]"
        >
          <div className="flex items-center gap-3 text-[#B91C1C]">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <h2 className="font-editorial text-xl font-medium">
              {this.props.scopeLabel || 'Workspace'} Interrupted
            </h2>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-[#475569]">
            {this.state.message}
          </p>
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false, message: '' });
              window.location.reload();
            }}
            className="mt-6 inline-flex items-center gap-2 bg-[#0C1427] px-4 py-2 text-sm font-medium text-[#FAF9F6] transition-colors hover:bg-[#14203B]"
          >
            <RotateCcw className="h-4 w-4" />
            Reload Page
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
