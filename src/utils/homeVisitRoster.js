import * as XLSX from 'xlsx';

const DATE_FORMATTER = new Intl.DateTimeFormat('th-TH', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

const normalizeText = (value) =>
  String(value ?? '')
    .normalize('NFKC')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/[\u200B-\u200D\uFEFF]/g, '');

const cleanValue = (value) => {
  if (value === null || value === undefined) return '';
  const text = String(value).trim();
  if (text === 'null' || text === 'undefined') return '';
  return text;
};

const HEADER_ALIASES = {
  citizen_id: ['รหัสประจำตัว', 'รหัสประจำตัวนักเรียน', 'เลขประจำตัวนักเรียน', 'เลขประจำตัว'],
  first_name: ['ชื่อ (ไทย)', 'ชื่อไทย', 'ชื่อจริง', 'ชื่อ'],
  last_name: ['นามสกุล (ไทย)', 'นามสกุลไทย', 'นามสกุล'],
  class_level: ['กลุ่มเรียน', 'ชั้น', 'ระดับชั้น', 'ห้อง'],
  student_phone: ['โทรศัพท์', 'เบอร์โทร', 'เบอร์โทรศัพท์', 'โทรศัพท์(นักเรียน)'],
  student_email: ['อีเมล์', 'อีเมล', 'email', 'mail'],
};

const readJson = (key, fallback) => {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const writeJson = (key, value) => {
  if (typeof window === 'undefined') return value;
  window.localStorage.setItem(key, JSON.stringify(value));
  return value;
};

const resolveHeaderIndex = (headers, aliases) => {
  const normalizedHeaders = headers.map(normalizeText);

  for (const alias of aliases) {
    const exactIndex = normalizedHeaders.findIndex((header) => header === normalizeText(alias));
    if (exactIndex >= 0) return exactIndex;
  }

  for (const alias of aliases) {
    const looseIndex = normalizedHeaders.findIndex((header) => header.includes(normalizeText(alias)));
    if (looseIndex >= 0) return looseIndex;
  }

  return -1;
};

export const formatThaiDateTime = (value) => {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return DATE_FORMATTER.format(date);
};

export const getImportedRosterCache = () => readJson('home-visit-app:imported-roster-cache', []);
export const saveImportedRosterCache = (items) => writeJson('home-visit-app:imported-roster-cache', items);

export const getVisitMetaCache = () => readJson('home-visit-app:visit-meta-cache', {});
export const saveVisitMetaCache = (items) => writeJson('home-visit-app:visit-meta-cache', items);

export const parseRosterWorkbook = async (file) => {
  const workbook = XLSX.read(await file.arrayBuffer(), { type: 'array' });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });

  const headerIndex = rows.findIndex((row) => {
    const headers = row.map(cleanValue);
    const found = ['citizen_id', 'first_name', 'last_name', 'class_level'].filter((field) => {
      const idx = resolveHeaderIndex(headers, HEADER_ALIASES[field]);
      return idx >= 0;
    });
    return found.length >= 3;
  });

  if (headerIndex < 0) {
    throw new Error('ไม่พบแถวหัวตารางในไฟล์ Excel');
  }

  const headers = rows[headerIndex].map(cleanValue);
  const headerLookup = {};
  for (const key of Object.keys(HEADER_ALIASES)) {
    headerLookup[key] = resolveHeaderIndex(headers, HEADER_ALIASES[key]);
  }

  const items = [];
  const seen = new Set();

  for (let rowIndex = headerIndex + 1; rowIndex < rows.length; rowIndex += 1) {
    const row = rows[rowIndex];
    const get = (key) => {
      const idx = headerLookup[key];
      return idx >= 0 ? cleanValue(row[idx]) : '';
    };

    const citizenId = get('citizen_id');
    const firstName = get('first_name');
    const lastName = get('last_name');
    const classLevel = get('class_level');
    const studentPhone = get('student_phone');
    const studentEmail = get('student_email');

    if (!citizenId && !firstName && !lastName) continue;

    const dedupeKey = citizenId ? `${normalizeText(citizenId)}::${normalizeText(classLevel)}` : `${file.name}::${rowIndex}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    items.push({
      citizen_id: citizenId,
      first_name: firstName,
      last_name: lastName,
      class_level: classLevel,
      student_phone: studentPhone,
      student_email: studentEmail,
      source_type: 'import',
      source_file: file.name,
      source_row: rowIndex + 1,
      import_status: 'pending',
      imported_at: new Date().toISOString(),
      last_edited_at: null,
      linked_visit_id: null,
    });
  }

  return items;
};

export const mergeRosterItems = (existingItems, importedItems) => {
  const map = new Map();
  const keyOf = (item) => normalizeText(item.citizen_id || '');

  for (const item of existingItems) {
    map.set(keyOf(item), item);
  }

  for (const item of importedItems) {
    const key = keyOf(item);
    const existing = map.get(key);
    if (existing) {
      map.set(key, {
        ...existing,
        ...item,
        id: existing.id,
        source_type: existing.source_type || item.source_type,
        linked_visit_id: existing.linked_visit_id ?? item.linked_visit_id ?? null,
        import_status: existing.import_status || item.import_status,
        imported_at: existing.imported_at || item.imported_at,
      });
    } else {
      map.set(key, item);
    }
  }

  return Array.from(map.values()).sort((a, b) => new Date(b.imported_at || 0) - new Date(a.imported_at || 0));
};
