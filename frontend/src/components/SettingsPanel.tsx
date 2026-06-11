import { useEffect, useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { getAiConfig, saveAiConfig, testAiConfig, fetchOllamaModels } from '../lib/api';
import type { AiProvider, AiConfigInfo } from '../lib/api';
import { useT } from '../i18n/useLang';

type Props = { onClose: () => void };

const PROVIDERS: AiProvider[] = ['ollama', 'openai', 'anthropic', 'gemini', 'deepseek', 'groq', 'custom'];

// Sugerencias de modelo por proveedor (el usuario puede escribir cualquiera)
const MODEL_HINTS: Record<AiProvider, string> = {
  openai: 'gpt-5-mini',
  anthropic: 'claude-haiku-4-5',
  gemini: 'gemini-2.0-flash',
  deepseek: 'deepseek-chat',
  groq: 'llama-3.3-70b-versatile',
  ollama: 'phi4:14b',
  custom: '',
};

export function SettingsPanel({ onClose }: Props) {
  const t = useT();
  const [info, setInfo] = useState<AiConfigInfo | null>(null);
  const [provider, setProvider] = useState<AiProvider>('ollama');
  const [model, setModel] = useState('');
  const [baseUrl, setBaseUrl] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [ollamaModels, setOllamaModels] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; msg: string } | null>(null);

  useEffect(() => {
    getAiConfig().then((cfg) => {
      setInfo(cfg);
      setProvider(cfg.provider);
      setModel(cfg.model);
      setBaseUrl(cfg.baseUrl);
    }).catch((e) => console.warn('getAiConfig:', e));
    fetchOllamaModels().then(setOllamaModels);
  }, []);

  // Al cambiar de proveedor, propone su baseUrl por defecto
  function changeProvider(p: AiProvider) {
    setProvider(p);
    setResult(null);
    if (info) setBaseUrl(info.presets[p]?.baseUrl ?? '');
    if (p === 'ollama' && ollamaModels.length > 0) setModel(ollamaModels[0]);
    else setModel('');
  }

  const needsKey = provider !== 'ollama';
  const hasStoredKey = info !== null && info.apiKeyMasked !== '' && info.provider === provider;

  async function handleSave(thenTest: boolean) {
    if (!model.trim()) return;
    setBusy(true);
    setResult(null);
    try {
      await saveAiConfig({ provider, baseUrl, model: model.trim(), apiKey: apiKey.trim() });
      if (thenTest) {
        const res = await testAiConfig();
        setResult(res.ok
          ? { ok: true, msg: t('settings.testOk') }
          : { ok: false, msg: res.error ?? 'Error' });
      } else {
        setResult({ ok: true, msg: t('settings.saved') });
      }
      setApiKey('');
      const cfg = await getAiConfig();
      setInfo(cfg);
    } catch (e) {
      setResult({ ok: false, msg: e instanceof Error ? e.message : String(e) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      style={{
        position: 'fixed', inset: 0, zIndex: 50,
        display: 'flex', alignItems: 'flex-start', justifyContent: 'flex-end',
        background: 'rgba(0,0,0,0.55)',
      }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="side-panel" style={{
        width: '480px', maxWidth: '100vw', height: '100%',
        background: 'var(--surface-1)', borderLeft: '1px solid var(--border)',
        display: 'flex', flexDirection: 'column', overflow: 'hidden',
      }}>
        {/* Header */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '0 1.5rem', height: '48px', borderBottom: '1px solid var(--border)', flexShrink: 0,
        }}>
          <span style={{ fontFamily: 'var(--font-ui)', fontWeight: 600, fontSize: '0.9375rem' }}>
            {t('settings.title')}
          </span>
          <button
            onClick={onClose}
            aria-label={t('common.close')}
            style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '4px', fontSize: '1.1rem', lineHeight: 1, borderRadius: '4px' }}
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-2)', lineHeight: 1.6 }}>
            {t('settings.intro')}
          </p>

          {/* Proveedor */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <label style={labelStyle}>{t('settings.provider')}</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              {PROVIDERS.map((p) => (
                <button
                  key={p}
                  onClick={() => changeProvider(p)}
                  disabled={busy}
                  style={{
                    padding: '0.35rem 0.75rem', borderRadius: '6px',
                    border: `1px solid ${provider === p ? 'var(--accent)' : 'var(--border)'}`,
                    background: provider === p ? 'var(--accent-weak)' : 'transparent',
                    color: provider === p ? 'var(--accent)' : 'var(--text-2)',
                    fontFamily: 'var(--font-ui)', fontSize: '0.8125rem', fontWeight: 500,
                    cursor: busy ? 'not-allowed' : 'pointer',
                  }}
                >
                  {p === 'custom' ? t('settings.custom') : info?.presets[p]?.label ?? p}
                </button>
              ))}
            </div>
            {provider === 'ollama' && (
              <span style={{ fontSize: '0.78rem', color: ollamaModels.length ? 'var(--text-muted)' : '#f87171' }}>
                {ollamaModels.length ? t('settings.ollamaDetected') : t('settings.ollamaNotRunning')}
              </span>
            )}
          </div>

          {/* Modelo */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <label style={labelStyle}>{t('settings.model')}</label>
            <input
              type="text"
              value={model}
              onChange={(e) => { setModel(e.target.value); setResult(null); }}
              placeholder={MODEL_HINTS[provider] || 'model-name'}
              disabled={busy}
              list={provider === 'ollama' ? 'ollama-models' : undefined}
              style={inputStyle}
            />
            {provider === 'ollama' && (
              <datalist id="ollama-models">
                {ollamaModels.map((m) => <option key={m} value={m} />)}
              </datalist>
            )}
          </div>

          {/* API key */}
          {needsKey && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <label style={labelStyle}>{t('settings.apiKey')}</label>
              <input
                type="password"
                value={apiKey}
                onChange={(e) => { setApiKey(e.target.value); setResult(null); }}
                placeholder={hasStoredKey ? `${t('settings.keyKept')} (${info.apiKeyMasked})` : 'sk-…'}
                disabled={busy}
                autoComplete="off"
                style={inputStyle}
              />
            </div>
          )}

          {/* Base URL: editable en todos los proveedores (viene prellenada con el preset),
              por si el endpoint cambia. Gemini usa su API nativa, sin URL configurable. */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <label style={labelStyle}>{t('settings.baseUrl')}</label>
            <input
              type="text"
              value={provider === 'gemini' ? t('settings.geminiNative') : baseUrl}
              onChange={(e) => { setBaseUrl(e.target.value); setResult(null); }}
              disabled={busy || provider === 'gemini'}
              placeholder={info?.presets[provider]?.baseUrl || 'https://…/v1'}
              style={{ ...inputStyle, color: provider === 'gemini' ? 'var(--text-muted)' : 'var(--text)' }}
            />
            {provider !== 'gemini' && provider !== 'custom' && (
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                {t('settings.baseUrlHint')}
              </span>
            )}
          </div>

          {info?.source === 'env' && (
            <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              {t('settings.envNote')}
            </p>
          )}

          {result && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: '0.5rem',
              fontSize: '0.875rem', padding: '0.75rem 1rem', borderRadius: '6px',
              color: result.ok ? '#4ade80' : '#f87171',
              background: result.ok ? 'rgba(74,222,128,0.08)' : 'rgba(248,113,113,0.08)',
              border: `1px solid ${result.ok ? 'rgba(74,222,128,0.2)' : 'rgba(248,113,113,0.2)'}`,
            }}>
              {result.ok ? <CheckCircle2 size={16} /> : <XCircle size={16} style={{ flexShrink: 0 }} />}
              <span style={{ wordBreak: 'break-word' }}>{result.msg}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{ padding: '1rem 1.5rem', borderTop: '1px solid var(--border)', flexShrink: 0, display: 'flex', gap: '0.75rem' }}>
          <button
            onClick={() => handleSave(true)}
            disabled={busy || !model.trim()}
            style={{ ...footerBtn, background: 'transparent', border: '1px solid var(--border)', color: busy || !model.trim() ? 'var(--text-muted)' : 'var(--text-2)', cursor: busy || !model.trim() ? 'not-allowed' : 'pointer' }}
          >
            {busy ? t('settings.testing') : t('settings.test')}
          </button>
          <button
            onClick={() => handleSave(false)}
            disabled={busy || !model.trim()}
            style={{
              ...footerBtn,
              border: 'none',
              background: busy || !model.trim() ? 'var(--border-strong)' : 'var(--accent)',
              color: busy || !model.trim() ? 'var(--text-muted)' : '#fff',
              cursor: busy || !model.trim() ? 'not-allowed' : 'pointer',
            }}
          >
            {t('settings.save')}
          </button>
        </div>
      </div>
    </div>
  );
}

const labelStyle: React.CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: '0.75rem',
  fontWeight: 600,
  letterSpacing: '0.04em',
  textTransform: 'uppercase',
  color: 'var(--text-muted)',
};

const inputStyle: React.CSSProperties = {
  background: 'var(--surface-2)',
  border: '1px solid var(--border)',
  borderRadius: '7px',
  padding: '0.5rem 0.75rem',
  color: 'var(--text)',
  fontFamily: 'var(--font-ui)',
  fontSize: '0.9375rem',
  outline: 'none',
  width: '100%',
};

const footerBtn: React.CSSProperties = {
  flex: 1,
  padding: '0.6rem 1.25rem',
  borderRadius: '7px',
  fontFamily: 'var(--font-ui)',
  fontWeight: 600,
  fontSize: '0.9375rem',
  transition: 'background 120ms',
};
