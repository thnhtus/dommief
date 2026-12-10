import React, { Component, useState } from 'react';
import { getDemo } from './DemoRegistry.js';
import { useSiteData } from '../theme-api.js';

export interface DemoProps {
  id: string;
  source?: string;
  src?: string;
  title?: string;
  /** Locale của trang (do rehype-demo gắn lúc transform) — quyết định nhãn toolbar. */
  locale?: string;
}

class DemoErrorBoundary extends Component<{ children: React.ReactNode; fallback: React.ReactNode }, { hasError: boolean }> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

export function DomDemo({ id, source, title, locale }: DemoProps) {
  const [showCode, setShowCode] = useState(false);
  const site = useSiteData();
  const fallbackLocale = site.locales?.[0]?.id ?? '';
  const table = (locale ? site.messages?.[locale] : undefined) ?? site.messages?.[fallbackLocale] ?? {};
  const label = (key: string, fallback: string) => table[key] ?? fallback;
  const demo = getDemo(id);

  const codeFallback = source ? (
    <pre className="dommief-demo__code">
      <code>{source}</code>
    </pre>
  ) : null;

  return (
    <div className="dommief-demo" data-demo-id={id}>
      {title ? <h4 className="dommief-demo__title">{title}</h4> : null}
      <div className="dommief-demo__preview">
        {demo ? (
          <DemoErrorBoundary fallback={codeFallback}>
            {React.createElement(demo)}
          </DemoErrorBoundary>
        ) : (
          codeFallback
        )}
      </div>
      <div className="dommief-demo__toolbar">
        <button type="button" onClick={() => setShowCode((v) => !v)}>
          {showCode ? label('demo.hideCode', 'Hide code') : label('demo.viewCode', 'View code')}
        </button>
        <button
          type="button"
          onClick={() => {
            if (source && typeof navigator !== 'undefined' && navigator.clipboard) {
              navigator.clipboard.writeText(source);
            }
          }}
        >
          {label('demo.copy', 'Copy')}
        </button>
      </div>
      {showCode && source ? (
        <pre className="dommief-demo__code">
          <code>{source}</code>
        </pre>
      ) : null}
    </div>
  );
}


export interface DemoCardProps {
  /** Tiêu đề nhóm demo. */
  title?: string;
  /** Mô tả ngắn dưới tiêu đề. */
  description?: string;
  children?: React.ReactNode;
}

/**
 * DM-930/931: nhóm nhiều demo dưới một card. Chỉ là composition (không iframe/sandbox):
 * nội dung con (DomDemo) vẫn render/hành xử như cũ; Docs preset cũ không dùng component này
 * nên markup mặc định của một demo đơn không đổi.
 */
export function DemoCard({ title, description, children }: DemoCardProps) {
  return (
    <section className="dommief-demo-card">
      {title ? <h3 className="dommief-demo-card__title">{title}</h3> : null}
      {description ? <p className="dommief-demo-card__desc">{description}</p> : null}
      <div className="dommief-demo-card__body">{children}</div>
    </section>
  );
}

/** @deprecated Use DomDemo */
export const DumiDemo = DomDemo;
