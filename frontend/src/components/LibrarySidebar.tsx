import { useRef, useState } from 'react';
import { Home, BookMarked, Trash2, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import type { LibraryEntry } from '../types';
import { useT } from '../i18n/useLang';

type Props = {
  library: LibraryEntry[];
  userTexts: LibraryEntry[];
  selectedId: string | null;
  loading: boolean;
  width: number;
  collapsed: boolean;
  onSelect: (entry: LibraryEntry) => void;
  onDelete: (entry: LibraryEntry) => void;
  onHome: () => void;
  onVocab: () => void;
  onWidthChange: (w: number) => void;
  onToggleCollapse: () => void;
};

const MIN_W = 180;
const MAX_W = 420;

export function LibrarySidebar({
  library, userTexts, selectedId, loading, width, collapsed,
  onSelect, onDelete, onHome, onVocab, onWidthChange, onToggleCollapse,
}: Props) {
  const t = useT();
  const draggingRef = useRef(false);
  // Todos los textos juntos en "Mis textos" (la biblioteca semilla ya no se separa).
  const allTexts = [...userTexts, ...library];

  function startResize(e: React.MouseEvent) {
    e.preventDefault();
    draggingRef.current = true;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';

    const onMove = (ev: MouseEvent) => {
      if (!draggingRef.current) return;
      const w = Math.max(MIN_W, Math.min(MAX_W, ev.clientX));
      onWidthChange(w);
    };
    const onUp = () => {
      draggingRef.current = false;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }

  if (collapsed) {
    // Riel delgado (ancho de icono) con accesos rápidos.
    return (
      <aside
        style={{
          width: '48px',
          flexShrink: 0,
          background: 'var(--surface-1)',
          borderRight: '1px solid var(--border)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '0.25rem',
          padding: '0.5rem 0',
        }}
      >
        <button onClick={onToggleCollapse} style={railBtn} title={t('sidebar.show')} aria-label={t('sidebar.show')}>
          <PanelLeftOpen size={18} strokeWidth={1.5} />
        </button>
        <button onClick={onHome} style={railBtn} title={t('nav.home')} aria-label={t('nav.home')}>
          <Home size={18} strokeWidth={1.6} />
        </button>
        <button onClick={onVocab} style={railBtn} title={t('nav.vocab')} aria-label={t('nav.vocab')}>
          <BookMarked size={18} strokeWidth={1.6} />
        </button>
      </aside>
    );
  }

  return (
    <aside
      style={{
        width: `${width}px`,
        flexShrink: 0,
        position: 'relative',
        background: 'var(--surface-1)',
        borderRight: '1px solid var(--border)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      {/* Cabecera de la barra */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem 0.5rem 0.75rem 1rem', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
          <button onClick={onHome} style={navBtnStyle} title={t('nav.home')}>
            <Home size={15} strokeWidth={1.6} /> {t('nav.home')}
          </button>
          <button onClick={onVocab} style={navBtnStyle} title={t('nav.vocab')}>
            <BookMarked size={15} strokeWidth={1.6} /> {t('nav.vocab')}
          </button>
        </div>
        <button onClick={onToggleCollapse} style={iconBtn} title={t('sidebar.hide')} aria-label={t('sidebar.hide')}>
          <PanelLeftClose size={16} strokeWidth={1.5} />
        </button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '1rem 0', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <Section label={t('sidebar.myTexts')}>
          {loading && allTexts.length === 0 && <Muted>{t('sidebar.loading')}</Muted>}
          {!loading && allTexts.length === 0 && <Muted>{t('sidebar.empty')}</Muted>}
          {allTexts.map((entry) => (
            <SidebarItem key={entry.id} entry={entry} active={selectedId === entry.id} onSelect={onSelect} onDelete={onDelete} />
          ))}
        </Section>
      </div>

      {/* Manija de redimensionado */}
      <div
        onMouseDown={startResize}
        style={{
          position: 'absolute',
          top: 0,
          right: 0,
          width: '5px',
          height: '100%',
          cursor: 'col-resize',
        }}
        onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--accent-weak)'; }}
        onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
      />
    </aside>
  );
}

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div style={{
        fontFamily: 'var(--font-mono)',
        fontSize: '0.7rem',
        fontWeight: 600,
        letterSpacing: '0.05em',
        textTransform: 'uppercase',
        color: 'var(--text-muted)',
        padding: '0 1rem',
        marginBottom: '0.375rem',
      }}>
        {label}
      </div>
      {children}
    </div>
  );
}

function Muted({ children }: { children: React.ReactNode }) {
  return <div style={{ padding: '0 1rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>{children}</div>;
}

function SidebarItem({ entry, active, onSelect, onDelete }: {
  entry: LibraryEntry; active: boolean; onSelect: (e: LibraryEntry) => void; onDelete: (e: LibraryEntry) => void;
}) {
  const t = useT();
  const [hover, setHover] = useState(false);
  return (
    <div
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        display: 'flex',
        alignItems: 'center',
        background: active ? 'var(--accent-weak)' : 'transparent',
        borderLeft: active ? '2px solid var(--accent)' : '2px solid transparent',
      }}
    >
      <button
        onClick={() => onSelect(entry)}
        style={{
          flex: 1,
          minWidth: 0,
          textAlign: 'left',
          padding: '0.5rem 0.5rem 0.5rem 1rem',
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          color: active ? 'var(--text)' : 'var(--text-2)',
        }}
      >
        <div style={{ fontSize: '0.875rem', fontWeight: 500, marginBottom: '2px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {entry.title}
        </div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--text-muted)' }}>
          {entry.level}{entry.source === 'user' ? ` · ${t('common.mine')}` : ''}
        </div>
      </button>
      <button
        onClick={(e) => { e.stopPropagation(); onDelete(entry); }}
        title={t('common.deleteText')}
        aria-label={t('common.deleteText')}
        style={{
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '30px',
          height: '30px',
          marginRight: '4px',
          background: 'none',
          border: 'none',
          borderRadius: '6px',
          cursor: 'pointer',
          color: 'var(--text-muted)',
          opacity: hover ? 1 : 0,
          transition: 'opacity 120ms, color 120ms',
        }}
        onMouseEnter={(e) => { e.currentTarget.style.color = '#f87171'; }}
        onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--text-muted)'; }}
      >
        <Trash2 size={14} strokeWidth={1.6} />
      </button>
    </div>
  );
}

const navBtnStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '0.4rem',
  padding: '0.3rem 0.6rem',
  borderRadius: '6px',
  border: 'none',
  background: 'none',
  color: 'var(--text-2)',
  fontFamily: 'var(--font-ui)',
  fontSize: '0.8125rem',
  fontWeight: 500,
  cursor: 'pointer',
};

const railBtn: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: '34px',
  height: '34px',
  borderRadius: '7px',
  border: 'none',
  background: 'none',
  color: 'var(--text-2)',
  cursor: 'pointer',
};

const iconBtn: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: '30px',
  height: '30px',
  borderRadius: '6px',
  border: 'none',
  background: 'none',
  color: 'var(--text-muted)',
  cursor: 'pointer',
};
