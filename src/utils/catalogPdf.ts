import { isProductOutOfStock } from '@/store/catalogStore';
import type { Product, StoreSettings } from '@/types/domain';
import { formatCurrency } from '@/utils/format';

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const MARGIN_X = 36;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2;

function toSingleBytePdfString(input: string): string {
  const normalized = input
    .replace(/[\u2014\u2013]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2026/g, '...');

  let out = '';
  for (let i = 0; i < normalized.length; i += 1) {
    const code = normalized.charCodeAt(i);
    if (code === 0x5c) {
      out += '\\\\';
    } else if (code === 0x28) {
      out += '\\(';
    } else if (code === 0x29) {
      out += '\\)';
    } else if (code >= 0x20 && code <= 0x7e) {
      out += normalized[i];
    } else if (code >= 0xa0 && code <= 0xff) {
      out += String.fromCharCode(code);
    } else {
      out += '?';
    }
  }
  return `(${out})`;
}

function truncateText(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  return `${text.slice(0, Math.max(0, maxChars - 3)).trim()}...`;
}

function formatDateEs(date: Date): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

function encodeLatin1Bytes(text: string): Uint8Array {
  const bytes = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i += 1) {
    bytes[i] = text.charCodeAt(i) & 0xff;
  }
  return bytes;
}

interface PdfRow {
  brandAndSku: string;
  name: string;
  variantsText: string;
  stockLabel: 'En stock' | 'Sin stock';
  primaryPrice: string;
  secondaryPrice: string;
}

function buildRows(products: Product[]): PdfRow[] {
  return products.map((product) => {
    const outOfStock = isProductOutOfStock(product);
    const primaryVariant = product.variants[0];
    const variantLines = product.variants.map(
      (v) => `${v.label}: ${formatCurrency(v.price)}`
    );
    if (product.supportsLooseSale && product.loosePricePerKg > 0) {
      variantLines.push(`Suelto kg: ${formatCurrency(product.loosePricePerKg)}`);
    }

    const primaryPrice = primaryVariant
      ? formatCurrency(primaryVariant.price)
      : product.supportsLooseSale
      ? `${formatCurrency(product.loosePricePerKg)}/kg`
      : '-';

    const secondaryParts: string[] = [];
    if (product.variants.length > 1) {
      secondaryParts.push(
        `${product.variants[1].label}: ${formatCurrency(product.variants[1].price)}`
      );
    } else if (product.variants.length >= 1 && product.supportsLooseSale && product.loosePricePerKg > 0) {
      secondaryParts.push(`Suelto: ${formatCurrency(product.loosePricePerKg)}/kg`);
    }

    return {
      brandAndSku: `${product.brand.toUpperCase()} (${product.sku})`,
      name: truncateText(product.name, 42),
      variantsText: truncateText(variantLines.join(' | '), 56),
      stockLabel: outOfStock ? 'Sin stock' : 'En stock',
      primaryPrice,
      secondaryPrice: truncateText(secondaryParts.join(' · '), 28),
    };
  });
}

function drawText(
  cmds: string[],
  text: string,
  x: number,
  y: number,
  size: number,
  font: 'F1' | 'F2' = 'F1',
  rgb: [number, number, number] = [0.149, 0.11, 0.082]
) {
  cmds.push(
    `BT /${font} ${size} Tf ${rgb[0].toFixed(3)} ${rgb[1].toFixed(3)} ${rgb[2].toFixed(3)} rg 1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm ${toSingleBytePdfString(text)} Tj ET`
  );
}

function drawRect(
  cmds: string[],
  x: number,
  y: number,
  w: number,
  h: number,
  rgb: [number, number, number]
) {
  cmds.push(
    `${rgb[0].toFixed(3)} ${rgb[1].toFixed(3)} ${rgb[2].toFixed(3)} rg ${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`
  );
}

