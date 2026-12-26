import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { computeCartTotals, useCartStore } from '../src/store/cartStore';
import {
  applyPercentageAdjustment,
  isProductOutOfStock,
  useCatalogStore,
} from '../src/store/catalogStore';
import {
  LOGO_PATH,
  SEED_CATEGORIES,
  SEED_PRODUCTS,
  SEED_SETTINGS,
} from '../src/data/seedData';
import { STORE_CONFIG } from '../src/data/storeConfig';
import {
  buildWhatsAppCartOrderLink,
  buildWhatsAppListLink,
  buildWhatsAppProductInquiryLink,
  formatCurrency,
  formatWeight,
  slugify,
} from '../src/utils/format';
import {
  getRouteFromHash,
  selectFeaturedShowcaseProducts,
} from '../src/utils/catalog';
import { buildCatalogPdfBytes } from '../src/utils/catalogPdf';
import type { CartItem } from '../src/types/domain';

test('computeCartTotals calculates weight, subtotal and bulk savings accurately', () => {
  const items: CartItem[] = [
    {
      cartKey: 'p1::v1',
      productId: 'p1',
      sku: 'MAS-001',
      productName: 'Sieger Adulto',
      brand: 'Sieger',
      image: '',
      variantId: 'v1',
      variantLabel: 'Bolsa 20 kg',
      isLoose: false,
      quantity: 2,
      unitWeightKg: 20,
      unitPrice: 54900,
      compareAtPrice: 61500,
      maxAvailable: 10,
    },
    {
      cartKey: 'p2::loose',
      productId: 'p2',
      sku: 'GRA-001',
      productName: 'Maíz Partido',
      brand: 'Los Hermanos',
      image: '',
      variantId: 'loose',
      variantLabel: 'Suelto (2.5 kg)',
      isLoose: true,
      quantity: 2.5,
      unitWeightKg: 1,
      unitPrice: 560,
      maxAvailable: 20,
    },
  ];

  const totals = computeCartTotals(items);
  assert.equal(totals.itemCount, 3);
  assert.equal(totals.totalWeightKg, 42.5);
  assert.equal(totals.subtotal, 54900 * 2 + 560 * 2.5);
  assert.equal(totals.totalSavings, (61500 - 54900) * 2);
});

test('formatWeight formats grams under 1 kg and kg above 1 kg', () => {
  assert.equal(formatWeight(0.75), '750 g');
  assert.equal(formatWeight(2.5), '2,5 kg');
  assert.equal(formatWeight(20), '20 kg');
});

test('slugify normalizes Spanish accents and spaces', () => {
  assert.equal(
    slugify('Maíz Partido & Semillas Estación'),
    'maiz-partido-semillas-estacion'
  );
});

test('formatCurrency formats ARS without decimals', () => {
  const formatted = formatCurrency(54900);
  assert.ok(formatted.includes('54.900'));
});

test('buildWhatsAppCartOrderLink formats clean direct WhatsApp order message without emojis', () => {
  const items: CartItem[] = [
    {
      cartKey: 'dp15::v1',
      productId: 'dp15',
      sku: 'MAS-PER-015',
      productName: 'Dr. Perrot Adultos',
      brand: 'Dr. Perrot',
      image: '',
      variantId: 'v1',
      variantLabel: 'Bolsa 15 kg',
      isLoose: false,
      quantity: 2,
      unitWeightKg: 15,
      unitPrice: 28000,
      maxAvailable: 10,
    },
    {
      cartKey: 'maiz::loose',
      productId: 'maiz',
      sku: 'GRA-001',
      productName: 'Maíz Partido',
      brand: 'Los Hermanos',
      image: '',
      variantId: 'loose',
      variantLabel: 'Suelto (5 kg)',
      isLoose: true,
      quantity: 5,
      unitWeightKg: 1,
      unitPrice: 700,
      maxAvailable: 30,
    },
  ];

  const url = buildWhatsAppCartOrderLink({
    items,
    totalWeightKg: 35,
    subtotal: 59500,
    paymentMethod: 'efectivo',
    settings: SEED_SETTINGS,
  });

  assert.ok(url.startsWith('https://wa.me/5493755648145?text='));
  const decoded = decodeURIComponent(url.split('text=')[1]);
  assert.ok(decoded.includes('- 2x Dr. Perrot Adultos (Bolsa 15 kg)'));
  assert.ok(decoded.includes('- 5 kg Maíz Partido (Suelto)'));
  assert.ok(decoded.includes('Peso total estimado: 35 kg'));
  assert.ok(decoded.includes(`Entrega: Retiro en el local (${SEED_SETTINGS.address})`));
  assert.ok(decoded.includes('Forma de pago: Efectivo'));
  assert.ok(decoded.includes('Total estimado:'));
});

