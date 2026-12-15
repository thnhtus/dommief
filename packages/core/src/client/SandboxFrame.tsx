import React, { useMemo } from 'react';

export interface SandboxFrameProps {
  /** HTML tự chứa (đã render sẵn) để chạy trong iframe sandbox. */
  html: string;
  /** `sandbox` attribute. Mặc định chỉ `allow-scripts` (KHÔNG `allow-same-origin` → origin opaque, không đụng storage/cookie của site). */
  sandbox?: string;
  title?: string;
  height?: number;
}

/**
 * Iframe sandbox opt-in cho demo/playground: chạy HTML trong origin riêng, tách khỏi
 * site. Không bật mặc định; muốn cấp thêm quyền thì truyền `sandbox` tường minh.
 */
export function SandboxFrame({ html, sandbox = 'allow-scripts', title = 'Sandbox', height = 240 }: SandboxFrameProps) {
  const doc = useMemo(
    () => `<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0">${html}</body></html>`,
    [html],
  );
  return (
    <iframe
      title={title}
      sandbox={sandbox}
      srcDoc={doc}
      style={{ width: '100%', height, border: 0, display: 'block' }}
    />
  );
}
