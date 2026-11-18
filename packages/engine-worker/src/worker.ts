// T-ENG-11 (D-108): the engine Worker's entry. Start it as a module Worker:
//   new Worker(new URL('worker.js', import.meta.url), { type: 'module' })
// It loads the engine from our own origin and answers the requests in protocol.ts.
import { startHost } from './host.ts';

void startHost(self);
