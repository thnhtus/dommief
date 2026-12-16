# demo-sandbox Specification

## Purpose

Provide an opt-in, security-isolated iframe frame for running self-contained demo or playground
HTML, without changing the default markdown demo pipeline.

## Requirements

### Requirement: Opt-in sandbox frame export

The package SHALL export an opt-in `SandboxFrame` component and its props type from
`dommief/client`. The component renders an iframe whose document is the self-contained `html` prop,
delivered through `srcDoc`, with configurable `title` and `height`. It MUST NOT be applied
automatically to existing markdown demos; adopters choose to render it.

#### Scenario: Supplied HTML renders in a framed iframe

- **WHEN** `<SandboxFrame html="<b>x</b>" />` is rendered
- **THEN** an iframe is present with the HTML in its `srcdoc`, the default title `Sandbox`, and the
  default height of 240

#### Scenario: Title and height are configurable

- **WHEN** rendered with `title="Playground"` and `height={320}`
- **THEN** the iframe uses that title and height

#### Scenario: Not enabled for the default demo pipeline

- **WHEN** a site renders its standard markdown demos without explicitly using `SandboxFrame`
- **THEN** no sandboxed iframe is added automatically

### Requirement: Restrictive default sandbox

The default iframe `sandbox` attribute SHALL be `allow-scripts` and MUST NOT include
`allow-same-origin`, so framed content runs in an opaque origin without access to the parent site's
storage, cookies, or same-origin DOM. An adopter MAY pass an explicit `sandbox` string to grant
additional permissions; the component MUST NOT silently add `allow-same-origin`.

#### Scenario: Default sandbox is restrictive

- **WHEN** `SandboxFrame` is rendered without a `sandbox` prop
- **THEN** the attribute is exactly `allow-scripts` and does not contain `allow-same-origin`

#### Scenario: Explicit sandbox override

- **WHEN** rendered with `sandbox="allow-scripts allow-forms"`
- **THEN** the iframe uses the supplied sandbox value
