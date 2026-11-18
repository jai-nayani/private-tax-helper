// Screen 3 (BLUEPRINT 12): add documents. Each chosen file is listed and can be removed; none is
// dropped. A PDF waits to be read (T-INT-03, T-INT-04); any other file is listed with the reason
// it cannot be read. File contents are not read here. "Type it in" leads to typed entry
// (T-INT-02).
import { useRef, useState, type ChangeEvent } from 'react';
import { hashOf } from '../routes.ts';
import { useAppDispatch, useAppState, type ChosenDocument } from '../state.tsx';
import { ScreenHeading } from './Screen.tsx';

const NUMBER = new Intl.NumberFormat('en-US');

/** A file size in words: bytes below 1 KB, whole KB (rounded up) below 1 MB, then MB to one decimal. */
export function sizeText(bytes: number): string {
  if (bytes < 1024) return `${NUMBER.format(bytes)} ${bytes === 1 ? 'byte' : 'bytes'}`;
  if (bytes < 1024 * 1024) return `${NUMBER.format(Math.ceil(bytes / 1024))} KB`;
  return `${(Math.ceil((bytes * 10) / (1024 * 1024)) / 10).toFixed(1)} MB`;
}

export const NOT_READ = 'Not read yet.';
export const UNSUPPORTED = 'Only PDF files can be read. Remove it, and type the boxes in instead.';

function count(n: number): string {
  return `${n} ${n === 1 ? 'document' : 'documents'}`;
}

function DocumentRow({ document, onRemove }: { readonly document: ChosenDocument; readonly onRemove: (document: ChosenDocument) => void }) {
  return (
    <li className={document.kind === 'pdf' ? 'document' : 'document unsupported'}>
      <span className="document-name">{document.file.name}</span>
      <span className="document-size">{sizeText(document.file.size)}</span>
      <span className="document-status">{document.kind === 'pdf' ? NOT_READ : UNSUPPORTED}</span>
      <button type="button" className="secondary" aria-label={`Remove ${document.file.name}`} onClick={() => onRemove(document)}>
        Remove
      </button>
    </li>
  );
}

export function Documents() {
  const { documents } = useAppState();
  const dispatch = useAppDispatch();
  const input = useRef<HTMLInputElement>(null);
  const [announcement, setAnnouncement] = useState('');

  function onChoose(event: ChangeEvent<HTMLInputElement>): void {
    const files = Array.from(event.currentTarget.files ?? []);
    // Clear the input, so choosing the same file again is a change too.
    event.currentTarget.value = '';
    if (files.length === 0) return;
    dispatch({ type: 'add', files });
    setAnnouncement(`${count(files.length)} added.`);
  }

  function onRemove(document: ChosenDocument): void {
    dispatch({ type: 'remove', id: document.id });
    setAnnouncement(`${document.file.name} removed.`);
    input.current?.focus();
  }

  return (
    <>
      <ScreenHeading>Add your documents</ScreenHeading>
      <p>Add your 2026 Forms W-2, 1099-INT and 1099-DIV as PDF files. They stay in this browser tab.</p>
      <p>
        <label htmlFor="choose-files">Choose PDF files</label>
        <input id="choose-files" ref={input} type="file" multiple accept=".pdf,application/pdf" onChange={onChoose} />
      </p>
      <section aria-labelledby="added">
        <h2 id="added">Documents added</h2>
        {documents.length === 0 ? (
          <p>No documents yet.</p>
        ) : (
          <ul className="documents">
            {documents.map((document) => (
              <DocumentRow key={document.id} document={document} onRemove={onRemove} />
            ))}
          </ul>
        )}
      </section>
      <section aria-labelledby="type-in">
        <h2 id="type-in">Or type the boxes in</h2>
        <ul className="choices">
          <li>
            <a href={hashOf('typeW2')}>Form W-2</a>
          </li>
          <li>
            <a href={hashOf('type1099Int')}>Form 1099-INT</a>
          </li>
          <li>
            <a href={hashOf('type1099Div')}>Form 1099-DIV</a>
          </li>
        </ul>
      </section>
      <p>
        <a className="button" href={hashOf('aboutYou')}>
          Continue
        </a>
      </p>
      <p className="visually-hidden" role="status">
        {announcement}
      </p>
    </>
  );
}
