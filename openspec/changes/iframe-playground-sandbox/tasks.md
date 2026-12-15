# Tasks

## Discovery
- [x] Thu thập evidence adopter: không có request nào (survey 2026-12-15) → implement theo yêu cầu owner, bỏ gate evidence.
- [x] Xác nhận scope: opt-in component (không bật mặc định), không phải core pipeline.

## Implementation
- [x] Thiết kế API/config opt-in: `<SandboxFrame html sandbox? title? height? />` export từ `dommief/client`; mặc định `sandbox="allow-scripts"` (không `allow-same-origin` → origin opaque).
- [x] Implement + tests: `packages/core/src/client/SandboxFrame.tsx`, `tests/sandbox-frame.test.tsx` (default sandbox, srcDoc, explicit sandbox/title/height).
- [x] Docs + example: README feature list.

## Validation
- [x] typecheck, lint, unit (tsc/eslint/vitest full suite pass).

## De-scoped
- Runtime provisioning (cài dependency trong sandbox), lifecycle, threat model đầy đủ: ngoài scope v0.1 (proposal gốc ghi đây là sản phẩm lớn) — làm khi có playground thật cần.
