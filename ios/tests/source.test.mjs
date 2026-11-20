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

/** The lines of a Swift file that are not whole-line comments, with their line numbers. */
export function codeLines(text) {
  return text.split('\n').map((line, index) => ({ line, number: index + 1 })).filter(({ line }) => !/^\s*\/\//.test(line));
}

/** What is wrong with one Swift file. */
export function scan(name, text) {
  return codeLines(text).flatMap(({ line, number }) =>
    RULES.filter(([pattern]) => pattern.test(line)).map(([, what]) => `${name}:${number} ${what}: ${line.trim()}`));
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
