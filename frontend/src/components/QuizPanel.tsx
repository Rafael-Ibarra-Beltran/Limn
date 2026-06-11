import { useState } from 'react';
import { CheckCircle2, XCircle, GraduationCap } from 'lucide-react';
import type { QuizQuestion } from '../types';
import { fetchQuiz } from '../lib/api';
import { useT } from '../i18n/useLang';

interface QuizPanelProps {
  timingsFile: string;
  level: string;
}

type Phase = 'idle' | 'loading' | 'error' | 'answering' | 'results';

// Quiz de comprensión al final del texto: se genera bajo demanda (el LLM puede
// tardar con modelos locales) y se cachea en el backend por texto.
export function QuizPanel({ timingsFile, level }: QuizPanelProps) {
  const t = useT();
  const [phase, setPhase] = useState<Phase>('idle');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [answers, setAnswers] = useState<(number | null)[]>([]);

  const start = () => {
    setPhase('loading');
    fetchQuiz(timingsFile, level)
      .then((qs) => {
        setQuestions(qs);
        setAnswers(qs.map(() => null));
        setPhase('answering');
      })
      .catch(() => setPhase('error'));
  };

  const allAnswered = answers.length > 0 && answers.every((a) => a !== null);
  const score = questions.reduce((n, q, i) => n + (answers[i] === q.answer ? 1 : 0), 0);

  const feedbackMsg = score === questions.length
    ? t('quiz.perfect')
    : score >= Math.ceil(questions.length / 2) ? t('quiz.good') : t('quiz.keep');

  return (
    <section style={{
      marginTop: '3rem',
      padding: '1.5rem',
      border: '1px solid var(--border)',
      borderRadius: '12px',
      background: 'var(--surface-1)',
      fontFamily: 'var(--font-ui)',
    }}>
      <h2 style={{
        display: 'flex', alignItems: 'center', gap: '0.5rem',
        margin: '0 0 1rem', fontSize: '1.05rem', fontWeight: 600, color: 'var(--text)',
      }}>
        <GraduationCap size={19} strokeWidth={1.75} style={{ color: 'var(--accent)' }} />
        {t('quiz.title')}
      </h2>

      {phase === 'idle' && (
        <button onClick={start} style={primaryBtn}>{t('quiz.start')}</button>
      )}
      {phase === 'loading' && (
        <p style={{ color: 'var(--text-muted)', margin: 0 }}>{t('quiz.loading')}</p>
      )}
      {phase === 'error' && (
        <p style={{ color: 'var(--text-muted)', margin: 0 }}>
          {t('quiz.error')}{' '}
          <button onClick={start} style={{ ...primaryBtn, padding: '0.25rem 0.6rem' }}>{t('quiz.retry')}</button>
        </p>
      )}

      {(phase === 'answering' || phase === 'results') && (
        <>
          <ol style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {questions.map((q, qi) => {
              const chosen = answers[qi];
              const showResult = phase === 'results';
              return (
                <li key={qi}>
                  <p style={{ margin: '0 0 0.5rem', fontWeight: 500, color: 'var(--text)' }}>
                    {qi + 1}. {q.q}
                  </p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    {q.options.map((opt, oi) => {
                      const isChosen = chosen === oi;
                      const isCorrect = q.answer === oi;
                      let border = 'var(--border)';
                      if (showResult && isCorrect) border = '#3fa66a';
                      else if (showResult && isChosen && !isCorrect) border = '#c75454';
                      else if (isChosen) border = 'var(--accent)';
                      return (
                        <label key={oi} style={{
                          display: 'flex', alignItems: 'center', gap: '0.5rem',
                          padding: '0.45rem 0.7rem', borderRadius: '8px',
                          border: `1px solid ${border}`,
                          cursor: showResult ? 'default' : 'pointer',
                          color: 'var(--text-2)', fontSize: '0.9rem',
                        }}>
                          <input
                            type="radio"
                            name={`quiz-q${qi}`}
                            checked={isChosen}
                            disabled={showResult}
                            onChange={() => {
                              setAnswers((prev) => prev.map((a, i) => (i === qi ? oi : a)));
                            }}
                          />
                          <span style={{ flex: 1 }}>{opt}</span>
                          {showResult && isCorrect && <CheckCircle2 size={16} style={{ color: '#3fa66a', flexShrink: 0 }} />}
                          {showResult && isChosen && !isCorrect && <XCircle size={16} style={{ color: '#c75454', flexShrink: 0 }} />}
                        </label>
                      );
                    })}
                  </div>
                  {showResult && q.explanation && (
                    <p style={{ margin: '0.5rem 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                      {q.explanation}
                    </p>
                  )}
                </li>
              );
            })}
          </ol>

          <div style={{ marginTop: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
            {phase === 'answering' && (
              <button onClick={() => setPhase('results')} disabled={!allAnswered}
                style={{ ...primaryBtn, opacity: allAnswered ? 1 : 0.5, cursor: allAnswered ? 'pointer' : 'default' }}>
                {t('quiz.check')}
              </button>
            )}
            {phase === 'results' && (
              <>
                <span style={{ fontWeight: 600, color: 'var(--text)' }}>
                  {score}/{questions.length} {t('quiz.correct')}
                </span>
                <span style={{ color: 'var(--text-2)', fontSize: '0.9rem' }}>{feedbackMsg}</span>
                <button
                  onClick={() => { setAnswers(questions.map(() => null)); setPhase('answering'); }}
                  style={{ ...primaryBtn, marginLeft: 'auto' }}
                >
                  {t('quiz.retry')}
                </button>
              </>
            )}
          </div>
        </>
      )}
    </section>
  );
}

const primaryBtn: React.CSSProperties = {
  padding: '0.45rem 0.9rem',
  borderRadius: '8px',
  border: '1px solid var(--accent)',
  background: 'transparent',
  color: 'var(--accent)',
  fontFamily: 'var(--font-ui)',
  fontSize: '0.85rem',
  fontWeight: 500,
  cursor: 'pointer',
};
