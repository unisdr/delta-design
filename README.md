# DELTA design

The DELTA design system: design tokens, guidelines and a working example page built with React Aria and Tailwind. It is the source of truth for how DELTA looks and behaves. Where Figma disagrees with DESIGN.md or tokens.json, DESIGN.md and tokens.json win.

Version 0.7.5, 11 December 2026.

## What is in this repo

- `delta-react-aria-example.html` - the example page as one file. Open it in any browser, no install needed.
- `docs/` - DESIGN.md (guidelines), tokens.json and tokens.css (design tokens). Read DESIGN.md first.
- `example-page-source/` - the React code of the example page (React Aria + Tailwind, built with Vite). To build it: `npm install`, then `npm run build`.
  - `lib/` shared components and styles (tokens.css, theme.css)
  - `src/` the screens
  - `*.cjs` accessibility checks (WCAG 2.2 AA)

## Related repo

- [delta-feature-prototypes](https://github.com/unisdr/delta-feature-prototypes) - one HTML prototype per feature, with a README and design notes, for review and testing before implementation.

## How the pieces fit

1. Design rules and tokens are agreed and documented here.
2. Feature screens are prototyped in delta-feature-prototypes and checked against these rules.
3. Approved screens are built as React code and added to the DELTA application.
4. DESIGN.md, tokens.json and tokens.css are copied read-only into the DELTA repo (`_docs/design/`). Changes are made here first.

## Setup for developers (one-time, owner: ICT tech lead)

- `tokens.css` overrides Tailwind. For colour, spacing, corner radius, shadow, font size and font weight, only the values in `tokens.css` may exist in the Tailwind setup. Tailwind's own defaults for these are switched off.
- Anything `tokens.css` does not define (for example z-index) uses Tailwind's default until the design system defines it. Do not invent values.
- Status: not confirmed as done. The tech lead confirms here when the setup is complete.

## Open tasks

- Test the lighter font weights and pale borders on a standard-density monitor before final sign-off.

## Menu structure (product content)

Settings is a desktop dropdown and a mobile menu group.

- Data: Hazardous events, Disaster events, Disaster impact
- Analysis: Sectors, Hazards, Disaster events
- About: About the system, Technical specifications, Partners, Methodologies, Support, FAQ
- Settings: System settings, Access management, Organization management, Geographic levels, Sectors, API keys, Assets, Baseline data, Human effects breakdowns
- Avatar menu: Profile, Change password, TOTP (2FA), then a divider and Sign out

Human effects data is entered in Disaster impact. Human effects breakdowns in Settings is where admins set up the country's own breakdowns (today "Human effects", "Manage disaggregations").

