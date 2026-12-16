import React, { type ErrorInfo, type ReactNode } from 'react'
import i18n from '../i18n'

type Props = { children: ReactNode }

type State = { error: Error | null }

export class ErrorBoundary extends React.Component<Props, State> {
  override state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[Subtally render]', error, info.componentStack)
  }

  override render(): ReactNode {
    if (this.state.error) {
      return (
        <div
          dir={document.documentElement.dir === 'ltr' ? 'ltr' : 'rtl'}
          className="row min-h-full col row-center-x gap-s16 bg-page p-s32 center-text"
        >
          <p className="fs-18 fw-600">{i18n.t('errorBoundary.title')}</p>
          <p className="max-w-md fs-14 leading-relaxed">{i18n.t('errorBoundary.hint')}</p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => window.location.reload()}
          >
            {i18n.t('errorBoundary.reload')}
          </button>
        </div>
      )
    }
    return this.props.children
  }
}
