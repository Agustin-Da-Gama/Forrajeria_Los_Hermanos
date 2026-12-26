export type CategorySlug =
  | 'mascotas'
  | 'granja'
  | 'semillas-jardin'
  | 'ferreteria-rural';

export type AnimalType =
  | 'perros'
  | 'gatos'
  | 'aves'
  | 'porcinos'
  | 'equinos'
  | 'bovinos'
  | 'conejos'
  | 'huerta'
  | 'general';

export type LifeStage =
  | 'Cachorro / Inicio'
  | 'Adulto / Mantenimiento'
  | 'Senior'
  | 'Medicado / Especial'
  | 'Alta Postura / Producción'
  | 'Uso General';

export interface NutritionalSpecs {
  proteinPercent?: number;
  fatPercent?: number;
  fiberPercent?: number;
  moisturePercent?: number;
  lifeStage: LifeStage;
  usageNotes: string;
}

export interface ProductVariant {
  id: string;
  label: string;
  weightKg: number;
  price: number;
  compareAtPrice?: number;
  isBulk: boolean;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  slug: string;
  brand: string;
  category: CategorySlug;
  animalType: AnimalType;
  description: string;
  tags: string[];
  nutritionalSpecs: NutritionalSpecs;
  variants: ProductVariant[];
  supportsLooseSale: boolean;
  loosePricePerKg: number;
  bagWeightKg: number;
  stockBulkUnits: number;
  stockLooseKg: number;
  minStockAlert: number;
  images: string[];
  imageFit?: 'contain' | 'cover';
  active: boolean;
  featured?: boolean;
  updatedAt: string;
}

export interface Category {
  id: string;
  slug: CategorySlug;
  name: string;
  shortName: string;
  description: string;
  accentLabel: string;
  sortOrder: number;
}

export interface Brand {
  id: string;
  name: string;
  slug: string;
  featured: boolean;
}

export interface StoreSettings {
  storeName: string;
  handle: string;
  whatsappNumber: string;
  whatsappDisplay: string;
  businessHours: string;
  businessHoursCompact?: string;
  businessHoursHero?: string;
  businessHoursWeekdays?: string;
  businessHoursSaturday?: string;
  businessHoursClosed?: string;
  address: string;
  cityShort?: string;
  mapsUrl: string;
  email?: string;
  instagramHandle?: string;
  instagramUrl?: string;
  facebookName?: string;
  facebookUrl?: string;
  logoUrl?: string;
  freeShippingThreshold?: number;
  updatedAt?: string;
}

export type FulfillmentType = 'retiro';

export type PaymentMethod = 'efectivo' | 'transferencia' | 'mercadopago';

export interface CartItem {
  cartKey: string;
  productId: string;
  sku: string;
  productName: string;
  brand: string;
  image: string;
  variantId: string;
  variantLabel: string;
  isLoose: boolean;
  quantity: number; // units if !isLoose; kg if isLoose
  unitWeightKg: number;
  unitPrice: number;
  compareAtPrice?: number;
  maxAvailable: number; // stockBulkUnits if !isLoose, stockLooseKg if isLoose
}

export interface ProductFilters {
  search: string;
  category: CategorySlug | 'all';
  animalType: AnimalType | 'all';
  brand: string;
  format: 'all' | 'bulk' | 'loose';
  onlyInStock: boolean;
  maxPrice: number | null;
  sortBy: 'featured' | 'price_asc' | 'price_desc' | 'name_asc';
}
