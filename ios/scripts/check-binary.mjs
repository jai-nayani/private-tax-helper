// T-MOB-04 (D-120 h): the built app must have no code that can reach the network. This reads the
// app's own executables and fails on any networking framework, networking call, hard-coded web
// address or API that opens another app with a URL, and on Info.plist keys that loosen or use the
// network. The web view's loads are stopped separately, by its content rules (NetworkBlock.swift).
//   node ios/scripts/check-binary.mjs [path/to/PrivateTaxHelper.app]
// Checked: the executables at the top of the .app and under Frameworks/. Not checked: PlugIns/,
// which in a test build holds the test bundle (whose loopback listener is test-only) and is not
// part of the shipped app.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const repoRoot = fileURLToPath(new URL('../../', import.meta.url));
export const DEFAULT_APP = 'ios/build/Build/Products/Debug-iphonesimulator/PrivateTaxHelper.app';

/** Linked libraries whose purpose is the network, or sending something out of the app. */
export const LIBRARY_RULES = [
  { pattern: /\/(Network|CFNetwork|NetworkExtension|SystemConfiguration|CloudKit|MultipeerConnectivity|SafariServices|MessageUI|AuthenticationServices)\.framework\//, what: 'a networking framework' },
  { pattern: /\/libswiftNetwork\.dylib$/, what: 'the Network framework (Swift)' },
  { pattern: /\/libcurl[\w.]*\.dylib$/, what: 'libcurl' },
];

/** Imported C functions that open a socket or look up a host. */
const SOCKET_CALLS = new Set([
  '_socket', '_connect', '_connectx', '_bind', '_listen', '_accept', '_sendto', '_sendmsg', '_recvfrom',
  '_getaddrinfo', '_gethostbyname', '_gethostbyname2',
]);

/** Imported symbols (C, Objective-C and mangled Swift names) that reach the network or open a URL. */
export const SYMBOL_RULES = [
  { test: (name) => SOCKET_CALLS.has(name), what: 'a socket or host lookup call' },
  { test: (name) => /^_(nw_|CFSocket|CFStreamCreatePairWithSocket|CFReadStreamCreateForHTTPRequest|CFHTTPMessage|SCNetworkReachability|DNSService)/.test(name), what: 'a networking C API' },
  { test: (name) => /NSURLSession|NSURLConnection|NSURLDownload|URLSession/.test(name), what: 'URLSession or NSURLConnection' },
  { test: (name) => /NWConnection|NWListener|NWBrowser|NWPathMonitor|NWEndpoint/.test(name), what: 'the Network framework' },
  { test: (name) => /OpenURLAction|7SwiftUI4LinkV/.test(name), what: 'an API that opens a URL' },
];

/** Text inside the executables: selectors, class names looked up by name, and web addresses. */
export const TEXT_RULES = [
  { pattern: /NSURLSession|NSURLConnection|getStreamsToHost|sendSynchronousRequest|(data|download|upload|stream|webSocket)TaskWith/, what: 'a URL loading API by name' },
  { pattern: /openURL:/, what: 'an API that opens a URL' },
  { pattern: /\b(https?|wss?):\/\/[A-Za-z0-9][^\0\s"'<>]{0,60}/, what: 'a web address' },
];

/**
 * D-128 (f): the links inside llama.cpp's log messages. They are text, never opened, and are
 * allowed only in llama's own library, only these exact strings (two are cut at 60 characters by
 * the pattern of TEXT_RULES, and the last ends with a parenthesis). The same strings in any other
 * file, and any other web address in this one, still fail.
 */
export const ALLOWED_TEXT = new Map([
  ['Frameworks/llama.framework/llama', new Set([
    'https://github.com/ggml-org/llama.cpp/discussions/13759',
    'https://github.com/ggml-org/llama.cpp/issues/16842',
    'https://github.com/ggml-org/llama.cpp/pull/13194#issuecomment-2868343',
    'https://github.com/ggml-org/llama.cpp/pull/13282',
    'https://github.com/ggml-org/llama.cpp/pull/13676',
    'https://github.com/ggml-org/llama.cpp/pull/14849',
    'https://github.com/ggml-org/llama.cpp/pull/16837#issuecomment-3461676',
    'https://github.com/ggml-org/llama.cpp/pull/17869',
    'https://github.com/ggml-org/llama.cpp/pull/24769)',
  ])],
]);

/** The document type every property list names; it is text, never fetched. */
const PLIST_DOCTYPE = 'http://www.apple.com/DTDs/PropertyList-1.0.dtd';

/** Info.plist keys that loosen network security or ask to use the network. */
export const PLIST_KEYS = ['NSAppTransportSecurity', 'NSLocalNetworkUsageDescription', 'NSBonjourServices', 'UIBackgroundModes', 'LSApplicationQueriesSchemes'];

/** The install names in `otool -L` output (the first line names the file itself). */
export function linkedLibraries(otoolOutput) {
  return otoolOutput.split('\n').slice(1)
    .map((line) => /^\s+(\S.*?) \(compatibility version/.exec(line)?.[1])
    .filter((path) => path !== undefined);
}

/** The symbol names in `nm -u` output. */
export function importedSymbols(nmOutput) {
  return nmOutput.split('\n').map((line) => line.trim()).filter((line) => line !== '' && !line.endsWith(':'));
}

/** What is wrong with one executable, given its libraries, imported symbols and raw text. */
export function findings(file, { libraries, symbols, text }) {
  const found = [];
  for (const library of libraries) {
    for (const rule of LIBRARY_RULES) if (rule.pattern.test(library)) found.push(`${file} links ${rule.what}: ${library}`);
  }
  for (const symbol of symbols) {
    for (const rule of SYMBOL_RULES) if (rule.test(symbol)) found.push(`${file} imports ${rule.what}: ${symbol}`);
  }
  const plain = text.split(PLIST_DOCTYPE).join('');
  const allowed = ALLOWED_TEXT.get(file);
  for (const rule of TEXT_RULES) {
    const match = new RegExp(rule.pattern.source, 'g');
    for (const hit of new Set(plain.match(match) ?? [])) {
      if (allowed?.has(hit)) continue;
      found.push(`${file} contains ${rule.what}: ${hit}`);
    }
  }
  return found;
}

/** What is wrong with the app's Info.plist, given its top-level keys. */
export function plistFindings(keys) {
  return PLIST_KEYS.filter((key) => keys.includes(key)).map((key) => `Info.plist has ${key}`);
}

const MACHO_MAGIC = new Set([0xfeedface, 0xfeedfacf, 0xcefaedfe, 0xcffaedfe, 0xcafebabe, 0xbebafeca]);

function isMachO(path) {
  const bytes = readFileSync(path);
  return bytes.length >= 4 && MACHO_MAGIC.has(bytes.readUInt32BE(0));
}

/** The executables to check: files at the top of the .app, and everything under Frameworks/. */
export function executables(app) {
  const files = readdirSync(app).map((name) => join(app, name)).filter((path) => statSync(path).isFile());
  const frameworks = join(app, 'Frameworks');
  const walk = (dir) => readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
  if (existsSync(frameworks)) files.push(...walk(frameworks));
  return files.filter(isMachO).sort();
}

/** Every finding for a built .app; an empty list means it passed. */
export function checkApp(app) {
  if (!existsSync(join(app, 'Info.plist'))) throw new Error(`NO_APP: ${app} is not a built app`);
  const found = [];
  const files = executables(app);
  if (files.length === 0) throw new Error(`NO_EXECUTABLE: ${app} holds no executable`);
  for (const path of files) {
    const run = (tool, args) => execFileSync('xcrun', [tool, ...args, path], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
    found.push(...findings(relative(app, path), {
      libraries: linkedLibraries(run('otool', ['-L'])),
      symbols: importedSymbols(run('nm', ['-u'])),
      text: readFileSync(path).toString('latin1'),
    }));
  }
  const plist = JSON.parse(execFileSync('plutil', ['-convert', 'json', '-o', '-', join(app, 'Info.plist')], { encoding: 'utf8' }));
  found.push(...plistFindings(Object.keys(plist)));
  return { files: files.map((path) => relative(app, path)), found };
}

/** Runs the check and prints the result; returns false if anything was found. */
export function report(app) {
  const { files, found } = checkApp(app);
  if (found.length === 0) {
    process.stdout.write(`check-binary: no network code in ${files.join(', ')}\n`);
    return true;
  }
  process.stderr.write(`check-binary: the app can reach the network (D-120 h):\n${found.map((line) => `  ${line}\n`).join('')}`);
  return false;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(report(resolve(repoRoot, process.argv[2] ?? DEFAULT_APP)) ? 0 : 1);
}
