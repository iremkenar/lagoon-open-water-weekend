import Image from 'next/image';
import { imageById, imageUrl } from '../lib/images';

export interface PhotoBackgroundProps {
  imageId: string;
  priority?: boolean;
}

export function PhotoBackground({ imageId, priority = false }: PhotoBackgroundProps) {
  const image = imageById(imageId);
  return (
    <Image
      src={imageUrl(image)}
      alt=""
      aria-hidden="true"
      fill
      sizes="100vw"
      priority={priority}
      className="object-cover"
      style={{ objectPosition: `${image.focal.x}% ${image.focal.y}%` }}
    />
  );
}
