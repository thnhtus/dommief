# Proposal

## Why
Iframe/playground/sandbox cho demo tương tác. Hiện DemoCard không sandbox.

## What Changes
- (Defer) Runtime isolation, dependency provisioning, lifecycle, security (threat model) — sản phẩm lớn.
- Chỉ xem xét khi có request cụ thể.

## Capabilities
### New Capabilities
- `demo-sandbox`: iframe/playground sandbox (defer).

### Modified Capabilities
- (none)

## Impact
- Demo pipeline, client Demo, security review, e2e.
