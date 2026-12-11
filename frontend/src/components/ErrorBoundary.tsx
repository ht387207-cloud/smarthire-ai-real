import React from 'react'

interface State { hasError: boolean; error: Error | null }

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, error: null }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('[ErrorBoundary]', error, info)
  }

  handleGoHome = () => {
    // Clear everything and start fresh
    localStorage.removeItem('smarthire_token')
    localStorage.removeItem('smarthire_user')
    this.setState({ hasError: false, error: null })
    window.location.href = '/login'
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-8 text-center">
          <div className="bg-white border border-rose-200 rounded-2xl p-8 max-w-md shadow-sm">
            <h2 className="text-xl font-bold text-rose-600 mb-2">Something went wrong</h2>
            <p className="text-sm text-slate-400 mb-1 font-mono bg-slate-50 p-2 rounded text-left break-all">
              {this.state.error?.message ?? 'Unexpected error'}
            </p>
            <p className="text-xs text-slate-400 mt-3 mb-4">Click below to sign in again.</p>
            <button
              onClick={this.handleGoHome}
              className="px-5 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700"
            >
              Go to Login
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

export default ErrorBoundary
