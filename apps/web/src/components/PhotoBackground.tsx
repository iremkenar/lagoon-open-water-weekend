import Image from 'next/image';
import { imageById, imageUrl } from '../lib/images';

export interface PhotoBackgroundProps {
  imageId: string;
  priority?: boolean;
}

export function PhotoBackground({ imageId, priority = false }: PhotoBackgroundProps) {
  return (
    <Image
      src={imageUrl(imageById(imageId))}
      alt=""
      aria-hidden="true"
      fill
      sizes="100vw"
      priority={priority}
      className="object-cover"
    />
  );
}
