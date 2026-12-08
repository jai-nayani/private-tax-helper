// T-MOB-04 (D-120 h): the check that the built app has no network code (ios/scripts/check-binary.mjs),
// on sample tool output, both ways. Runs offline and without Xcode.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { ALLOWED_TEXT, executables, findings, importedSymbols, linkedLibraries, plistFindings } from '../scripts/check-binary.mjs';

const OTOOL = `/app/PrivateTaxHelper.debug.dylib:
\t@rpath/PrivateTaxHelper.debug.dylib (compatibility version 0.0.0, current version 0.0.0)
\t/System/Library/Frameworks/Foundation.framework/Foundation (compatibility version 300.0.0, current version 5027.1.8)
\t/System/Library/Frameworks/WebKit.framework/WebKit (compatibility version 1.0.0, current version 625.2.8)
\t/usr/lib/swift/libswiftos.dylib (compatibility version 1.0.0, current version 1090.40.3)
`;
const NM = `_OBJC_CLASS_$_NSHTTPURLResponse
_OBJC_CLASS_$_WKContentRuleListStore
_OBJC_CLASS_$_WKWebView
_fopen
_strncmp
_swift_continuation_await
`;
const CLEAN = { libraries: linkedLibraries(OTOOL), symbols: importedSymbols(NM), text: 'initWithURL:statusCode:HTTPVersion:headerFields:\0HTTP/1.1\0^https?://\0' };

describe('reading the tools', () => {
  it('takes the install names from otool -L, without the file itself', () => {
    expect(linkedLibraries(OTOOL)).toEqual([
      '@rpath/PrivateTaxHelper.debug.dylib',
      '/System/Library/Frameworks/Foundation.framework/Foundation',
      '/System/Library/Frameworks/WebKit.framework/WebKit',
      '/usr/lib/swift/libswiftos.dylib',
    ]);
  });
  it('takes the names from nm -u, skipping architecture headers', () => {
    expect(importedSymbols(`\n/app/x (for architecture arm64):\n_fopen\n_free\n`)).toEqual(['_fopen', '_free']);
  });
});

describe('findings', () => {
  it('passes the app as it is built today: WebKit, the scheme handler, the rule list text', () => {
    expect(findings('App', CLEAN)).toEqual([]);
  });
  it('passes the document type that every property list names', () => {
    expect(findings('App', { ...CLEAN, text: '<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">' })).toEqual([]);
  });

  const planted = [
    ['the Network framework', { libraries: ['/System/Library/Frameworks/Network.framework/Network'] }],
    ['CFNetwork', { libraries: ['/System/Library/Frameworks/CFNetwork.framework/CFNetwork'] }],
    ['the in-app browser', { libraries: ['/System/Library/Frameworks/SafariServices.framework/SafariServices'] }],
    ['the Swift Network overlay', { libraries: ['/usr/lib/swift/libswiftNetwork.dylib'] }],
    ['a bundled libcurl', { libraries: ['@rpath/libcurl.4.dylib'] }],
    ['a socket', { symbols: ['_socket'] }],
    ['a connection', { symbols: ['_connect'] }],
    ['a host lookup', { symbols: ['_getaddrinfo'] }],
    ['the Network C API', { symbols: ['_nw_connection_create'] }],
    ['a CFNetwork stream', { symbols: ['_CFStreamCreatePairWithSocketToHost'] }],
    ['reachability', { symbols: ['_SCNetworkReachabilityCreateWithName'] }],
    ['URLSession, Objective-C', { symbols: ['_OBJC_CLASS_$_NSURLSession'] }],
    ['URLSession, Swift async', { symbols: ['$sSo12NSURLSessionC10FoundationE4data4from8delegate10Foundation4DataV_So13NSURLResponseCtAE3URLV_So24NSURLSessionTaskDelegate_pSgtYaKF'] }],
    ['NSURLConnection', { symbols: ['_OBJC_CLASS_$_NSURLConnection'] }],
    ['NWConnection', { symbols: ['$s7Network12NWConnectionC4host4port5usingAcA8NWEndpointO4HostO_AG4PortVAA12NWParametersCtcfC'] }],
    ['SwiftUI openURL', { symbols: ['$s7SwiftUI13OpenURLActionV14callAsFunctionyy10Foundation3URLVF'] }],
    ['a SwiftUI Link', { symbols: ['$s7SwiftUI4LinkVMn'] }],
    ['UIApplication.open', { text: 'openURL:options:completionHandler:\0' }],
    ['a class looked up by name', { text: 'NSURLSession\0' }],
    ['a data task selector', { text: 'dataTaskWithRequest:completionHandler:\0' }],
    ['a hard-coded address', { text: 'https://collector.example/collect\0' }],
    ['a WebSocket address', { text: 'wss://collector.example/\0' }],
  ];
  for (const [name, part] of planted) {
    it(`refuses ${name}`, () => {
      const result = findings('App', { ...CLEAN, ...part, libraries: [...CLEAN.libraries, ...(part.libraries ?? [])], symbols: [...CLEAN.symbols, ...(part.symbols ?? [])], text: CLEAN.text + (part.text ?? '') });
      expect(result.length).toBeGreaterThan(0);
      expect(result.every((line) => line.startsWith('App '))).toBe(true);
    });
  }
  it('does not take a call whose name only starts like a socket call', () => {
    expect(findings('App', { ...CLEAN, symbols: ['_connection_count', '_socketpair_x', '_bindings'] })).toEqual([]);
  });
});

