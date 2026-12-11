import { afterEach, describe, expect, it, vi } from 'vitest';
import { inspectForms } from '../../src/collectors/forms';

function form(action: string) {
  return { action, getAttribute: () => null };
}
function submitter(formElement: ReturnType<typeof form>, type: string, formAction: string | null, resolvedAction?: string) {
  return {
    tagName: type === 'button' ? 'BUTTON' : 'INPUT',
    type,
    form: formElement,
    formAction: resolvedAction ?? formAction ?? formElement.action,
    getAttribute: (name: string) => name === 'formaction' ? formAction : null,
  };
}
function page(forms: ReturnType<typeof form>[], controls: ReturnType<typeof submitter>[] = [], baseURI = 'https://page.test/base/') {
  vi.stubGlobal('document', {
    URL: 'https://page.test/current?private=value',
    baseURI,
    querySelectorAll: (selector: string) => selector === 'form' ? forms : controls,
  });
  vi.stubGlobal('location', { href: 'https://page.test/current?private=value', origin: 'https://page.test' });
}
afterEach(() => vi.unstubAllGlobals());

describe('form destination observations', () => {
  it('resolves a relative form action against the document base and emits only its scheme', () => {
    const baseURI = 'http://submit.test/forms/';
    const action = new URL('../receive?secret=value', baseURI).href;
    page([form(action)], [], baseURI);

    const result = inspectForms();
    expect(result).toEqual({ targets: [{ scheme: 'http', targetKind: 'FORM_ACTION' }], status: 'COMPLETE' });
    expect(JSON.stringify(result)).not.toContain('submit.test');
    expect(JSON.stringify(result)).not.toContain('secret');
  });

  it('uses the browser-resolved document destination when action is omitted', () => {
    page([form('https://page.test/current?private=value')]);
    expect(inspectForms()).toEqual({ targets: [{ scheme: 'https', targetKind: 'FORM_ACTION' }], status: 'COMPLETE' });
  });

  it('observes an applicable formaction on a submitter associated through its form property', () => {
    const associatedForm = form('https://page.test/send');
    const externalSubmitter = submitter(associatedForm, 'submit', '../legacy?secret=value', 'http://submit.test/legacy?secret=value');
    page([associatedForm], [externalSubmitter]);

    const result = inspectForms();
    expect(result).toEqual({ targets: [
      { scheme: 'https', targetKind: 'FORM_ACTION' },
      { scheme: 'http', targetKind: 'SUBMITTER_FORMACTION' },
    ], status: 'COMPLETE' });
    expect(JSON.stringify(result)).not.toContain('submit.test');
    expect(JSON.stringify(result)).not.toContain('secret');
  });

  it('observes formaction on image submit controls', () => {
    const associatedForm = form('https://page.test/send');
    page([associatedForm], [submitter(associatedForm, 'image', 'http://submit.test/image', 'http://submit.test/image')]);
    expect(inspectForms()).toEqual({ targets: [
      { scheme: 'https', targetKind: 'FORM_ACTION' },
      { scheme: 'http', targetKind: 'SUBMITTER_FORMACTION' },
    ], status: 'COMPLETE' });
  });

  it('ignores non-submit controls and submitters without formaction', () => {
    const associatedForm = form('https://page.test/send');
    page([associatedForm], [
      submitter(associatedForm, 'button', 'http://other.test/', 'http://other.test/'),
      submitter(associatedForm, 'submit', null),
    ]);
    expect(inspectForms()).toEqual({ targets: [{ scheme: 'https', targetKind: 'FORM_ACTION' }], status: 'COMPLETE' });
  });

  it('returns a complete empty snapshot when no forms exist', () => {
    page([]);
    expect(inspectForms()).toEqual({ targets: [], status: 'COMPLETE' });
  });

  it('downgrades coverage for an unresolvable declared destination', () => {
    page([form('http://[')]);
    expect(inspectForms()).toEqual({ targets: [], status: 'PARTIAL' });
  });

  it('reports inaccessible form inspection without exposing an error', () => {
    vi.stubGlobal('document', { querySelectorAll() { throw new Error('private form data'); } });
    const result = inspectForms();
    expect(result).toEqual({ targets: [], status: 'UNAVAILABLE' });
    expect(JSON.stringify(result)).not.toContain('private');
  });
});
