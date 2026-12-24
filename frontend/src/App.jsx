import { useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { checkBackendHealth } from './api/axiosClient';

function HomePage() {
  const [status, setStatus] = useState('checking');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    checkBackendHealth()
      .then((data) => {
        if (active) {
          setStatus(data?.status || 'UP');
          setError('');
        }
      })
      .catch((err) => {
        if (active) {
          setStatus('unreachable');
          setError(err.userMessage || 'Unable to reach backend API.');
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const badgeStyles =
    status === 'UP'
      ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
      : status === 'checking'
        ? 'bg-amber-100 text-amber-800 border-amber-200'
        : 'bg-rose-100 text-rose-800 border-rose-200';

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <section className="w-full max-w-xl rounded-2xl bg-white p-8 shadow-sm border border-emerald-100">
        <p className="text-sm font-semibold uppercase tracking-wider text-emerald-700">
          AGRISENSE
        </p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">
          AI-Powered Smart Agriculture Assistant
        </h1>
        <p className="mt-3 text-slate-600">
          Frontend scaffold powered by React, Vite, Tailwind CSS, Axios, and React Router,
          connected to the Spring Boot backend.
        </p>

        <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-center justify-between gap-4">
            <span className="text-sm font-medium text-slate-700">Backend API Health</span>
            <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${badgeStyles}`}>
              {status}
            </span>
          </div>
          {error && <p className="mt-2 text-xs text-rose-700">{error}</p>}
          <p className="mt-2 text-xs text-slate-500 break-all">
            API Base URL:{' '}
            {import.meta.env.VITE_API_BASE_URL ||
              (import.meta.env.DEV
                ? 'http://localhost:8080 (dev)'
                : 'Not configured (set VITE_API_BASE_URL)')}
          </p>
        </div>
      </section>
    </main>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="*" element={<HomePage />} />
      </Routes>
    </BrowserRouter>
  );
}
