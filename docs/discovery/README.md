# Discovery records (DM-937 / DM-938 / DM-939 / DM-945)

Status: **defer** — no adopter/user research yet to prove demand. These decisions are recorded to avoid scope creep in v0.4.0; reopen them when there is real evidence.

## DM-937 — Adopter workflows (discovery)

**Defer.** No task or issue in this repo asks for a docs site that embeds a separate blog/docs site, a custom theme, or a custom app shell. No adopter interviews were run. No new feature was built; the plugin hooks (`docs/plugins.md`) are enough for adopters to extend the site themselves. Reopen when ≥2 adopters request the same kind of workflow.

## DM-938 — Monorepo aggregation spike

**Defer.** This repo is a single package (one site, one `dommief.config.ts`). There is no data on demand for aggregating multiple packages into one output; the `packages` array already supports several packages in one site. No monorepo-specific resolver/aggregator was added. Reopen when an issue/PR asks for cross-repo aggregation.

## DM-939 — Auto-route from content tree

**Defer.** The current nav/sidebar config is explicit (`docs/.dommief/config.ts`) and already has test coverage (`tests/routes.test.ts`). Auto-routing from the content tree changes the UX and risks duplicate routes; there is no adopter signal. Not implemented. Reopen when there is a concrete request for "zero-config docs".

## DM-945 — Discovery: route migration & search use cases

**Defer.** No adopter has provided evidence of a need for URL migration, broken inbound links, or search-provider/index-size limits. The survey in `docs/roadmap-opportunities.md` (DM-945) only reached the adopter questions and a review of docs/examples; no search or routing code changed. Reopen when ≥2 adopters report the same problem with URL migration, inbound links, or search scale.
