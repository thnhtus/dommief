import React from 'react';
import { useRouteMeta, useT } from 'dommief/theme-api';
import styles from '../styles/layout.module.css';

// THEME-API §6: `<nav aria-label>` riêng cho mục lục (khác nhãn Navbar/Sidebar).
export function Toc() {
  const meta = useRouteMeta();
  const t = useT();
  const toc = (meta?.toc ?? []) as { id: string; depth: number; title: string }[];
  if (!toc.length) return null;
  return (
    <nav aria-label={t('ui.toc.label')} className={styles.toc!}>
      <span className={styles.toc__label!}>{t('ui.toc.label')}</span>
      {toc.map((t) => (
        <a key={t.id} href={`#${t.id}`} style={t.depth > 2 ? { paddingInlineStart: 'var(--dm-space-4)' } : undefined}>
          {t.title}
        </a>
      ))}
    </nav>
  );
}
export default Toc;