test('buildWhatsAppProductInquiryLink and buildWhatsAppListLink produce valid wa.me links', () => {
  const inquiry = buildWhatsAppProductInquiryLink({
    productName: 'Dr. Perrot Adultos',
    presentation: 'Bolsa 15 kg',
    whatsappNumber: SEED_SETTINGS.whatsappNumber,
  });
  assert.ok(inquiry.startsWith('https://wa.me/5493755648145?text='));
  const decodedInquiry = decodeURIComponent(inquiry.split('text=')[1]);
  assert.ok(decodedInquiry.includes('Dr. Perrot Adultos (Bolsa 15 kg)'));

  const listUrl = buildWhatsAppListLink({
    listText: '2 bolsas de ponedoras y 5 kg de alimento para gato',
    whatsappNumber: SEED_SETTINGS.whatsappNumber,
  });
  const decodedList = decodeURIComponent(listUrl.split('text=')[1]);
  assert.ok(decodedList.includes('2 bolsas de ponedoras'));
  assert.ok(decodedList.includes(`Retiro en el local (${SEED_SETTINGS.address})`));
});

test('SEED_PRODUCTS and branding assets integrity check across all categories', () => {
  assert.ok(SEED_PRODUCTS.length >= 25);
  const publicDir = path.resolve(process.cwd(), 'public');
  assert.ok(
    fs.existsSync(path.join(publicDir, decodeURIComponent(LOGO_PATH.slice(1)))),
    `Missing logo asset: ${LOGO_PATH}`
  );

  assert.equal(STORE_CONFIG.whatsappUrl, 'https://wa.me/5493755648145');
  assert.equal(STORE_CONFIG.whatsappDisplay, '+54 9 3755 64-8145');
  assert.equal(STORE_CONFIG.instagramHandle, '@forrajeria_los.hermanos');
  assert.equal(
    STORE_CONFIG.facebookUrl,
    'https://www.facebook.com/profile.php?id=61572368895559'
  );
  assert.equal(STORE_CONFIG.email, 'joako42741063@gmail.com');
  assert.equal(STORE_CONFIG.emailUrl, 'mailto:joako42741063@gmail.com');
  assert.equal(
    STORE_CONFIG.businessHours,
    'Lun a Vie de 7:00 a 12:15 y de 15:30 a 19:30 hs, y Sábados de 7:00 a 12:15 hs'
  );
  assert.equal(STORE_CONFIG.developerCredit, 'Agustín Nicolás Da Gama');

  const categorySlugs = new Set(SEED_CATEGORIES.map((c) => c.slug));
  for (const p of SEED_PRODUCTS) {
    assert.ok(p.sku.length > 0);
    assert.ok(categorySlugs.has(p.category));
    assert.ok(p.variants.length >= 1);
    assert.ok(p.images.length >= 1, `Product ${p.sku} must have a real product photo`);
    for (const imgUrl of p.images) {
      assert.ok(
        !decodeURIComponent(imgUrl).includes('precios de lista'),
        `Product ${p.sku} must not use price list sheet as an image`
      );
      assert.ok(
        imgUrl.startsWith('/imagenes/'),
        `Image must live under /imagenes/: ${imgUrl}`
      );
      const diskPath = path.join(publicDir, decodeURIComponent(imgUrl.slice(1)));
      assert.ok(fs.existsSync(diskPath), `Missing image file on disk: ${diskPath}`);
    }
    assert.ok(p.stockBulkUnits >= 0);
    assert.ok(p.stockLooseKg >= 0);
    if (p.supportsLooseSale) {
      assert.ok(p.loosePricePerKg > 0);
      assert.ok(p.bagWeightKg > 0);
    }
  }
});

