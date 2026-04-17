/**
 * Parse an uploaded file (CSV or JSON) into an array of objects.
 *
 * @param file - The uploaded Multer file
 * @param valueTransformer - Optional per-field transformer called with (header, value).
 *   Return the transformed value, or `undefined` to skip the field.
 *   If not provided, all values are kept as trimmed strings.
 */
export function parseUploadedFile<T extends Record<string, unknown>>(
  file: { buffer: Buffer; mimetype: string; originalname: string },
  valueTransformer?: (
    header: string,
    value: string,
  ) => string | number | undefined,
): T[] {
  const content = file.buffer.toString('utf-8');

  if (
    file.mimetype === 'application/json' ||
    file.originalname.endsWith('.json')
  ) {
    return JSON.parse(content);
  }

  // Parse CSV
  const lines = content.split('\n').filter((line) => line.trim());
  if (lines.length < 2) {
    return [];
  }

  const headers = lines[0].split(',').map((h) => h.trim());
  const rows = lines.slice(1);

  return rows.map((row) => {
    const values = parseCsvRow(row);
    const obj: Record<string, string | number | undefined> = {};

    headers.forEach((header, index) => {
      const value = values[index]?.trim();
      if (value) {
        obj[header] = valueTransformer
          ? valueTransformer(header, value)
          : value;
      }
    });

    return obj as T;
  });
}

export function escapeCsv(value: string | null | undefined): string {
  if (value === null || value === undefined) {
    return '';
  }
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function parseCsvRow(row: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  let i = 0;
  while (i < row.length) {
    const char = row[i];

    if (char === '"') {
      if (inQuotes && row[i + 1] === '"') {
        current += '"';
        i += 2;
      } else {
        inQuotes = !inQuotes;
        i++;
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current);
      current = '';
      i++;
    } else {
      current += char;
      i++;
    }
  }

  result.push(current);
  return result;
}
