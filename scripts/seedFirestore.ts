/**
 * Script de carga inicial (Seed Data) en Cloud Firestore para Forrajería Los Hermanos.
 * Uso:
 *   npx tsx scripts/seedFirestore.ts
 * Requiere GOOGLE_APPLICATION_CREDENTIALS o estar autenticado con Firebase Admin SDK.
 */
import { initializeApp, applicationDefault } from 'firebase-admin/app';
import { getFirestore, type DocumentReference } from 'firebase-admin/firestore';
import {
  SEED_BRANDS,
  SEED_CATEGORIES,
  SEED_PRODUCTS,
  SEED_SETTINGS,
} from '../src/data/seedData';

async function runSeed(): Promise<void> {
  initializeApp({
    credential: applicationDefault(),
  });
  const db = getFirestore();

  const operations: Array<{ ref: DocumentReference; data: Record<string, unknown> }> = [
    ...SEED_CATEGORIES.map((cat) => ({
      ref: db.collection('categories').doc(cat.id),
      data: cat as unknown as Record<string, unknown>,
    })),
    ...SEED_BRANDS.map((brand) => ({
      ref: db.collection('brands').doc(brand.id),
      data: brand as unknown as Record<string, unknown>,
    })),
    ...SEED_PRODUCTS.map((prod) => ({
      ref: db.collection('products').doc(prod.id),
      data: prod as unknown as Record<string, unknown>,
    })),
    {
      ref: db.collection('settings').doc('store'),
      data: SEED_SETTINGS as unknown as Record<string, unknown>,
    },
  ];

  const CHUNK_SIZE = 400;
  for (let i = 0; i < operations.length; i += CHUNK_SIZE) {
    const batch = db.batch();
    for (const op of operations.slice(i, i + CHUNK_SIZE)) {
      batch.set(op.ref, op.data, { merge: true });
    }
    await batch.commit();
  }

  console.log(
    `Seed completado: ${SEED_PRODUCTS.length} productos, ${SEED_CATEGORIES.length} categorías, ${SEED_BRANDS.length} marcas y configuración de tienda.`
  );
}

runSeed().catch((err) => {
  console.error('Error ejecutando seed:', err);
  process.exit(1);
});

