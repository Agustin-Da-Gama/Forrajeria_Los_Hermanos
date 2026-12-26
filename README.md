# Forrajería Los Hermanos (`Forrajeria_los.hermanos`)

Catálogo web e-commerce y Panel de Administración construida con React 18, TypeScript estricto, Tailwind CSS, Zustand y Firebase (Auth, Cloud Firestore, Cloud Storage y Hosting — compatible con el plan gratuito Spark).

## Arquitectura y Módulos

### Storefront Público (`/` y `#/catalogo`)
- **Header inteligente y búsqueda predictiva**: autocompletado multi-término por marca, especie, ingrediente, SKU o necesidad.
- **Hero Slider + Destacados + Carruseles por rubro**: acceso directo a ofertas por bulto cerrado, venta suelta por kg y **Pedido por lista (WhatsApp)**.
- **Catálogo con filtrado facetado en tiempo real**: categoría, especie/animal, marca, formato (bolsa cerrada vs. suelto), precio máximo dinámico, disponibilidad y ordenamiento.
- **Motor de Presentaciones y Fraccionamiento**: variantes por bulto cerrado con descuento automático y selector dinámico por peso (`kg` o `gramos`) con ficha técnica nutricional y galería de fotos.
- **Carrito lateral + Pedido directo por WhatsApp**: peso total estimado, retiro en mostrador, forma de pago estimada y mensaje estructurado para WhatsApp Business, sincronizado en vivo con precios y stock del catálogo.

### Panel de Administración (`#/admin`)
- **Gestión de Productos**: edición rápida inline de precios por variante y por kg suelto, switch instantáneo **En stock / Sin stock**, creación/edición/eliminación con confirmación y visibilidad público/oculto.
- **Carga directa de fotos sin editar**: compresión automática en navegador (`1200px`, JPEG optimizado), soporte de galería multi-foto (hasta 5 por producto) y selector de encuadre (`Completa` / `Rellenar`).
- **Aumento Masivo de Precios**: ajuste por porcentaje por marca, rubro o todo el catálogo con redondeo a `$50` y vista previa.
- **Exportación PDF y Respaldo JSON**: generación de lista de precios en PDF multipágina y exportación/importación completa en JSON.
- **Identidad y Datos del Local**: logotipo, nombre, ciudad, dirección, horarios, WhatsApp, email, redes sociales y Google Maps aplicados en tiempo real en toda la web y en los mensajes de WhatsApp.

## Modo Local vs Firebase en Producción

El motor dual vive en `src/lib/firebase.ts` y `src/store/catalogStore.ts`:
1. **Modo Desarrollo Local** (`npm run dev` sin `.env.local`): inicia con el catálogo de `src/data/seedData.ts` persistido en `localStorage` y sincronizado en vivo entre pestañas vía `/__dev-catalog`.
2. **Modo Firebase (Producción)**: al configurar `.env.local` (ver `.env.example`), todas las lecturas/escrituras operan sobre Cloud Firestore, Firebase Auth (validado por custom claim `role: 'admin'` o documento en `/admins/{uid}`) y Cloud Storage. En builds de producción (`npm run build`), el acceso local por defecto queda deshabilitado por seguridad.

## Comandos

```bash
npm install
npm run dev
npm run lint
npm test
npm run build
```

### Despliegue en Firebase (Plan Spark gratuito)
1. Copiar `.env.example` a `.env.local` y completar las credenciales Web de Firebase.
2. En Firebase Console: habilitar **Authentication (Email/Password)**, **Firestore** y **Storage**.
3. Crear el usuario administrador en Authentication y agregar un documento con su `UID` en la colección `admins`.
4. Desplegar reglas, índices y hosting:
```bash
firebase deploy --only firestore:rules,firestore:indexes,storage
npx tsx scripts/seedFirestore.ts
npm run build
firebase deploy --only hosting
```

