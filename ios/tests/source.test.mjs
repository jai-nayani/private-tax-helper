// T-MOB-04 (D-120 h): the app's Swift has no network code. A quick check in pnpm test, before any
// build; the built app is checked by ios/scripts/check-binary.mjs. Whole-line comments are skipped,
// so a comment may name what the app does not do; everything else counts.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const APP = fileURLToPath(new URL('../App/', import.meta.url));

const RULES = [
  [/^\s*import\s+(Network|NetworkExtension|CFNetwork|SystemConfiguration|CloudKit|MultipeerConnectivity|SafariServices|MessageUI|AuthenticationServices)\b/, 'imports a networking framework'],
  [/URLSession|NSURLConnection|NWConnection|NWListener|NWBrowser|NWPathMonitor/, 'uses a networking API'],
  [/getaddrinfo|gethostbyname|\bsocket\(|CFStream|CFSocket|SCNetworkReachability/, 'uses a socket or host lookup'],
  [/openURL|OpenURLAction|UIApplication\.shared\.open|\bLink\(|SFSafariViewController|ASWebAuthenticationSession/, 'opens a URL'],
  [/\b(https?|wss?):\/\/[A-Za-z0-9]/, 'holds a web address'],
];

// T-MOB-03: a document the user adds is held in memory and nowhere else, and nothing about it is
// logged (the landing page promises it is gone once the app is closed). These rules apply only to
// the code that handles documents, ios/App/Documents/. The Files picker opens a file where it is
// (asCopy: false); a copy would be written by iOS into the app's folder.
const DOCUMENT_RULES = [
  [/\b(print|debugPrint|dump)\(|NSLog|os_log|Logger\(/, 'logs'],
  [/FileManager|\.write\(to:|createFile|temporaryDirectory|NSTemporaryDirectory|UserDefaults/, 'writes to disk or keeps a setting'],
  [/asCopy:\s*true/, 'has the picker make a copy of a file'],
  [/^\s*import\s+(PhotosUI|Photos)\b|PHPhotoLibrary|UIImageWriteToSavedPhotosAlbum/, 'uses the Photos library'],
];

// T-MOB-05a (D-128 c): in llama.cpp v1.1.1 `llama_decode`, `llama_encode` and the `llama_batch_*`
// calls are deprecated (the new ones are `llama_batch_ext_*` and `llama_process`), and a deprecation
// warning stops the build. A quick check in pnpm test, before any build.
const LLAMA_RULES = [
  [/\bllama_(decode|encode|batch_get_one|batch_init|batch_free)\(/, 'calls a llama.cpp function that is deprecated in v1.1.1'],
];

// T-MOB-05a (D-128 g): llama.cpp, ggml and mtmd print to the console unless told not to. A file
// that starts the backend must switch all three loggers off.
const LOG_CALLS = ['llama_log_set(', 'ggml_log_set(', 'mtmd_helper_log_set('];

/** The lines of a Swift file that are not whole-line comments, with their line numbers. */
export function codeLines(text) {
  return text.split('\n').map((line, index) => ({ line, number: index + 1 })).filter(({ line }) => !/^\s*\/\//.test(line));
}

function scanWith(rules, name, text) {
  return codeLines(text).flatMap(({ line, number }) =>
    rules.filter(([pattern]) => pattern.test(line)).map(([, what]) => `${name}:${number} ${what}: ${line.trim()}`));
}

/** What is wrong with one Swift file. */
export function scan(name, text) {
  return scanWith(RULES, name, text);
}

/** What is wrong with one Swift file in ios/App/Documents/, beyond what `scan` finds. */
export function scanDocumentCode(name, text) {
  return scanWith(DOCUMENT_RULES, name, text);
}

/** What is wrong with one Swift file that calls llama.cpp: a deprecated function. */
export function scanLlamaCalls(name, text) {
  return scanWith(LLAMA_RULES, name, text);
}

/** What is wrong with one Swift file that starts the llama.cpp backend: a logger left on. */
export function scanLogsSilenced(name, text) {
  const code = codeLines(text).map(({ line }) => line).join('\n');
  if (!code.includes('llama_backend_init(')) return [];
  return LOG_CALLS.filter((call) => !code.includes(call)).map((call) => `${name} starts the llama.cpp backend but never calls ${call}`);
}

const swiftFiles = (dir) => readdirSync(dir).flatMap((name) => {
  const path = join(dir, name);
  return statSync(path).isDirectory() ? swiftFiles(path) : name.endsWith('.swift') ? [path] : [];
});

describe('the app has no network code in its Swift', () => {
  it('scans every Swift file in ios/App and finds nothing', () => {
    const files = swiftFiles(APP);
    expect(files.length).toBeGreaterThanOrEqual(5);
    expect(files.flatMap((path) => scan(relative(APP, path), readFileSync(path, 'utf8')))).toEqual([]);
  });

  it('catches each kind of network code, and skips whole-line comments only', () => {
    expect(scan('A.swift', 'import Network\n')).toHaveLength(1);
    expect(scan('A.swift', 'let (data, _) = try await URLSession.shared.data(from: url)\n')).toHaveLength(1);
    expect(scan('A.swift', '@Environment(\\.openURL) var openURL\n')).toHaveLength(1);
    expect(scan('A.swift', 'UIApplication.shared.open(url)\n')).toHaveLength(1);
    expect(scan('A.swift', 'Link("Help", destination: help)\n')).toHaveLength(1);
    expect(scan('A.swift', 'let help = "https://help.example/"\n')).toHaveLength(1);
    expect(scan('A.swift', 'let rules = #"{"url-filter": "^https?://"}"#  // no address\n')).toEqual([]);
    expect(scan('A.swift', '// The app never uses URLSession.\n    /// nor openURL\n')).toEqual([]);
    expect(scan('A.swift', 'let x = 1 // URLSession\n')).toHaveLength(1);
  });
});

describe('the code that handles documents keeps them in memory and logs nothing', () => {
  const DOCUMENTS = join(APP, 'Documents');

  it('scans every Swift file in ios/App/Documents, with the network rules too, and finds nothing', () => {
    const files = swiftFiles(DOCUMENTS);
    expect(files.length).toBeGreaterThanOrEqual(10);
    const found = files.flatMap((path) => {
      const name = relative(APP, path);
      const text = readFileSync(path, 'utf8');
      return [...scan(name, text), ...scanDocumentCode(name, text)];
    });
    expect(found).toEqual([]);
  });

  it('catches each way a document could be logged, written down or sent to Photos', () => {
    const lines = [
      'print(words)',
      'debugPrint(page)',
      'dump(document)',
      'NSLog("%@", name)',
      'os_log("read %d", count)',
      'let log = Logger(subsystem: "x", category: "y")',
      'try FileManager.default.createDirectory(at: url, withIntermediateDirectories: true)',
      'try jpeg.write(to: url)',
      'FileManager.default.createFile(atPath: path, contents: data)',
      'let folder = FileManager.default.temporaryDirectory',
      'let folder = NSTemporaryDirectory()',
      'UserDefaults.standard.set(name, forKey: "last")',
      'UIDocumentPickerViewController(forOpeningContentTypes: [.pdf], asCopy: true)',
      'import PhotosUI',
      'import Photos',
      'UIImageWriteToSavedPhotosAlbum(image, nil, nil, nil)',
      'PHPhotoLibrary.shared().performChanges({}, completionHandler: nil)',
    ];
    for (const line of lines) {
      expect(scanDocumentCode('A.swift', `${line}\n`), line).toHaveLength(1);
    }
  });

  it('allows what the documents code does do, and skips whole-line comments', () => {
    expect(scanDocumentCode('A.swift', 'UIDocumentPickerViewController(forOpeningContentTypes: [.pdf], asCopy: false)\n')).toEqual([]);
    expect(scanDocumentCode('A.swift', 'let data = try Data(contentsOf: readURL)\n')).toEqual([]);
    expect(scanDocumentCode('A.swift', '// Nothing is written: no FileManager, no print(, no asCopy: true.\n')).toEqual([]);
    expect(scanDocumentCode('A.swift', 'let x = 1 // print(x)\n')).toHaveLength(1);
  });
});

// T-MOB-05a (D-128): the model runtime is held to the same rule as the documents: what a request
// holds is in memory for the length of the call, and nothing is logged or written. These rules
// apply to ios/App/Model/, and the network rules to it too.
describe('the code that runs the model keeps requests in memory and logs nothing', () => {
  const MODEL = join(APP, 'Model');

  it('scans every Swift file in ios/App/Model, with the network rules too, and finds nothing', () => {
    const files = swiftFiles(MODEL);
    expect(files.length).toBeGreaterThanOrEqual(7);
    const found = files.flatMap((path) => {
      const name = relative(APP, path);
      const text = readFileSync(path, 'utf8');
      return [...scan(name, text), ...scanDocumentCode(name, text)];
    });
    expect(found).toEqual([]);
  });

  it('catches each way a request could be logged or written down', () => {
    const lines = [
      'print(prompt)',
      'debugPrint(report)',
      'dump(request)',
      'NSLog("%@", text)',
      'os_log("generated %d", count)',
      'let log = Logger(subsystem: "x", category: "y")',
      'let manager = FileManager.default',
      'try text.write(to: url, atomically: true, encoding: .utf8)',
      'FileManager.default.createFile(atPath: path, contents: data)',
      'let folder = NSTemporaryDirectory()',
      'UserDefaults.standard.set(text, forKey: "last")',
    ];
    for (const line of lines) {
      expect(scanDocumentCode('Model/A.swift', `${line}\n`), line).toHaveLength(1);
    }
  });
});

describe('the app calls only the llama.cpp functions that are not deprecated, and silences its logs', () => {
  const files = swiftFiles(APP);

  it('has no call to a function that v1.1.1 deprecates, anywhere in ios/App', () => {
    expect(files.flatMap((path) => scanLlamaCalls(relative(APP, path), readFileSync(path, 'utf8')))).toEqual([]);
  });

  it('catches each deprecated function, and allows the ones that replace them', () => {
    const planted = [
      'let status = llama_decode(context, batch)',
      'if llama_encode(context, batch) != 0 {}',
      'let batch = llama_batch_get_one(&tokens, Int32(tokens.count))',
      'var batch = llama_batch_init(512, 0, 1)',
      'llama_batch_free(batch)',
    ];
    for (const line of planted) expect(scanLlamaCalls('A.swift', `${line}\n`), line).toHaveLength(1);
    for (const line of [
      'let batch = llama_batch_ext_init(context)',
      'llama_batch_ext_free(batch)',
      'llama_process(context, LLAMA_PROCESS_TYPE_DECODE, batch)',
      'let x = my_llama_decode(1)',
    ]) expect(scanLlamaCalls('A.swift', `${line}\n`), line).toEqual([]);
    expect(scanLlamaCalls('A.swift', '// llama_decode( is deprecated\n')).toEqual([]);
    expect(scanLlamaCalls('A.swift', 'let x = 1 // llama_decode(\n')).toHaveLength(1);
  });

  it('has every file that starts the backend switch all three loggers off', () => {
    expect(files.flatMap((path) => scanLogsSilenced(relative(APP, path), readFileSync(path, 'utf8')))).toEqual([]);
    const runtime = readFileSync(join(APP, 'Model/ModelRuntime.swift'), 'utf8');
    expect(runtime).toContain('llama_backend_init(');
  });

  it('catches a backend started with a logger left on, naming it', () => {
    const all = 'llama_log_set({ _, _, _ in }, nil)\nggml_log_set({ _, _, _ in }, nil)\nmtmd_helper_log_set({ _, _, _ in }, nil)\nllama_backend_init()\n';
    expect(scanLogsSilenced('A.swift', all)).toEqual([]);
    expect(scanLogsSilenced('A.swift', 'llama_backend_init()\n')).toHaveLength(3);
    expect(scanLogsSilenced('A.swift', all.replace('llama_log_set({ _, _, _ in }, nil)\n', ''))).toEqual([
      'A.swift starts the llama.cpp backend but never calls llama_log_set(']);
    expect(scanLogsSilenced('A.swift', all.replace('ggml_log_set({ _, _, _ in }, nil)\n', ''))).toEqual([
      'A.swift starts the llama.cpp backend but never calls ggml_log_set(']);
    expect(scanLogsSilenced('A.swift', all.replace('mtmd_helper_log_set({ _, _, _ in }, nil)\n', ''))).toEqual([
      'A.swift starts the llama.cpp backend but never calls mtmd_helper_log_set(']);
  });

  it('does not count a call named in a comment, and ignores a file that never starts the backend', () => {
    expect(scanLogsSilenced('A.swift', '// llama_log_set( ggml_log_set( mtmd_helper_log_set(\nllama_backend_init()\n')).toHaveLength(3);
    expect(scanLogsSilenced('A.swift', 'let x = 1\n')).toEqual([]);
    expect(scanLogsSilenced('A.swift', '// llama_backend_init() is called elsewhere\n')).toEqual([]);
  });
});
