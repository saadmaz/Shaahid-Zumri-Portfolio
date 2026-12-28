# 0001: No framework and no build step

- Status: accepted
- Date: 2026-12-28

## Context

The launching page is one screen: a headline over an animated rugby match. It should load fast on a phone and be easy to pick up again months later.

## Decision

Write plain HTML, CSS and JavaScript modules, and draw the match with Canvas 2D. Publish the `public/` folder as it is. Development tools are allowed; runtime dependencies are not.

## Consequences

- Visitors download only the page, its script and two font files.
- There is no build to break or keep up to date.
- The animation code is written and maintained here.
- When the full site is planned, this decision should be looked at again.
