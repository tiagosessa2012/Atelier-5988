import { AgentFeedback, RunableBadge } from '@runablehq/website-runtime';
import { Provider } from './components/provider';
import { Atelier } from './pages/atelier';

export default function App() {
  return <Provider><Atelier />{import.meta.env.DEV && <AgentFeedback />}<RunableBadge /></Provider>;
}
