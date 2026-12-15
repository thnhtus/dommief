import { JSDOM } from 'jsdom';
import { afterEach, describe, expect, it } from 'vitest';

// Dựng DOM trước khi import React/testing-library (repo không dùng vitest environment jsdom).
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/' });
(globalThis as any).window = dom.window;
(globalThis as any).document = dom.window.document;
Object.defineProperty(globalThis, 'navigator', { value: dom.window.navigator, writable: true, configurable: true });

const { render, cleanup } = await import('@testing-library/react');
const { SandboxFrame } = await import('../packages/core/src/client/SandboxFrame.tsx');
afterEach(cleanup);

describe('SandboxFrame (iframe/playground sandbox, opt-in)', () => {
  it('renders an iframe with a restrictive default sandbox and the html in srcDoc', () => {
    const { container } = render(<SandboxFrame html="<button>hi</button>" />);
    const iframe = container.querySelector('iframe')!;
    expect(iframe.getAttribute('sandbox')).toBe('allow-scripts');
    expect(iframe.getAttribute('sandbox')).not.toContain('allow-same-origin');
    expect(iframe.getAttribute('srcdoc')).toContain('<button>hi</button>');
    expect(iframe.getAttribute('title')).toBe('Sandbox');
  });

  it('honours explicit sandbox, title and height', () => {
    const { container } = render(<SandboxFrame html="<b>x</b>" sandbox="allow-scripts allow-forms" title="Playground" height={320} />);
    const iframe = container.querySelector('iframe')!;
    expect(iframe.getAttribute('sandbox')).toBe('allow-scripts allow-forms');
    expect(iframe.getAttribute('title')).toBe('Playground');
    expect((iframe as HTMLIFrameElement).style.height).toBe('320px');
  });
});
