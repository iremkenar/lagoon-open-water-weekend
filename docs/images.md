# Photos

The site uses photos only as decorative backgrounds: one in each page banner and one in the footer of every page. Each photo is listed with its photographer, site and source address on the photo credits page.

## Rules

- Every banner and footer photo is an `<img>` with `alt=""` and `aria-hidden="true"`, served by `next/image` from the site itself. The map backdrop is an SVG `<image>` with `aria-hidden="true"`, also from the site itself. No request goes to another host.
- Text over a photo sits on a scrim. The scrim is the inverse surface colour at the opacity of the `--lg-scrim-opacity` token (0.6). Legibility is measured from real pixels, not derived from the token: for every page with a banner and for the footer, at 360, 800 and 1280 px in the light and dark themes, a browser test makes the text transparent, screenshots each text box, decodes the picture on a canvas and compares the actual text colour with the 95th percentile luminance of the pixels behind that text. It requires 4.5:1 for text under 24 px (or under 18.66 px when bold) and 3:1 for larger text, reading size and weight from the computed style. A second test removes the scrim and expects the measurement to fail, which shows that it can. No page needed a gradient or a per-image override at 0.6.
- The high-contrast theme shows no photo. The slot is hidden and the solid band remains.
- Only resized WebP copies are committed, never the originals, and they carry no EXIF, XMP or colour-profile chunk. A unit test reads the files to check this.

## Files and budgets

The files in `apps/web/public/images/` are eleven banners and the footer image, all 1920 by 720 pixels so that the banners stay full width, plus one map backdrop of 1600 by 1066 pixels. The budgets that are tested:

| Budget                                                 | Limit  |
| ------------------------------------------------------ | ------ |
| Banner plus footer image of a page without a map       | 400 KB |
| Banner, footer image and map backdrop of a course page | 540 KB |
| Map backdrop                                           | 140 KB |
| Home page banner                                       | 250 KB |
| Any other file                                         | 150 KB |
| All files together                                     | 3 MB   |

`scripts/prepare-images.mjs` makes the files. It takes the folder with the original photos as its argument, only reads from it, and writes the WebP copies. Each entry has a crop (left, top, width and height in pixels of the original) and an optional `mirror` flag that flips the photo horizontally before the crop. The crop is resized to 1920 by 720, so a tight crop is enlarged; the scrim hides the softness. The script lowers the WebP quality in steps until the file fits its limit and exits with an error if it cannot, instead of reducing the width.

## Manifest

`apps/web/src/lib/images.ts` is the typed manifest. For every image it holds the photographer, the site, the source address, the size, the page where it is used and a focal point (percentages) that becomes the CSS object position.

Images where a person is the subject can also have a subject box: x, y, width and height as fractions of the committed image, set by looking at the final file. A test requires the centre of every subject box to lie between 55 and 75 percent of the width and between 35 and 65 percent of the height, so the swimmer stays to the right of the headline and away from the edges. An image that was flipped is marked `mirrored`, and the credits page says so.

## Replacing a photo

`next start` keeps optimised copies in `.next/cache/images`, keyed by the image address. A file replaced under the same name keeps being served from the old cache until that folder is deleted. Delete `apps/web/.next` before a build when a photo has changed, or give the new file a new name.

## Map backdrop

The five course maps are drawn over one shared aerial photograph. `map-backdrop.webp` is made by the same script from the same source photo as the footer image, but as a separate file (1600 by 1066 pixels, under 140 KB, without metadata). Each map spec has a `backdrop` with a position and a zoom (at least 1), which place a different region of the photo behind each map so that the five maps do not look alike. The photo is drawn as an SVG `<image>` element with `aria-hidden="true"`, in the `background` slot, on top of a solid dark band. The browser downloads the file once per page, from the same origin.

In the high-contrast theme the photo is hidden by the same rule that hides the banner photos, so the map is a plain diagram on the solid band.

Routes are drawn as a white line (the inverse foreground token) over a wider dark outline (the inverse surface token); markers and the safety line have the same dark outline. All outlines are drawn before all lines, so a crossing never cuts a white line. A browser test samples the rendered route and the markers pixel by pixel, in the light and dark themes at 360 and 1280 px: the white line has at least 3:1 contrast with the pixels on both sides of it, and the outline is at least 1.5 times as wide as the line, measured both from the stroke widths and from the pixels. The credits page lists the photo once, with both of its uses.
