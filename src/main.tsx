import { createRoot } from 'react-dom/client';
import '@fontsource/lora/latin-700-italic.css';
import './styles.css';
import { Root } from './App';
import { DEMO_PAGE } from './ctx';
import { LANGS } from './core/types';
import { UI } from './i18n';

// Inside another site's frame, a page can be covered and tapped by trick, so nothing opens there. The hosted demo is framed on purpose.
const framed = !DEMO_PAGE && self !== top;
// The first page is drawn once its letters are here, so nothing moves when they arrive. On a slow line it stops waiting after a second.
const words = UI.heroTitle.join('');
await Promise.race([Promise.allSettled([document.fonts.load('500 18px Anek', words), document.fonts.load('italic 700 18px Lora')]), new Promise(ok => setTimeout(ok, 1000))]);
createRoot(document.getElementById('root')!).render(framed
  ? <main className="framed">{UI.framed.map((s, i) => <p key={i} lang={LANGS[i].id}>{s}</p>)}<a href={location.href} target="_blank" rel="noopener">{UI.framedOpen[0]}</a></main>
  : <Root />);
