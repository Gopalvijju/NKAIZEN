---
tags: [adr, frontend, angular]
status: accepted
---

# ADR-003: Angular Inline Templates and Inline Styles

**Status**: Accepted  
**Relates to**: [[../04-Frontend/Component Architecture]]

## Context

Angular components can use either:
- Separate `.html` and `.css` files (`templateUrl`, `styleUrls`)
- Inline `template` and `styles` properties in the `@Component` decorator

## Decision

All NKAIZEN Angular components use **inline templates and inline styles**. No separate `.html` or `.css` files.

Additionally: CSS must use **concrete hex values** — never CSS custom properties (`var(--primary)`), because there is no global CSS variable stylesheet. Nested SCSS (`&.active`) is not supported in Angular inline styles — use flat selectors (`.tab.active {}`).

## Rationale

| Factor | Separate files | Inline |
|--------|---------------|--------|
| Co-location | ❌ Split across files | ✅ One file |
| Claude Code edits | ❌ Multiple file reads | ✅ Single file |
| Build size | Equal | Equal |
| CSS variables | Requires global setup | N/A (hex instead) |
| Refactoring | More file moves | ✅ Simpler |

## Consequences

**Easier:**
- AI tooling (Claude Code) can read/edit a full component in one file
- Less file management when moving or renaming components
- Smaller component footprint for simple UI modules

**Harder:**
- Long components become harder to read (keep components small)
- No IDE `.html` file features (autocomplete is still fine in `template: \`...\``)

**Rule:** Any new component must use `template: \`...\`` and `styles: [\`...\`]` — never `templateUrl` or `styleUrls`.

[[Decisions|← Decisions]]
