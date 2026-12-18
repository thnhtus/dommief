/**
 * SEO utilities for the library preset.
 * Generates meta tags, Open Graph, and Twitter Card metadata.
 */

export interface SeoOptions {
  title?: string;
  description?: string;
  image?: string;
  url?: string;
  siteName?: string;
  twitterHandle?: string;
  keywords?: string[];
  author?: string;
}

export interface SeoMeta {
  name?: string;
  property?: string;
  content: string;
}

/**
 * Generate SEO meta tags from options.
 */
export function generateSeoTags(options: SeoOptions): SeoMeta[] {
  const tags: SeoMeta[] = [];

  if (options.title) {
    tags.push({ property: 'og:title', content: options.title });
    tags.push({ name: 'twitter:title', content: options.title });
  }

  if (options.description) {
    tags.push({ name: 'description', content: options.description });
    tags.push({ property: 'og:description', content: options.description });
    tags.push({ name: 'twitter:description', content: options.description });
  }

  if (options.image) {
    tags.push({ property: 'og:image', content: options.image });
    tags.push({ name: 'twitter:image', content: options.image });
    tags.push({ name: 'twitter:card', content: 'summary_large_image' });
  } else {
    tags.push({ name: 'twitter:card', content: 'summary' });
  }

  if (options.url) {
    tags.push({ property: 'og:url', content: options.url });
  }

  if (options.siteName) {
    tags.push({ property: 'og:site_name', content: options.siteName });
  }

  if (options.keywords?.length) {
    tags.push({ name: 'keywords', content: options.keywords.join(', ') });
  }

  if (options.author) {
    tags.push({ name: 'author', content: options.author });
  }

  tags.push({ property: 'og:type', content: 'website' });

  return tags;
}

/**
 * Render SEO tags as HTML string for injection into <head>.
 */
export function renderSeoTags(tags: SeoMeta[]): string {
  return tags
    .map((tag) => {
      if (tag.property) {
        return `<meta property="${escapeHtml(tag.property)}" content="${escapeHtml(tag.content)}">`;
      }
      return `<meta name="${escapeHtml(tag.name ?? '')}" content="${escapeHtml(tag.content)}">`;
    })
    .join('\n');
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
