import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { SEED_PRODUCTS, SEED_SETTINGS } from '@/data/seedData';
import { DEFAULT_STORE_SETTINGS } from '@/data/storeConfig';
import {
  deleteCloudProduct,
  isFirebaseConfigured,
  saveCloudProduct,
  saveCloudSettings,
  signOutFirebaseAdmin,
  subscribeCatalogRealtime,
  uploadFirebaseImage,
} from '@/lib/firebase';
import type { CategorySlug, Product, StoreSettings } from '@/types/domain';
import { slugify } from '@/utils/format';

export interface CatalogBackupPayload {
  version: number;
  exportedAt: string;
  settings: StoreSettings;
  products: Product[];
}

export interface BulkPriceTarget {
  scope: 'all' | 'brand' | 'category';
  brand?: string;
  category?: CategorySlug;
  percentDelta: number;
}

export function isProductOutOfStock(product: Product): boolean {
  const bulkEmpty = product.stockBulkUnits <= 0;
  const looseEmpty = !product.supportsLooseSale || product.stockLooseKg <= 0;
  return bulkEmpty && looseEmpty;
}

export function applyPercentageAdjustment(price: number, percentDelta: number): number {
  if (!Number.isFinite(price) || price <= 0) return 0;
  const adjusted = price * (1 + percentDelta / 100);
  const rounded = Math.round(adjusted / 50) * 50;
  return Math.max(50, rounded);
}

function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (val !== undefined) {
        out[key] = stripUndefined(val);
      }
    }
    return out as T;
  }
  return value;
}

function mergeSettings(partial?: Partial<StoreSettings> | null): StoreSettings {
  return {
    ...DEFAULT_STORE_SETTINGS,
    ...(partial ?? {}),
    logoUrl: partial?.logoUrl || DEFAULT_STORE_SETTINGS.logoUrl || '/imagenes/logo.jpeg',
  };
}

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = header?.match(/data:(.*?);base64/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const binary = atob(base64 || '');
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

function getExtensionFromBlob(blob: Blob): string {
  if (blob.type === 'image/webp') return 'webp';
  if (blob.type === 'image/png') return 'png';
  return 'jpg';
}

async function resolveStorageAssetUrl(
  storagePathPrefix: string,
  blobOrDataUrl: Blob | string,
  fallbackDataUrl: string
): Promise<string> {
  if (!isFirebaseConfigured) {
    return fallbackDataUrl;
  }
  const blob =
    typeof blobOrDataUrl === 'string' ? dataUrlToBlob(blobOrDataUrl) : blobOrDataUrl;
  const ext = getExtensionFromBlob(blob);
  return uploadFirebaseImage(blob, `${storagePathPrefix}-${Date.now()}.${ext}`);
}

interface CatalogState {
  products: Product[];
  settings: StoreSettings;
  cloudSynced: boolean;
  localAdminAuthenticated: boolean;
  localAdminEmail: string | null;
  initRealtimeSync: (includeInactive?: boolean) => () => void;
  updateProduct: (productId: string, patch: Partial<Product>) => Promise<void>;
  toggleProductStock: (productId: string, inStock: boolean) => Promise<void>;
  bulkAdjustPrices: (target: BulkPriceTarget) => Promise<number>;
  createProduct: (product: Omit<Product, 'id' | 'slug' | 'updatedAt'> & { id?: string }) => Promise<Product>;
  deleteProduct: (productId: string) => Promise<void>;
  uploadProductImageAsset: (
    productId: string,
    blobOrDataUrl: Blob | string,
    fallbackDataUrl: string
  ) => Promise<string>;
  uploadProductImage: (productId: string, blobOrDataUrl: Blob | string, fallbackDataUrl: string) => Promise<string>;
  updateLogo: (blobOrDataUrl: Blob | string, fallbackDataUrl: string) => Promise<string>;
  updateSettings: (patch: Partial<StoreSettings>) => Promise<void>;
  exportBackupJson: () => string;
  importBackupJson: (jsonText: string) => Promise<{ productsCount: number }>;
  resetToDefaults: () => Promise<void>;
  loginLocalAdmin: (email: string, password: string) => { ok: boolean; error?: string };
  logoutAdmin: () => Promise<void>;
}

const seedProductsClone = (): Product[] =>
  SEED_PRODUCTS.map((product) => ({
    ...product,
    variants: product.variants.map((v) => ({ ...v })),
    tags: [...product.tags],
    images: [...product.images],
    nutritionalSpecs: { ...product.nutritionalSpecs },
  }));

function getEnv() {
  return (import.meta as unknown as { env?: Record<string, unknown> }).env ?? {};
}

export function isLocalDemoAuthAllowed(): boolean {
  return !isFirebaseConfigured;
}

function pushLocalDevState(products: Product[], settings: StoreSettings, updatedAt: number) {
  const env = getEnv();
  if (!env.DEV || isFirebaseConfigured || typeof window === 'undefined') return;
  fetch('/__dev-catalog', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ products, settings, updatedAt }),
  }).catch(() => {});
}

