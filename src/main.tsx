import { render } from 'preact';
import { App } from './App';
import './style.css';

// The public catalogue can be changed on GitHub without rebuilding the launcher.
// Until a GitHub URL is configured, use the included example catalogue.
const catalogSource = import.meta.env.VITE_APP_CATALOG_URL || './apps.json';
render(<App catalogSource={catalogSource} />, document.getElementById('app')!);
