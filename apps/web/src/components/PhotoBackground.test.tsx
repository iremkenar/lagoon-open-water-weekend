import { describe, expect, it } from 'vitest';
import { images } from '../lib/images';
import { PhotoBackground } from './PhotoBackground';

function imageProps(element: unknown): Record<string, unknown> {
  return (element as { props: Record<string, unknown> }).props;
}

describe('PhotoBackground', () => {
  it('is a decorative image: empty alt text and hidden from assistive technology', () => {
    const props = imageProps(PhotoBackground({ imageId: 'home' }));
    expect(props.alt).toBe('');
    expect(props['aria-hidden']).toBe('true');
  });

  it('serves the committed copy through the image optimiser, filling its container', () => {
    const props = imageProps(PhotoBackground({ imageId: 'course-6km' }));
    expect(props.src).toBe('/images/course-6km.webp');
    expect(props.fill).toBe(true);
  });

  it('tells the browser the image is as wide as the screen, so it fetches a fitting size', () => {
    expect(imageProps(PhotoBackground({ imageId: 'footer' })).sizes).toBe('100vw');
  });

  it('loads a priority image eagerly and any other image lazily', () => {
    expect(imageProps(PhotoBackground({ imageId: 'home', priority: true })).priority).toBe(true);
    expect(imageProps(PhotoBackground({ imageId: 'footer' })).priority).toBeFalsy();
  });

  it('keeps the picture covering its box', () => {
    expect(String(imageProps(PhotoBackground({ imageId: 'home' })).className)).toContain(
      'object-cover',
    );
  });

  it.each(images.map((i) => [i.id, i.focal] as const))(
    'puts the focal point of %s at its object position',
    (id, focal) => {
      const props = imageProps(PhotoBackground({ imageId: id }));
      expect(props.style).toEqual({ objectPosition: `${focal.x}% ${focal.y}%` });
    },
  );

  it('refuses an image that is not in the manifest', () => {
    expect(() => PhotoBackground({ imageId: 'nope' })).toThrow('Unknown image "nope"');
  });
});
