import appConfig from '../app.config.json';
import { WebViewShell } from './shell/WebViewShell';
import type { AppConfig } from './shell/types';

export default function App() {
  return (
    <main className="w-screen h-screen overflow-hidden">
      <WebViewShell config={appConfig as AppConfig} />
    </main>
  );
}
