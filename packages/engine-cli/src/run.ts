// engine-cli (T-ENG-10, D-104): TaxInput JSON in, EngineOutput JSON out, for the differential
// harness (T-VER-03). This module does no I/O: bin/engine-cli.mjs reads stdin and the built
// dictionary and writes what run() returns. Every input is validated against packages/contracts
// before the engine sees it, and every output before it is printed. An input whose only problem
// is absent fields gets the status "incomplete" with those fields (T-ENG-09, D-107).
import { assertEngineOutput, checkTaxInput, ContractError } from '../../contracts/src/index.ts';
import type { EngineInfo, EngineOutput, TaxInputCheck } from '../../contracts/src/index.ts';
import { AdapterError, computeReturn, EngineError, incompleteReturn, MoneyError } from '../../engine/src/index.ts';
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
  /** 0: every input gave an EngineOutput (incomplete ones too); 1: the engine stopped (a defect); 2: bad input. */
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

/** A TaxInput, finished or not; anything wrong in what is present is bad input (T-ENG-09). */
function parse(text: string, where: string): Exclude<TaxInputCheck, { status: 'invalid' }> {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch (cause: unknown) {
    throw new InputError('BAD_JSON', where, cause instanceof Error ? cause.message : String(cause));
  }
  const check = checkTaxInput(value);
  if (check.status === 'invalid') throw new InputError('BAD_TAX_INPUT', where, check.errors.map((e) => `${e.path || '(root)'} ${e.message}`).join('; '));
  return check;
}

function outputFor(engine: () => Engine, info: EngineInfo, text: string, where: string, guard: Guard | undefined): EngineOutput {
  const check = parse(text, where);
  // An unfinished input gets its missing fields and nothing else. The engine is loaded only when
  // a finished input gets past the guard.
  const output = check.status === 'incomplete'
    ? incompleteReturn(check.missing, info)
    : computeReturn({ newGraph: () => engine().newGraph() }, check.input, info, guard);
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
