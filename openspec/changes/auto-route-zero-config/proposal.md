# Proposal

## Why
Zero-config docs: tự sinh route từ content tree khi thiếu `.md` navigation. Hiện routing explicit.

## What Changes
- (Defer) Chỉ làm opt-in plugin/helper sau khi có demand; không bật mặc định.
- Cần proposal route stability/slug/nav + decision.

## Capabilities
### New Capabilities
- `auto-route-content-tree`: auto-route từ content tree (opt-in, defer).

### Modified Capabilities
- (none)

## Impact
- `packages/core/src/routes.ts`, nav/sidebar config, tests/routes.test.ts.
