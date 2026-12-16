// Shared types for component API metadata extractors.
// Neutral module (no project imports) so the plugin host and the markdown
// extraction pipeline can both depend on these types without a runtime cycle.

export interface ApiProp {
  name: string;
  type?: string;
  required?: boolean;
  description?: string;
  defaultValue?: any;
}

export interface ApiEntry {
  displayName: string;
  description?: string;
  props: ApiProp[];
  /** Optional tag/declaration identifiers for multi-element selection (e.g. CEM tagName + class name). */
  selectorKeys?: string[];
  /** absolute path of the parsed source file */
  src: string;
  /** content hash of the source file */
  hash: string;
}

/** Framework-neutral component data returned by an extractor (before src/hash stamping). */
export interface ExtractedComponent {
  displayName: string;
  description?: string;
  props: ApiProp[];
  /** Optional selector identifiers (tag name, declaration/class name) for per-reference filtering. */
  selectorKeys?: string[];
}

export interface ApiExtractorContext {
  /**
   * Optional sink for an explicit, user-facing extraction warning (e.g. a missing
   * optional adapter). When an extractor emits a warning this way and returns
   * null/empty, the caller does not add its own generic parse warning.
   */
  warn?: (message: string) => void;
}

/**
 * A pluggable component metadata extractor. Built-ins (React, Vue, Web Components)
 * and plugin-contributed extractors share this contract. All methods are
 * synchronous: optional docgen runtimes are loaded via `createRequire`, matching
 * the lazy CommonJS require pattern used by the React/Vue loaders.
 */
export interface ApiExtractor {
  id: string;
  /** Return true when this extractor handles the given absolute source path. */
  handles(absPath: string): boolean;
  /**
   * Parse already-read source content into normalized components.
   * Return `null` when the file cannot be parsed / has no component; throw only for
   * an unexpected runtime/loader error the caller should surface. Soft, expected
   * problems (e.g. a missing OPTIONAL adapter dependency, invalid manifest) should
   * call `ctx.warn(message)` with an actionable message and return `null` instead of throwing.
   */
  extract(
    input: { absPath: string; content: string; src: string },
    ctx?: ApiExtractorContext,
  ): ExtractedComponent[] | null;
}