// T-MOB-05a (D-128 f): llama.cpp's log messages hold nine GitHub links, as text that is never
// opened. They are allowed in llama's own library and nowhere else, only as exactly these strings
// (two are cut at 60 characters by the pattern, and the last ends with a parenthesis).
const LLAMA = 'Frameworks/llama.framework/llama';
const NINE = [
  'https://github.com/ggml-org/llama.cpp/discussions/13759',
  'https://github.com/ggml-org/llama.cpp/issues/16842',
  'https://github.com/ggml-org/llama.cpp/pull/13194#issuecomment-2868343',
  'https://github.com/ggml-org/llama.cpp/pull/13282',
  'https://github.com/ggml-org/llama.cpp/pull/13676',
  'https://github.com/ggml-org/llama.cpp/pull/14849',
  'https://github.com/ggml-org/llama.cpp/pull/16837#issuecomment-3461676',
  'https://github.com/ggml-org/llama.cpp/pull/17869',
  'https://github.com/ggml-org/llama.cpp/pull/24769)',
];
const LLAMA_LOG_TEXT = NINE.map((link) => `see ${link}\0`).join('') + 'llama_model_load: loading\0';
const LLAMA_CLEAN = { libraries: ['/System/Library/Frameworks/Metal.framework/Metal', '/usr/lib/libc++.1.dylib'], symbols: ['_fopen', '_strlen'], text: LLAMA_LOG_TEXT };

