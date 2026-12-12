import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { DeveloperProvider } from './context/DeveloperContext.tsx';

createRoot(document.getElementById('root')!).render(
  <DeveloperProvider>
    <App />
  </DeveloperProvider>
);
