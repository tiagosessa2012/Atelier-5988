import { lazy, Suspense } from 'react';
import { useLocation } from 'wouter';
import { AgentFeedback, RunableBadge } from '@runablehq/website-runtime';
import { Provider } from './components/provider';
import { Atelier } from './pages/atelier';

const Admin=lazy(()=>import('./pages/admin'));
export default function App() {
  const [path]=useLocation();
  return <Provider>{/^\/admin\/?$/.test(path)?<Suspense fallback={<main className="wrap atelier-loading" role="status">Caricamento pannello…</main>}><Admin/></Suspense>:<><Atelier />{import.meta.env.DEV && <AgentFeedback />}<RunableBadge /></>}</Provider>;
}
