// Screen 1 (BLUEPRINT 12): the promise, the privacy claim, what is covered and what is not,
// and Start. The words are in copy/landing.ts.
import * as copy from '../copy/landing.ts';
import { PRODUCT_NAME } from '../product.ts';
import { hashOf } from '../routes.ts';
import { ScreenHeading } from './Screen.tsx';

function List({ items }: { readonly items: readonly string[] }) {
  return (
    <ul>
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

export function Landing() {
  return (
    <>
      <ScreenHeading>{PRODUCT_NAME}</ScreenHeading>
      <p className="lead">{copy.PROMISE}</p>
      {copy.HOW.map((sentence) => (
        <p key={sentence}>{sentence}</p>
      ))}
      <p>
        <a className="button" href={hashOf('questions')}>
          {copy.START}
        </a>
      </p>
      <section aria-labelledby="privacy">
        <h2 id="privacy">{copy.PRIVACY_HEADING}</h2>
        {copy.PRIVACY.map((sentence) => (
          <p key={sentence}>{sentence}</p>
        ))}
      </section>
      <section aria-labelledby="covers">
        <h2 id="covers">{copy.COVERS_HEADING}</h2>
        <List items={copy.COVERS} />
      </section>
      <section aria-labelledby="cannot">
        <h2 id="cannot">{copy.CANNOT_HEADING}</h2>
        <p>{copy.CANNOT_INTRO}</p>
        <List items={copy.CANNOT} />
      </section>
      <section aria-labelledby="not-calculated">
        <h2 id="not-calculated">{copy.NOT_CALCULATED_HEADING}</h2>
        {copy.NOT_CALCULATED.map((sentence) => (
          <p key={sentence}>{sentence}</p>
        ))}
      </section>
    </>
  );
}
