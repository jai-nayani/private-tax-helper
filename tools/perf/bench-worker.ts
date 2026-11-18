// T-ENG-11 benchmark only, never shipped (D-108). The engine Worker with a guard that refuses
// nothing, so the engine's own load, compute and trace times can be measured on the verifier's
// fixtures. It differs from packages/engine-worker/src/worker.ts only by that guard and, when
// started as bench-worker.js?tampered, by reading a dictionary with one byte changed, to show
// the browser refuses it.
import { startHost } from '../../packages/engine-worker/src/host.ts';

const passGuard = () => ({ refusals: [], notices: [] });
const tampered = new URL(import.meta.url).searchParams.has('tampered');
void startHost(self, tampered ? { guard: passGuard, base: new URL('tampered/', import.meta.url) } : { guard: passGuard });
