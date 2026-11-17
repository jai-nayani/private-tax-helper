// Only the public bundle members used by this package are declared here.
declare module '*factgraph-3.1.0.mjs' {
  export type FactValue = string | boolean | number;
  export interface FactResult {
    readonly hasValue: boolean;
    readonly complete: boolean;
    readonly get: { toString(): string };
  }
  export interface FactGraph {
    set(path: string, value: FactValue):
      | { readonly errorType: string | null; readonly errorName: string | null; readonly expectedValue: unknown }
      // Boolean and Int setters return a Scala Tuple2: success plus limit violations.
      | { _1__O(): boolean; _2__O(): { toString(): string } };
    get(path: string): FactResult;
    addToCollection(path: string, id: string): unknown;
    // Removes a fact's value, or a whole collection member when given "/collection/#id".
    delete(path: string): unknown;
    // Member ids of a collection, as the engine stores them (lower case).
    getCollectionIds(path: string): readonly string[];
    paths(): readonly string[];
  }
  export interface FactDictionary {
    // Opaque dictionary returned by the Scala.js bundle.
    readonly __dictionaryBrand: unique symbol;
  }
  export const FactDictionaryFactory: {
    importFromXml(xml: string): FactDictionary;
  };
  export const GraphFactory: {
    apply(dictionary: FactDictionary): FactGraph;
  };
  // The IRS Dollar string parser (Dollar.apply with allowRounding = false), as a JS Either.
  export function DollarFactory(value: string): {
    readonly isRight: boolean;
    readonly right: { toString(): string };
    readonly left: { toString(): string };
  };
}