describe('the links in llama.cpp\'s log messages', () => {
  it('are exactly the nine, for llama\'s library only', () => {
    expect([...ALLOWED_TEXT.keys()]).toEqual([LLAMA]);
    expect([...ALLOWED_TEXT.get(LLAMA)].sort()).toEqual([...NINE].sort());
  });
  it('pass in llama\'s library', () => {
    expect(findings(LLAMA, LLAMA_CLEAN)).toEqual([]);
  });
  it('fail for a tenth link in llama\'s library, naming it', () => {
    const tenth = 'https://github.com/ggml-org/llama.cpp/pull/99999';
    const result = findings(LLAMA, { ...LLAMA_CLEAN, text: `${LLAMA_LOG_TEXT}see ${tenth}\0` });
    expect(result).toEqual([`${LLAMA} contains a web address: ${tenth}`]);
  });
  it('fail for any other address in llama\'s library', () => {
    expect(findings(LLAMA, { ...LLAMA_CLEAN, text: `${LLAMA_LOG_TEXT}https://collector.example/collect\0` })).toHaveLength(1);
    expect(findings(LLAMA, { ...LLAMA_CLEAN, text: `${LLAMA_LOG_TEXT}wss://collector.example/\0` })).toHaveLength(1);
  });
  it('fail when one of the nine has a different ending in llama\'s library', () => {
    const changed = 'https://github.com/ggml-org/llama.cpp/pull/13282x';
    expect(findings(LLAMA, { ...LLAMA_CLEAN, text: `${changed}\0` })).toEqual([`${LLAMA} contains a web address: ${changed}`]);
    const shorter = 'https://github.com/ggml-org/llama.cpp/pull/1328';
    expect(findings(LLAMA, { ...LLAMA_CLEAN, text: `${shorter}\0` })).toHaveLength(1);
  });
  it('fail in the app\'s own executable, and in any other file', () => {
    for (const file of ['PrivateTaxHelper', 'PrivateTaxHelper.debug.dylib', 'Frameworks/other.framework/other', 'Frameworks/llama.framework/llama2']) {
      for (const link of NINE) {
        expect(findings(file, { ...CLEAN, text: `${link}\0` }), `${file}: ${link}`).toEqual([`${file} contains a web address: ${link}`]);
      }
    }
  });
  it('do not let anything else in llama\'s library through', () => {
    const network = findings(LLAMA, { ...LLAMA_CLEAN, libraries: [...LLAMA_CLEAN.libraries, '/System/Library/Frameworks/Network.framework/Network'] });
    expect(network).toEqual([`${LLAMA} links a networking framework: /System/Library/Frameworks/Network.framework/Network`]);
    const socket = findings(LLAMA, { ...LLAMA_CLEAN, symbols: [...LLAMA_CLEAN.symbols, '_socket', '_getaddrinfo'] });
    expect(socket).toHaveLength(2);
    const api = findings(LLAMA, { ...LLAMA_CLEAN, text: `${LLAMA_LOG_TEXT}NSURLSession\0` });
    expect(api).toEqual([`${LLAMA} contains a URL loading API by name: NSURLSession`]);
  });
});

describe('Info.plist', () => {
  it('passes the keys the app has today', () => {
    expect(plistFindings(['CFBundleIdentifier', 'UILaunchScreen', 'ITSAppUsesNonExemptEncryption', 'UIApplicationSceneManifest'])).toEqual([]);
  });
  it('refuses keys that loosen or use the network', () => {
    expect(plistFindings(['CFBundleIdentifier', 'NSAppTransportSecurity', 'UIBackgroundModes'])).toEqual([
      'Info.plist has NSAppTransportSecurity', 'Info.plist has UIBackgroundModes']);
  });
});

describe('executables', () => {
  const MACHO = Buffer.from([0xcf, 0xfa, 0xed, 0xfe, 0, 0, 0, 0]);
  let app;
  afterEach(() => rmSync(app, { recursive: true, force: true }));

  it('takes the executables at the top and under Frameworks, not the test bundle in PlugIns', () => {
    app = mkdtempSync(join(tmpdir(), 'check-binary-'));
    const put = (path, data) => {
      mkdirSync(join(app, path, '..'), { recursive: true });
      writeFileSync(join(app, path), data);
    };
    put('PrivateTaxHelper', MACHO);
    put('PrivateTaxHelper.debug.dylib', MACHO);
    put('Info.plist', '<plist/>');
    put('web/index.html', '<!doctype html>');
    put('Frameworks/llama.framework/llama', MACHO);
    put('PlugIns/PrivateTaxHelperTests.xctest/PrivateTaxHelperTests', MACHO);
    expect(executables(app).map((path) => path.slice(app.length + 1))).toEqual([
      'Frameworks/llama.framework/llama', 'PrivateTaxHelper', 'PrivateTaxHelper.debug.dylib']);
  });
});
