import type { Marketplace, ProductRef } from '#shared/types/api';

/** Products and marketplaces for filters and forms. Shared by every component that asks. */
export function useDirectory() {
  const { data: products } = useFetch<ProductRef[]>('/api/products', {
    key: 'products',
    default: () => [],
  });
  const { data: marketplaces } = useFetch<Marketplace[]>('/api/marketplaces', {
    key: 'marketplaces',
    default: () => [],
  });

  const productItems = computed(() =>
    products.value.map(({ id, name }) => ({ label: name, value: id })),
  );
  const marketplaceItems = computed(() =>
    marketplaces.value.map(({ code, name }) => ({ label: name, value: code })),
  );

  return { products, marketplaces, productItems, marketplaceItems };
}
