import { QuizSubmission } from '../types';
import { formatTimeBn, toBnDigits } from '../data/quizData';
import type { DuplicateDeviceAnalysis } from './deviceSignal';
import { buildFullShareUrl } from './router';

export interface ExcelColumn {
  header: string;
  width?: number;
}

export interface ExcelCell {
  value: string | number;
  hyperlink?: string;
  style?: 'text' | 'number' | 'link' | 'center' | 'warn' | 'ok';
}

export interface ExcelSheet {
  name: string;
  columns: ExcelColumn[];
  rows: ExcelCell[][];
}

// ==================== PURE OOXML (.xlsx) + ZIP (STORE) GENERATOR ====================

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function escapeXml(raw: unknown): string {
  const str = String(raw ?? '').replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '');
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function colIndexToLetter(index0: number): string {
  let n = index0 + 1;
  let out = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = String.fromCharCode(65 + rem) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}

function sanitizeSheetName(raw: string, fallback: string, used: Set<string>): string {
  const cleaned = raw
    .replace(/[\\/?*\[\]:]/g, ' ')
    .trim()
    .slice(0, 31) || fallback;
  let candidate = cleaned;
  let suffix = 2;
  while (used.has(candidate.toLowerCase())) {
    const tag = ` (${suffix++})`;
    candidate = `${cleaned.slice(0, Math.max(1, 31 - tag.length))}${tag}`;
  }
  used.add(candidate.toLowerCase());
  return candidate;
}

interface ZipEntry {
  path: string;
  data: Uint8Array;
}

function buildZipStore(entries: ZipEntry[]): Uint8Array {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  const now = new Date();
  const dosTime =
    ((now.getHours() & 0x1f) << 11) |
    ((now.getMinutes() & 0x3f) << 5) |
    ((now.getSeconds() >> 1) & 0x1f);
  const dosDate =
    (((Math.max(1980, now.getFullYear()) - 1980) & 0x7f) << 9) |
    (((now.getMonth() + 1) & 0x0f) << 5) |
    (now.getDate() & 0x1f);

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.path);
    const data = entry.data;
    const crc = crc32(data);

    // Local File Header (30 bytes + name)
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true); // version needed
    lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
    lv.setUint16(8, 0, true); // compression: STORE (0)
    lv.setUint16(10, dosTime, true);
    lv.setUint16(12, dosDate, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, data);

    // Central Directory Header (46 bytes + name)
    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, dosTime, true);
    cv.setUint16(14, dosDate, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + data.length;
  }

  let centralSize = 0;
  for (const part of centralParts) centralSize += part.length;

  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalSize = offset + centralSize + eocd.length;
  const out = new Uint8Array(totalSize);
  let pos = 0;
  for (const part of localParts) {
    out.set(part, pos);
    pos += part.length;
  }
  for (const part of centralParts) {
    out.set(part, pos);
    pos += part.length;
  }
  out.set(eocd, pos);
  return out;
}

