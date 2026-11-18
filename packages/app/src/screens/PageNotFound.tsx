// Any hash that is not a route.
import { hashOf } from '../routes.ts';
import { ScreenHeading } from './Screen.tsx';

export function PageNotFound() {
  return (
    <>
      <ScreenHeading>Page not found</ScreenHeading>
      <p>There is no page at this address.</p>
      <p>
        <a href={hashOf('landing')}>Go to the start</a>
      </p>
    </>
  );
}
