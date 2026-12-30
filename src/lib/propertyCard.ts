import { formatIndianPrice, formatSize, getSafeImagePath } from './format';
import { PROPERTY_TYPE_LABELS, type Property } from '../types/property';

export function buildPropertyCard(property: Property): HTMLElement {
  const card = document.createElement('article');
  card.className = 'card property-card';

  const media = document.createElement('div');
  media.className = 'property-card-media';

  const img = document.createElement('img');
  img.src = getSafeImagePath(property.images[0]);
  img.alt = `${property.title} in ${property.area}, ${property.city}`;
  img.width = 800;
  img.height = 500;
  img.loading = 'lazy';
  img.addEventListener('error', () => {
    img.src = '/images/property-placeholder.svg';
  });
  media.appendChild(img);

  const badges = document.createElement('div');
  badges.className = 'property-card-badges';

  const purposeBadge = document.createElement('span');
  purposeBadge.className = `badge ${property.purpose === 'sale' ? 'badge-sale' : 'badge-rent'}`;
  purposeBadge.textContent = property.purpose === 'sale' ? 'For Sale' : 'For Rent';
  badges.appendChild(purposeBadge);

  if (property.featured) {
    const featuredBadge = document.createElement('span');
    featuredBadge.className = 'badge badge-featured';
    featuredBadge.textContent = 'Featured';
    badges.appendChild(featuredBadge);
  }
  media.appendChild(badges);

  const body = document.createElement('div');
  body.className = 'property-card-body';

  const price = document.createElement('p');
  price.className = 'property-price';
  price.textContent = formatIndianPrice(property.price, property.purpose);

  const title = document.createElement('h3');
  title.className = 'property-title';
  const link = document.createElement('a');
  link.href = `/property?id=${encodeURIComponent(property.id)}`;
  link.textContent = property.title;
  title.appendChild(link);

  const location = document.createElement('p');
  location.className = 'property-location';
  location.textContent = `${property.area}, ${property.city}`;

  const meta = document.createElement('div');
  meta.className = 'property-meta';

  const typeSpan = document.createElement('span');
  typeSpan.textContent = PROPERTY_TYPE_LABELS[property.type];
  meta.appendChild(typeSpan);

  const bedroomSpan = document.createElement('span');
  bedroomSpan.textContent =
    property.type === 'plot' ? 'Open plot' : `${property.bedrooms} BHK`;
  meta.appendChild(bedroomSpan);

  const sizeSpan = document.createElement('span');
  sizeSpan.textContent = formatSize(property.sizeSqft);
  meta.appendChild(sizeSpan);

  body.append(price, title, location, meta);
  card.append(media, body);
  return card;
}
