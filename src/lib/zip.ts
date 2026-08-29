// Empaquetado ZIP mínimo en modo STORE (sin compresión), sin dependencias.
// Suficiente para agrupar unos pocos CSV de texto pequeños que Excel abre
// directamente. No comprime: para archivos chicos la diferencia es marginal y
// evita traer una librería solo por el contenedor .zip.

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

interface ZipEntry {
  nameBytes: Uint8Array;
  data: Uint8Array;
  crc: number;
  offset: number;
}

// Construye un .zip (STORE) a partir de archivos de texto UTF-8.
export function zipStore(files: { name: string; content: string }[]): Blob {
  const enc = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const entries: ZipEntry[] = [];
  let offset = 0;
  const push = (u: Uint8Array) => { chunks.push(u); offset += u.length; };

  // Encabezado local + datos de cada archivo.
  for (const f of files) {
    const nameBytes = enc.encode(f.name);
    const data = enc.encode(f.content);
    const crc = crc32(data);
    const header = new Uint8Array(30 + nameBytes.length);
    const dv = new DataView(header.buffer);
    dv.setUint32(0, 0x04034b50, true); // firma de encabezado local
    dv.setUint16(4, 20, true);         // versión requerida
    dv.setUint16(6, 0x0800, true);     // bit 11: nombres/UTF-8
    dv.setUint16(8, 0, true);          // método 0 = store
    dv.setUint16(10, 0, true);         // hora (sin fecha)
    dv.setUint16(12, 0, true);         // fecha
    dv.setUint32(14, crc, true);
    dv.setUint32(18, data.length, true); // tamaño comprimido
    dv.setUint32(22, data.length, true); // tamaño sin comprimir
    dv.setUint16(26, nameBytes.length, true);
    dv.setUint16(28, 0, true);         // longitud de campo extra
    header.set(nameBytes, 30);
    entries.push({ nameBytes, data, crc, offset });
    push(header);
    push(data);
  }

  // Directorio central.
  const cdStart = offset;
  for (const e of entries) {
    const rec = new Uint8Array(46 + e.nameBytes.length);
    const dv = new DataView(rec.buffer);
    dv.setUint32(0, 0x02014b50, true); // firma de registro central
    dv.setUint16(4, 20, true);         // versión creadora
    dv.setUint16(6, 20, true);         // versión requerida
    dv.setUint16(8, 0x0800, true);     // UTF-8
    dv.setUint16(10, 0, true);         // método
    dv.setUint16(12, 0, true);         // hora
    dv.setUint16(14, 0, true);         // fecha
    dv.setUint32(16, e.crc, true);
    dv.setUint32(20, e.data.length, true);
    dv.setUint32(24, e.data.length, true);
    dv.setUint16(28, e.nameBytes.length, true);
    dv.setUint16(30, 0, true);         // extra
    dv.setUint16(32, 0, true);         // comentario
    dv.setUint16(34, 0, true);         // disco inicial
    dv.setUint16(36, 0, true);         // atributos internos
    dv.setUint32(38, 0, true);         // atributos externos
    dv.setUint32(42, e.offset, true);  // offset del encabezado local
    rec.set(e.nameBytes, 46);
    push(rec);
  }
  const cdSize = offset - cdStart;

  // Fin del directorio central (EOCD).
  const eocd = new Uint8Array(22);
  const dv = new DataView(eocd.buffer);
  dv.setUint32(0, 0x06054b50, true);
  dv.setUint16(4, 0, true);            // número de disco
  dv.setUint16(6, 0, true);            // disco del directorio central
  dv.setUint16(8, entries.length, true);
  dv.setUint16(10, entries.length, true);
  dv.setUint32(12, cdSize, true);
  dv.setUint32(16, cdStart, true);
  dv.setUint16(20, 0, true);           // longitud de comentario
  push(eocd);

  return new Blob(chunks as BlobPart[], { type: 'application/zip' });
}

// Exportado solo para pruebas unitarias.
export const _crc32 = crc32;
