import { describe, expect, it } from 'vitest';
import type { MoneyAccount, MoneyDesk, MoneyRepeat } from '../../src/types/venture';
import { ApiError } from '../../src/services/http';
import {
  MAX_ENTRIES,
  addRepeat,
  applyRepeats,
  balanceOf,
  cleanNote,
  mergeRazorpay,
  moneyStats,
  type MoneyEvent
} from '../../src/services/money';
import {
  OLD_EXCEL,
  TOO_BIG,
  addImported,
  linesFromRows,
  parseAmount,
  parseDay,
  prepareImport,
  readPdfStatement,
  readProblem,
  statementRows,
  type StatementLine
} from '../../src/services/moneyImport';

const bank: MoneyAccount = { id: 'acct-bank', name: 'SBI current account', kind: 'bank', openingBalance: 0, openedOn: '2026-11-01' };

/** A file the way statementRows reads it: jsdom's Blob can't hand over its bytes. */
const fileOf = (content: string | Uint8Array) => {
  const bytes = typeof content === 'string' ? new TextEncoder().encode(content) : content;
  return { arrayBuffer: async () => bytes.slice().buffer };
};

/** A bare-bones zip, like an .xlsx: each file stored as-is or deflated as Excel does. No CRCs, which the reader skips. */
async function zip(files: Record<string, string>, deflate: boolean): Promise<Uint8Array> {
  const text = new TextEncoder();
  const parts: Uint8Array[] = [];
  const directory: Uint8Array[] = [];
  let offset = 0;
  for (const [name, content] of Object.entries(files)) {
    const raw = text.encode(content);
    const data = deflate
      ? new Uint8Array(await new Response(new Response(raw).body!.pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer())
      : raw;
    const path = text.encode(name);
    const local = new Uint8Array(30 + path.length);
    const l = new DataView(local.buffer);
    l.setUint32(0, 0x04034b50, true);
    l.setUint16(8, deflate ? 8 : 0, true);
    l.setUint32(18, data.length, true);
    l.setUint32(22, raw.length, true);
    l.setUint16(26, path.length, true);
    local.set(path, 30);
    const entry = new Uint8Array(46 + path.length);
    const c = new DataView(entry.buffer);
    c.setUint32(0, 0x02014b50, true);
    c.setUint16(10, deflate ? 8 : 0, true);
    c.setUint32(20, data.length, true);
    c.setUint32(24, raw.length, true);
    c.setUint16(28, path.length, true);
    c.setUint32(42, offset, true);
    entry.set(path, 46);
    parts.push(local, data);
    directory.push(entry);
    offset += local.length + data.length;
  }
  const end = new Uint8Array(22);
  const e = new DataView(end.buffer);
  e.setUint32(0, 0x06054b50, true);
  e.setUint16(8, directory.length, true);
  e.setUint16(10, directory.length, true);
  e.setUint32(12, directory.reduce((n, d) => n + d.length, 0), true);
  e.setUint32(16, offset, true);
  const all = [...parts, ...directory, end];
  const out = new Uint8Array(all.reduce((n, a) => n + a.length, 0));
  all.reduce((at, a) => (out.set(a, at), at + a.length), 0);
  return out;
}

describe('gateway fees', () => {
  it('come off the balance and count as spending', () => {
    const desk: MoneyDesk = {
      accounts: [{ ...bank, openingBalance: 10000, openedOn: '2026-12-01' }],
      entries: [
        { id: 'rzp-pay_1', date: '2026-12-15', kind: 'sale', amount: 500, fee: 11.8, accountId: 'acct-bank' },
        { id: 'm1', date: '2026-12-14', kind: 'expense', amount: 200, accountId: 'acct-bank' }
      ]
    };
    expect(balanceOf(desk, desk.accounts[0])).toBe(10288.2);
    expect(moneyStats(desk, new Date(2026, 11, 15, 18))).toMatchObject({
      todaySales: 500,
      monthSales: 500,
      monthSpent: 211.8,
      cash: 10288.2
    });
  });
});

describe('monthly entries', () => {
  const rent: MoneyRepeat = { id: 'r-rent', kind: 'expense', amount: 15000, accountId: 'acct-bank', note: 'Rent', day: 5, through: '2026-10' };
  const desk: MoneyDesk = { accounts: [bank], entries: [], repeats: [rent] };

  it('log each month once its day has come, and only once', () => {
    // 3 December: November's rent is due, December's isn't yet.
    const early = applyRepeats(desk, new Date(2026, 11, 3, 9));
    expect(early.entries).toEqual([
      { id: 'r-rent-2026-11', date: '2026-11-05', kind: 'expense', amount: 15000, accountId: 'acct-bank', note: 'Rent' }
    ]);
    expect(early.repeats?.[0].through).toBe('2026-11');

    const later = applyRepeats(early, new Date(2026, 11, 5, 0, 1));
    expect(later.entries.map(e => e.date)).toEqual(['2026-11-05', '2026-12-05']);
    expect(applyRepeats(later, new Date(2026, 11, 31, 23))).toBe(later);
  });

  it("don't bring back an entry the founder deleted", () => {
    const logged = applyRepeats(desk, new Date(2026, 11, 15));
    const deleted = { ...logged, entries: logged.entries.filter(e => e.date !== '2026-11-05') };
    expect(applyRepeats(deleted, new Date(2026, 11, 20))).toBe(deleted);
  });

  it('use the last day of shorter months', () => {
    const salary = { ...rent, id: 'r-pay', day: 31, through: '2027-01' };
    expect(applyRepeats({ ...desk, repeats: [salary] }, new Date(2027, 2, 31, 12)).entries.map(e => e.date)).toEqual([
      '2027-02-28',
      '2027-03-31'
    ]);
    const leap = applyRepeats({ ...desk, repeats: [{ ...salary, through: '2028-01' }] }, new Date(2028, 1, 29, 12));
    expect(leap.entries.map(e => e.date)).toEqual(['2028-02-29']);
  });

  it('move on without logging once their account is gone', () => {
    const next = applyRepeats({ ...desk, accounts: [] }, new Date(2026, 11, 15));
    expect(next.entries).toEqual([]);
    expect(next.repeats?.[0].through).toBe('2026-12');
  });

  it('start the month after the first one, which the founder logged', () => {
    const retainer = addRepeat(
      { accounts: [bank], entries: [] },
      { date: '2026-12-15', kind: 'sale', amount: 999, accountId: 'acct-bank', note: 'Retainer' }
    );
    expect(retainer.repeats).toEqual([
      expect.objectContaining({ kind: 'sale', amount: 999, accountId: 'acct-bank', note: 'Retainer', day: 15, through: '2026-12' })
    ]);
    expect(applyRepeats(retainer, new Date(2026, 11, 31))).toBe(retainer);
    expect(applyRepeats(retainer, new Date(2027, 0, 15)).entries.map(e => e.date)).toEqual(['2027-01-15']);
  });
});

describe('Razorpay payments on the desk', () => {
  const linked: MoneyDesk = { accounts: [bank], entries: [], razorpay: { hookId: 'hook-1', accountId: 'acct-bank', cursor: 0 } };
  const at = new Date(2026, 11, 14, 10, 30).getTime();
  const events: MoneyEvent[] = [
    { id: 'rfnd_2', kind: 'expense', amount: 200, fee: 0, at: at + 3_600_000, receivedAt: 2000, note: 'Razorpay refund' },
    { id: 'pay_1', kind: 'sale', amount: 500, fee: 11.8, at, receivedAt: 1000, note: 'Razorpay UPI' }
  ];

  it('are logged once each, in the order Razorpay sent them', () => {
    const merged = mergeRazorpay(linked, 'hook-1', events);
    expect(merged.entries).toEqual([
      { id: 'rzp-pay_1', date: '2026-12-14', kind: 'sale', amount: 500, fee: 11.8, accountId: 'acct-bank', note: 'Razorpay UPI' },
      { id: 'rzp-rfnd_2', date: '2026-12-14', kind: 'expense', amount: 200, accountId: 'acct-bank', note: 'Razorpay refund' }
    ]);
    expect(merged.razorpay?.cursor).toBe(2000);
    // The next pull starts at the cursor, so the last one comes again: nothing changes.
    expect(mergeRazorpay(merged, 'hook-1', events.slice(0, 1))).toBe(merged);
  });

  it('are left alone when meant for another connection', () => {
    expect(mergeRazorpay(linked, 'hook-old', events)).toBe(linked);
    const unlinked: MoneyDesk = { accounts: [bank], entries: [] };
    expect(mergeRazorpay(unlinked, 'hook-1', events)).toBe(unlinked);
  });

  it('wait for room when the desk is full', () => {
    const filler = Array.from({ length: MAX_ENTRIES - 1 }, (_, i) => ({
      id: `m${i}`,
      date: '2026-12-01',
      kind: 'sale' as const,
      amount: 1,
      accountId: 'acct-bank'
    }));
    const full = mergeRazorpay({ ...linked, entries: filler }, 'hook-1', events);
    expect(full.entries).toHaveLength(MAX_ENTRIES);
    expect(full.entries[MAX_ENTRIES - 1].id).toBe('rzp-pay_1');
    expect(full.razorpay?.cursor).toBe(1000); // so the refund comes again next time
  });
});

describe('reading bank statements', () => {
  it('cuts long numbers in notes to their last 4 digits', () => {
    expect(cleanNote('NEFT/SBIN0001234/ACME TRADERS/ 50100123456789  ')).toBe('NEFT/SBIN…1234/ACME TRADERS/ …6789');
    expect(cleanNote('UPI/1234/chai')).toBe('UPI/1234/chai');
    expect(cleanNote('x'.repeat(100))).toHaveLength(80);
  });

  it('reads the dates Indian banks print', () => {
    for (const text of ['04/12/2026', '4-Dec-26', '04 Dec 2026', '04.12.2026', '04-12-2026 10:15:00', '2026-12-04', '2026/12/04', '46360']) {
      expect(parseDay(text), text).toBe('2026-12-04');
    }
    for (const text of ['31/02/2026', '13/13/2026', 'Opening Balance', '', '********']) expect(parseDay(text), text).toBeNull();
  });

  it('reads amounts, with money out as negative', () => {
    expect(parseAmount('1,20,000.50')).toBe(120000.5);
    expect(parseAmount('₹500')).toBe(500);
    expect(parseAmount('Rs. 500')).toBe(500);
    expect(parseAmount('INR 1,500.00')).toBe(1500);
    expect(parseAmount('500.00 Cr')).toBe(500);
    expect(parseAmount('500.00 Dr')).toBe(-500);
    expect(parseAmount('(500)')).toBe(-500);
    expect(parseAmount('-500')).toBe(-500);
    for (const text of ['', 'abc', '12-34']) expect(parseAmount(text), text).toBeNull();
  });

  it('finds the transactions under a header with separate withdrawal and deposit columns', () => {
    const rows = [
      ['HDFC BANK Ltd.'],
      ['Statement of account', '', ''],
      [],
      ['Date', 'Narration', 'Chq./Ref.No.', 'Value Dt', 'Withdrawal Amt.', 'Deposit Amt.', 'Closing Balance'],
      ['********', '********', '********', '********', '********', '********', '********'],
      ['01/12/26', 'UPI-RAVI KUMAR-ravi@okaxis-123456789012-Payment', '0000123456789012', '01/12/26', '', '1,200.00', '51,200.00'],
      ['02/12/26', 'RENT DECEMBER', '000000000000', '02/12/26', '15,000.00', '', '36,200.00'],
      ['', 'Closing balance', '', '', '', '', '36,200.00']
    ];
    expect(linesFromRows(rows)).toEqual([
      { date: '2026-12-01', kind: 'sale', amount: 1200, note: 'UPI-RAVI KUMAR-ravi@okaxis-…9012-Payment' },
      { date: '2026-12-02', kind: 'expense', amount: 15000, note: 'RENT DECEMBER' }
    ]);
  });

  it('reads DR and CR columns', () => {
    const rows = [
      ['Tran Date', 'CHQNO', 'PARTICULARS', 'DR', 'CR', 'BAL', 'SOL'],
      ['03-12-2026', '', 'UPI/P2M/633412345678/Swiggy', '450.00', '', '35750.00', '1234'],
      ['04-12-2026', '', 'NEFT/ACME TRADERS', '', '8000.00', '43750.00', '1234']
    ];
    expect(linesFromRows(rows)).toEqual([
      { date: '2026-12-03', kind: 'expense', amount: 450, note: 'UPI/P2M/…5678/Swiggy' },
      { date: '2026-12-04', kind: 'sale', amount: 8000, note: 'NEFT/ACME TRADERS' }
    ]);
  });

  it('reads one amount column with a Cr/Dr column, using the transaction date', () => {
    const rows = [
      ['S No.', 'Value Date', 'Transaction Date', 'Cheque Number', 'Transaction Remarks', 'Amount (INR)', 'Cr/Dr', 'Balance (INR)'],
      ['1', '04/12/2026', '05/12/2026', '', 'BIL/ONL/000123456/ELECTRICITY', '2,300.00', 'DR', '41,450.00'],
      ['2', '06/12/2026', '06/12/2026', '', 'MMT/IMPS/634012345678/PRIYA', '650.00', 'CR', '42,100.00']
    ];
    expect(linesFromRows(rows)).toEqual([
      { date: '2026-12-05', kind: 'expense', amount: 2300, note: 'BIL/ONL/…3456/ELECTRICITY' },
      { date: '2026-12-06', kind: 'sale', amount: 650, note: 'MMT/IMPS/…5678/PRIYA' }
    ]);
  });

  it('reads CSV with quoted cells, and tab-separated text', async () => {
    const csv = 'Date,Narration,Withdrawal Amt.,Deposit Amt.\r\n01/12/2026,"RAVI, KUMAR ""CHAI""",,"1,200.00"\r\n';
    expect(await statementRows(fileOf(csv))).toEqual([
      ['Date', 'Narration', 'Withdrawal Amt.', 'Deposit Amt.'],
      ['01/12/2026', 'RAVI, KUMAR "CHAI"', '', '1,200.00']
    ]);
    const tsv = 'Date\tDescription\tAmount\n07 Dec 2026\tSwiggy\t-320.50\n08 Dec 2026\tCatering order\t1000';
    expect(linesFromRows(await statementRows(fileOf(tsv)))).toEqual([
      { date: '2026-12-07', kind: 'expense', amount: 320.5, note: 'Swiggy' },
      { date: '2026-12-08', kind: 'sale', amount: 1000, note: 'Catering order' }
    ]);
  });

  it('reads the HTML tables some banks save as .xls', async () => {
    const html =
      '<html><body><table><tr><th>Date</th><th>Narration</th><th>Debit</th><th>Credit</th></tr>' +
      '<tr><td>01/12/2026</td><td> UPI RAVI </td><td></td><td>1,200.00</td></tr></table></body></html>';
    expect(await statementRows(fileOf(html))).toEqual([
      ['Date', 'Narration', 'Debit', 'Credit'],
      ['01/12/2026', 'UPI RAVI', '', '1,200.00']
    ]);
  });

  it('reads .xlsx files, stored or compressed', async () => {
    const ns = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"';
    const files = {
      'xl/sharedStrings.xml':
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><sst ${ns}><si><t>Date</t></si><si><t>Narration</t></si>` +
        '<si><t>Withdrawal</t></si><si><r><t>Deposit</t></r><r><t xml:space="preserve"> Amt.</t></r></si></sst>',
      'xl/worksheets/sheet1.xml':
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet ${ns}><sheetData>` +
        '<row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c><c r="C1" t="s"><v>2</v></c><c r="D1" t="s"><v>3</v></c></row>' +
        '<row r="2"><c r="A2"><v>46360</v></c><c r="B2" t="inlineStr"><is><t>UPI RAVI</t></is></c><c r="D2"><v>1200</v></c></row>' +
        '<row r="3"><c r="A3"><v>46361</v></c><c r="B3" t="inlineStr"><is><t>Rent</t></is></c><c r="C3"><v>15000</v></c></row>' +
        '</sheetData></worksheet>'
    };
    for (const deflate of [false, true]) {
      const rows = await statementRows(fileOf(await zip(files, deflate)));
      expect(rows).toEqual([
        ['Date', 'Narration', 'Withdrawal', 'Deposit Amt.'],
        ['46360', 'UPI RAVI', '', '1200'],
        ['46361', 'Rent', '15000']
      ]);
      expect(linesFromRows(rows)).toEqual([
        { date: '2026-12-04', kind: 'sale', amount: 1200, note: 'UPI RAVI' },
        { date: '2026-12-05', kind: 'expense', amount: 15000, note: 'Rent' }
      ]);
    }
  });

  it("says what to do with files it can't read", async () => {
    const oldExcel = new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
    await expect(statementRows(fileOf(oldExcel))).rejects.toThrow(OLD_EXCEL);
    await expect(statementRows(fileOf(await zip({ 'xl/workbook.xml': '<workbook/>' }, false)))).rejects.toThrow('no sheet');

    expect(readProblem(new ApiError(503, 'READING_NOT_CONFIGURED'))).toBe("Reading PDFs and photos isn't set up on this server yet.");
    expect(readProblem(new ApiError(413, 'Too large'))).toBe(TOO_BIG);
    expect(readProblem(new ApiError(429, 'Too many tries. Wait a few minutes.'))).toBe('Too many tries. Wait a few minutes.');
    expect(readProblem(new ApiError(502, 'READ_FAILED'))).toBe("That file couldn't be read. Try again, or use a clearer copy.");
    expect(readProblem(new Error(OLD_EXCEL))).toBe(OLD_EXCEL);
    expect(readProblem(new SyntaxError('Unexpected token'))).toBe("That file couldn't be read. Try another copy.");
  });

  it("doesn't upload PDFs the AI can't read", async () => {
    const pdf = (text: string, size = text.length) =>
      ({ size, arrayBuffer: async () => new TextEncoder().encode(text).buffer }) as unknown as File;
    await expect(readPdfStatement(pdf('%PDF-1.7 1 0 obj <</Filter /Standard>> trailer <</Encrypt 1 0 R>>'))).rejects.toThrow(
      'locked with a password'
    );
    await expect(readPdfStatement(pdf('%PDF-1.7', 800_000))).rejects.toThrow(TOO_BIG);
  });
});

describe('adding a statement to the desk', () => {
  const desk: MoneyDesk = {
    accounts: [bank],
    entries: [{ id: 'm1', date: '2026-12-02', kind: 'expense', amount: 15000, accountId: 'acct-bank', note: 'Rent' }],
    razorpay: { hookId: 'hook-1', accountId: 'acct-bank', cursor: 0 }
  };
  const lines: StatementLine[] = [
    { date: '2026-12-01', kind: 'sale', amount: 1200, note: 'UPI RAVI' },
    // Same day and amount: a second sale, not a copy.
    { date: '2026-12-01', kind: 'sale', amount: 1200, note: 'UPI SITA' },
    { date: '2026-12-02', kind: 'expense', amount: 15000, note: 'RENT DECEMBER' },
    { date: '2026-12-03', kind: 'sale', amount: 4880.4, note: 'RAZORPAY SOFTWARE PVT LTD SETTLEMENT' }
  ];

  it('unticks lines that are already counted', () => {
    expect(prepareImport(desk, 'acct-bank', lines).map(r => [r.id, r.duplicate])).toEqual([
      ['imp-acct-bank-2026-12-01-sale-120000-1', null],
      ['imp-acct-bank-2026-12-01-sale-120000-2', null],
      ['imp-acct-bank-2026-12-02-expense-1500000-1', 'similar'],
      ['imp-acct-bank-2026-12-03-sale-488040-1', 'payout']
    ]);
    // A payout into an account Razorpay isn't connected to is just a sale.
    const { razorpay: _, ...unlinked } = desk;
    expect(prepareImport(unlinked, 'acct-bank', lines)[3].duplicate).toBeNull();
  });

  it('adds each transaction once, however often the statement is uploaded', () => {
    const added = addImported(desk, 'acct-bank', prepareImport(desk, 'acct-bank', lines).filter(r => !r.duplicate));
    expect(added.entries.slice(1)).toEqual([
      { id: 'imp-acct-bank-2026-12-01-sale-120000-1', date: '2026-12-01', kind: 'sale', amount: 1200, accountId: 'acct-bank', note: 'UPI RAVI' },
      { id: 'imp-acct-bank-2026-12-01-sale-120000-2', date: '2026-12-01', kind: 'sale', amount: 1200, accountId: 'acct-bank', note: 'UPI SITA' }
    ]);
    const again = prepareImport(added, 'acct-bank', lines);
    expect(again.slice(0, 2).map(r => r.duplicate)).toEqual(['added', 'added']);
    expect(addImported(added, 'acct-bank', again.slice(0, 2))).toBe(added);
  });

  it('stops at the desk limit', () => {
    const filler = Array.from({ length: MAX_ENTRIES - 1 }, (_, i) => ({ ...desk.entries[0], id: `m${i}` }));
    const rows = prepareImport(desk, 'acct-bank', lines.slice(0, 2));
    expect(addImported({ ...desk, entries: filler }, 'acct-bank', rows).entries).toHaveLength(MAX_ENTRIES);
  });
});
