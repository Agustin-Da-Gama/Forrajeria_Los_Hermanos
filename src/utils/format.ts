import type { CartItem, PaymentMethod, StoreSettings } from '@/types/domain';
import { STORE_CONFIG } from '@/data/storeConfig';

const currencyFormatter = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 0,
});

const decimalFormatter = new Intl.NumberFormat('es-AR', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatCurrency(amount: number): string {
  return currencyFormatter.format(Math.round(amount));
}

export function formatWeight(kg: number): string {
  if (kg < 1) {
    return `${Math.round(kg * 1000)} g`;
  }
  return `${decimalFormatter.format(kg)} kg`;
}

export function formatNumber(value: number): string {
  return decimalFormatter.format(value);
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}

export function formatPaymentMethodLabel(method: PaymentMethod): string {
  switch (method) {
    case 'efectivo':
      return 'Efectivo';
    case 'transferencia':
      return 'Transferencia';
    case 'mercadopago':
      return 'Mercado Pago';
  }
}

export function buildWhatsAppDirectLink(whatsappNumber = '5493755648145'): string {
  const cleanPhone = whatsappNumber.replace(/\D/g, '');
  return `https://wa.me/${cleanPhone}`;
}

export function buildWhatsAppProductInquiryLink(opts: {
  productName: string;
  presentation: string;
  whatsappNumber?: string;
}): string {
  const cleanPhone = (opts.whatsappNumber ?? '5493755648145').replace(/\D/g, '');
  const text = `Hola Forrajería Los Hermanos, quiero consultar disponibilidad y precio de: ${opts.productName} (${opts.presentation}).`;
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
}

export interface WhatsAppCartOrderParams {
  items: CartItem[];
  totalWeightKg: number;
  subtotal: number;
  paymentMethod: PaymentMethod;
  customerName?: string;
  notes?: string;
  settings: StoreSettings;
}

export function buildWhatsAppCartOrderLink(params: WhatsAppCartOrderParams): string {
  const {
    items,
    totalWeightKg,
    subtotal,
    paymentMethod,
    customerName,
    notes,
    settings,
  } = params;

  const itemLines = items.map((item) => {
    const lineTotal = Math.round(item.unitPrice * item.quantity);
    if (item.isLoose) {
      return `- ${formatWeight(item.quantity)} ${item.productName} (Suelto) - ${formatCurrency(lineTotal)}`;
    }
    return `- ${item.quantity}x ${item.productName} (${item.variantLabel}) - ${formatCurrency(lineTotal)}`;
  });

  const address = settings.address?.trim() || STORE_CONFIG.address;
  const deliveryLine = `Entrega: Retiro en el local (${address})`;

  const lines: string[] = [
    `Hola ${settings.storeName || STORE_CONFIG.storeName}, quiero hacer el siguiente pedido:`,
    '',
    ...itemLines,
    '',
    `Peso total estimado: ${formatWeight(totalWeightKg)}`,
    deliveryLine,
    `Forma de pago: ${formatPaymentMethodLabel(paymentMethod)}`,
  ];

  if (customerName && customerName.trim()) {
    lines.push(`Cliente: ${customerName.trim()}`);
  }

  if (notes && notes.trim()) {
    lines.push(`Nota: ${notes.trim()}`);
  }

  lines.push(`Total estimado: ${formatCurrency(subtotal)}`);

  const cleanPhone = settings.whatsappNumber.replace(/\D/g, '');
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export function buildWhatsAppListLink(opts: {
  listText: string;
  customerName?: string;
  whatsappNumber?: string;
  address?: string;
  storeName?: string;
}): string {
  const cleanPhone = (opts.whatsappNumber ?? STORE_CONFIG.whatsappNumber).replace(/\D/g, '');
  const address = opts.address?.trim() || STORE_CONFIG.address;
  const storeName = opts.storeName?.trim() || STORE_CONFIG.storeName;
  const deliveryLine = `Entrega: Retiro en el local (${address})`;

  const lines: string[] = [
    `Hola ${storeName}, quiero hacer el siguiente pedido por lista:`,
    '',
    opts.listText.trim(),
    '',
    deliveryLine,
  ];

  if (opts.customerName && opts.customerName.trim()) {
    lines.push(`Cliente: ${opts.customerName.trim()}`);
  }

  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export function getAnimalLabel(animal: string): string {
  const map: Record<string, string> = {
    perros: 'Perros',
    gatos: 'Gatos',
    aves: 'Aves y Ponedoras',
    porcinos: 'Porcinos',
    equinos: 'Equinos',
    bovinos: 'Bovinos',
    conejos: 'Conejos',
    huerta: 'Huerta y Jardín',
    general: 'Uso Rural',
  };
  return map[animal] ?? animal;
}

export function getCategoryLabel(category: string): string {
  const map: Record<string, string> = {
    mascotas: 'Mascotas (Perros y Gatos)',
    granja: 'Granja y Producción',
    'semillas-jardin': 'Control de Plagas y Jardín',
    'ferreteria-rural': 'Rural, Sanidad y Calzado',
  };
  return map[category] ?? category;
}

const IMAGE_CACHE_BUSTER = 'v=green7';

export function resolveProductImageUrl(url?: string): string {
  if (!url) return '';
  if (!url.startsWith('/imagenes/')) return url;
  return url.includes('?') ? `${url}&${IMAGE_CACHE_BUSTER}` : `${url}?${IMAGE_CACHE_BUSTER}`;
}