test('selectFeaturedShowcaseProducts returns 8 items spanning all 4 rubrics and getRouteFromHash routes cleanly', () => {
  assert.equal(SEED_PRODUCTS.length, 52);
  const showcase = selectFeaturedShowcaseProducts(SEED_PRODUCTS, 8);
  assert.equal(showcase.length, 8);
  const showcaseCats = new Set(showcase.map((p) => p.category));
  assert.deepEqual(
    [...showcaseCats].sort(),
    ['ferreteria-rural', 'granja', 'mascotas', 'semillas-jardin']
  );

  assert.equal(getRouteFromHash(''), 'inicio');
  assert.equal(getRouteFromHash('#/inicio'), 'inicio');
  assert.equal(getRouteFromHash('#/catalogo'), 'catalogo');
  assert.equal(getRouteFromHash('#catalogo'), 'catalogo');
});

test('adding products accumulates cart items without auto-opening CartDrawer', () => {
  useCartStore.getState().clearCart();
  useCartStore.getState().closeDrawer();

  const bulkProduct = SEED_PRODUCTS.find((p) => p.variants.length > 0 && p.stockBulkUnits > 0);
  const looseProduct = SEED_PRODUCTS.find((p) => p.supportsLooseSale && p.stockLooseKg >= 1);
  assert.ok(bulkProduct && looseProduct);

  useCartStore.getState().addVariantItem({
    product: bulkProduct,
    variant: bulkProduct.variants[0],
    quantity: 2,
  });
  useCartStore.getState().addLooseItem({
    product: looseProduct,
    weightKg: 1.5,
  });

  const state = useCartStore.getState();
  assert.equal(state.isDrawerOpen, false);
  assert.equal(state.items.length, 2);
  useCartStore.getState().clearCart();
});

test('admin route, stock toggle, bulk price adjustments, settings and JSON backup work cleanly', async () => {
  assert.equal(getRouteFromHash('#/admin'), 'admin');
  assert.equal(getRouteFromHash('#admin'), 'admin');

  const store = useCatalogStore.getState();
  await store.resetToDefaults();

  const sample = useCatalogStore.getState().products[0];
  assert.ok(sample);
  assert.equal(isProductOutOfStock(sample), false);

  // Toggle out of stock and back in stock
  await useCatalogStore.getState().toggleProductStock(sample.id, false);
  const afterOut = useCatalogStore.getState().products.find((p) => p.id === sample.id)!;
  assert.equal(isProductOutOfStock(afterOut), true);

  await useCatalogStore.getState().toggleProductStock(sample.id, true);
  const afterIn = useCatalogStore.getState().products.find((p) => p.id === sample.id)!;
  assert.equal(isProductOutOfStock(afterIn), false);

  // Percentage rounding math and bulk brand price update
  assert.equal(applyPercentageAdjustment(20000, 10), 22000);
  const targetBrand = sample.brand;
  const originalPrice = sample.variants[0].price;
  const count = await useCatalogStore.getState().bulkAdjustPrices({
    scope: 'brand',
    brand: targetBrand,
    percentDelta: 10,
  });
  assert.ok(count >= 1);
  const updatedSample = useCatalogStore
    .getState()
    .products.find((p) => p.id === sample.id)!;
  assert.equal(
    updatedSample.variants[0].price,
    applyPercentageAdjustment(originalPrice, 10)
  );

  // Store settings + JSON export/import roundtrip
  await useCatalogStore.getState().updateSettings({
    businessHoursWeekdays: 'Lun a Vie de 8:00 a 12:30 hs',
    logoUrl: '/imagenes/custom-logo.webp',
  });
  assert.equal(
    useCatalogStore.getState().settings.logoUrl,
    '/imagenes/custom-logo.webp'
  );

  const backupJson = useCatalogStore.getState().exportBackupJson();
  await useCatalogStore.getState().resetToDefaults();
  assert.equal(useCatalogStore.getState().settings.logoUrl, '/imagenes/logo.jpeg');

  const imported = await useCatalogStore.getState().importBackupJson(backupJson);
  assert.equal(imported.productsCount, SEED_PRODUCTS.length);
  assert.equal(
    useCatalogStore.getState().settings.logoUrl,
    '/imagenes/custom-logo.webp'
  );

  // Local auth validation
  const badLogin = useCatalogStore
    .getState()
    .loginLocalAdmin('wrong@example.com', 'bad');
  assert.equal(badLogin.ok, false);
  assert.equal(badLogin.error, 'Correo o contraseña incorrectos');

  const okLogin = useCatalogStore
    .getState()
    .loginLocalAdmin('admin@forrajerialoshermanos.com', 'LosHermanos2026');
  assert.equal(okLogin.ok, true);
  assert.equal(useCatalogStore.getState().localAdminAuthenticated, true);

  await useCatalogStore.getState().logoutAdmin();
  assert.equal(useCatalogStore.getState().localAdminAuthenticated, false);
  await useCatalogStore.getState().resetToDefaults();
});

