# 0026: Photo-backed course maps with one shared backdrop

- Status: accepted
- Date: 2026-10-12

## Context
The five course maps were drawn schematics with a drawn shore. The coast of the event is recognisable from the air, and a photo behind the route shows where the course lies. Every map must still work without it, because the high-contrast theme shows no photo, and the route must stay readable on any part of the photo.

## Options considered
1. Keep the drawn schematics. Rejected: they say little about the place.
2. A different photo for each map. Rejected: five downloads, and five credits for photos that were not chosen to match.
3. One shared photo, a separate file from the footer image, with a position and a zoom in each map spec. Chosen: the maps show different regions, and the browser downloads one file.
4. The footer file as the backdrop. Rejected: it is a 1920 by 720 banner crop, too wide and too low for a map.

## Decision
`map-backdrop.webp` is 1600 by 1066 pixels (128,546 bytes) and has no metadata. Each map spec has a `backdrop` position and a zoom of at least 1, and the regions of the five maps overlap by at most 70 percent. The photo is an SVG `<image>` with `aria-hidden="true"` in the `background` slot, on a dark band, from the same origin. Routes are a white line (inverse foreground token) over a wider dark outline (inverse surface token); markers and the safety line have the same outline, and all outlines are drawn before all lines. A browser test samples the rendered route and markers in the light and dark themes at 360 and 1280 px.

## Consequences
- Good: lowest measured route contrast against its outline was 14.6:1, and the outline is about 2.2 to 2.6 times as wide as the line, measured from the pixels.
- Good: the high-contrast theme hides the photo and keeps a plain white-on-black diagram.
- Bad: the 1.5 km map is enlarged 2.6 times and looks soft.
- Bad: the 6 km shuttle route is drawn over open water and crosses the swim route.
- Bad: the pixel test skips the changeover zone, the safety line and the shuttle, and does not run in high contrast.

## Links
- [`course-maps.ts`](../../apps/web/src/lib/course-maps.ts), [`CourseMap.tsx`](../../apps/web/src/components/maps/CourseMap.tsx), [`map-pixels.spec.ts`](../../e2e/map-pixels.spec.ts)
- [`docs/course-maps.md`](../course-maps.md), [`docs/images.md`](../images.md)
