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
