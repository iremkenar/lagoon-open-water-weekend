# Photos

The site uses photos only as decorative backgrounds: one in the banner of each page that has a banner, one in the footer of every page, and one shared backdrop behind the five course maps. Each photo is listed with its photographer, site and source address on the [photo credits page](../apps/web/src/app/%5Blocale%5D/photo-credits/page.tsx), which also says where each one is used.

## Rules

- Every banner and footer photo is an `<img>` with `alt=""` and `aria-hidden="true"`, served by `next/image` from the site itself. The map backdrop is an SVG `<image>` with `aria-hidden="true"`, also from the site itself. No request goes to another host.
- Text over a photo sits on a scrim: the inverse surface colour at the opacity of the `--lg-scrim-opacity` token, which is 0.6 ([decision 0025](decisions/0025-photo-backdrops-and-a-measured-60-percent-scrim.md)).
- The high-contrast theme shows no photo. The slot is hidden and the solid band remains.
- Only resized WebP copies are committed, never the originals, and they carry no EXIF, XMP or colour-profile chunk. A unit test reads the files to check this.

## Measured legibility

Legibility is measured from real pixels, not derived from the token. A browser test ([`legibility.spec.ts`](../e2e/legibility.spec.ts)) makes the text transparent, screenshots the banner and the footer, decodes the picture on a canvas and compares the actual text colour with the 95th percentile luminance of the pixels behind each text box. It requires 4.5:1 for text under 24 px (or under 18.66 px when bold) and 3:1 for larger text, reading size and weight from the computed style. It runs for a sample of seven combinations of page, width, theme and language, and one control. The control removes the scrim and expects the measurement to fail, which shows that it can.

In English the lowest margins were the home lead text (4.92:1 against 4.5) and the start lists lead text (4.89:1); the weakest text on the course pages was the yellow "Course details" label (3.74:1 on the 1.5 km page, against 3). No page needed a gradient or a per-image override at 0.6. In English the footer measured between 6.18:1 and 11.94:1.

## Files and budgets

The files in `apps/web/public/images/` are eleven banners and the footer image, all 1920 by 720 pixels so that the banners stay full width, plus one map backdrop of 1600 by 1066 pixels. The budgets apply to the committed files ([decision 0027](decisions/0027-image-weight-budgets.md)):

| Budget                                                 | Limit  |
| ------------------------------------------------------ | ------ |
| Banner plus footer image of a page without a map       | 400 KB |
| Banner, footer image and map backdrop of a course page | 540 KB |
| Map backdrop                                           | 140 KB |
| Home page banner                                       | 250 KB |
| Any other file                                         | 150 KB |
| All files together                                     | 3 MB   |

Measured sizes: home 206,378 B, map backdrop 128,546 B, schedule 148,288 B, start lists 146,706 B, 3 km 122,858 B, results 104,270 B, relay 100,356 B, courses 98,678 B, 1.5 km 93,078 B, 6 km 90,130 B, photo credits 89,920 B, footer 87,926 B and kids 75,708 B. All together: 1,492,842 B. The largest course page carries at most 148,288 + 87,926 + 128,546 bytes of images.

`scripts/prepare-images.mjs` makes the files. It takes the folder with the original photos as its argument, only reads from it, and writes the WebP copies. Each entry has a crop (left, top, width and height in pixels of the original), an optional `mirror` flag that flips the photo horizontally before the crop, and an output size. A crop is resized to the output size, so a tight crop is enlarged and the scrim hides the softness. The script lowers the WebP quality in steps until the file fits its limit and exits with an error if it cannot, instead of reducing the width. The schedule and start lists photos needed quality 46; the others stayed at 70.

## Manifest

`apps/web/src/lib/images.ts` is the typed manifest. For every image it holds the photographer, the site, the source address, the size, the use and a focal point (percentages) that becomes the CSS object position. The map backdrop and the footer image come from the same photo, so the credits page lists that photo once with both uses.

Images where a person is the subject can also have a subject box: x, y, width and height as fractions of the committed image, set by looking at the final file. It is set for the 1.5 km, 3 km and 6 km photos. The 1.5 km photo is flipped before the crop and is marked `mirrored`; the credits page says so.

## Map backdrop

The five course maps are drawn over one shared aerial photograph ([decision 0026](decisions/0026-photo-backed-course-maps-with-one-shared-backdrop.md), [course maps](course-maps.md)). `map-backdrop.webp` is made by the same script from the same source photo as the footer image, as a separate file. Each map spec has a `backdrop` with a position and a zoom (at least 1), which place a different region of the photo behind each map. The photo is drawn as an SVG `<image>` with `aria-hidden="true"`, in the `background` slot, on top of a solid dark band. The browser downloads the file once per page.

Routes are a white line over a wider dark outline, and the markers and the safety line have the same outline. A browser test samples the rendered route and the markers pixel by pixel, for the 6 km map at 360 px in the light and dark themes: the lowest contrast between the white line and its outline was 14.6:1, and the outline measured at least 2.2 times as wide as the line.

## Replacing a photo

`next start` keeps optimised copies in `.next/cache/images`, keyed by the image address. A file replaced under the same name keeps being served from the old cache until that folder is deleted, and the tests do not notice, because they read the committed files. Delete `apps/web/.next` before a build when a photo has changed, or give the new file a new name ([decision 0028](decisions/0028-stale-optimised-images-after-a-replacement.md)).

## Screenshots

The home page, the 6 km course page with its map and the results page, in English, with the API running on a fixed clock (Sunday 30 May 2027, 09:30), in the default theme and in high contrast. The high-contrast theme shows no photo.

|                            | 360 px                                                                                                                         | 1280 px                                                                                                                     |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| Home, default              | ![Home page at 360 px in the default theme, with a photo banner, two entry tiles and course cards](media/home-360-default.png) | ![Home page at 1280 px in the default theme](media/home-1280-default.png)                                                   |
| Home, high contrast        | ![Home page at 360 px in the high-contrast theme, white text on black with yellow accents](media/home-360-high-contrast.png)   | ![Home page at 1280 px in the high-contrast theme](media/home-1280-high-contrast.png)                                       |
| 6 km course, default       | ![The 6 km course page at 360 px with its map over an aerial photograph and the legend](media/course-6km-360-default.png)      | ![The 6 km course page at 1280 px with its map over an aerial photograph and the legend](media/course-6km-1280-default.png) |
| 6 km course, high contrast | ![The 6 km course page at 360 px in high contrast, with the map as a plain diagram](media/course-6km-360-high-contrast.png)    | ![The 6 km course page at 1280 px in high contrast](media/course-6km-1280-high-contrast.png)                                |
| Results, default           | ![The results page at 360 px with a table for each course](media/results-360-default.png)                                      | ![The results page at 1280 px with a table for each course](media/results-1280-default.png)                                 |
| Results, high contrast     | ![The results page at 360 px in high contrast](media/results-360-high-contrast.png)                                            | ![The results page at 1280 px in high contrast](media/results-1280-high-contrast.png)                                       |

Run `npm run capture:screenshots` to capture them again. Each image is cut at 1800 px of page height.

## Limitations

- The photographer names for four photos and every source address were read from file names and were not checked online; the names written in the manifest for those four are the handles in their file names.
- The 1.5 km and 3 km banners and the 1.5 km map are enlarged and look soft at large widths.
- The scrim margin is thin on two pages in English. A different font rendering or a new photo can need a gradient or a per-image scrim.
- No test checks the budgets on the committed files any more. Only the home banner is measured, as served, by a browser test.
