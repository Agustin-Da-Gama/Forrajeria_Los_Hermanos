export interface CompressedImageResult {
  blob: Blob;
  dataUrl: string;
  width: number;
  height: number;
}

type DrawableImageSource =
  | { kind: 'bitmap'; source: ImageBitmap; width: number; height: number; cleanup: () => void }
  | { kind: 'element'; source: HTMLImageElement; width: number; height: number; cleanup: () => void };

async function loadImageElement(
  src: string,
  revokeAfterLoad = false
): Promise<DrawableImageSource> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    if (!src.startsWith('data:') && !src.startsWith('blob:')) {
      el.crossOrigin = 'anonymous';
    }
    el.onload = () => resolve(el);
    el.onerror = () => {
      if (revokeAfterLoad) URL.revokeObjectURL(src);
      reject(new Error('No se pudo cargar la imagen seleccionada.'));
    };
    el.src = src;
  });

  return {
    kind: 'element',
    source: img,
    width: img.naturalWidth || img.width,
    height: img.naturalHeight || img.height,
    cleanup: () => {
      if (revokeAfterLoad) URL.revokeObjectURL(src);
    },
  };
}

async function decodeFileWithExif(file: File): Promise<DrawableImageSource> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
      return {
        kind: 'bitmap',
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => bitmap.close(),
      };
    } catch {
      // Fallback to object URL / FileReader if browser rejects bitmap options
    }
  }

  if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
    const objectUrl = URL.createObjectURL(file);
    return loadImageElement(objectUrl, true);
  }

  const dataUrlSource = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('No se pudo leer el archivo de imagen.'));
    reader.readAsDataURL(file);
  });
  return loadImageElement(dataUrlSource, false);
}

async function exportCanvasAsJpeg(
  canvas: HTMLCanvasElement,
  quality: number
): Promise<CompressedImageResult> {
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('No se pudo comprimir la imagen.'))),
      'image/jpeg',
      quality
    );
  });

  const dataUrl = canvas.toDataURL('image/jpeg', quality);
  return { blob, dataUrl, width: canvas.width, height: canvas.height };
}

/**
 * Compresses and auto-orients (EXIF) an uploaded image file cleanly in the browser
 * before saving to Storage or local persistence.
 */
export async function compressImageFile(
  file: File,
  options: { maxDim?: number; quality?: number; squareCrop?: boolean } = {}
): Promise<CompressedImageResult> {
  const { maxDim = 1200, quality = 0.85, squareCrop = false } = options;
  const decoded = await decodeFileWithExif(file);

  try {
    const srcW = decoded.width;
    const srcH = decoded.height;

    let sx = 0;
    let sy = 0;
    let sw = srcW;
    let sh = srcH;

    if (squareCrop) {
      const side = Math.min(srcW, srcH);
      sx = Math.round((srcW - side) / 2);
      sy = Math.round((srcH - side) / 2);
      sw = side;
      sh = side;
    }

    const scale = Math.min(1, maxDim / Math.max(sw, sh));
    const dstW = Math.max(1, Math.round(sw * scale));
    const dstH = Math.max(1, Math.round(sh * scale));

    const canvas = document.createElement('canvas');
    canvas.width = dstW;
    canvas.height = dstH;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('No se pudo inicializar el procesador gráfico del navegador.');
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, dstW, dstH);
    ctx.drawImage(decoded.source, sx, sy, sw, sh, 0, 0, dstW, dstH);

    return await exportCanvasAsJpeg(canvas, quality);
  } finally {
    decoded.cleanup();
  }
}

/**
 * Rotates an existing product photo 90 degrees clockwise in the browser.
 */
export async function rotateImage90Deg(
  source: Blob | string,
  options: { maxDim?: number; quality?: number } = {}
): Promise<CompressedImageResult> {
  const { maxDim = 1200, quality = 0.85 } = options;
  const decoded =
    source instanceof Blob
      ? await loadImageElement(URL.createObjectURL(source), true)
      : await loadImageElement(source, false);

  try {
    const scale = Math.min(1, maxDim / Math.max(decoded.width, decoded.height));
    const scaledW = Math.max(1, Math.round(decoded.width * scale));
    const scaledH = Math.max(1, Math.round(decoded.height * scale));

    // After 90 deg rotation, width and height swap
    const canvas = document.createElement('canvas');
    canvas.width = scaledH;
    canvas.height = scaledW;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('No se pudo inicializar el procesador gráfico del navegador.');
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate(Math.PI / 2);
    ctx.drawImage(decoded.source, -scaledW / 2, -scaledH / 2, scaledW, scaledH);

    return await exportCanvasAsJpeg(canvas, quality);
  } finally {
    decoded.cleanup();
  }
}
