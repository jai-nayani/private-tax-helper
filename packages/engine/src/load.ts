import { FactDictionaryFactory, GraphFactory } from '../vendor/irs/factgraph-3.1.0.mjs';
import type { FactGraph } from '../vendor/irs/factgraph-3.1.0.mjs';
import { setFact } from './facts.ts';

export function loadEngine(dictionaryXml: string): { newGraph(): FactGraph } {
  const dictionary = FactDictionaryFactory.importFromXml(dictionaryXml);
  return {
    newGraph() {
      const graph = GraphFactory.apply(dictionary);
      setFact(graph, '/overrideDate', '2026-12-31');
      return graph;
    },
  };
}
