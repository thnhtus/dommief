# docs/ — harness index

| File | Contents |
| --- | --- |
| [`Instructions.md`](./Instructions.md) | global rules (highest layer) |
| [`Agents.md`](./Agents.md) | 7 roles · lifecycle · 5 gates · routing · skip rules |
| [`HarnessSetup.md`](./HarnessSetup.md) | load order · resuming an unfinished task |
| [`agents/SharedRules.md`](./agents/SharedRules.md) | handoff §4 · task docs §5 · status §6 · budget §8 · AC trace §9 |
| [`agents/ProjectRules.md`](./agents/ProjectRules.md) | **adapter** — §1 sources of truth · §2 guardrails · §3 branches · §7 commands |
| [`agents/{Role}.md`](./agents/) | the procedure for each role |
| [`tasks/README.md`](./tasks/README.md) | task doc layout + templates |
| [`srs/`](./srs/README.md) · [`fsd/`](./fsd/README.md) · [`api/`](./api/README.md) | the project's reference artifacts (read, never edit) |
| [`vi/`](./vi/README.md) | Vietnamese translation of the files above — **this English set stays the source of truth**; `tasks/_templates/` is not translated (the validator parses its headings) |

## Product & planning docs

| File | Contents |
| --- | --- |
| [`library-preset.md`](./library-preset.md) | `preset: 'library'` — folder layout, `demoDir`/`api`/`importName`, limits (VI: [`vi/library-preset.md`](./vi/library-preset.md)) |
| [`plugins.md`](./plugins.md) | plugin contract — `addVitePlugins`, `modifyRoutes`, `modifySearchDocuments`, `addHtmlHeadTags` (VI: [`vi/plugins.md`](./vi/plugins.md)) |
| [`demo-card.md`](./demo-card.md) | `<DemoCard>` — titled group of demos, composition only (no sandbox/iframe) (VI: [`vi/demo-card.md`](./vi/demo-card.md)) |
| [`i18n-plan.md`](./i18n-plan.md) | Phase 9 i18n plan (Vietnamese) — issue #97, milestone v0.2.0 |
| [`library-plan.md`](./library-plan.md) | Phase 10 library-preset plan (Vietnamese) — issue #108, milestone v0.3.0 |
| [`roadmap-post-0.3.0.md`](./roadmap-post-0.3.0.md) | v0.4.0 / v0.5.0 roadmap + verified status (Vietnamese) |
| [`roadmap-opportunities.md`](./roadmap-opportunities.md) | [VI](./vi/roadmap-opportunities.md) — extension opportunities outside the roadmap, survey 2026-11-27 |
| [`discovery/`](./discovery/README.md) | [VI](./vi/discovery/README.md) — discovery records DM-937/938/939/945, all **deferred**, no adopter evidence |
| [`ui-overhaul/`](./ui-overhaul/00-system-inventory.md) | 11-phase UI review package — **deferred (2026-12-10)**, kept as reference |
