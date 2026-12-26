import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CartItem, Product, ProductVariant } from '@/types/domain';

interface AddVariantPayload {
  product: Product;
  variant: ProductVariant;
  quantity?: number;
}

interface AddLoosePayload {
  product: Product;
  weightKg: number;
}

interface CartNotice {
  id: number;
  text: string;
}

interface CartState {
  items: CartItem[];
  isDrawerOpen: boolean;
  lastAddedNotice: CartNotice | null;
  openDrawer: () => void;
  closeDrawer: () => void;
  toggleDrawer: () => void;
  clearLastAddedNotice: () => void;
  addVariantItem: (payload: AddVariantPayload) => void;
  addLooseItem: (payload: AddLoosePayload) => void;
  updateItemQuantity: (cartKey: string, quantity: number) => void;
  removeItem: (cartKey: string) => void;
  syncWithCatalog: (products: Product[]) => void;
  clearCart: () => void;
}

function roundWeight(val: number): number {
  return Math.round(val * 100) / 100;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      isDrawerOpen: false,
      lastAddedNotice: null,

      openDrawer: () => set({ isDrawerOpen: true, lastAddedNotice: null }),
      closeDrawer: () => set({ isDrawerOpen: false }),
      toggleDrawer: () => set((s) => ({ isDrawerOpen: !s.isDrawerOpen })),
      clearLastAddedNotice: () => set({ lastAddedNotice: null }),

      addVariantItem: ({ product, variant, quantity = 1 }) =>
        set((state) => {
          const cartKey = `${product.id}::${variant.id}`;
          const existing = state.items.find((i) => i.cartKey === cartKey);
          const maxUnits = Math.max(0, product.stockBulkUnits);
          if (maxUnits <= 0) return state;

          const addedUnits = Math.max(1, Math.min(maxUnits, quantity));
          const notice: CartNotice = {
            id: Date.now(),
            text: `${addedUnits}x ${product.name} (${variant.label})`,
          };

          if (existing) {
            const nextQty = Math.min(maxUnits, existing.quantity + quantity);
            return {
              items: state.items.map((i) =>
                i.cartKey === cartKey
                  ? { ...i, quantity: nextQty, maxAvailable: maxUnits, unitPrice: variant.price }
                  : i
              ),
              lastAddedNotice: notice,
            };
          }

          const newItem: CartItem = {
            cartKey,
            productId: product.id,
            sku: product.sku,
            productName: product.name,
            brand: product.brand,
            image: product.images[0] ?? '',
            variantId: variant.id,
            variantLabel: variant.label,
            isLoose: false,
            quantity: Math.min(maxUnits, Math.max(1, quantity)),
            unitWeightKg: variant.weightKg,
            unitPrice: variant.price,
            compareAtPrice: variant.compareAtPrice,
            maxAvailable: maxUnits,
          };

          return {
            items: [...state.items, newItem],
            lastAddedNotice: notice,
          };
        }),

      addLooseItem: ({ product, weightKg }) =>
        set((state) => {
          if (!product.supportsLooseSale || product.stockLooseKg <= 0) {
            return state;
          }
          const cleanWeight = roundWeight(Math.max(0.1, weightKg));
          const cartKey = `${product.id}::loose`;
          const existing = state.items.find((i) => i.cartKey === cartKey);
          const maxKg = roundWeight(product.stockLooseKg);
          const notice: CartNotice = {
            id: Date.now(),
            text: `${cleanWeight} kg de ${product.name}`,
          };

          if (existing) {
            const nextQty = roundWeight(Math.min(maxKg, existing.quantity + cleanWeight));
            return {
              items: state.items.map((i) =>
                i.cartKey === cartKey
                  ? {
                      ...i,
                      quantity: nextQty,
                      variantLabel: `Suelto (${nextQty} kg)`,
                      unitPrice: product.loosePricePerKg,
                      maxAvailable: maxKg,
                    }
                  : i
              ),
              lastAddedNotice: notice,
            };
          }

          const initialQty = roundWeight(Math.min(maxKg, cleanWeight));
          const newItem: CartItem = {
            cartKey,
            productId: product.id,
            sku: product.sku,
            productName: product.name,
            brand: product.brand,
            image: product.images[0] ?? '',
            variantId: 'loose',
            variantLabel: `Suelto (${initialQty} kg)`,
            isLoose: true,
            quantity: initialQty,
            unitWeightKg: 1,
            unitPrice: product.loosePricePerKg,
            maxAvailable: maxKg,
          };

          return {
            items: [...state.items, newItem],
            lastAddedNotice: notice,
          };
        }),

      updateItemQuantity: (cartKey, quantity) =>
        set((state) => {
          const target = state.items.find((i) => i.cartKey === cartKey);
          if (!target) return state;

          if (quantity <= 0) {
            return {
              items: state.items.filter((i) => i.cartKey !== cartKey),
            };
          }

          const bounded = target.isLoose
            ? roundWeight(Math.min(target.maxAvailable, Math.max(0.1, quantity)))
            : Math.min(target.maxAvailable, Math.max(1, Math.round(quantity)));

          return {
            items: state.items.map((i) =>
              i.cartKey === cartKey
                ? {
                    ...i,
                    quantity: bounded,
                    variantLabel: i.isLoose ? `Suelto (${bounded} kg)` : i.variantLabel,
                  }
                : i
            ),
          };
        }),

      removeItem: (cartKey) =>
        set((state) => ({
          items: state.items.filter((i) => i.cartKey !== cartKey),
        })),

      syncWithCatalog: (products) =>
        set((state) => {
          if (products.length === 0 || state.items.length === 0) return state;
          const byId = new Map(products.map((p) => [p.id, p]));
          let changed = false;
          const nextItems: CartItem[] = [];

          for (const item of state.items) {
            const product = byId.get(item.productId);
            if (!product || !product.active) {
              changed = true;
              continue;
            }

            if (item.isLoose) {
              if (!product.supportsLooseSale || product.stockLooseKg <= 0) {
                changed = true;
                continue;
              }
              const maxKg = roundWeight(product.stockLooseKg);
              const nextQty = roundWeight(Math.min(maxKg, Math.max(0.1, item.quantity)));
              const nextPrice = product.loosePricePerKg;
              const nextImage = product.images[0] ?? '';
              const nextLabel = `Suelto (${nextQty} kg)`;
              if (
                nextQty !== item.quantity ||
                nextPrice !== item.unitPrice ||
                maxKg !== item.maxAvailable ||
                product.name !== item.productName ||
                product.brand !== item.brand ||
                nextImage !== item.image
              ) {
                changed = true;
              }
              nextItems.push({
                ...item,
                sku: product.sku,
                productName: product.name,
                brand: product.brand,
                image: nextImage,
                variantLabel: nextLabel,
                quantity: nextQty,
                unitPrice: nextPrice,
                maxAvailable: maxKg,
              });
            } else {
              const variant = product.variants.find((v) => v.id === item.variantId);
              if (!variant || product.stockBulkUnits <= 0) {
                changed = true;
                continue;
              }
              const maxUnits = Math.max(0, product.stockBulkUnits);
              const nextQty = Math.min(maxUnits, Math.max(1, Math.round(item.quantity)));
              const nextImage = product.images[0] ?? '';
              if (
                nextQty !== item.quantity ||
                variant.price !== item.unitPrice ||
                variant.compareAtPrice !== item.compareAtPrice ||
                variant.weightKg !== item.unitWeightKg ||
                variant.label !== item.variantLabel ||
                maxUnits !== item.maxAvailable ||
                product.name !== item.productName ||
                product.brand !== item.brand ||
                nextImage !== item.image
              ) {
                changed = true;
              }
              nextItems.push({
                ...item,
                sku: product.sku,
                productName: product.name,
                brand: product.brand,
                image: nextImage,
                variantLabel: variant.label,
                quantity: nextQty,
                unitWeightKg: variant.weightKg,
                unitPrice: variant.price,
                compareAtPrice: variant.compareAtPrice,
                maxAvailable: maxUnits,
              });
            }
          }

          return changed ? { items: nextItems } : state;
        }),

      clearCart: () => set({ items: [] }),
    }),
    {
      name: 'flh-cart-v1',
      partialize: (state) => ({ items: state.items }),
    }
  )
);

export function computeCartTotals(items: CartItem[]): {
  itemCount: number;
  totalWeightKg: number;
  subtotal: number;
  totalSavings: number;
} {
  return items.reduce(
    (acc, item) => {
      const lineTotal = Math.round(item.unitPrice * item.quantity);
      const lineWeight = item.isLoose
        ? item.quantity
        : item.unitWeightKg * item.quantity;
      const lineSavings =
        !item.isLoose && item.compareAtPrice && item.compareAtPrice > item.unitPrice
          ? (item.compareAtPrice - item.unitPrice) * item.quantity
          : 0;

      return {
        itemCount: acc.itemCount + (item.isLoose ? 1 : item.quantity),
        totalWeightKg: Math.round((acc.totalWeightKg + lineWeight) * 100) / 100,
        subtotal: acc.subtotal + lineTotal,
        totalSavings: acc.totalSavings + lineSavings,
      };
    },
    { itemCount: 0, totalWeightKg: 0, subtotal: 0, totalSavings: 0 }
  );
}

