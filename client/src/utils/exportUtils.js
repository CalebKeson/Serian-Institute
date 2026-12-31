// src/utils/exportUtils.js
//
// Turns a report into a file or a page to print. Every function takes the same table:
//   columns: [{ header, accessor, type }]   type: 'currency' | 'number' | 'date' | 'percentage'
//   rows:    the records, as plain objects

import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import { autoTable } from 'jspdf-autotable';

const INSTITUTE = 'Serian Institute';
const today = () => new Date().toISOString().split('T')[0];

const getValue = (row, path) => path.split('.').reduce((value, key) => value?.[key], row);

// Pages send real dates, or text such as "N/A" which is shown as it is
const readDate = (value) => {
  if (value instanceof Date) return value;
  return /^\d{4}-\d{2}-\d{2}/.test(value) ? new Date(value) : null;
};

/** How a value reads on paper: PDF and print */
export const formatValue = (value, type) => {
  if (value === null || value === undefined || value === '') return '-';
  if (type === 'date') return readDate(value)?.toLocaleDateString('en-GB') || String(value);
  if (typeof value !== 'number') return String(value);
  if (type === 'percentage') return `${Math.round(value)}%`;
  return value.toLocaleString();
};

const toText = (columns, rows) =>
  rows.map(row => columns.map(col => formatValue(getValue(row, col.accessor), col.type)));

const save = (blob, name) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

/**
 * Share the page width between the columns so that the table is never wider than the page.
 * Text wraps between words; only when even single words are too wide does `fits` come back
 * false, and the longest columns are then narrowed so that their words break.
 * @param {(text: string, isHeader: boolean) => number} measure
 */
export const fitColumns = (headers, body, measure, available, padding) => {
  const cells = headers.map((header, i) => [header, ...body.map(row => row[i])]);
  const widest = (texts) => texts.reduce((max, [text, isHeader]) => Math.max(max, measure(text, isHeader)), 0) + padding;
  const full = cells.map(texts => widest(texts.map((text, i) => [text, i === 0])));
  const least = cells.map(texts => widest(texts.flatMap((text, i) => text.split(/\s+/).map(word => [word, i === 0]))));
  const sum = (list) => list.reduce((total, n) => total + n, 0);

  if (sum(full) <= available) {
    return { widths: full.map(w => (w * available) / sum(full)), fits: true, wraps: false };
  }
  if (sum(least) <= available) {
    const spare = available - sum(least);
    const wanted = sum(full) - sum(least);
    return { widths: least.map((w, i) => w + ((full[i] - w) * spare) / wanted), fits: true, wraps: true };
  }

  // Short columns keep their width and the long ones share what is left
  const widths = [];
  let left = available;
  let open = least.map((_, i) => i);
  for (;;) {
    const share = left / open.length;
    const short = open.filter(i => least[i] <= share);
    if (!short.length) {
      open.forEach(i => { widths[i] = share; });
      return { widths, fits: false, wraps: true };
    }
    short.forEach(i => { widths[i] = least[i]; left -= least[i]; });
    open = open.filter(i => !short.includes(i));
  }
};

// The largest text size at which no word has to be broken
const chooseSize = (sizes, layoutAt) => {
  let layout;
  for (const size of sizes) {
    layout = { size, ...layoutAt(size) };
    if (layout.fits) break;
  }
  return layout;
};

