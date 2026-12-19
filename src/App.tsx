import { useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useApp } from './store/app';
import { refreshRates } from './lib/rates';
import { askForPersistence } from './lib/storage';
import Layout from './components/Layout';
import Welcome from './pages/Welcome';
import Dashboard from './pages/Dashboard';
import WorthIt from './pages/WorthIt';
import Vault from './pages/Vault';
import Budget from './pages/Budget';
import Savings from './pages/Savings';
import Insights from './pages/Insights';
import Settings from './pages/Settings';

export default function App() {
  const name = useApp((s) => s.name);

  useEffect(() => {
    refreshRates();
    const id = setInterval(() => refreshRates(), 30 * 60 * 1000);
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'brakebuy-data') useApp.persist.rehydrate();
    };
    window.addEventListener('storage', onStorage);
    return () => {
      clearInterval(id);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  useEffect(() => {
    if (name) askForPersistence();
  }, [name]);

  if (!name) return <Welcome />;

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/worth-it" element={<WorthIt />} />
        <Route path="/vault" element={<Vault />} />
        <Route path="/budget" element={<Budget />} />
        <Route path="/insights" element={<Insights />} />
        <Route path="/savings" element={<Savings />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}
