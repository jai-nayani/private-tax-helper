// T-MOB-04 (D-120 h): the check that the built app has no network code (ios/scripts/check-binary.mjs),
// on sample tool output, both ways. Runs offline and without Xcode.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { executables, findings, importedSymbols, linkedLibraries, plistFindings } from '../scripts/check-binary.mjs';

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
