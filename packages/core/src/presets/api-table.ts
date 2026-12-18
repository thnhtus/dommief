/**
 * API Table generator for the library preset.
 * Parses JSDoc comments and TypeScript interfaces to generate
 * structured API documentation tables.
 */

export interface ApiTableOptions {
  /** Source file to parse */
  file?: string;
  /** Components to document */
  components?: string[];
  /** Include methods */
  includeMethods?: boolean;
  /** Include events */
  includeEvents?: boolean;
  /** Output format */
  format?: 'markdown' | 'html';
}

export interface ApiRow {
  name: string;
  type: string;
  description: string;
  default?: string;
}

export interface ApiTable {
  component: string;
  props: ApiRow[];
  methods?: ApiRow[];
  events?: ApiRow[];
}

/**
 * Extract props from TypeScript interface with JSDoc comments.
 */
export function extractPropsFromInterface(source: string): ApiRow[] {
  const rows: ApiRow[] = [];
  // Match interface members, optionally with JSDoc
  const memberPattern = /(?:\/\*\*\s*(.*?)\s*?\*\/\s*)?([a-zA-Z_]\w*)\??\s*:\s*([^;\n]+);/gs;
  let match: RegExpExecArray | null;
  while ((match = memberPattern.exec(source)) !== null) {
    rows.push({
      name: match[2],
      type: match[3].trim(),
      description: match[1]?.replace(/\n\s*\*/g, ' ').trim() ?? '',
    });
  }
  return rows;
}

/**
 * Generate markdown table from API rows.
 */
export function toMarkdownTable(rows: ApiRow[], title: string): string {
  const headers = ['Name', 'Type', 'Description', 'Default'];
  const lines = [
    `### ${title}`,
    '',
    `| ${headers.join(' | ')} |`,
    `| ${headers.map(() => '---').join(' | ')} |`,
  ];
  for (const row of rows) {
    lines.push(
      `| ${row.name} | \`${row.type}\` | ${row.description} | ${row.default ?? '—'} |`,
    );
  }
  lines.push('');
  return lines.join('\n');
}

/**
 * Generate HTML table from API rows.
 */
export function toHtmlTable(rows: ApiRow[], title: string): string {
  const headers = ['Name', 'Type', 'Description', 'Default'];
  const headRow = `<tr>${headers.map((h) => `<th>${h}</th>`).join('')}</tr>`;
  const bodyRows = rows
    .map(
      (r) =>
        `<tr><td><code>${r.name}</code></td><td><code>${r.type}</code></td><td>${r.description}</td><td>${r.default ?? '—'}</td></tr>`,
    )
    .join('');
  return `<h4>${title}</h4>\n<table class="dommief-api-table">\n${headRow}\n${bodyRows}\n</table>`;
}

export type { ApiTableOptions };