test('buildCatalogPdfBytes generates a valid multi-page PDF document with catalog prices', () => {
  const bytes = buildCatalogPdfBytes(SEED_PRODUCTS, SEED_SETTINGS, new Date('2026-11-18T12:00:00Z'));
  const header = Buffer.from(bytes.slice(0, 8)).toString('latin1');
  const fullText = Buffer.from(bytes).toString('latin1');

  assert.ok(header.startsWith('%PDF-1.4'));
  assert.ok(fullText.includes('trailer'));
  assert.ok(fullText.includes('%%EOF'));
  assert.ok(fullText.includes('Dr. Perrot'));
  assert.ok(fullText.includes('En stock'));
});

test('WhatsApp links use dynamic store address and name from settings', () => {
  const customSettings = {
    ...SEED_SETTINGS,
    storeName: 'Forrajería El Campo',
    address: 'Ruta 14 Km 850, Oberá',
    whatsappNumber: '5493755000000',
  };
  const sample = SEED_PRODUCTS[0];
  useCartStore.getState().clearCart();
  useCartStore.getState().addVariantItem({
    product: sample,
    variant: sample.variants[0],
    quantity: 1,
  });

  const cartUrl = buildWhatsAppCartOrderLink({
    items: useCartStore.getState().items,
    totalWeightKg: sample.variants[0].weightKg,
    subtotal: sample.variants[0].price,
    paymentMethod: 'efectivo',
    settings: customSettings,
  });
  const decodedCart = decodeURIComponent(cartUrl.split('text=')[1]);
  assert.ok(decodedCart.includes('Hola Forrajería El Campo'));
  assert.ok(decodedCart.includes('Ruta 14 Km 850, Oberá'));

  const listUrl = buildWhatsAppListLink({
    listText: '1 bolsa maíz',
    whatsappNumber: customSettings.whatsappNumber,
    address: customSettings.address,
    storeName: customSettings.storeName,
  });
  const decodedList = decodeURIComponent(listUrl.split('text=')[1]);
  assert.ok(decodedList.includes('Hola Forrajería El Campo'));
  assert.ok(decodedList.includes('Ruta 14 Km 850, Oberá'));
  useCartStore.getState().clearCart();
});

test('syncWithCatalog updates cart prices and removes out-of-stock items', () => {
  useCartStore.getState().clearCart();
  const baseProduct = SEED_PRODUCTS[0];
  const secondProduct = SEED_PRODUCTS[1];

  useCartStore.getState().addVariantItem({
    product: baseProduct,
    variant: baseProduct.variants[0],
    quantity: 2,
  });
  useCartStore.getState().addVariantItem({
    product: secondProduct,
    variant: secondProduct.variants[0],
    quantity: 1,
  });

  const modifiedCatalog = SEED_PRODUCTS.map((p) => {
    if (p.id === baseProduct.id) {
      return {
        ...p,
        variants: p.variants.map((v, idx) =>
          idx === 0 ? { ...v, price: v.price + 1500 } : v
        ),
      };
    }
    if (p.id === secondProduct.id) {
      return { ...p, stockBulkUnits: 0 };
    }
    return p;
  });

  useCartStore.getState().syncWithCatalog(modifiedCatalog);
  const syncedItems = useCartStore.getState().items;
  assert.equal(syncedItems.length, 1);
  assert.equal(syncedItems[0].productId, baseProduct.id);
  assert.equal(syncedItems[0].unitPrice, baseProduct.variants[0].price + 1500);
  useCartStore.getState().clearCart();
});

test('updateProduct recalculates slug when name changes', async () => {
  await useCatalogStore.getState().resetToDefaults();
  const target = useCatalogStore.getState().products[0];
  await useCatalogStore.getState().updateProduct(target.id, {
    name: 'Alimento Nuevo Especial 20 kg',
  });
  const updated = useCatalogStore
    .getState()
    .products.find((p) => p.id === target.id)!;
  assert.equal(updated.slug, 'alimento-nuevo-especial-20-kg');
  await useCatalogStore.getState().resetToDefaults();
});
