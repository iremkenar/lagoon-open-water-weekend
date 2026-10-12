# Course maps

## Overview

Every course page shows a schematic map between the facts and the sessions: a route, numbered markers and a numbered legend, drawn over an aerial photograph. The maps are original drawings with invented coordinates, not traced from a real map. They are rendered on the server as inline SVG, with no client code and no map service, and they come with a text alternative and a note in both languages: "Schematic drawing, not to scale and not for navigation." (Turkish: "Şematik çizim; ölçekli değildir ve yön bulmak için kullanılmaz.")

![The 6 km course page with its map](media/course-6km-1280-default.png)

## The typed spec

[`course-maps.ts`](../apps/web/src/lib/course-maps.ts) holds one spec for each course and is the single source of truth for the drawing, the legend and the description.

| Field | Meaning |
| --- | --- |
| `courseId` | The course the map belongs to |
| `backdrop` | Position (0 to 1) and zoom (at least 1) of the region of the shared photo shown behind the map |
| `points` | Markers in course order: `kind`, `x` and `y` in a 400 by 240 box, and an optional label offset `dx`, `dy` |
| `lines` | `swimRoute`, `safetyLine` and, on the 6 km, `shuttle`, as SVG path data |
| `nearShore` | Set for the kids' swim, to pick its description |

The markers are numbered 1, 2, 3 and so on in the order of the array. Each kind of point has its own shape, so no meaning rests on colour:

| Kind | Shape | Where |
| --- | --- | --- |
| `start` | square | every map |
| `finish` | flag | every map |
| `buoy` | circle | every map |
| `checkpoint` | triangle | 6 km |
| `feeding` | diamond | 6 km only |
| `changeover` | wide rectangle | relay only |

Lines differ by pattern: the swim route is solid, the safety boat line is dashed (`8 6`), and the optional shuttle boat route to the start is a dash and dot line (`14 5 3 5`).

## What each map shows

- **1.5 km** and **3 km:** a loop that starts and finishes on the beach, with three and four turn buoys. The 3 km legend also says that a swim buoy is mandatory.
- **6 km:** a point-to-point route from the headland side (Kelebekler Vadisi) to the beach, with two checkpoints, a feeding point and a turn buoy, a safety line, the optional shuttle route and the swim buoy rule.
- **Relay 4x500 m:** a short loop with three buoys and a changeover zone on the beach.
- **Kids' fun swim:** a small shape near the shore with two buoys.

## Legend, description and note

The legend is a real HTML list under the drawing ([`CourseMap.tsx`](../apps/web/src/components/maps/CourseMap.tsx)). It has one row for each marker and each line, with the same symbol as the map on a small dark chip. Place names come from the API in the page language ("Start: Kelebekler Vadisi"), and the other wording from the message files. The swim buoy rule appears for every course with a mandatory buoy.

The drawing is an `<svg role="img">` with a title and a long description. The description names the course, the distance, where it starts and finishes and what is on the way (turn buoys, checkpoints, the feeding point, the safety line, the shuttle route), and says that the route is drawn over an aerial photograph and is schematic. It is assembled from message templates by course layout (loop, point-to-point, relay, near shore); lists are joined with commas, not with `Intl.ListFormat`, to keep the text identical across Node builds. The legend symbols are hidden from assistive technology, so the title and description are read once.

## The photo behind the map

All five maps use one shared photo, `map-backdrop.webp`, drawn as an SVG `<image>` with `aria-hidden="true"` on a dark band, and each spec shows a different region of it. In the high-contrast theme the photo is hidden and the map is a plain diagram on a solid band. The file, its budget and its credit are described in [images](images.md), and the decision is [0026](decisions/0026-photo-backed-course-maps-with-one-shared-backdrop.md).

Routes are a white line (the inverse foreground token) over a wider dark outline (the inverse surface token), and the markers and the safety line have the same outline, so only existing tokens are used. All outlines are drawn before all lines, so a crossing never cuts a white line, and dashed outlines have flat ends so the gaps stay open. The graphics are listed as `mapGraphicPairs` in the [contrast manifest](../packages/ui/src/tokens/contrast-pairs.ts) (3:1, and 7:1 in high contrast).

## Tests

- [`tests/course-maps.test.ts`](../tests/course-maps.test.ts) reads the API seed and the specs together. It fails if a seed course has no map or a map has no seed course, if the feeding point or the shuttle route appears on a course other than the 6 km, if the changeover zone appears outside the relay, if a course with a mandatory buoy has no buoy item or no swim buoy rule, or if a legend wording is missing in a language. It also checks that every marker lies inside the drawing, that number labels keep at least 8 px from every line and 14 px from every marker and every other label, that markers keep at least 14 px from the safety and shuttle lines, that the five regions of the photo overlap by at most 70 percent of their combined area, and that the map source has no client code, no external address, no event handler and exactly one image.
- [`CourseMap.test.tsx`](../apps/web/src/components/CourseMap.test.tsx) renders every map in both languages: a non-empty title and description, the note, a legend row for every marker with the same kind and shape, digits as the only text in the drawing, one decorative image on a dark band, outlines before lines, and a markup size under 10 KB.
- [`maps.spec.ts`](../e2e/maps.spec.ts) checks the five pages in a browser: the position between the facts and "When and where", the shapes, the swim buoy rule on the 3 km and 6 km only, the photo shown or hidden by theme, and axe scans of all five pages in three themes and two languages. Console output and external requests are covered by [`console.spec.ts`](../e2e/console.spec.ts) and [`images.spec.ts`](../e2e/images.spec.ts).
- [`map-pixels.spec.ts`](../e2e/map-pixels.spec.ts) measures real rendered pixels along the route and around the markers, in the light and dark themes at 360 and 1280 px. The lowest measured contrast between the white route and its outline was 14.6:1 (light, 360 px), and the outline measured 2.2 to 2.6 times as wide as the line. The test also checks that the photo loads, and it skips samples near vertices and crossings.

## How to add or change a map

Add a spec to `courseMaps` for the course id, with a distinct backdrop region, and the legend, the description and the tests follow from it. Keep every label at least 8 px from the lines, and run the unit tests and the browser tests.

## Limitations and known gaps

- The feeding point, the shuttle route and the checkpoints live in the map specs, not in the API data, so the tests guard the specs against the seed, not the data against the maps.
- The 6 km shuttle route is drawn over open water and crosses the swim route.
- The 1.5 km map is enlarged 2.6 times and looks soft.
- The pixel test measures the swim route and the point markers only, and skips the changeover zone, the safety line and the shuttle. It does not run in the high-contrast theme, where there is no photo.
- A relay description says "four legs" in fixed text.
- There is no manual screen-reader pass.

## Related

[Images](images.md), [public data pages](public-pages.md), decision [0026](decisions/0026-photo-backed-course-maps-with-one-shared-backdrop.md).
