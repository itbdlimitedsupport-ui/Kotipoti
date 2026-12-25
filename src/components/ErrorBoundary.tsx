import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  title?: string;
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = { hasError: false, message: '' };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || 'Unexpected rendering error.' };
  }

  public componentDidCatch(_error: Error, _errorInfo: ErrorInfo): void {
    // Error handled cleanly inside UI boundary
  }

  private handleReset = (): void => {
    this.setState({ hasError: false, message: '' });
  };

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <section
          role="alert"
          className="mx-auto my-8 max-w-2xl border border-[#DFE3E8] bg-white p-8"
        >
          <p className="text-xs font-medium text-[#B42318]">View Recovery</p>
          <h2 className="mt-2 font-display text-2xl font-semibold text-[#11161C]">
            {this.props.title ?? 'This section encountered an issue'}
          </h2>
          <p className="mt-2 text-sm text-[#4E5B69]">{this.state.message}</p>
          <button
            type="button"
            onClick={this.handleReset}
            className="mt-5 inline-flex items-center border border-[#11161C] bg-[#11161C] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#232D38]"
          >
            Reload Section
          </button>
        </section>
      );
    }

    return this.props.children;
  }
}
