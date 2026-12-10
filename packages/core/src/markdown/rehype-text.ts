type HastNode = { type?: string; tagName?: string; value?: string; children?: HastNode[]; properties?: Record<string, unknown> };
type TocRef = { id?: string; depth?: number; title?: string };
export type TextFrag = { type: 'content'; value: string; paraId: number; tocIndex?: number; skipSearch?: boolean };

export function rehypeText() {
  return (tree: HastNode, file: { data?: { toc?: TocRef[]; texts?: TextFrag[] } }) => {
    file.data = file.data || {};
    const toc = file.data.toc || [];
    const texts: TextFrag[] = [];
    const paraIdOf = new WeakMap<object, number>();
    let nextParaId = 0;
    let tocCursor = -1;
    let currentTocIndex: number | undefined;

    const isContainer = (node: HastNode | undefined): boolean => {
      if (!node || node.type !== 'element') return false;
      const tag = node.tagName;
      if (tag === 'p' || tag === 'ul' || tag === 'ol' || tag === 'root') return true;
      return typeof tag === 'string' && /^[A-Z]/.test(tag);
    };

    const containerOf = (ancestors: HastNode[]) => {
      for (let i = ancestors.length - 1; i >= 0; i--) {
        const a = ancestors[i];
        if (a && isContainer(a)) return a;
      }
      return tree;
    };

    const walk = (node: HastNode | undefined, ancestors: HastNode[]) => {
      if (!node) return;
      if (node.type === 'element' && /^h[1-6]$/.test(node.tagName ?? '')) {
        tocCursor += 1;
        if (tocCursor < toc.length) currentTocIndex = tocCursor;
        for (const c of node.children || []) walk(c, [...ancestors, node]);
        return;
      }
      if (node.type === 'text') {
        const parent = ancestors[ancestors.length - 1];
        if (parent && /^h[1-6]$/.test(parent.tagName ?? '')) return;
        const v = node.value || '';
        if (!v.trim()) return;
        const container = containerOf(ancestors);
        if (!paraIdOf.has(container)) paraIdOf.set(container, nextParaId++);
        const paraId = paraIdOf.get(container)!;
        const frag: TextFrag = { type: 'content', value: v, paraId };
        if (currentTocIndex !== undefined) frag.tocIndex = currentTocIndex;
        // DM-806: không index code block (nằm trong `pre`/`code`). Code chiếm phần lớn
        // dung lượng index nhưng hiếm khi được tìm kiếm; Skip giúp index nhẹ hơn.
        if (ancestors.some((a) => a?.tagName === 'pre' || a?.tagName === 'code')) {
          frag.skipSearch = true;
        }
        texts.push(frag);
        return;
      }
      if (Array.isArray(node.children)) {
        for (const c of node.children) walk(c, [...ancestors, node]);
      }
    };

    walk(tree, []);
    file.data.texts = texts;
  };
}
