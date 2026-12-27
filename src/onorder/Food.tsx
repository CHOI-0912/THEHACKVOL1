import type { MenuItem } from '@shared/types';
import { SEED_MENU } from '@shared/menu-seed';

// Keep store-uploaded photos intact. The local catalog is keyed by seed menu ID.
const photos = new Set(SEED_MENU.map(item => item.id));

export function foodUrl(item: MenuItem, isSet = false) {
  const image = item.image || '';
  if (!photos.has(item.id) || (image && ![ `/menu/${item.id}.png`, `/food/${item.id}.webp` ].includes(image))) return image;
  return '/food/' + item.id + (isSet && item.setAvailable ? '-set' : '') + '.webp';
}

export default function Food({ item, isSet, priority, className }: {
  item: MenuItem; isSet?: boolean; priority?: boolean; className?: string;
}) {
  return <img className={className} alt={item.name + (isSet ? ' 세트' : '')}
    src={foodUrl(item, isSet)} decoding="async" loading={priority ? 'eager' : 'lazy'}
    fetchPriority={priority ? 'high' : 'auto'} draggable={false} />;
}
