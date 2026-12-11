// T-MOB-05a (D-128 h): the models the app may bundle, as pinned in ios/models/models.json, and the
// by-hand fetch script (ios/scripts/fetch-models.mjs): its choice of files and its check of an
// address. Nothing is downloaded: the test never calls fetch. The model files themselves are not
// committed, and git must ignore them and the built framework.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CATALOG, checkUrl, filesFor, FOLDER, repoRoot } from '../scripts/fetch-models.mjs';

const catalog = JSON.parse(readFileSync(resolve(repoRoot, CATALOG), 'utf8'));
const COMMIT = 'a'.repeat(40);
const URL_OF = (file) => `https://huggingface.co/some-org/some-repo/resolve/${COMMIT}/${file}`;

describe('ios/models/models.json', () => {
  it('lives where the fetch script and the app look for it', () => {
    expect(CATALOG).toBe('ios/models/models.json');
    expect(FOLDER).toBe('ios/models');
  });
  it('lists at least one model, each with a different id', () => {
    expect(catalog.models.length).toBeGreaterThan(0);
    const ids = catalog.models.map((model) => model.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  for (const model of catalog.models) {
    describe(model.id, () => {
      it('has exactly one language model file, at most one image encoder, and reads images exactly when it has one', () => {
        const roles = model.files.map((file) => file.role);
        expect(roles.filter((role) => role === 'model')).toHaveLength(1);
        expect(roles.filter((role) => role === 'mmproj').length).toBeLessThanOrEqual(1);
        expect(roles.every((role) => role === 'model' || role === 'mmproj')).toBe(true);
        expect(model.readsImages).toBe(roles.includes('mmproj'));
      });
      it('has a text to start the answer with, a licence and a name', () => {
        expect(typeof model.assistantPrefix).toBe('string');
        expect(model.licence).toBeTruthy();
        expect(model.name).toBeTruthy();
      });
      if (model.readingAdapter !== undefined) {
        it('has a reading adapter (T-MOB-05d) that is built here: its own four keys, no address, a name no file of the model shares', () => {
          const adapter = model.readingAdapter;
          expect(Object.keys(adapter).sort()).toEqual(['built', 'bytes', 'file', 'sha256']);
          expect(model.files.some((file) => file.role === 'model')).toBe(true);
          expect(adapter.file.endsWith('.gguf')).toBe(true);
          expect(adapter.file).not.toMatch(/[/\\]/);
          expect(Number.isSafeInteger(adapter.bytes) && adapter.bytes > 0).toBe(true);
          expect(adapter.sha256).toMatch(/^[0-9a-f]{64}$/);
          expect(typeof adapter.built).toBe('string');
          expect(adapter.built).toBeTruthy();
          expect(adapter).not.toHaveProperty('url');
          expect(model.files.map((file) => file.file)).not.toContain(adapter.file);
        });
      }
      for (const file of model.files) {
        it(`pins ${file.file}: a .gguf name, a size, a SHA-256 and an address at a fixed commit`, () => {
          expect(file.file.endsWith('.gguf')).toBe(true);
          expect(file.file).not.toMatch(/[/\\]/);
          expect(Number.isSafeInteger(file.bytes) && file.bytes > 0).toBe(true);
          expect(file.sha256).toMatch(/^[0-9a-f]{64}$/);
          expect(checkUrl(file.url)).toBe(true);
          expect(checkUrl(file.url, file.file)).toBe(true);
        });
      }
    });
  }
});

describe('reading adapters (T-MOB-05d)', () => {
  it('belong to qwen3.5-0.8b alone', () => {
    const owners = catalog.models.filter((model) => model.readingAdapter !== undefined).map((model) => model.id);
    expect(owners).toEqual(['qwen3.5-0.8b']);
  });
  it('are never among the files the fetch script gives, so it can never fetch or touch one', () => {
    const adapter = catalog.models.find((model) => model.id === 'qwen3.5-0.8b').readingAdapter;
    const everyId = catalog.models.map((model) => model.id);
    const named = filesFor(catalog, everyId).map((file) => file.file);
    expect(named).not.toContain(adapter.file);
  });
  it('are covered by the rule that ignores the model files, so one cannot be committed by accident', () => {
    const adapter = catalog.models.find((model) => model.id === 'qwen3.5-0.8b').readingAdapter;
    const lines = readFileSync(resolve(repoRoot, '.gitignore'), 'utf8').split('\n').map((line) => line.trim());
    expect(lines).toContain('ios/models/*.gguf');
    expect(adapter.file.endsWith('.gguf')).toBe(true);
    expect(adapter.file).not.toMatch(/[/\\]/);
  });
});

describe('filesFor', () => {
  it('gives the files of the named models, in the order named', () => {
    const files = filesFor(catalog, ['lfm2.5-1.2b-instruct', 'qwen3.5-0.8b']);
    expect(files.map((file) => file.file)).toEqual([
      'LFM2.5-1.2B-Instruct-Q4_K_M.gguf', 'Qwen3.5-0.8B-Q4_0.gguf', 'mmproj-Qwen3.5-0.8B-Q8_0.gguf']);
    expect(filesFor(catalog, ['qwen3.5-0.8b'])).toHaveLength(2);
  });
  it('refuses a model that is not in the catalog, by name', () => {
    expect(() => filesFor(catalog, ['qwen3.5-0.8b', 'no-such-model'])).toThrow('UNKNOWN_MODEL: no-such-model');
  });
  it('refuses to be asked for nothing', () => {
    expect(() => filesFor(catalog, [])).toThrow('NO_MODEL_GIVEN');
  });
});

describe('checkUrl', () => {
  it('takes a Hugging Face file at a 40-character commit, named as the entry says', () => {
    expect(checkUrl(URL_OF('model.gguf'))).toBe(true);
    expect(checkUrl(URL_OF('model.gguf'), 'model.gguf')).toBe(true);
  });
  it('refuses a plain http address', () => {
    expect(checkUrl(URL_OF('model.gguf').replace('https:', 'http:'))).toBe(false);
  });
  it('refuses any other host, however it looks', () => {
    expect(checkUrl(`https://example.com/some-org/some-repo/resolve/${COMMIT}/model.gguf`)).toBe(false);
    expect(checkUrl(`https://huggingface.co.example.com/some-org/some-repo/resolve/${COMMIT}/model.gguf`)).toBe(false);
    expect(checkUrl(`https://user@huggingface.co/some-org/some-repo/resolve/${COMMIT}/model.gguf`)).toBe(false);
    expect(checkUrl(`https://cdn-lfs.huggingface.co/some-org/some-repo/resolve/${COMMIT}/model.gguf`)).toBe(false);
  });
  it('refuses a branch or a short or capitalised commit instead of a 40-character one', () => {
    expect(checkUrl('https://huggingface.co/some-org/some-repo/resolve/main/model.gguf')).toBe(false);
    expect(checkUrl(`https://huggingface.co/some-org/some-repo/resolve/${'a'.repeat(39)}/model.gguf`)).toBe(false);
    expect(checkUrl(`https://huggingface.co/some-org/some-repo/resolve/${'a'.repeat(41)}/model.gguf`)).toBe(false);
    expect(checkUrl(`https://huggingface.co/some-org/some-repo/resolve/${'A'.repeat(40)}/model.gguf`)).toBe(false);
  });
  it('refuses an address that is not a file in a repository at a commit', () => {
    expect(checkUrl(`https://huggingface.co/some-org/some-repo/blob/${COMMIT}/model.gguf`)).toBe(false);
    expect(checkUrl(`https://huggingface.co/some-org/resolve/${COMMIT}/model.gguf`)).toBe(false);
    expect(checkUrl(`https://huggingface.co/some-org/some-repo/resolve/${COMMIT}/dir/model.gguf`)).toBe(false);
    expect(checkUrl(`https://huggingface.co/some-org/some-repo/resolve/${COMMIT}/`)).toBe(false);
    expect(checkUrl(`${URL_OF('model.gguf')}?download=true`)).toBe(false);
    expect(checkUrl(`${URL_OF('model.gguf')}#x`)).toBe(false);
    expect(checkUrl('')).toBe(false);
  });
  it('refuses an address whose last part is not the entry\'s file', () => {
    expect(checkUrl(URL_OF('model.gguf'), 'other.gguf')).toBe(false);
    expect(checkUrl(URL_OF('model.gguf'), 'Model.gguf')).toBe(false);
  });
});

describe('what git ignores', () => {
  it('ignores the built framework and the model files, so neither can be committed by accident', () => {
    const lines = readFileSync(resolve(repoRoot, '.gitignore'), 'utf8').split('\n').map((line) => line.trim());
    expect(lines).toContain('ios/Frameworks/');
    expect(lines).toContain('ios/models/*.gguf');
  });
});
