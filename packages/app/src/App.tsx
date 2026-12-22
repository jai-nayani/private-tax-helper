// T-APP-01: the shell. A skip link, a header with the product name, the current screen, and a
// footer with D-64's two sentences. On each route change the page title follows the screen and
// focus moves to the screen's heading, so a screen-reader user hears that the screen changed;
// the first load leaves focus where the browser puts it.
import { useEffect, useRef, useSyncExternalStore, type ReactNode } from 'react';
import { LIMITS } from './copy/landing.ts';
import { PRODUCT_NAME } from './product.ts';
import { hashOf, routeFor, type NotFound, type Route } from './routes.ts';
import { AppStateProvider } from './state.tsx';
import { About } from './screens/About.tsx';
import { Check } from './screens/Check.tsx';
import { Dependents } from './screens/Dependents.tsx';
import { Documents } from './screens/Documents.tsx';
import { Estimate } from './screens/Estimate.tsx';
import { Landing } from './screens/Landing.tsx';
import { NotBuilt } from './screens/NotBuilt.tsx';
import { NotCovered } from './screens/NotCovered.tsx';
import { PageNotFound } from './screens/PageNotFound.tsx';
import { Questions } from './screens/Questions.tsx';

export const HEADING_ID = 'screen-heading';

function subscribe(onChange: () => void): () => void {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}

function useRoute(): Route | NotFound {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash);
  return routeFor(hash);
}

export function pageTitle(route: Route | NotFound): string {
  return route.id === 'landing' ? PRODUCT_NAME : `${route.title} - ${PRODUCT_NAME}`;
}

function screenFor(route: Route | NotFound): ReactNode {
  if (route.id === 'notFound') return <PageNotFound />;
  if (route.builtBy !== undefined) return <NotBuilt route={route} />;
  switch (route.id) {
    case 'landing':
      return <Landing />;
    case 'questions':
      return <Questions />;
    case 'notCovered':
      return <NotCovered />;
    case 'documents':
      return <Documents />;
    case 'check':
      return <Check />;
    case 'aboutYou':
      return <About />;
    case 'dependents':
      return <Dependents />;
    case 'estimate':
      return <Estimate />;
    default:
      throw new Error(`screen ${route.id} has no component and no builtBy`);
  }
}

export function App() {
  const route = useRoute();
  const shown = useRef<string | null>(null);
  useEffect(() => {
    document.title = pageTitle(route);
    if (shown.current !== null && shown.current !== route.id) {
      // iOS does not scroll to a heading that code focuses: without this, a screen opens as far down as the last one was.
      window.scrollTo(0, 0);
      document.getElementById(HEADING_ID)?.focus({ preventScroll: true });
    }
    shown.current = route.id;
  }, [route]);
  return (
    <AppStateProvider>
      <a className="skip-link" href="#main" onClick={skipToMain}>
        Skip to main content
      </a>
      <header className="site-header">
        <a className="product-name" href={hashOf('landing')}>
          {PRODUCT_NAME}
        </a>
      </header>
      <main id="main" tabIndex={-1}>
        {screenFor(route)}
      </main>
      <footer className="site-footer">
        {LIMITS.map((sentence) => (
          <p key={sentence}>{sentence}</p>
        ))}
      </footer>
    </AppStateProvider>
  );
}

/** The skip link moves focus without changing the hash, which is the router's. */
function skipToMain(event: { preventDefault(): void }): void {
  event.preventDefault();
  document.getElementById('main')?.focus();
}
