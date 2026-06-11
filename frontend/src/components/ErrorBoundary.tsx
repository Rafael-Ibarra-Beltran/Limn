import { Component, type ReactNode } from 'react';
import { useT } from '../i18n/useLang';

// Límite de errores de render: evita que un fallo (p.ej. timings corruptos)
// deje toda la app en blanco. Class component porque React no ofrece
// equivalente con hooks.

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: unknown, info: unknown) {
    console.error('ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return <ErrorFallback onRetry={() => this.setState({ hasError: false })} />;
    }
    return this.props.children;
  }
}

function ErrorFallback({ onRetry }: { onRetry: () => void }) {
  const t = useT();
  return (
    <div style={{
      display: 'flex', flex: 1, flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center', gap: '0.75rem',
      padding: '2rem', textAlign: 'center',
    }}>
      <h2 style={{ fontFamily: 'var(--font-ui)', fontSize: '1.1rem', fontWeight: 600, color: 'var(--text)', margin: 0 }}>
        {t('error.title')}
      </h2>
      <p style={{ color: 'var(--text-2)', fontSize: '0.875rem', margin: 0, maxWidth: '380px' }}>
        {t('error.body')}
      </p>
      <button
        onClick={onRetry}
        style={{
          marginTop: '0.5rem', padding: '0.4rem 0.9rem', borderRadius: '7px',
          border: '1px solid var(--border)', background: 'transparent',
          color: 'var(--text-2)', fontFamily: 'var(--font-ui)', fontSize: '0.8125rem',
          fontWeight: 500, cursor: 'pointer', transition: 'border-color 120ms, color 120ms',
        }}
        onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.color = 'var(--accent)'; }}
        onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--text-2)'; }}
      >
        {t('error.retry')}
      </button>
    </div>
  );
}
