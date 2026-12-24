import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { isTauri } from './lib/ipc';
import { StoreProvider } from './store';
import './styles/tokens.css';
import './styles/base.css';
import './styles/layout.css';
import './styles/pages.css';
import './styles/player.css';

async function boot(): Promise<void> {
  // Browser preview only: load the dev mock backend when not inside Tauri.
  // `import.meta.env.DEV` is statically replaced, so this branch and the mock
  // module are completely stripped from production bundles.
  if (import.meta.env.DEV && !isTauri) {
    try {
      await import('./dev/mock');
    } catch (e) {
      console.error('[SleeTV] mock backend failed to load', e);
    }
  }
  const container = document.getElementById('root');
  if (!container) throw new Error('Root element #root not found');
  createRoot(container).render(
    <StrictMode>
      <StoreProvider>
        <App />
      </StoreProvider>
    </StrictMode>,
  );
}

void boot();
