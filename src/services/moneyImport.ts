/**
 * Entries that reach the money desk without typing. Bank statements in CSV, tab-separated, Excel (.xlsx) or
 * the HTML tables some banks save as .xls are read on this device; PDF statements and bill photos are read
 * by the server's AI and not kept there.
 */
import type { MoneyDesk, MoneyEntry } from '../types/venture';
import { ApiError, apiFetch } from './http';
import { MAX_AMOUNT, MAX_ENTRIES, cleanNote } from './money';

/** One transaction read off a statement. */
export interface StatementLine {
  date: string;
  kind: MoneyEntry['kind'];
  amount: number;
  note: string;
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

function isoDay(y: number, m: number, d: number): string | null {
  const t = new Date(Date.UTC(y, m - 1, d));
  const real = t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
  return real && y >= 2000 && y <= 2100 ? t.toISOString().slice(0, 10) : null;
}

/** 'YYYY-MM-DD' from the day-first dates Indian banks print (04/12/2026, 4-Dec-26, 2026-12-04), or an Excel day number. */
export function parseDay(text: string): string | null {
  const t = text.trim().toLowerCase();
  let m = t.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (m) return isoDay(+m[1], +m[2], +m[3]);
  m = t.match(/^(\d{1,2})[\s/.-]+(\d{1,2}|[a-z]{3,9})[\s/.,-]+(\d{4}|\d{2})\b/);
  if (m) {
    const month = /^\d/.test(m[2]) ? +m[2] : MONTHS.indexOf(m[2].slice(0, 3)) + 1;
    return month > 0 ? isoDay(+m[3] < 100 ? 2000 + +m[3] : +m[3], month, +m[1]) : null;
  }
  // Excel keeps dates as days since 30 December 1899.
  if (/^\d{5}(\.\d+)?$/.test(t)) {
    const d = new Date(Date.UTC(1899, 11, 30) + Math.floor(+t) * 86_400_000);
    return isoDay(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
  }
  return null;
}

/** Rupees from "1,20,000.50", "₹500" or "500.00 Cr"; money out ("(500)", "-500", "500 Dr") comes back negative. */
export function parseAmount(text: string): number | null {
  const m = text
    .toLowerCase()
    .replace(/[,\s₹]|inr|rs\.?/g, '')
    .match(/^(\(?)(-?)(\d+(?:\.\d+)?)\)?(cr|dr)?$/);
  if (!m) return null;
  return m[1] || m[2] || m[4] === 'dr' ? -Number(m[3]) : Number(m[3]);
}

const column = (head: string[], match: RegExp, skip = /balance/) => head.findIndex(c => match.test(c) && !skip.test(c));

/** The transactions in a statement's rows: finds the header row, then reads each dated row under it. */
export function linesFromRows(rows: string[][]): StatementLine[] {
  for (let h = 0; h < Math.min(rows.length, 50); h++) {
    const head = rows[h].map(c => c.trim().toLowerCase());
    // The transaction date, not the value date, when a statement has both.
    const date = column(head, /date/, /value|balance/) >= 0 ? column(head, /date/, /value|balance/) : column(head, /date/);
    const debit = column(head, /withdraw|debit|^dr\.?$/);
    const credit = column(head, /deposit|credit|^cr\.?$/);
    const amount = column(head, /amount/);
    const type = column(head, /dr\s*\/\s*cr|cr\s*\/\s*dr|^type$/);
    const note = column(head, /narration|description|particulars|remarks|details/);
    const split = debit >= 0 && credit >= 0;
    if (date < 0 || (!split && amount < 0)) continue;

    const lines: StatementLine[] = [];
    for (const row of rows.slice(h + 1)) {
      const day = parseDay(row[date] ?? '');
      if (!day) continue;
      let value: number;
      let kind: MoneyEntry['kind'];
      if (split) {
        const moneyIn = Math.abs(parseAmount(row[credit] ?? '') ?? 0);
        kind = moneyIn > 0 ? 'sale' : 'expense';
        value = moneyIn > 0 ? moneyIn : Math.abs(parseAmount(row[debit] ?? '') ?? 0);
      } else {
        const n = parseAmount(row[amount] ?? '') ?? 0;
        const said = (row[type] ?? '').toLowerCase();
        kind = /cr|credit|deposit/.test(said) ? 'sale' : /dr|debit|withdraw/.test(said) || n < 0 ? 'expense' : 'sale';
        value = Math.abs(n);
      }
      if (!(value > 0) || value > MAX_AMOUNT) continue;
      lines.push({ date: day, kind, amount: Math.round(value * 100) / 100, note: cleanNote(row[note] ?? '') });
    }
    if (lines.length > 0) return lines;
  }
  return [];
}

export const OLD_EXCEL = "Old Excel (.xls) files can't be read here. Download the statement as PDF, CSV or .xlsx instead.";

/** The rows of a statement file, read on this device. PDFs go to readPdfStatement instead. */
export async function statementRows(file: Pick<Blob, 'arrayBuffer'>): Promise<string[][]> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) return xlsxRows(bytes); // "PK": a zip, so .xlsx
  if (bytes[0] === 0xd0 && bytes[1] === 0xcf) throw new Error(OLD_EXCEL);
  const text = new TextDecoder().decode(bytes);
  if (/<table[\s>]/i.test(text)) {
    const doc = new DOMParser().parseFromString(text, 'text/html');
    return Array.from(doc.querySelectorAll('tr'), tr => Array.from(tr.querySelectorAll('th,td'), td => td.textContent?.trim() ?? ''));
  }
  return delimitedRows(text);
}

