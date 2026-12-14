import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import { installPortalScrollGuard } from './platform/scrollGuard';
import './index.css';

installPortalScrollGuard();

createRoot(document.getElementById('root')!).render(<App />);
