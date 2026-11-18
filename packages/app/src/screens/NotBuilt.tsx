// The screen of a route a later card builds (routes.ts, builtBy). It says so plainly.
import { hashOf, type Route } from '../routes.ts';
import { ScreenHeading } from './Screen.tsx';

export function NotBuilt({ route }: { readonly route: Route }) {
  return (
    <>
      <ScreenHeading>{route.title}</ScreenHeading>
      <p>This step is not built yet.</p>
      <p>
        <a href={hashOf('documents')}>Back to your documents</a>
      </p>
    </>
  );
}