/** CSV, tab- or semicolon-separated text, with quoted cells. */
function delimitedRows(text: string): string[][] {
  const sample = text.slice(0, 4000);
  const delimiter = ['\t', ';', '|', ','].reduce((best, d) => (sample.split(d).length > sample.split(best).length ? d : best));
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch !== '"') cell += ch;
      else if (text[i + 1] === '"') cell += text[++i];
      else quoted = false;
    } else if (ch === '"') quoted = true;
    else if (ch === delimiter) {
      row.push(cell);
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else cell += ch;
  }
  if (cell || row.length) rows.push([...row, cell]);
  return rows;
}

/** One file out of a zip (an .xlsx is a zip of XML files), or null. */
async function unzipText(bytes: Uint8Array, name: string): Promise<string | null> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = bytes.length - 22;
  while (end >= Math.max(0, bytes.length - 65_557) && view.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0 || view.getUint32(end, true) !== 0x06054b50) return null;
  let p = view.getUint32(end + 16, true);
  for (let n = view.getUint16(end + 10, true); n > 0 && view.getUint32(p, true) === 0x02014b50; n--) {
    const nameLength = view.getUint16(p + 28, true);
    if (new TextDecoder().decode(bytes.subarray(p + 46, p + 46 + nameLength)) === name) {
      const method = view.getUint16(p + 10, true);
      const local = view.getUint32(p + 42, true);
      const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
      const data = bytes.slice(start, start + view.getUint32(p + 20, true));
      if (method === 0) return new TextDecoder().decode(data);
      if (method !== 8) return null;
      return new Response(new Response(data).body?.pipeThrough(new DecompressionStream('deflate-raw'))).text();
    }
    p += 46 + nameLength + view.getUint16(p + 30, true) + view.getUint16(p + 32, true);
  }
  return null;
}

async function xlsxRows(bytes: Uint8Array): Promise<string[][]> {
  // shortcut: reads the sheet saved as sheet1.xml, which is the first one in bank downloads; follow workbook.xml if a bank orders them otherwise.
  const sheet = await unzipText(bytes, 'xl/worksheets/sheet1.xml');
  if (!sheet) throw new Error("This Excel file has no sheet Genesis can read. Try the bank's CSV or PDF statement.");
  const shared = await unzipText(bytes, 'xl/sharedStrings.xml');
  const xml = (text: string) => new DOMParser().parseFromString(text, 'application/xml');
  const all = (node: Document | Element, tag: string) => Array.from(node.getElementsByTagNameNS('*', tag));
  const textOf = (node: Element) => all(node, 't').map(t => t.textContent ?? '').join('');
  const strings = shared ? all(xml(shared), 'si').map(textOf) : [];
  return all(xml(sheet), 'row').map(row => {
    const cells: string[] = [];
    for (const c of all(row, 'c')) {
      const letters = (c.getAttribute('r') ?? '').match(/^[A-Z]+/)?.[0];
      const col = letters ? Array.from(letters).reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1 : cells.length;
      const value = all(c, 'v')[0]?.textContent ?? '';
      const type = c.getAttribute('t');
      cells[col] = type === 's' ? strings[Number(value)] ?? '' : type === 'inlineStr' ? textOf(c) : value;
    }
    return Array.from(cells, cell => cell ?? '');
  });
}

/** A statement line ready to add, with why it starts unticked. */
export interface ImportRow extends StatementLine {
  id: string;
  /** added: already imported; payout: Razorpay money already logged as sales; similar: matches an entry on the desk. */
  duplicate: 'added' | 'payout' | 'similar' | null;
}

