// The heading every screen starts with. The shell moves focus to it on a route change.
import type { ReactNode } from 'react';

export function ScreenHeading({ children }: { readonly children: ReactNode }) {
  return (
    <h1 id="screen-heading" tabIndex={-1}>
      {children}
    </h1>
  );
}
