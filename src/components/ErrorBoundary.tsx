import { Component, type ReactNode } from 'react'
import ErrorBanner from './ErrorBanner'

interface Props {
  children: ReactNode
}

interface State {
  error: Error | null
}

/**
 * Last line of defence: if any view throws, show a friendly recovery
 * screen instead of a white page. Retry clears the error and re-renders.
 */
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  render() {
    if (this.state.error) {
      return (
        <div className="mx-auto max-w-6xl px-6 py-8">
          <ErrorBanner
            message="Something went wrong rendering this view — the rest of the app is fine."
            onRetry={() => this.setState({ error: null })}
          />
        </div>
      )
    }
    return this.props.children
  }
}