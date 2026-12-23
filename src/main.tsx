import { createRoot } from 'react-dom/client';
import '@fontsource-variable/instrument-sans/index.css';
import '@fontsource-variable/jetbrains-mono/index.css';
import '@fontsource/instrument-serif/latin-400.css';
import '@fontsource/instrument-serif/latin-400-italic.css';
import './styles.css';
import App from './App';
import { perf } from './perf/perf';

perf.init();

createRoot(document.getElementById('root')!).render(<App />);
