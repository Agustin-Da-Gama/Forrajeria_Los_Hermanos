import type { FirebaseApp } from 'firebase/app';
import type { Auth, User } from 'firebase/auth';
import type { Firestore } from 'firebase/firestore';
import type { FirebaseStorage } from 'firebase/storage';
import type { Product, StoreSettings } from '@/types/domain';

const env =
  (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};

const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY?.trim() ?? '',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN?.trim() ?? '',
  projectId: env.VITE_FIREBASE_PROJECT_ID?.trim() ?? '',
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET?.trim() ?? '',
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim() ?? '',
  appId: env.VITE_FIREBASE_APP_ID?.trim() ?? '',
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.authDomain &&
    firebaseConfig.projectId &&
    firebaseConfig.appId
);

let cachedServices: Promise<{
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
  storage: FirebaseStorage;
}> | null = null;

async function getFirebaseServices() {
  if (!isFirebaseConfigured) {
    throw new Error('Firebase no está configurado.');
  }
  if (!cachedServices) {
    cachedServices = (async () => {
      const [{ initializeApp, getApps }, { getAuth }, { getFirestore }, { getStorage }] =
        await Promise.all([
          import('firebase/app'),
          import('firebase/auth'),
          import('firebase/firestore'),
          import('firebase/storage'),
        ]);
      const app =
        getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
      return {
        app,
        auth: getAuth(app),
        db: getFirestore(app),
        storage: getStorage(app),
      };
    })();
  }
  return cachedServices;
}

/**
 * Checks whether a signed-in Firebase user holds admin/staff privileges via
 * custom token claims or an entry in the `/admins/{uid}` allowlist collection.
 */
export async function checkFirebaseAdminAccess(user: User): Promise<boolean> {
  if (!isFirebaseConfigured) return false;
  try {
    const tokenResult = await user.getIdTokenResult();
    const role = tokenResult.claims?.role;
    if (role === 'admin' || role === 'staff') {
      return true;
    }
    const [{ doc, getDoc }, { db }] = await Promise.all([
      import('firebase/firestore'),
      getFirebaseServices(),
    ]);
    const adminSnap = await getDoc(doc(db, 'admins', user.uid));
    return adminSnap.exists();
  } catch {
    return false;
  }
}

export async function signInFirebaseAdmin(
  email: string,
  password: string
): Promise<User> {
  const [{ signInWithEmailAndPassword, signOut }, { auth }] = await Promise.all([
    import('firebase/auth'),
    getFirebaseServices(),
  ]);
  const credential = await signInWithEmailAndPassword(auth, email, password);
  const hasAccess = await checkFirebaseAdminAccess(credential.user);
  if (!hasAccess) {
    await signOut(auth);
    throw new Error('Tu usuario no tiene permisos de administrador.');
  }
  return credential.user;
}

export async function signOutFirebaseAdmin(): Promise<void> {
  if (!isFirebaseConfigured) return;
  const [{ signOut }, { auth }] = await Promise.all([
    import('firebase/auth'),
    getFirebaseServices(),
  ]);
  await signOut(auth);
}

export async function sendFirebasePasswordReset(email: string): Promise<void> {
  const [{ sendPasswordResetEmail }, { auth }] = await Promise.all([
    import('firebase/auth'),
    getFirebaseServices(),
  ]);
  await sendPasswordResetEmail(auth, email.trim());
}

export function subscribeFirebaseAuth(
  callback: (user: User | null, isAdmin: boolean) => void
): () => void {
  if (!isFirebaseConfigured) {
    callback(null, false);
    return () => {};
  }

  let active = true;
  let unsubscribe = () => {};

  Promise.all([import('firebase/auth'), getFirebaseServices()])
    .then(([{ onAuthStateChanged, signOut }, { auth }]) => {
      if (!active) return;
      unsubscribe = onAuthStateChanged(auth, async (user) => {
        if (!active) return;
        if (!user) {
          callback(null, false);
          return;
        }
        const isAdmin = await checkFirebaseAdminAccess(user);
        if (!active) return;
        if (!isAdmin) {
          await signOut(auth).catch(() => {});
          callback(null, false);
          return;
        }
        callback(user, true);
      });
    })
    .catch(() => {
      if (active) callback(null, false);
    });

  return () => {
    active = false;
    unsubscribe();
  };
}

export async function uploadFirebaseImage(blob: Blob, path: string): Promise<string> {
  const [{ ref, uploadBytes, getDownloadURL }, { storage }] = await Promise.all([
    import('firebase/storage'),
    getFirebaseServices(),
  ]);
  const storageRef = ref(storage, path);
  await uploadBytes(storageRef, blob, {
    contentType: blob.type || 'image/jpeg',
    cacheControl: 'public, max-age=31536000',
  });
  return getDownloadURL(storageRef);
}

export function subscribeCatalogRealtime(handlers: {
  includeInactive?: boolean;
  onProducts: (products: Product[]) => void;
  onSettings: (settings: Partial<StoreSettings>) => void;
  onSynced: (synced: boolean) => void;
}): () => void {
  if (!isFirebaseConfigured) {
    return () => {};
  }

  let active = true;
  let hasReceivedCloudProducts = false;
  let unsubProducts = () => {};
  let unsubSettings = () => {};

  Promise.all([import('firebase/firestore'), getFirebaseServices()])
    .then(([{ collection, doc, onSnapshot, query, where }, { db }]) => {
      if (!active) return;

      const productsQuery = handlers.includeInactive
        ? collection(db, 'products')
        : query(collection(db, 'products'), where('active', '==', true));

      unsubProducts = onSnapshot(
        productsQuery,
        (snapshot) => {
          if (snapshot.empty) {
            if (hasReceivedCloudProducts) {
              handlers.onProducts([]);
            }
            handlers.onSynced(true);
            return;
          }
          const cloudProducts = snapshot.docs
            .map((d) => d.data() as Product)
            .filter((p) => Boolean(p && p.id && p.name));
          hasReceivedCloudProducts = true;
          handlers.onProducts(cloudProducts);
          handlers.onSynced(true);
        },
        () => handlers.onSynced(false)
      );

      unsubSettings = onSnapshot(
        doc(db, 'settings', 'store'),
        (snapshot) => {
          if (snapshot.exists()) {
            handlers.onSettings(snapshot.data() as Partial<StoreSettings>);
          }
          handlers.onSynced(true);
        },
        () => handlers.onSynced(false)
      );
    })
    .catch(() => handlers.onSynced(false));

  return () => {
    active = false;
    unsubProducts();
    unsubSettings();
  };
}

export async function saveCloudProduct(
  product: Product,
  merge = true
): Promise<void> {
  if (!isFirebaseConfigured) return;
  const [{ doc, setDoc }, { db }] = await Promise.all([
    import('firebase/firestore'),
    getFirebaseServices(),
  ]);
  await setDoc(doc(db, 'products', product.id), product, { merge });
}

export async function deleteCloudProduct(productId: string): Promise<void> {
  if (!isFirebaseConfigured) return;
  const [{ doc, deleteDoc }, { db }] = await Promise.all([
    import('firebase/firestore'),
    getFirebaseServices(),
  ]);
  await deleteDoc(doc(db, 'products', productId));
}

export async function saveCloudSettings(
  settings: StoreSettings,
  merge = true
): Promise<void> {
  if (!isFirebaseConfigured) return;
  const [{ doc, setDoc }, { db }] = await Promise.all([
    import('firebase/firestore'),
    getFirebaseServices(),
  ]);
  await setDoc(doc(db, 'settings', 'store'), settings, { merge });
}