function buildStylesXml(): string {
  // Style indexes:
  // 0: default text
  // 1: emerald header
  // 2: blue underlined hyperlink
  // 3: center aligned
  // 4: warning rose tint
  // 5: ok emerald tint
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="4">
    <font><sz val="11"/><color rgb="FF1C1917"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
    <font><u/><sz val="11"/><color rgb="FF0563C1"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FF065F46"/><name val="Calibri"/></font>
  </fonts>
  <fills count="5">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF064E3B"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFFF1F2"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFECFDF5"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FFD6D3D1"/></left>
      <right style="thin"><color rgb="FFD6D3D1"/></right>
      <top style="thin"><color rgb="FFD6D3D1"/></top>
      <bottom style="thin"><color rgb="FFD6D3D1"/></bottom>
      <diagonal/>
    </border>
  </borders>
  <cellStyleXfs count="1">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
  </cellStyleXfs>
  <cellXfs count="6">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" applyAlignment="1" applyBorder="1"><alignment vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="2" fillId="0" borderId="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="0" fillId="3" borderId="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="3" fillId="4" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
  </cellXfs>
  <cellStyles count="1">
    <cellStyle name="Normal" xfId="0" builtinId="0"/>
  </cellStyles>
</styleSheet>`;
}

function buildWorksheetXml(sheet: ExcelSheet): { xml: string; relsXml: string | null } {
  const colsXml = sheet.columns
    .map((c, idx) => {
      const w = c.width || 18;
      return `<col min="${idx + 1}" max="${idx + 1}" width="${w}" customWidth="1"/>`;
    })
    .join('');

  const hyperlinks: Array<{ cellRef: string; rId: string; url: string }> = [];
  const rowXmlParts: string[] = [];

  // Header Row (row 1)
  const headerCells = sheet.columns
    .map((c, colIdx) => {
      const ref = `${colIndexToLetter(colIdx)}1`;
      return `<c r="${ref}" t="inlineStr" s="1"><is><t>${escapeXml(c.header)}</t></is></c>`;
    })
    .join('');
  rowXmlParts.push(`<row r="1" ht="28" customHeight="1">${headerCells}</row>`);

  // Data Rows (row 2+)
  sheet.rows.forEach((row, rowIdx) => {
    const excelRow = rowIdx + 2;
    const cellsXml = row
      .map((cell, colIdx) => {
        const ref = `${colIndexToLetter(colIdx)}${excelRow}`;
        let styleIdx = 0;
        if (cell.hyperlink || cell.style === 'link') styleIdx = 2;
        else if (cell.style === 'center' || cell.style === 'number') styleIdx = 3;
        else if (cell.style === 'warn') styleIdx = 4;
        else if (cell.style === 'ok') styleIdx = 5;

        if (cell.hyperlink) {
          const rId = `rId${hyperlinks.length + 1}`;
          hyperlinks.push({ cellRef: ref, rId, url: cell.hyperlink });
        }

        if (typeof cell.value === 'number' && Number.isFinite(cell.value)) {
          return `<c r="${ref}" s="${styleIdx}"><v>${cell.value}</v></c>`;
        }
        return `<c r="${ref}" t="inlineStr" s="${styleIdx}"><is><t xml:space="preserve">${escapeXml(cell.value)}</t></is></c>`;
      })
      .join('');
    rowXmlParts.push(`<row r="${excelRow}" ht="22" customHeight="1">${cellsXml}</row>`);
  });

  const hyperlinksXml =
    hyperlinks.length > 0
      ? `<hyperlinks>${hyperlinks
          .map((h) => `<hyperlink ref="${h.cellRef}" r:id="${h.rId}"/>`)
          .join('')}</hyperlinks>`
      : '';

  const relsXml =
    hyperlinks.length > 0
      ? `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
${hyperlinks
  .map(
    (h) =>
      `  <Relationship Id="${h.rId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="${escapeXml(h.url)}" TargetMode="External"/>`
  )
  .join('\n')}
</Relationships>`
      : null;

  const xml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheetViews>
    <sheetView tabSelected="1" workbookViewId="0">
      <pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>
    </sheetView>
  </sheetViews>
  <sheetFormatPr defaultRowHeight="22"/>
  <cols>${colsXml}</cols>
  <sheetData>${rowXmlParts.join('')}</sheetData>
  ${hyperlinksXml}
</worksheet>`;

  return { xml, relsXml };
}

export function generateXlsxBytes(sheets: ExcelSheet[]): Uint8Array {
  const encoder = new TextEncoder();
  const usedNames = new Set<string>();
  const normalizedSheets = sheets.map((s, idx) => ({
    ...s,
    name: sanitizeSheetName(s.name, `Sheet${idx + 1}`, usedNames),
  }));

  const entries: ZipEntry[] = [];
  const sheetOverrides: string[] = [];
  const workbookSheetsXml: string[] = [];
  const workbookRelsXml: string[] = [];

  normalizedSheets.forEach((sheet, idx) => {
    const sheetNum = idx + 1;
    const { xml, relsXml } = buildWorksheetXml(sheet);
    entries.push({
      path: `xl/worksheets/sheet${sheetNum}.xml`,
      data: encoder.encode(xml),
    });
    if (relsXml) {
      entries.push({
        path: `xl/worksheets/_rels/sheet${sheetNum}.xml.rels`,
        data: encoder.encode(relsXml),
      });
    }
    sheetOverrides.push(
      `<Override PartName="/xl/worksheets/sheet${sheetNum}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
    );
    workbookSheetsXml.push(
      `<sheet name="${escapeXml(sheet.name)}" sheetId="${sheetNum}" r:id="rId${sheetNum}"/>`
    );
    workbookRelsXml.push(
      `<Relationship Id="rId${sheetNum}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${sheetNum}.xml"/>`
    );
  });

  const stylesRelId = `rId${normalizedSheets.length + 1}`;
  workbookRelsXml.push(
    `<Relationship Id="${stylesRelId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>`
  );

  entries.push({
    path: 'xl/styles.xml',
    data: encoder.encode(buildStylesXml()),
  });

  entries.push({
    path: 'xl/workbook.xml',
    data: encoder.encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>${workbookSheetsXml.join('')}</sheets>
</workbook>`),
  });

  entries.push({
    path: 'xl/_rels/workbook.xml.rels',
    data: encoder.encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${workbookRelsXml.join('\n  ')}
</Relationships>`),
  });

  entries.push({
    path: '_rels/.rels',
    data: encoder.encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`),
  });

  entries.push({
    path: '[Content_Types].xml',
    data: encoder.encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  ${sheetOverrides.join('\n  ')}
</Types>`),
  });

  return buildZipStore(entries);
}

