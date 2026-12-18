# DemoCard

`DemoCard` groups several demos under one titled card. It is a composition wrapper only — no
iframe, sandbox, or runtime isolation. Available from `dommief/client` (the theme also renders it
when used in Markdown).

## Usage

```md
<DemoCard title="Button variants" description="Basic and size together.">

<code src="./demo/basic.tsx" title="Basic" />

<code src="./demo/size.tsx" title="Size" />

</DemoCard>
```

## Contract

| Element | Output |
| --- | --- |
| `<DemoCard title description>` | `<section class="dommief-demo-card">` |
| `title` | `<h3 class="dommief-demo-card__title">` |
| `description` | `<p class="dommief-demo-card__desc">` |
| children | `<div class="dommief-demo-card__body">` |

- Children run through the existing demo transforms: `<code src="./x.tsx" />` and
  ` ```tsx demo ` fences become `DomDemo` exactly as they do outside a card.
- Additive: a standalone demo without `<DemoCard>` keeps its current markup and behavior;
  `preset: 'docs'` sites are unaffected because they do not use the component.
- SSR-safe: the component has no `window` dependency. Toolbar labels come from theme locale
  messages (`demo.viewCode`, `demo.hideCode`, `demo.copy`) with English fallbacks.
- Missing demo source still emits the existing `demo_src_missing` warning, not a build failure.

## Limits

- No iframe/playground/sandbox and no dependency provisioning for demos.
- No auto-grouping: authors opt in per page with `<DemoCard>`.
- The tag is normalized from HTML's lowercase form (`democard`/`demo-card`) during the rehype
  pass; write it as `<DemoCard>` in Markdown.

Source: `packages/core/src/client/Demo.tsx`, `packages/core/src/markdown/rehype-demo.ts`,
`packages/core/src/markdown/to-module.ts`.
