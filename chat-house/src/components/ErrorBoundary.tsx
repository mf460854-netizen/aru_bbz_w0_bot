import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  isFirestoreError: boolean;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '', isFirestoreError: false };
  }

  static getDerivedStateFromError(err: Error): ErrorBoundaryState {
    let message = err.message || 'An unexpected error occurred.';
    let isFirestoreError = false;
    try {
      const parsed = JSON.parse(message);
      if (parsed && typeof parsed.operationType === 'string' && typeof parsed.error === 'string') {
        isFirestoreError = true;
        message = `Database ${parsed.operationType} failed: ${parsed.error}`;
      }
    } catch {
      // Plain error message
    }
    return { hasError: true, message, isFirestoreError };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
          <div className="w-12 h-12 rounded-2xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center mb-4">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-semibold">
            {this.state.isFirestoreError ? 'Connection or Permission Issue' : 'Something went wrong'}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 max-w-md break-words">
            {this.state.message}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium rounded-lg inline-flex items-center gap-2 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            Reload Chat House
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
