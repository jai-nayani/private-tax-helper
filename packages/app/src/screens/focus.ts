// Moving to the first thing still to answer, after the screen has drawn its messages.
import { useEffect, useState } from 'react';

/** Returns a function that focuses the control with an id. iOS does not scroll to a checkbox or radio button that code focuses, so the screen is moved too. */
export function useFocusOn(): (id: string) => void {
  const [target, setTarget] = useState<{ readonly id: string } | null>(null);
  useEffect(() => {
    if (target === null) return;
    const control = document.getElementById(target.id);
    control?.focus({ preventScroll: true });
    control?.scrollIntoView({ block: 'center' });
  }, [target]);
  return (id) => setTarget({ id });
}
