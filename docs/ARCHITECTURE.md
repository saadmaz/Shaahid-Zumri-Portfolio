# Architecture

## Files

- `main.js` sizes the canvas, keeps the clock and handles the day/night switch. It draws one still frame when the visitor prefers reduced motion.
- `match.js` draws the match. `createMatch(context)` returns `draw(time)`, `resize(width, height)` and `setTheme(name)`.

## One frame

Every frame depends only on the time in the loop, so nothing can drift, and any moment can be drawn on its own.

1. `focus(t)` finds where the camera looks: the ball carrier, moving smoothly to the next one after each pass.
2. The stadium is drawn from back to front: sky, floodlights, stand, grass, boards and lines.
3. `attacker`, `hero`, `defender`, `chaser` and `referee` each return a position, a depth and a pose for time `t`.
4. Players, ball, posts and turf are sorted by depth and painted.

## Space

A place on the pitch is an `x` along the pitch and a `depth`. Depth is also the scale: 1 is close to the viewer, 0.6 is the far touchline. That one number gives the perspective of the grass, the lines and the players.

## Players

A pose is a set of limb angles measured from straight down, plus the lean and the height of the hips. Running, passing, diving and celebrating are poses blended over time. Strides are tied to the distance covered, so feet do not slide.

## The move

| Seconds | What happens |
| --- | --- |
| 0 to 6.4 | Four passes along the line, with defenders arriving at each one |
| 8.0 | Shaahid fends off a tackle |
| 9.4 | He sidesteps the last defender |
| 10.5 | He dives; the try is scored at 10.95 |
| 11.4 to 13.6 | He gets up and celebrates with the team |
| 13.6 to 14.1 | Wipe back to the start |
