// engine-cli (T-ENG-10, D-104): TaxInput JSON in, EngineOutput JSON out, for the differential
// harness (T-VER-03). This module does no I/O: bin/engine-cli.mjs reads stdin and the built
// dictionary and writes what run() returns. Every input is validated against packages/contracts
// before the engine sees it, and every output before it is printed.
import { assertEngineOutput, assertTaxInput, ContractError } from '../../contracts/src/index.ts';
import type { EngineInfo, EngineOutput, TaxInput } from '../../contracts/src/index.ts';
import { AdapterError, computeReturn, EngineError, MoneyError } from '../../engine/src/index.ts';
import type { Engine, Guard } from '../../engine/src/index.ts';

export interface RunOptions {
  /** One TaxInput per line in, one EngineOutput per line out. */
  lines?: boolean;
  /** Only tests pass one; the program always uses the engine's scope guard. */
  guard?: Guard;
}

export interface RunResult {
  stdout: string;
  stderr: string;
  /** 0: every input gave an EngineOutput; 1: the engine stopped (a defect); 2: bad input. */
  exitCode: 0 | 1 | 2;
}

class InputError extends Error {
  readonly code: 'BAD_JSON' | 'BAD_TAX_INPUT';
  constructor(code: 'BAD_JSON' | 'BAD_TAX_INPUT', where: string, detail: string) {
    super(`${code}: ${where}: ${detail}`);
    this.name = 'InputError';
    this.code = code;
  }
}

function parse(text: string, where: string): TaxInput {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch (cause: unknown) {
    throw new InputError('BAD_JSON', where, cause instanceof Error ? cause.message : String(cause));
  }
  try {
    assertTaxInput(value);
    return value;
  } catch (cause: unknown) {
    if (cause instanceof ContractError) throw new InputError('BAD_TAX_INPUT', where, cause.errors.map((e) => `${e.path || '(root)'} ${e.message}`).join('; '));
    throw cause;
  }
}

function outputFor(engine: () => Engine, info: EngineInfo, text: string, where: string, guard: Guard | undefined): EngineOutput {
  const input = parse(text, where);
  // The engine is loaded only when an input gets past the guard.
  const output = computeReturn({ newGraph: () => engine().newGraph() }, input, info, guard);
  assertEngineOutput(output);
  return output;
}

/** Text in, text out. `engine` is called only when an input needs the engine. */
export function run(engine: () => Engine, info: EngineInfo, stdin: string, options: RunOptions = {}): RunResult {
  const inputs: [string, string][] = options.lines
    ? stdin.split('\n').map((text, i): [string, string] => [text, `line ${i + 1}`]).filter(([text]) => text.trim() !== '')
    : [[stdin, 'stdin']];
  const outputs: EngineOutput[] = [];
  try {
    for (const [text, where] of inputs) outputs.push(outputFor(engine, info, text, where, options.guard));
  } catch (error: unknown) {
    if (error instanceof InputError) return { stdout: '', stderr: `${error.message}\n`, exitCode: 2 };
    if (error instanceof EngineError || error instanceof AdapterError || error instanceof MoneyError || error instanceof ContractError) {
      return { stdout: '', stderr: `${error.message}\n`, exitCode: 1 };
    }
    throw error;
  }
  const stdout = options.lines
    ? outputs.map((output) => `${JSON.stringify(output)}\n`).join('')
    : `${JSON.stringify(outputs[0], null, 2)}\n`;
  return { stdout, stderr: '', exitCode: 0 };
}