/** CSV: opens in any spreadsheet. Numbers have no "KSh" or commas, so they can be added up. */
export const exportToCSV = ({ columns, rows, filename }) => {
  const quote = (value) => {
    const text = String(value ?? '');
    return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const lines = rows.map(row => columns.map(col => {
    const value = getValue(row, col.accessor);
    return typeof value === 'number' || value === null || value === undefined
      ? value
      : formatValue(value, col.type);
  }));
  const csv = [columns.map(col => col.header), ...lines].map(line => line.map(quote).join(',')).join('\r\n');

  // The mark at the start tells Excel the text is UTF-8
  save(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8;' }), `${filename}_${today()}.csv`);
};

// The spreadsheet library cannot set the page up for printing, so add it to the sheet it
// made: landscape A4, as many pages down as needed but never more than one across.
const fitSheetToPage = (bytes) => {
  const file = XLSX.CFB.read(new Uint8Array(bytes), { type: 'array' });
  const sheet = XLSX.CFB.find(file, '/xl/worksheets/sheet1.xml');
  const xml = new TextDecoder().decode(new Uint8Array(sheet.content))
    .replace(/<sheetPr\b[^>]*\/>|<sheetPr\b[^>]*>.*?<\/sheetPr>/s, '')
    .replace(/(<worksheet\b[^>]*>)/, '$1<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>')
    .replace(/(<pageMargins\b[^>]*\/>)/, '$1<pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/>');
  sheet.content = new TextEncoder().encode(xml);
  sheet.size = sheet.content.length;
  return XLSX.CFB.write(file, { fileType: 'zip', type: 'array' });
};

/** The Excel file itself, as bytes */
export const buildExcel = ({ columns, rows, title }) => {
  const toCell = (value, type) => {
    if (value === null || value === undefined || value === '') return null;
    if (type === 'date') {
      const date = readDate(value);
      if (!date) return { t: 's', v: String(value) };
      const days = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
      return { t: 'n', v: days + 25569, z: 'dd/mm/yyyy' };
    }
    if (typeof value === 'number') return { t: 'n', v: value, z: Number.isInteger(value) ? '#,##0' : '#,##0.00' };
    return { t: 's', v: String(value) };
  };

  const sheet = XLSX.utils.aoa_to_sheet([
    columns.map(col => col.header),
    ...rows.map(row => columns.map(col => toCell(getValue(row, col.accessor), col.type)))
  ]);
  const text = toText(columns, rows);
  sheet['!cols'] = columns.map((col, i) => ({
    wch: Math.min(60, Math.max(col.header.length, ...text.map(row => row[i].length)) + 2)
  }));
  sheet['!margins'] = { left: 0.4, right: 0.4, top: 0.5, bottom: 0.5, header: 0.3, footer: 0.3 };

  // Excel allows 31 characters and none of these
  const name = title.replace(/[\\/*?:[\]']/g, '').substring(0, 31).trim() || 'Data';
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, name);
  // Repeat the headings on every printed page
  book.Workbook = { Names: [{ Name: '_xlnm.Print_Titles', Sheet: 0, Ref: `'${name}'!$1:$1` }] };

  return fitSheetToPage(XLSX.write(book, { type: 'array', bookType: 'xlsx' }));
};

export const exportToExcel = (report) => {
  const type = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  save(new Blob([new Uint8Array(buildExcel(report))], { type }), `${report.filename}_${today()}.xlsx`);
};

/** The PDF itself. Upright when the columns fit that way, otherwise landscape. */
export const buildPDF = ({ columns, rows, title, summary = {}, period }) => {
  const MARGIN = 12;
  const PADDING = 1.8;
  const headers = columns.map(col => col.header);
  const body = toText(columns, rows);

  const ruler = new jsPDF({ unit: 'mm', format: 'a4' });
  const layoutAt = (width) => (size) => {
    ruler.setFontSize(size);
    const measure = (text, isHeader) => {
      ruler.setFont('helvetica', isHeader ? 'bold' : 'normal');
      return ruler.getTextWidth(text);
    };
    return fitColumns(headers, body, measure, width, PADDING * 2 + 0.4);
  };

  const upright = layoutAt(210 - MARGIN * 2)(9);
  const orientation = upright.wraps ? 'landscape' : 'portrait';
  const doc = new jsPDF({ orientation, unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const width = pageWidth - MARGIN * 2;
  const { size, widths } = chooseSize([9, 8.5, 8, 7.5, 7, 6.5, 6], layoutAt(width));

  doc.setFontSize(18).setTextColor(5, 150, 105);
  const titleLines = doc.splitTextToSize(title, width);
  doc.text(titleLines, MARGIN, 18);
  let y = 18 + (titleLines.length - 1) * 7.5 + 7;

  doc.setFontSize(10).setTextColor(100, 100, 100);
  doc.text(INSTITUTE, MARGIN, y);
  y += 5;
  doc.setFontSize(9).setTextColor(128, 128, 128);
  doc.text([period && `Period: ${period}`, `Generated: ${new Date().toLocaleString('en-GB')}`].filter(Boolean).join('   |   '), MARGIN, y);
  y += 5;

  const figures = Object.entries(summary);
  if (figures.length) {
    const perRow = orientation === 'landscape' ? 5 : 4;
    const lines = [];
    for (let i = 0; i < figures.length; i += perRow) {
      const group = figures.slice(i, i + perRow);
      const pad = (list) => [...list, ...Array(perRow - list.length).fill('')];
      lines.push(
        pad(group.map(([label]) => label)).map(content => ({ content, styles: { fontSize: 8, textColor: 120, cellPadding: { top: 2, left: 2, right: 2, bottom: 0 } } })),
        pad(group.map(([, value]) => value)).map(content => ({ content, styles: { fontSize: 10, textColor: 20, fontStyle: 'bold', cellPadding: { top: 0.5, left: 2, right: 2, bottom: 2 } } }))
      );
    }
    autoTable(doc, {
      body: lines,
      startY: y,
      margin: { left: MARGIN, right: MARGIN },
      theme: 'plain',
      styles: { fillColor: [247, 250, 248], overflow: 'linebreak' },
      columnStyles: Object.fromEntries(Array.from({ length: perRow }, (_, i) => [i, { cellWidth: width / perRow }]))
    });
    y = doc.lastAutoTable.finalY + 6;
  }

  autoTable(doc, {
    head: [headers],
    body,
    startY: y,
    margin: { top: MARGIN, bottom: 15, left: MARGIN, right: MARGIN },
    theme: 'striped',
    rowPageBreak: 'avoid',
    styles: { fontSize: size, cellPadding: PADDING, overflow: 'linebreak', valign: 'middle' },
    headStyles: { fillColor: [5, 150, 105], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [245, 245, 245] },
    columnStyles: Object.fromEntries(columns.map((col, i) => [i, {
      cellWidth: widths[i],
      halign: ['currency', 'number', 'percentage'].includes(col.type) ? 'right' : 'left'
    }])),
    // Headings line up with the figures under them
    didParseCell: ({ section, column, cell }) => {
      if (section === 'head' && ['currency', 'number', 'percentage'].includes(columns[column.index]?.type)) {
        cell.styles.halign = 'right';
      }
    }
  });

  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page++) {
    doc.setPage(page);
    doc.setFont('helvetica', 'normal').setFontSize(8).setTextColor(128, 128, 128);
    doc.text(`Page ${page} of ${pages}`, pageWidth / 2, doc.internal.pageSize.getHeight() - 7, { align: 'center' });
  }
  return doc;
};

export const exportToPDF = (report) => buildPDF(report).save(`${report.filename}_${today()}.pdf`);

const escapeHtml = (text) => String(text).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

/** The page to print, as HTML. Laid out for A4 landscape. */
export const buildPrintPage = ({ columns, rows, title, summary = {}, period }) => {
  const headers = columns.map(col => col.header);
  const body = toText(columns, rows);

  const PAGE_WIDTH = 1046; // 277mm: A4 landscape inside 10mm margins
  const pen = document.createElement('canvas').getContext('2d');
  const { size, widths } = chooseSize([12, 11, 10, 9, 8], (px) => fitColumns(headers, body, (text, isHeader) => {
    pen.font = `${isHeader ? 'bold ' : ''}${px}px Arial, sans-serif`;
    return pen.measureText(text).width;
  }, PAGE_WIDTH, 14));

  const align = (col) => (['currency', 'number', 'percentage'].includes(col.type) ? ' class="number"' : '');
  const figures = Object.entries(summary)
    .map(([label, value]) => `<div><span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong></div>`)
    .join('');

  return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8">
    <title>${escapeHtml(title)}</title>
    <style>
      @page { size: A4 landscape; margin: 10mm; }
      * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      body { font-family: Arial, sans-serif; margin: 0 auto; padding: 20px; max-width: ${PAGE_WIDTH + 40}px; color: #111; }
      h1 { color: #059669; font-size: 22px; margin: 0 0 4px; }
      .about { color: #666; font-size: 12px; margin: 0 0 14px; }
      .figures { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; margin-bottom: 14px; }
      .figures div { background: #f7faf8; border: 1px solid #e5e7eb; border-radius: 6px; padding: 7px 9px; overflow-wrap: anywhere; }
      .figures span { display: block; color: #666; font-size: 10px; margin-bottom: 3px; }
      .figures strong { font-size: 13px; }
      table { width: 100%; table-layout: fixed; border-collapse: collapse; font-size: ${size}px; }
      thead { display: table-header-group; }
      tr { break-inside: avoid; }
      th, td { border: 1px solid #ddd; padding: 5px 6px; text-align: left; vertical-align: middle; overflow-wrap: anywhere; }
      th { background: #059669; color: #fff; }
      .number { text-align: right; }
      tbody tr:nth-child(even) { background: #f6f6f6; }
      .buttons { text-align: center; margin: 20px 0; }
      .buttons button { padding: 9px 20px; font-size: 14px; margin: 0 5px; cursor: pointer; }
      @media print { body { padding: 0; max-width: none; } .buttons { display: none; } }
    </style>
  </head>
  <body>
    <h1>${escapeHtml(title)}</h1>
    <p class="about">${INSTITUTE}${period ? ` &nbsp;|&nbsp; Period: ${escapeHtml(period)}` : ''} &nbsp;|&nbsp; Generated: ${escapeHtml(new Date().toLocaleString('en-GB'))}</p>
    ${figures && `<div class="figures">${figures}</div>`}
    <table>
      <colgroup>${widths.map(w => `<col style="width:${((w / PAGE_WIDTH) * 100).toFixed(3)}%">`).join('')}</colgroup>
      <thead><tr>${columns.map(col => `<th${align(col)}>${escapeHtml(col.header)}</th>`).join('')}</tr></thead>
      <tbody>${body.map(row => `<tr>${row.map((text, i) => `<td${align(columns[i])}>${escapeHtml(text)}</td>`).join('')}</tr>`).join('')}</tbody>
    </table>
    <div class="buttons"><button onclick="window.print()">Print</button><button onclick="window.close()">Close</button></div>
  </body>
</html>`;
};

/** Fill a window opened for printing. Open it on the click itself, or the browser blocks it. */
export const printReport = (report, printWindow) => {
  printWindow.document.write(buildPrintPage(report));
  printWindow.document.close();
  printWindow.focus();
  setTimeout(() => printWindow.print(), 300);
};