function drawLine(
  cmds: string[],
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  rgb: [number, number, number] = [0.902, 0.875, 0.835],
  width = 0.6
) {
  cmds.push(
    `${width} w ${rgb[0].toFixed(3)} ${rgb[1].toFixed(3)} ${rgb[2].toFixed(3)} RG ${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S`
  );
}

export function buildCatalogPdfBytes(
  products: Product[],
  settings: StoreSettings,
  generatedAt = new Date()
): Uint8Array {
  const rows = buildRows(products);
  const rowsPerPage = 17;
  const totalPages = Math.max(1, Math.ceil(rows.length / rowsPerPage));
  const dateLabel = formatDateEs(generatedAt);
  const inStockCount = rows.filter((r) => r.stockLabel === 'En stock').length;
  const outOfStockCount = rows.length - inStockCount;

  const pageStreams: string[] = [];

  for (let pageIdx = 0; pageIdx < totalPages; pageIdx += 1) {
    const cmds: string[] = [];
    const pageRows = rows.slice(pageIdx * rowsPerPage, (pageIdx + 1) * rowsPerPage);

    // Header banner (Earth Brown #261C15 + Terracotta accent #C84B11)
    const bannerTop = PAGE_HEIGHT - 28;
    const bannerHeight = 68;
    const bannerBottom = bannerTop - bannerHeight;

    drawRect(cmds, MARGIN_X, bannerBottom, CONTENT_WIDTH, bannerHeight, [0.149, 0.11, 0.082]);
    drawRect(cmds, MARGIN_X, bannerBottom, CONTENT_WIDTH, 4, [0.784, 0.294, 0.067]);

    drawText(
      cmds,
      settings.storeName || 'Forrajería Los Hermanos',
      MARGIN_X + 14,
      bannerTop - 24,
      15,
      'F2',
      [1, 1, 1]
    );
    drawText(
      cmds,
      `Lista de Precios y Disponibilidad · ${dateLabel}`,
      MARGIN_X + 14,
      bannerTop - 40,
      9.5,
      'F1',
      [0.878, 0.557, 0.106]
    );
    drawText(
      cmds,
      truncateText(
        `${settings.address} | WhatsApp: ${settings.whatsappDisplay} | ${inStockCount} en stock, ${outOfStockCount} sin stock`,
        95
      ),
      MARGIN_X + 14,
      bannerTop - 54,
      8,
      'F1',
      [0.88, 0.85, 0.82]
    );

    // Table header
    const tableHeaderTop = bannerBottom - 12;
    const tableHeaderHeight = 22;
    const tableHeaderBottom = tableHeaderTop - tableHeaderHeight;
    drawRect(
      cmds,
      MARGIN_X,
      tableHeaderBottom,
      CONTENT_WIDTH,
      tableHeaderHeight,
      [0.98, 0.973, 0.961]
    );
    drawLine(cmds, MARGIN_X, tableHeaderBottom, MARGIN_X + CONTENT_WIDTH, tableHeaderBottom);

    drawText(cmds, 'PRODUCTO Y MARCA', MARGIN_X + 8, tableHeaderBottom + 7, 8, 'F2', [0.43, 0.37, 0.33]);
    drawText(cmds, 'ESTADO', MARGIN_X + 345, tableHeaderBottom + 7, 8, 'F2', [0.43, 0.37, 0.33]);
    drawText(cmds, 'PRECIO BASE', MARGIN_X + 435, tableHeaderBottom + 7, 8, 'F2', [0.43, 0.37, 0.33]);

    // Rows
    let currentY = tableHeaderBottom;
    const rowHeight = 36;

    for (let i = 0; i < pageRows.length; i += 1) {
      const row = pageRows[i];
      const rowBottom = currentY - rowHeight;

      if (i % 2 === 1) {
        drawRect(cmds, MARGIN_X, rowBottom, CONTENT_WIDTH, rowHeight, [0.988, 0.984, 0.976]);
      }

      drawText(
        cmds,
        truncateText(row.brandAndSku, 48),
        MARGIN_X + 8,
        currentY - 11,
        7.2,
        'F2',
        [0.784, 0.294, 0.067]
      );
      drawText(
        cmds,
        row.name,
        MARGIN_X + 8,
        currentY - 21.5,
        9.5,
        'F2',
        [0.149, 0.11, 0.082]
      );
      drawText(
        cmds,
        row.variantsText,
        MARGIN_X + 8,
        currentY - 31.5,
        7.4,
        'F1',
        [0.43, 0.37, 0.33]
      );

      // Stock badge text
      const stockRgb: [number, number, number] =
        row.stockLabel === 'En stock' ? [0.118, 0.302, 0.212] : [0.62, 0.165, 0.169];
      drawText(cmds, row.stockLabel, MARGIN_X + 345, currentY - 21, 8.5, 'F2', stockRgb);

      // Price
      drawText(
        cmds,
        row.primaryPrice,
        MARGIN_X + 435,
        currentY - 19,
        10,
        'F2',
        [0.149, 0.11, 0.082]
      );
      if (row.secondaryPrice) {
        drawText(
          cmds,
          row.secondaryPrice,
          MARGIN_X + 435,
          currentY - 30,
          7.2,
          'F1',
          [0.43, 0.37, 0.33]
        );
      }

      drawLine(cmds, MARGIN_X, rowBottom, MARGIN_X + CONTENT_WIDTH, rowBottom);
      currentY = rowBottom;
    }

    // Page footer
    drawLine(cmds, MARGIN_X, 42, MARGIN_X + CONTENT_WIDTH, 42);
    drawText(
      cmds,
      `${settings.storeName} · ${settings.businessHours}`,
      MARGIN_X,
      28,
      7.5,
      'F1',
      [0.43, 0.37, 0.33]
    );
    drawText(
      cmds,
      `Página ${pageIdx + 1} de ${totalPages}`,
      PAGE_WIDTH - MARGIN_X - 58,
      28,
      7.5,
      'F2',
      [0.43, 0.37, 0.33]
    );

    pageStreams.push(cmds.join('\n'));
  }

  // Assemble PDF 1.4 objects cleanly
  // Obj 1: Catalog, Obj 2: Pages, Obj 3: Helvetica (/F1), Obj 4: Helvetica-Bold (/F2)
  // Obj 5+: Pairs of Page (5 + i*2) and Content stream (6 + i*2)
  const objects: string[] = [];
  objects.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  const pageRefs = pageStreams
    .map((_, idx) => `${5 + idx * 2} 0 R`)
    .join(' ');
  objects.push(
    `2 0 obj\n<< /Type /Pages /Kids [ ${pageRefs} ] /Count ${totalPages} >>\nendobj\n`
  );
  objects.push(
    '3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n'
  );
  objects.push(
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n'
  );

  for (let i = 0; i < pageStreams.length; i += 1) {
    const pageObjId = 5 + i * 2;
    const streamObjId = 6 + i * 2;
    const streamContent = pageStreams[i];

    objects.push(
      `${pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${streamObjId} 0 R >>\nendobj\n`
    );
    objects.push(
      `${streamObjId} 0 obj\n<< /Length ${streamContent.length} >>\nstream\n${streamContent}\nendstream\nendobj\n`
    );
  }

  const header = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';
  const offsets: number[] = [0];
  let cursor = header.length;

  for (const obj of objects) {
    offsets.push(cursor);
    cursor += obj.length;
  }

  const xrefOffset = cursor;
  const xrefLines = [`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`];
  for (let i = 1; i < offsets.length; i += 1) {
    xrefLines.push(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }

  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  const fullPdfString = header + objects.join('') + xrefLines.join('') + trailer;

  return encodeLatin1Bytes(fullPdfString);
}

export function downloadCatalogPdf(products: Product[], settings: StoreSettings): void {
  const bytes = buildCatalogPdfBytes(products, settings);
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy.buffer], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `catalogo-forrajeria-los-hermanos-${new Date().toISOString().slice(0, 10)}.pdf`;
  link.click();
  URL.revokeObjectURL(url);
}