export async function seedLocalDevStateIfEmpty() {
  const env = getEnv();
  if (!env.DEV || isFirebaseConfigured || typeof window === 'undefined') return;
  try {
    const res = await fetch('/__dev-catalog', { cache: 'no-store' });
    if (res.status === 204) {
      const { products, settings } = useCatalogStore.getState();
      pushLocalDevState(products, settings, Date.now());
    }
  } catch {
    // ignore dev sync failure
  }
}

export const useCatalogStore = create<CatalogState>()(
  persist(
    (set, get) => ({
      products: seedProductsClone(),
      settings: mergeSettings(SEED_SETTINGS),
      cloudSynced: false,
      localAdminAuthenticated: false,
      localAdminEmail: null,

      initRealtimeSync: (includeInactive = false) => {
        if (isFirebaseConfigured) {
          return subscribeCatalogRealtime({
            includeInactive,
            onProducts: (cloudProducts) => set({ products: cloudProducts }),
            onSettings: (cloudSettings) =>
              set({ settings: mergeSettings(cloudSettings) }),
            onSynced: (cloudSynced) => set({ cloudSynced }),
          });
        }

        const env = getEnv();
        if (!env.DEV || typeof window === 'undefined') {
          return () => {};
        }

        let lastSeenDevUpdate = 0;
        let disposed = false;

        const pullDevCatalog = async () => {
          if (disposed) return;
          try {
            const res = await fetch('/__dev-catalog', { cache: 'no-store' });
            if (res.status !== 200) return;
            const data = (await res.json()) as {
              products?: Product[];
              settings?: StoreSettings;
              updatedAt?: number;
            };
            if (
              data &&
              Array.isArray(data.products) &&
              data.settings &&
              typeof data.updatedAt === 'number' &&
              data.updatedAt > lastSeenDevUpdate
            ) {
              lastSeenDevUpdate = data.updatedAt;
              set({
                products: data.products,
                settings: mergeSettings(data.settings),
              });
            }
          } catch {
            // ignore transient dev polling errors
          }
        };

        void pullDevCatalog();
        const intervalId = window.setInterval(pullDevCatalog, 2000);
        window.addEventListener('focus', pullDevCatalog);

        return () => {
          disposed = true;
          window.clearInterval(intervalId);
          window.removeEventListener('focus', pullDevCatalog);
        };
      },

      updateProduct: async (productId, patch) => {
        const now = new Date().toISOString();
        let updatedProduct: Product | null = null;

        set((state) => ({
          products: state.products.map((product) => {
            if (product.id !== productId) return product;
            const nextSlug =
              patch.slug ?? (patch.name ? slugify(patch.name) || product.slug : product.slug);
            updatedProduct = {
              ...product,
              ...patch,
              id: product.id,
              slug: nextSlug,
              updatedAt: now,
            };
            return updatedProduct;
          }),
        }));

        if (updatedProduct) {
          pushLocalDevState(get().products, get().settings, Date.now());
          if (isFirebaseConfigured) {
            await saveCloudProduct(stripUndefined(updatedProduct), false);
          }
        }
      },

      toggleProductStock: async (productId, inStock) => {
        const existing = get().products.find((p) => p.id === productId);
        if (!existing) return;

        const nextBulk = inStock ? Math.max(1, existing.stockBulkUnits || 10) : 0;
        const nextLoose = inStock
          ? existing.supportsLooseSale
            ? Math.max(1, existing.stockLooseKg || 25)
            : existing.stockLooseKg
          : 0;

        await get().updateProduct(productId, {
          stockBulkUnits: nextBulk,
          stockLooseKg: nextLoose,
        });
      },

      bulkAdjustPrices: async (target) => {
        if (!Number.isFinite(target.percentDelta) || target.percentDelta === 0) {
          return 0;
        }
        const now = new Date().toISOString();
        const changedProducts: Product[] = [];

        set((state) => ({
          products: state.products.map((product) => {
            const matches =
              target.scope === 'all' ||
              (target.scope === 'brand' &&
                target.brand &&
                product.brand.toLowerCase() === target.brand.toLowerCase()) ||
              (target.scope === 'category' &&
                target.category &&
                product.category === target.category);

            if (!matches) return product;

            const updated: Product = {
              ...product,
              variants: product.variants.map((variant) => ({
                ...variant,
                price: applyPercentageAdjustment(variant.price, target.percentDelta),
                compareAtPrice: variant.compareAtPrice
                  ? applyPercentageAdjustment(variant.compareAtPrice, target.percentDelta)
                  : undefined,
              })),
              loosePricePerKg:
                product.supportsLooseSale && product.loosePricePerKg > 0
                  ? applyPercentageAdjustment(product.loosePricePerKg, target.percentDelta)
                  : product.loosePricePerKg,
              updatedAt: now,
            };
            changedProducts.push(updated);
            return updated;
          }),
        }));

        if (changedProducts.length > 0) {
          pushLocalDevState(get().products, get().settings, Date.now());
          if (isFirebaseConfigured) {
            await Promise.all(
              changedProducts.map((product) =>
                saveCloudProduct(stripUndefined(product), false)
              )
            );
          }
        }

        return changedProducts.length;
      },

      createProduct: async (input) => {
        const now = new Date().toISOString();
        const baseSlug = slugify(input.name) || 'producto';
        const id = input.id?.trim() || `${baseSlug}-${Date.now().toString(36)}`;
        const created: Product = {
          ...input,
          id,
          slug: baseSlug,
          sku: input.sku?.trim() || `FLH-${Date.now().toString().slice(-6)}`,
          images: input.images.length > 0 ? input.images : ['/imagenes/logo.jpeg'],
          updatedAt: now,
        };

        set((state) => ({
          products: [created, ...state.products],
        }));

        pushLocalDevState(get().products, get().settings, Date.now());
        if (isFirebaseConfigured) {
          await saveCloudProduct(stripUndefined(created), false);
        }

        return created;
      },

      deleteProduct: async (productId) => {
        set((state) => ({
          products: state.products.filter((product) => product.id !== productId),
        }));

        pushLocalDevState(get().products, get().settings, Date.now());
        if (isFirebaseConfigured) {
          await deleteCloudProduct(productId);
        }
      },

      uploadProductImageAsset: async (productId, blobOrDataUrl, fallbackDataUrl) =>
        resolveStorageAssetUrl(`products/${productId}`, blobOrDataUrl, fallbackDataUrl),

      uploadProductImage: async (productId, blobOrDataUrl, fallbackDataUrl) => {
        const finalUrl = await resolveStorageAssetUrl(
          `products/${productId}`,
          blobOrDataUrl,
          fallbackDataUrl
        );

        const existing = get().products.find((p) => p.id === productId);
        const remaining = existing ? existing.images.slice(1) : [];
        await get().updateProduct(productId, {
          images: [finalUrl, ...remaining],
        });
        return finalUrl;
      },

      updateLogo: async (blobOrDataUrl, fallbackDataUrl) => {
        const finalUrl = await resolveStorageAssetUrl(
          'branding/logo',
          blobOrDataUrl,
          fallbackDataUrl
        );

        await get().updateSettings({ logoUrl: finalUrl });
        return finalUrl;
      },

      updateSettings: async (patch) => {
        const nextSettings: StoreSettings = mergeSettings({
          ...get().settings,
          ...patch,
          updatedAt: new Date().toISOString(),
        });

        set({ settings: nextSettings });
        pushLocalDevState(get().products, nextSettings, Date.now());

        if (isFirebaseConfigured) {
          await saveCloudSettings(stripUndefined(nextSettings), false);
        }
      },

      exportBackupJson: () => {
        const payload: CatalogBackupPayload = {
          version: 1,
          exportedAt: new Date().toISOString(),
          settings: get().settings,
          products: get().products,
        };
        return JSON.stringify(payload, null, 2);
      },

      importBackupJson: async (jsonText) => {
        const parsed = JSON.parse(jsonText) as Partial<CatalogBackupPayload>;
        if (!parsed || !Array.isArray(parsed.products) || parsed.products.length === 0) {
          throw new Error('El archivo de respaldo no contiene productos válidos.');
        }

        const now = new Date().toISOString();
        const sanitizedProducts: Product[] = parsed.products
          .filter(
            (product): product is Product =>
              Boolean(
                product &&
                  typeof product.id === 'string' &&
                  typeof product.name === 'string' &&
                  Array.isArray(product.variants) &&
                  product.variants.length > 0
              )
          )
          .map((product) => ({
            ...product,
            slug: product.slug || slugify(product.name) || 'producto',
            images:
              Array.isArray(product.images) && product.images.length > 0
                ? product.images
                : ['/imagenes/logo.jpeg'],
            updatedAt: product.updatedAt || now,
          }));

        if (sanitizedProducts.length === 0) {
          throw new Error('Ningún producto del respaldo tiene el formato requerido.');
        }

        const nextSettings = mergeSettings(parsed.settings);

        set({
          products: sanitizedProducts,
          settings: nextSettings,
        });
        pushLocalDevState(sanitizedProducts, nextSettings, Date.now());

        if (isFirebaseConfigured) {
          await saveCloudSettings(stripUndefined(nextSettings), false);
          await Promise.all(
            sanitizedProducts.map((product) =>
              saveCloudProduct(stripUndefined(product), false)
            )
          );
        }

        return { productsCount: sanitizedProducts.length };
      },

      resetToDefaults: async () => {
        const defaults = seedProductsClone();
        const defaultSettings = mergeSettings(SEED_SETTINGS);
        set({
          products: defaults,
          settings: defaultSettings,
        });
        pushLocalDevState(defaults, defaultSettings, Date.now());

        if (isFirebaseConfigured) {
          await saveCloudSettings(stripUndefined(defaultSettings), false);
          await Promise.all(
            defaults.map((product) =>
              saveCloudProduct(stripUndefined(product), false)
            )
          );
        }
      },

      loginLocalAdmin: (email, password) => {
        if (isFirebaseConfigured) {
          return {
            ok: false,
            error: 'Este sitio usa Firebase Auth para iniciar sesión.',
          };
        }

        const env =
          (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};
        const expectedEmail =
          env.VITE_ADMIN_EMAIL?.trim() || 'admin@forrajerialoshermanos.com';
        const expectedPassword =
          env.VITE_ADMIN_PASSWORD?.trim() || 'LosHermanos2026';

        const normalizedInput = email.trim().toLowerCase();
        const normalizedExpected = expectedEmail.toLowerCase();

        if (
          (normalizedInput === normalizedExpected || normalizedInput === 'admin') &&
          password === expectedPassword
        ) {
          set({
            localAdminAuthenticated: true,
            localAdminEmail: expectedEmail,
          });
          return { ok: true };
        }

        return { ok: false, error: 'Correo o contraseña incorrectos' };
      },

      logoutAdmin: async () => {
        if (isFirebaseConfigured) {
          await signOutFirebaseAdmin();
        }
        set({
          localAdminAuthenticated: false,
          localAdminEmail: null,
        });
      },
    }),
    {
      name: 'flh-catalog-v1',
      version: 2,
      migrate: (persistedState) => {
        const state = (persistedState ?? {}) as Partial<CatalogState>;
        return {
          products: Array.isArray(state.products) ? state.products : seedProductsClone(),
          settings: mergeSettings(state.settings),
          localAdminAuthenticated: isLocalDemoAuthAllowed()
            ? Boolean(state.localAdminAuthenticated)
            : false,
          localAdminEmail: isLocalDemoAuthAllowed() ? state.localAdminEmail ?? null : null,
        };
      },
      partialize: (state) => ({
        products: state.products,
        settings: state.settings,
        localAdminAuthenticated: state.localAdminAuthenticated,
        localAdminEmail: state.localAdminEmail,
      }),
    }
  )
);
