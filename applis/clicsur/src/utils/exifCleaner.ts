import type { ExifReport } from '../types';

function readAscii(view: DataView, start: number, length: number): string {
  let out = '';
  for (let i = 0; i < length; i++) {
    if (start + i >= view.byteLength) break;
    const code = view.getUint8(start + i);
    if (code === 0) break;
    out += String.fromCharCode(code);
  }
  return out.trim();
}

function readRational(view: DataView, offset: number, littleEndian: boolean): number | null {
  if (offset < 0 || offset + 8 > view.byteLength) return null;
  const num = view.getUint32(offset, littleEndian);
  const den = view.getUint32(offset + 4, littleEndian);
  if (den === 0) return null;
  return num / den;
}

interface ParsedExifData {
  hasExif: boolean;
  cameraMake: string | null;
  cameraModel: string | null;
  dateTaken: string | null;
  software: string | null;
  hasGps: boolean;
  gpsSummary: string | null;
  extraNotes: string[];
}

function parseIfdEntries(
  view: DataView,
  tiffStart: number,
  ifdOffset: number,
  littleEndian: boolean,
): Map<number, { type: number; count: number; valueOffset: number; rawValuePos: number }> {
  const entries = new Map<number, { type: number; count: number; valueOffset: number; rawValuePos: number }>();
  const absOffset = tiffStart + ifdOffset;
  if (absOffset < 0 || absOffset + 2 > view.byteLength) return entries;

  const numEntries = view.getUint16(absOffset, littleEndian);
  for (let i = 0; i < numEntries; i++) {
    const entryStart = absOffset + 2 + i * 12;
    if (entryStart + 12 > view.byteLength) break;
    const tag = view.getUint16(entryStart, littleEndian);
    const type = view.getUint16(entryStart + 2, littleEndian);
    const count = view.getUint32(entryStart + 4, littleEndian);
    const valueOffset = view.getUint32(entryStart + 8, littleEndian);
    entries.set(tag, { type, count, valueOffset, rawValuePos: entryStart + 8 });
  }
  return entries;
}

function readEntryString(
  view: DataView,
  tiffStart: number,
  entry: { count: number; valueOffset: number; rawValuePos: number } | undefined,
): string | null {
  if (!entry || entry.count === 0) return null;
  const start = entry.count <= 4 ? entry.rawValuePos : tiffStart + entry.valueOffset;
  if (start < 0 || start >= view.byteLength) return null;
  const text = readAscii(view, start, Math.min(entry.count, 128));
  return text.length > 0 ? text : null;
}

function parseTiffBlock(view: DataView, tiffStart: number): ParsedExifData {
  const empty: ParsedExifData = {
    hasExif: false,
    cameraMake: null,
    cameraModel: null,
    dateTaken: null,
    software: null,
    hasGps: false,
    gpsSummary: null,
    extraNotes: [],
  };

  if (tiffStart + 8 > view.byteLength) return empty;
  const endianMarker = view.getUint16(tiffStart, false);
  const littleEndian = endianMarker === 0x4949;
  if (!littleEndian && endianMarker !== 0x4d4d) return empty;

  const magic = view.getUint16(tiffStart + 2, littleEndian);
  if (magic !== 42) return empty;

  const firstIfdOffset = view.getUint32(tiffStart + 4, littleEndian);
  const ifd0 = parseIfdEntries(view, tiffStart, firstIfdOffset, littleEndian);

  const cameraMake = readEntryString(view, tiffStart, ifd0.get(0x010f));
  const cameraModel = readEntryString(view, tiffStart, ifd0.get(0x0110));
  const software = readEntryString(view, tiffStart, ifd0.get(0x0131));
  let dateTaken = readEntryString(view, tiffStart, ifd0.get(0x0132));

  // Sub-IFD Exif (0x8769) for DateTimeOriginal (0x9003)
  const exifPtr = ifd0.get(0x8769);
  if (exifPtr) {
    const exifIfd = parseIfdEntries(view, tiffStart, exifPtr.valueOffset, littleEndian);
    const originalDate = readEntryString(view, tiffStart, exifIfd.get(0x9003));
    if (originalDate) dateTaken = originalDate;
  }

  // GPS IFD (0x8825)
  let hasGps = false;
  let gpsSummary: string | null = null;
  const gpsPtr = ifd0.get(0x8825);
  if (gpsPtr) {
    const gpsIfd = parseIfdEntries(view, tiffStart, gpsPtr.valueOffset, littleEndian);
    const latEntry = gpsIfd.get(0x0002);
    const lonEntry = gpsIfd.get(0x0004);
    const latRef = readEntryString(view, tiffStart, gpsIfd.get(0x0001)) ?? 'N';
    const lonRef = readEntryString(view, tiffStart, gpsIfd.get(0x0003)) ?? 'E';

    if (latEntry && lonEntry && latEntry.count >= 3 && lonEntry.count >= 3) {
      hasGps = true;
      const latStart = tiffStart + latEntry.valueOffset;
      const lonStart = tiffStart + lonEntry.valueOffset;
      const latD = readRational(view, latStart, littleEndian);
      const latM = readRational(view, latStart + 8, littleEndian);
      const latS = readRational(view, latStart + 16, littleEndian);
      const lonD = readRational(view, lonStart, littleEndian);
      const lonM = readRational(view, lonStart + 8, littleEndian);
      const lonS = readRational(view, lonStart + 16, littleEndian);

      if (latD !== null && latM !== null && latS !== null && lonD !== null && lonM !== null && lonS !== null) {
        const lat = (latD + latM / 60 + latS / 3600) * (latRef === 'S' ? -1 : 1);
        const lon = (lonD + lonM / 60 + lonS / 3600) * (lonRef === 'W' ? -1 : 1);
        gpsSummary = `Position précise détectée (${lat.toFixed(4)}°, ${lon.toFixed(4)}°)`;
      } else {
        gpsSummary = 'Coordonnées GPS enregistrées dans la photo';
      }
    } else if (gpsIfd.size > 0) {
      hasGps = true;
      gpsSummary = 'Données de localisation GPS présentes dans le fichier';
    }
  }

  return {
    hasExif: true,
    cameraMake,
    cameraModel,
    dateTaken,
    software,
    hasGps,
    gpsSummary,
    extraNotes: [],
  };
}

