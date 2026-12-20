import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    let message = 'An unexpected error occurred. Please reload the page.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed?.error) message = parsed.error;
    } catch {
      if (error.message) message = error.message;
    }
    return { hasError: true, message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F5F6F8] text-[#17202E] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#E5E8EE] p-8 rounded-lg">
            <h1 className="font-display text-2xl font-semibold tracking-tight mb-3">
              Something interrupted this view
            </h1>
            <p className="text-sm text-[#647082] leading-relaxed mb-6">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-[#1F4E79] text-white text-sm font-medium rounded-md hover:bg-[#173B5C] transition-colors"
            >
              Reload EABAY LUCKY
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
