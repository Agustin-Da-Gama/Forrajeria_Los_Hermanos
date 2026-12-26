import { useEffect, useState } from 'react';
import { AdminPage } from '@/pages/AdminPage';
import { StorefrontPage } from '@/pages/StorefrontPage';
import { useCatalogStore } from '@/store/catalogStore';
import { getRouteFromHash, type StoreRoute } from '@/utils/catalog';

export function App() {
  const initRealtimeSync = useCatalogStore((s) => s.initRealtimeSync);
  const [route, setRoute] = useState<StoreRoute>(() =>
    typeof window !== 'undefined' ? getRouteFromHash(window.location.hash) : 'inicio'
  );

  useEffect(() => {
    const unsubscribe = initRealtimeSync();
    const onStorageSync = (event: StorageEvent) => {
      if (event.key === 'flh-catalog-v1') {
        void useCatalogStore.persist.rehydrate();
      }
    };
    window.addEventListener('storage', onStorageSync);
    return () => {
      window.removeEventListener('storage', onStorageSync);
      unsubscribe();
    };
  }, [initRealtimeSync]);

  useEffect(() => {
    const syncRoute = () => {
      setRoute(getRouteFromHash(window.location.hash));
    };
    window.addEventListener('hashchange', syncRoute);
    window.addEventListener('popstate', syncRoute);
    return () => {
      window.removeEventListener('hashchange', syncRoute);
      window.removeEventListener('popstate', syncRoute);
    };
  }, []);

  if (route === 'admin') {
    return (
      <AdminPage
        onGoToStore={() => {
          window.location.hash = '#/inicio';
          setRoute('inicio');
        }}
      />
    );
  }

  return <StorefrontPage />;
}

export default App;