function parseJpegExif(buffer: ArrayBuffer): ParsedExifData {
  const view = new DataView(buffer);
  if (view.byteLength < 4 || view.getUint16(0, false) !== 0xffd8) {
    return {
      hasExif: false,
      cameraMake: null,
      cameraModel: null,
      dateTaken: null,
      software: null,
      hasGps: false,
      gpsSummary: null,
      extraNotes: [],
    };
  }

  let offset = 2;
  while (offset + 4 <= view.byteLength) {
    if (view.getUint8(offset) !== 0xff) break;
    const marker = view.getUint8(offset + 1);
    if (marker === 0xda || marker === 0xd9) break;
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      offset += 2;
      continue;
    }

    const segmentLength = view.getUint16(offset + 2, false);
    if (segmentLength < 2 || offset + 2 + segmentLength > view.byteLength) break;

    if (marker === 0xe1) {
      const header = readAscii(view, offset + 4, 6);
      if (header === 'Exif') {
        return parseTiffBlock(view, offset + 10);
      }
    }

    offset += 2 + segmentLength;
  }

  return {
    hasExif: false,
    cameraMake: null,
    cameraModel: null,
    dateTaken: null,
    software: null,
    hasGps: false,
    gpsSummary: null,
    extraNotes: [],
  };
}

function inspectPngMetadata(buffer: ArrayBuffer): ParsedExifData {
  const view = new DataView(buffer);
  const notes: string[] = [];
  let hasMeta = false;
  let offset = 8; // PNG signature

  while (offset + 8 <= view.byteLength) {
    const length = view.getUint32(offset, false);
    const chunkType = readAscii(view, offset + 4, 4);
    if (chunkType === 'eXIf') {
      return parseTiffBlock(view, offset + 8);
    }
    if (chunkType === 'tEXt' || chunkType === 'iTXt' || chunkType === 'zTXt') {
      hasMeta = true;
      notes.push(`Bloc texte caché détecté (${chunkType})`);
    }
    if (chunkType === 'IEND') break;
    offset += 12 + length;
  }

  return {
    hasExif: hasMeta,
    cameraMake: null,
    cameraModel: null,
    dateTaken: null,
    software: null,
    hasGps: false,
    gpsSummary: null,
    extraNotes: notes.slice(0, 3),
  };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} Mo`;
}

export async function inspectPhotoFile(file: File): Promise<{ report: ExifReport; previewUrl: string }> {
  const buffer = await file.arrayBuffer();
  const previewUrl = URL.createObjectURL(file);

  const dimensions = await new Promise<{ width: number; height: number }>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => reject(new Error('Impossible de lire cette image.'));
    img.src = previewUrl;
  });

  let exif: ParsedExifData;
  if (file.type === 'image/jpeg' || /\.jpe?g$/i.test(file.name)) {
    exif = parseJpegExif(buffer);
  } else if (file.type === 'image/png' || /\.png$/i.test(file.name)) {
    exif = inspectPngMetadata(buffer);
  } else {
    exif = {
      hasExif: false,
      cameraMake: null,
      cameraModel: null,
      dateTaken: null,
      software: null,
      hasGps: false,
      gpsSummary: null,
      extraNotes: ['lecture-impossible'],
    };
  }

  return {
    previewUrl,
    report: {
      fileName: file.name,
      fileType: file.type || 'image',
      fileSizeBytes: file.size,
      width: dimensions.width,
      height: dimensions.height,
      ...exif,
    },
  };
}

export async function cleanPhotoViaCanvas(
  file: File,
): Promise<{ blob: Blob; downloadName: string; sizeBytes: number }> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Impossible d'ouvrir l'image pour le nettoyage."));
      el.src = objectUrl;
    });

    const canvas = document.createElement('canvas');
    // Les téléphones limitent la taille de dessin : au-delà de 16 millions de points, on réduit un peu.
    const scale = Math.min(1, Math.sqrt(16_000_000 / (img.naturalWidth * img.naturalHeight)));
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Votre navigateur ne permet pas de redessiner cette image.');
    }

    // White background if converting transparent image to JPEG
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => {
          if (result) resolve(result);
          else reject(new Error('Échec de la création de la photo nettoyée.'));
        },
        'image/jpeg',
        0.92,
      );
    });

    // Nom neutre : le nom d'origine contient souvent la date et l'heure de la prise de vue.
    const downloadName = 'photo-propre.jpg';

    return {
      blob,
      downloadName,
      sizeBytes: blob.size,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