export function downloadXlsxFile(filename: string, sheets: ExcelSheet[]): void {
  const bytes = generateXlsxBytes(sheets);
  const safeBuffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(safeBuffer).set(bytes);
  const blob = new Blob([safeBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

// ==================== QUIZ PARTICIPANTS EXCEL EXPORT ====================

export function buildQuizResultCardUrl(submissionId: string): string {
  return buildFullShareUrl('quiz', submissionId);
}

export function exportQuizSubmissionsToExcel(
  submissions: QuizSubmission[],
  duplicateSignals: Record<string, DuplicateDeviceAnalysis>
): void {
  // Compute merit rank across all submissions (Score DESC -> Time ASC -> Submitted ASC)
  const ranked = [...submissions].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.timeTakenSeconds !== b.timeTakenSeconds) return a.timeTakenSeconds - b.timeTakenSeconds;
    return new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime();
  });

  const rankById = new Map<string, number>();
  ranked.forEach((s, idx) => rankById.set(s.id, idx + 1));

  const columns: ExcelColumn[] = [
    { header: 'ক্রমিক নং', width: 10 },
    { header: 'মেধাক্রম', width: 11 },
    { header: 'পূর্ণ নাম', width: 24 },
    { header: 'পেশা', width: 18 },
    { header: 'মোবাইল নম্বর', width: 16 },
    { header: 'ই-মেইল', width: 24 },
    { header: 'প্রাপ্ত নম্বর', width: 13 },
    { header: 'মোট প্রশ্ন', width: 12 },
    { header: 'সঠিক (%)', width: 12 },
    { header: 'ব্যয়িত সময়', width: 18 },
    { header: 'সময় (সেকেন্ড)', width: 14 },
    { header: 'ডিভাইস ও IP অবস্থা', width: 26 },
    { header: 'ডিভাইস ও IP তথ্য', width: 28 },
    { header: 'লটারি অবস্থা', width: 18 },
    { header: 'জমার তারিখ ও সময়', width: 22 },
    { header: 'রেজাল্ট কার্ড লিংক (মেসেজে পাঠান)', width: 58 },
  ];

  const toRows = (items: QuizSubmission[]): ExcelCell[][] =>
    items.map((sub, idx) => {
      const sig = duplicateSignals[sub.id];
      const rank = rankById.get(sub.id) || idx + 1;
      const pct = sub.totalQuestions > 0 ? Math.round((sub.score / sub.totalQuestions) * 100) : 0;
      const resultLink = buildQuizResultCardUrl(sub.id);
      const isExcluded = Boolean(sub.lotteryExcluded);
      const isFlagged = Boolean(sig?.isFlagged);

      const deviceStatus = isFlagged
        ? `${sig.badgeLabel}${sig.matchedNames.length > 0 ? ` (${sig.matchedNames.slice(0, 2).join(', ')})` : ''}`
        : 'একক ডিভাইস';
      const deviceInfo = [sub.deviceSummary, sub.networkIp ? `IP: ${sub.networkIp}` : '']
        .filter(Boolean)
        .join(' | ');
      const submittedDisplay = new Date(sub.submittedAt).toLocaleString('bn-BD');

      return [
        { value: idx + 1, style: 'number' },
        { value: rank, style: 'number' },
        { value: sub.fullName || '', style: 'text' },
        { value: sub.profession || '', style: 'text' },
        { value: sub.mobile || '', style: 'text' },
        { value: sub.email || '-', style: 'text' },
        { value: sub.score, style: 'number' },
        { value: sub.totalQuestions, style: 'number' },
        { value: `${toBnDigits(pct)}%`, style: 'center' },
        { value: formatTimeBn(sub.timeTakenSeconds), style: 'center' },
        { value: sub.timeTakenSeconds, style: 'number' },
        { value: deviceStatus, style: isFlagged ? 'warn' : 'ok' },
        { value: deviceInfo || '-', style: 'text' },
        { value: isExcluded ? 'লটারি থেকে বাদ' : 'লটারিতে সক্রিয়', style: isExcluded ? 'warn' : 'ok' },
        { value: submittedDisplay, style: 'text' },
        { value: resultLink, hyperlink: resultLink, style: 'link' },
      ];
    });

  const nonExcludedRanked = ranked.filter((s) => !s.lotteryExcluded);
  const dateTag = new Date().toISOString().slice(0, 10);

  downloadXlsxFile(`chandpur-quiz-participants-${dateTag}.xlsx`, [
    {
      name: 'সকল অংশগ্রহণকারী',
      columns,
      rows: toRows(ranked),
    },
    {
      name: 'লটারি যোগ্য মেধাক্রম',
      columns,
      rows: toRows(nonExcludedRanked),
    },
  ]);
}
