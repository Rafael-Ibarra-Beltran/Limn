import { useEffect, useState } from 'react';
import type { LibraryEntry } from './types';
import { ReaderPage } from './pages/ReaderPage';
import { Dashboard } from './components/Dashboard';
import { LibrarySidebar } from './components/LibrarySidebar';
import { GeneratePanel } from './components/GeneratePanel';
import { SettingsPanel } from './components/SettingsPanel';
import { ConfirmModal } from './components/ConfirmModal';
import { Settings } from 'lucide-react';
import { VocabularyView } from './components/VocabularyView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { fetchLibraryIndex, deleteLibraryEntry } from './lib/api';
import { useTextStore } from './store/useTextStore';
import { useGameStore } from './store/useGameStore';
import { useLangStore, useT } from './i18n/useLang';

const SIDEBAR_KEY = 'limn.sidebarWidth';

export function App() {
  const t = useT();
  const { lang, setLang } = useLangStore();
  const [library, setLibrary] = useState<LibraryEntry[]>([]);
  const [selected, setSelected] = useState<LibraryEntry | null>(null);
  const [view, setView] = useState<'home' | 'reader' | 'vocab'>('home');
  const [loading, setLoading] = useState(true);
  const [showGenerate, setShowGenerate] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<LibraryEntry | null>(null);
  const [sidebarWidth, setSidebarWidth] = useState(() => {
    const saved = Number(localStorage.getItem(SIDEBAR_KEY));
    return saved >= 180 && saved <= 420 ? saved : 240;
  });
  // En pantallas chicas la sidebar arranca colapsada (riel) para dejar sitio a la lectura.
  const [collapsed, setCollapsed] = useState(() => window.innerWidth < 768);

  const { userTexts, load: loadTexts, loaded: textsLoaded, save: saveText, remove: removeText } = useTextStore();
  const { load: loadGame, loaded: gameLoaded } = useGameStore();

  useEffect(() => {
    if (!textsLoaded) loadTexts();
    if (!gameLoaded) loadGame();
    fetchLibraryIndex()
      .then(setLibrary)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  function setWidth(w: number) {
    setSidebarWidth(w);
    localStorage.setItem(SIDEBAR_KEY, String(w));
  }

  function openText(entry: LibraryEntry) {
    setSelected(entry);
    setView('reader');
  }

  function goHome() {
    setView('home');
  }

  function goVocab() {
    setView('vocab');
  }

  function handleGeneratedEntry(entry: LibraryEntry, text?: string) {
    saveText(entry, text ?? '');
    openText(entry);
  }

  function handleDelete(entry: LibraryEntry) {
    setPendingDelete(entry);
  }

  async function confirmDelete() {
    const entry = pendingDelete;
    if (!entry) return;
    setPendingDelete(null);
    if (entry.source === 'user') {
      await removeText(entry.id);
    } else {
      await deleteLibraryEntry(entry.id).catch((e) => console.error(e));
      setLibrary((prev) => prev.filter((e) => e.id !== entry.id));
    }
    if (selected?.id === entry.id) {
      setSelected(null);
      setView('home');
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: 'var(--bg)' }}>
      {/* Topbar */}
      <header className="topbar" style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 1.25rem',
        height: '60px',
        borderBottom: '1px solid var(--border)',
        flexShrink: 0,
      }}>
        <button
          onClick={goHome}
          title="Limn"
          style={{ display: 'flex', alignItems: 'center', gap: 0, background: 'none', border: 'none', cursor: 'pointer', padding: 0, height: '100%' }}
        >
          <img src="/logo.png" alt="Limn" style={{ height: '52px', width: 'auto', objectFit: 'contain', display: 'block' }} />
        </button>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
          {/* Toggle de idioma ES/EN */}
          <div style={{ display: 'flex', borderRadius: '6px', border: '1px solid var(--border)', overflow: 'hidden' }}>
            {(['es', 'en'] as const).map((l) => (
              <button
                key={l}
                onClick={() => setLang(l)}
                style={{
                  padding: '0.25rem 0.5rem',
                  border: 'none',
                  background: lang === l ? 'var(--accent-weak)' : 'transparent',
                  color: lang === l ? 'var(--accent)' : 'var(--text-muted)',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.7rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  textTransform: 'uppercase',
                }}
              >
                {l}
              </button>
            ))}
          </div>
          <button
            onClick={() => setShowSettings(true)}
            title={t('settings.title')}
            aria-label={t('settings.title')}
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              width: '32px', height: '32px', borderRadius: '7px',
              border: '1px solid var(--border)', background: 'transparent',
              color: 'var(--text-2)', cursor: 'pointer', transition: 'border-color 120ms, color 120ms',
            }}
            onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.color = 'var(--accent)'; }}
            onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--text-2)'; }}
          >
            <Settings size={16} strokeWidth={1.75} />
          </button>
          <button
            onClick={() => setShowGenerate(true)}
            style={{
              display: 'flex', alignItems: 'center', gap: '0.4rem',
              padding: '0.35rem 0.85rem', borderRadius: '7px',
              border: '1px solid var(--border)', background: 'transparent',
              color: 'var(--text-2)', fontFamily: 'var(--font-ui)', fontSize: '0.875rem',
              fontWeight: 500, cursor: 'pointer', transition: 'border-color 120ms, color 120ms',
            }}
            onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.color = 'var(--accent)'; }}
            onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--text-2)'; }}
          >
            <span style={{ fontSize: '1rem', lineHeight: 1 }}>＋</span>
            {t('app.new')}
          </button>
        </div>
      </header>

      {/* Main */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden', position: 'relative' }}>
        <LibrarySidebar
          library={library}
          userTexts={userTexts}
          selectedId={selected?.id ?? null}
          loading={loading}
          width={sidebarWidth}
          collapsed={collapsed}
          onSelect={openText}
          onDelete={handleDelete}
          onHome={goHome}
          onVocab={goVocab}
          onWidthChange={setWidth}
          onToggleCollapse={() => setCollapsed((c) => !c)}
        />

        <main style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <ErrorBoundary>
          {view === 'reader' && selected ? (
            <ReaderPage
              key={selected.id}
              entryId={selected.id}
              title={selected.title}
              level={selected.level}
              audioFile={selected.audioFile}
              timingsFile={selected.timingsFile}
              keyWords={selected.keyWords}
              onBack={goHome}
            />
          ) : view === 'vocab' ? (
            <VocabularyView />
          ) : (
            <Dashboard
              library={library}
              userTexts={userTexts}
              onSelect={openText}
              onDelete={handleDelete}
              onGenerate={() => setShowGenerate(true)}
              onVocab={goVocab}
            />
          )}
          </ErrorBoundary>
        </main>
      </div>

      {showGenerate && (
        <GeneratePanel
          onOpen={handleGeneratedEntry}
          onClose={() => setShowGenerate(false)}
          onOpenSettings={() => { setShowGenerate(false); setShowSettings(true); }}
        />
      )}
      {showSettings && <SettingsPanel onClose={() => setShowSettings(false)} />}
      {pendingDelete && (
        <ConfirmModal
          title={t('confirm.deleteTitle')}
          highlight={pendingDelete.title}
          message={t('confirm.deleteBody')}
          confirmLabel={t('common.delete')}
          danger
          onConfirm={confirmDelete}
          onCancel={() => setPendingDelete(null)}
        />
      )}
    </div>
  );
}
