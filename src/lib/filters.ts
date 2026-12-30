import type { Property, PropertyFilters } from '../types/property';

export function filterAndSortProperties(
  properties: Property[],
  filters: PropertyFilters,
): Property[] {
  const cityFilter = filters.city.trim().toLowerCase();

  const filtered = properties.filter((item) => {
    if (filters.purpose && item.purpose !== filters.purpose) {
      return false;
    }
    if (cityFilter && item.city.toLowerCase() !== cityFilter) {
      return false;
    }
    if (filters.type && item.type !== filters.type) {
      return false;
    }
    if (filters.minPrice !== null && item.price < filters.minPrice) {
      return false;
    }
    if (filters.maxPrice !== null && item.price > filters.maxPrice) {
      return false;
    }
    if (filters.bedrooms !== null && item.bedrooms < filters.bedrooms) {
      return false;
    }
    return true;
  });

  const sorted = [...filtered];
  sorted.sort((a, b) => {
    if (filters.sort === 'price-asc') {
      return a.price - b.price;
    }
    if (filters.sort === 'price-desc') {
      return b.price - a.price;
    }
    if (filters.sort === 'size-desc') {
      return b.sizeSqft - a.sizeSqft;
    }
    return b.createdAt.getTime() - a.createdAt.getTime();
  });

  return sorted;
}