/**
 * Gives each line an id from its account, day, kind and amount (and its place among identical lines that day),
 * so a statement uploaded twice, or two that overlap, add each transaction once.
 */
export function prepareImport(desk: MoneyDesk, accountId: string, lines: StatementLine[]): ImportRow[] {
  const ids = new Set(desk.entries.map(e => e.id));
  const onDesk = new Set(
    desk.entries.filter(e => e.accountId === accountId && !e.id.startsWith('imp-')).map(e => `${e.date}|${e.kind}|${e.amount}`)
  );
  const seen = new Map<string, number>();
  return lines.map(line => {
    const key = `${line.date}-${line.kind}-${Math.round(line.amount * 100)}`;
    const n = (seen.get(key) ?? 0) + 1;
    seen.set(key, n);
    const id = `imp-${accountId}-${key}-${n}`;
    const payout = desk.razorpay?.accountId === accountId && line.kind === 'sale' && /razorpay|\brzp/i.test(line.note);
    const duplicate = ids.has(id) ? 'added' : payout ? 'payout' : onDesk.has(`${line.date}|${line.kind}|${line.amount}`) ? 'similar' : null;
    return { ...line, id, duplicate };
  });
}

export function addImported(desk: MoneyDesk, accountId: string, rows: ImportRow[]): MoneyDesk {
  const have = new Set(desk.entries.map(e => e.id));
  const fresh = rows.filter(r => !have.has(r.id)).slice(0, Math.max(0, MAX_ENTRIES - desk.entries.length));
  if (fresh.length === 0) return desk;
  const entries = fresh.map(r => ({ id: r.id, date: r.date, kind: r.kind, amount: r.amount, accountId, ...(r.note ? { note: r.note } : {}) }));
  return { ...desk, entries: [...desk.entries, ...entries] };
}

// ---- Read by the server's AI: PDF statements and bill photos.

/** The request body can hold about 1 MB, and the file goes as base64. */
const MAX_UPLOAD_BYTES = 700_000;
export const TOO_BIG = 'That file is too big to read. Use one under 700 KB, or a photo.';

/** What to tell the founder when a file couldn't be read. */
export function readProblem(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.status === 503) return "Reading PDFs and photos isn't set up on this server yet.";
    if (err.status === 413) return TOO_BIG;
    if (err.status === 429) return err.message;
    return "That file couldn't be read. Try again, or use a clearer copy.";
  }
  // Messages written for the founder come as plain Errors; anything else is a parsing failure.
  return err instanceof Error && err.name === 'Error' && err.message ? err.message : "That file couldn't be read. Try another copy.";
}

export async function toBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

/** A phone photo shrunk to at most 1600 px, as JPEG, so it uploads fast and fits the request. */
export async function shrinkPhoto(file: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob(b => (b ? resolve(b) : reject(new Error("That photo couldn't be read. Try another."))), 'image/jpeg', 0.8)
  );
}

export interface BillReading {
  amount: number;
  date: string | null;
  vendor: string;
  kind: MoneyEntry['kind'];
}

/** The total, date and shop on a bill photo or PDF; null when it isn't a bill. */
export async function readBill(file: File, ventureName: string): Promise<BillReading | null> {
  const pdf = file.type === 'application/pdf';
  const upload = pdf ? file : await shrinkPhoto(file);
  if (upload.size > MAX_UPLOAD_BYTES) throw new Error(TOO_BIG);
  const { bill } = await apiFetch<{ bill: BillReading | null }>('/api/money/read', {
    body: { kind: 'bill', mimeType: pdf ? 'application/pdf' : 'image/jpeg', data: await toBase64(upload), ventureName },
    timeoutMs: 90_000
  });
  return bill && { ...bill, vendor: cleanNote(bill.vendor) };
}

export async function readPdfStatement(file: File): Promise<StatementLine[]> {
  if (file.size > MAX_UPLOAD_BYTES) throw new Error(TOO_BIG);
  // Statements emailed by banks are often locked with a password, which the AI can't open.
  if (new TextDecoder('latin1').decode(new Uint8Array(await file.arrayBuffer())).includes('/Encrypt')) {
    throw new Error('This PDF is locked with a password. Download an unlocked statement from net banking, or the CSV.');
  }
  const { lines } = await apiFetch<{ lines: StatementLine[] }>('/api/money/read', {
    body: { kind: 'statement', mimeType: 'application/pdf', data: await toBase64(file) },
    timeoutMs: 120_000
  });
  return lines.map(l => ({ ...l, note: cleanNote(l.note) }));
}
