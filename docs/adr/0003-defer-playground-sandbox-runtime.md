# ADR 0003 — Ship a static sandbox frame; defer the full playground runtime

- **Status:** Accepted
- **Date:** 2026-12-16
- **Context:** OpenSpec change `iframe-playground-sandbox` (archived 2026-12-15), reconciled by `reconcile-v040-spec-drift`
- **Deferred:** in-sandbox dependency provisioning, live dev/build lifecycle, and a full playground threat model
- **Revisit when:** a real interactive playground needs npm dependencies or a long-lived runtime

## Context

Interactive component demos were unsandboxed (`DemoCard` renders inline). The
`iframe-playground-sandbox` proposal requested isolation, but the full product — runtime isolation,
dependency provisioning, dev/build lifecycle, and security threat modeling — was large, with no
concrete requesting use case (survey 2026-12-15).

## Decision

- Ship the minimal opt-in isolation primitive: `<SandboxFrame html sandbox? title? height? />`
  exported from `dommief/client` (specified by the `demo-sandbox` capability).
- Default `sandbox="allow-scripts"` and do NOT include `allow-same-origin`, so framed content runs in
  an opaque origin without access to the parent site's storage, cookies, or same-origin DOM.
- The component is not applied automatically to existing demos; adopters opt in by rendering it.
- Defer the full playground runtime: installing dependencies inside the sandbox, a live dev/build
  server, lifecycle management, and a complete threat model. Recorded here so the deferral stays
  visible outside the archived OpenSpec change.

## Consequences

- Isolated static HTML demos are possible today with a safe default and no new service or dependency.
- The frame runs self-contained rendered HTML; it cannot provision npm packages or run a project dev
  server. That limitation is intentional until a real playground requires it.
- Granting extra sandbox permissions (for example `allow-same-origin`) remains an explicit adopter
  choice; the default must stay restrictive.
- If revisited, security threat modeling and the dependency/lifecycle design are prerequisites, not
  follow-ups; an OpenSpec change should propose the runtime before implementation.
