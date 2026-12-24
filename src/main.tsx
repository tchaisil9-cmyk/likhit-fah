import React from 'react';
import ReactDOM from 'react-dom/client';
import './styles/theme.css';
import './styles/animations.css';
import './styles/app.css';
import { App } from './App';
import { Sentry, initSentry } from './utils/sentry';

initSentry();

const ErrorFallback: React.FC = () => (
  <main
    style={{
      minHeight: '100dvh',
      display: 'grid',
      placeItems: 'center',
      padding: '1.5rem',
      background: 'var(--bg-canvas, #f2ead8)',
      color: 'var(--text-primary, #211912)',
      fontFamily: 'var(--font-thai, system-ui, sans-serif)',
      textAlign: 'center',
    }}
  >
    <div
      style={{
        maxWidth: 420,
        background: 'var(--bg-surface-elevated, #fffcf4)',
        border: '1px solid var(--border-gold, rgba(164,122,42,0.5))',
        borderRadius: 18,
        padding: '1.5rem',
        boxShadow: '0 12px 32px rgba(0,0,0,0.14)',
      }}
    >
      <h1 style={{ margin: '0 0 0.4rem', fontSize: '1.25rem', color: 'var(--accent-cinnabar, #b22b22)' }}>
        เกิดเหตุขัดข้องชั่วคราว
      </h1>
      <p style={{ margin: '0 0 1rem', fontSize: '0.92rem', lineHeight: 1.6 }}>
        ระบบได้ส่งรายงานข้อผิดพลาดให้ผู้พัฒนาตรวจสอบแล้ว ข้อมูลเซฟของคุณยังปลอดภัยอยู่ในเครื่อง
      </p>
      <button
        type="button"
        className="tm-btn tm-btn-primary tm-btn-block"
        onClick={() => window.location.reload()}
      >
        โหลดหน้าเกมใหม่
      </button>
    </div>
  </main>
);

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Sentry.ErrorBoundary fallback={<ErrorFallback />}>
      <App />
    </Sentry.ErrorBoundary>
  </React.StrictMode>,
);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // Non-fatal: app still runs normally without SW
    });
  });
}
