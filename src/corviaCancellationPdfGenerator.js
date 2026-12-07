import { jsPDF } from 'jspdf';
import corviaLogoUrl from './corvia-logo.jpg';
import {
  loadCalibriFonts,
  applyCalibriFont,
  arrayBufferToBase64,
  savePdfDocument
} from './closeAccountPdfGenerator';

// Contact person presets (auto-populates ISO Contact Name and ISO Email Address)
export const CORVIA_CONTACTS = {
  Charles: {
    key: 'Charles',
    label: 'Charles',
    isoContactName: 'Charles Bryan Maomay',
    isoEmail: 'Charles.Maomay@vitreousco.com'
  },
  Adrienne: {
    key: 'Adrienne',
    label: 'Adrienne',
    isoContactName: 'Adrienne Adiao',
    isoEmail: 'Adrienne.Adiao@vitreousco.com'
  }
};

// Locked fields enforced across UI and PDF generation
export const CORVIA_LOCKED_FIELDS = {
  isoName: 'Vitreous Alliance',
  isoPhoneNumber: '888-342-1134'
};

// Checkbox options arranged in the exact 4x2 grid layout of the Corvia template
export const CORVIA_CHECKBOX_LEFT = [
  { id: 'merchantRequest', label: 'Merchant Request' },
  { id: 'feeRelated', label: 'Fee Related' },
  { id: 'differentProcessor', label: 'Different Processor' },
  { id: 'other', label: 'Other' }
];

export const CORVIA_CHECKBOX_RIGHT = [
  { id: 'businessClosed', label: 'Business Closed' },
  { id: 'newOwner', label: 'New Owner' },
  { id: 'agentIsoRequest', label: 'Agent/ISO Request' },
  { id: 'seasonal', label: 'Seasonal' }
];

export const ALL_CORVIA_CHECKBOXES = [...CORVIA_CHECKBOX_LEFT, ...CORVIA_CHECKBOX_RIGHT];

/**
 * Returns default checkbox state: ONLY "Other" is checked by default.
 */
export function getDefaultCorviaCheckboxes() {
  return {
    merchantRequest: false,
    feeRelated: false,
    differentProcessor: false,
    other: true,
    businessClosed: false,
    newOwner: false,
    agentIsoRequest: false,
    seasonal: false
  };
}

// In-memory cache for Corvia logo data URL
let cachedCorviaLogoDataUrl = null;
let logoLoadPromise = null;

/**
 * Preloads and caches the Corvia header logo as a JPEG data URL for jsPDF.
 */
export async function loadCorviaLogo() {
  if (cachedCorviaLogoDataUrl) return cachedCorviaLogoDataUrl;
  if (logoLoadPromise) return logoLoadPromise;

  logoLoadPromise = (async () => {
    try {
      if (typeof corviaLogoUrl === 'string' && corviaLogoUrl.startsWith('data:')) {
        cachedCorviaLogoDataUrl = corviaLogoUrl;
        return cachedCorviaLogoDataUrl;
      }

      if (typeof window !== 'undefined' && window.fetch && corviaLogoUrl) {
        const res = await fetch(corviaLogoUrl);
        if (res.ok) {
          const buf = await res.arrayBuffer();
          cachedCorviaLogoDataUrl = `data:image/jpeg;base64,${arrayBufferToBase64(buf)}`;
          return cachedCorviaLogoDataUrl;
        }
      } else if (typeof window === 'undefined' && typeof process !== 'undefined' && process.versions?.node) {
        try {
          const req = typeof require !== 'undefined' ? require : null;
          if (req) {
            const fs = req('fs');
            const path = req('path');
            const logoPath = path.resolve(process.cwd(), 'src/corvia-logo.jpg');
            if (fs.existsSync(logoPath)) {
              cachedCorviaLogoDataUrl = `data:image/jpeg;base64,${fs.readFileSync(logoPath).toString('base64')}`;
              return cachedCorviaLogoDataUrl;
            }
          }
        } catch (_) {}
      }
    } catch (err) {
      console.warn('Could not load Corvia logo image:', err);
    }
    return null;
  })();

  return logoLoadPromise;
}

if (typeof window !== 'undefined') {
  loadCorviaLogo().catch(() => {});
}

/**
 * Formats an ISO YYYY-MM-DD date string (from <input type="date">) as MM/DD/YYYY.
 */
export function formatIsoDateToUs(isoDate) {
  if (!isoDate || typeof isoDate !== 'string') return '';
  const match = isoDate.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return isoDate;
  return `${match[2]}/${match[3]}/${match[1]}`;
}

/**
 * Returns today's date formatted as MM/DD/YYYY.
 */
export function getTodayUsDate() {
  const now = new Date();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const yyyy = now.getFullYear();
  return `${mm}/${dd}/${yyyy}`;
}

/**
 * Builds the 1-page Corvia Cancellation / Seasonal Request PDF document
 * preserving the original template's exact coordinates, tables, fonts, and layout.
 */
export function buildCorviaCancellationPdf({
  contactPerson = '',
  date = '',
  merchantDba = '',
  mid = '',
  checkedReasons = null,
  fonts = null,
  logoDataUrl = null
}) {
  const doc = new jsPDF({
    unit: 'pt',
    format: 'letter' // 612 x 792 pt
  });

  const fontFamily = applyCalibriFont(doc, fonts);
  const contact = CORVIA_CONTACTS[contactPerson] || null;
  const activeReasons = { ...getDefaultCorviaCheckboxes(), ...(checkedReasons || {}) };
  const cleanDate = (date || '').trim();
  const cleanDba = (merchantDba || '').trim();
  const cleanMid = (mid || '').trim();

  // 1. Corvia Header Logo (top-left above main border)
  const activeLogo = logoDataUrl || cachedCorviaLogoDataUrl;
  if (activeLogo) {
    try {
      doc.addImage(activeLogo, 'JPEG', 51, 0, 86.88, 49.92);
    } catch (err) {
      console.warn('Could not embed Corvia logo into PDF:', err);
    }
  }

  // 2. Outer Thick Black Frame
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(2.04);
  doc.rect(50.82, 54.42, 454.68, 567.0, 'S');

  // 3. Dark Header Bar: CANCELLATION/SEASONAL REQUEST
  doc.setFillColor(5, 5, 5);
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(1.0);
  doc.rect(124.08, 68.88, 309.84, 14.76, 'FD');

  doc.setFont(fontFamily, 'bold');
  doc.setFontSize(12);
  doc.setTextColor(255, 255, 255);
  doc.text('CANCELLATION/SEASONAL REQUEST', 279.0, 79.8, { align: 'center' });

  // Helper to fit text inside a cell without overflowing right border
  function drawFittedValue(text, x, yBaseline, maxWidth, baseSize = 10, options = {}) {
    if (!text) return;
    doc.setFont(fontFamily, 'normal');
    doc.setTextColor(0, 0, 0);
    let size = baseSize;
    doc.setFontSize(size);
    while (size > 6.5 && doc.getTextWidth(text) > maxWidth) {
      size -= 0.4;
      doc.setFontSize(size);
    }
    doc.text(text, x, yBaseline, options);
  }

  // 4. Top Metadata Table (7 rows: DATE, ISO Name, ISO Contact Name, ISO Phone Number, ISO Email Address, Merchant DBA, MID)
  const metaRows = [
    { label: 'DATE:', value: cleanDate },
    { label: 'ISO Name:', value: CORVIA_LOCKED_FIELDS.isoName },
    { label: 'ISO Contact Name:', value: contact ? contact.isoContactName : '' },
    { label: 'ISO Phone Number:', value: CORVIA_LOCKED_FIELDS.isoPhoneNumber },
    { label: 'ISO Email Address:', value: contact ? contact.isoEmail : '' },
    { label: 'Merchant DBA:', value: cleanDba },
    { label: 'MID:', value: cleanMid }
  ];

  const metaStartY = 97.98;
  const rowH = 14.52;
  doc.setLineWidth(1.0);
  doc.setDrawColor(0, 0, 0);

  metaRows.forEach((row, idx) => {
    const ry = metaStartY + idx * rowH;
    doc.rect(72.54, ry, 103.2, rowH, 'S');
    doc.rect(175.74, ry, 309.6, rowH, 'S');

    doc.setFont(fontFamily, 'normal');
    doc.setFontSize(11);
    doc.setTextColor(0, 0, 0);
    doc.text(row.label, 74.52, ry + 10.98);

    drawFittedValue(row.value, 180.0, ry + 10.7, 300.0, 10);
  });

  // 5. Select Request Row
  const reqY = 228.66;
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(1.0);
  doc.rect(72.54, reqY, 103.2, rowH, 'S');
  doc.rect(175.74, reqY, 154.8, rowH, 'S');

  doc.setFont(fontFamily, 'normal');
  doc.setFontSize(11);
  doc.setTextColor(0, 0, 0);
  doc.text('Select Request:', 74.52, reqY + 10.98);
  doc.text('Cancel Merchant', 253.14, reqY + 10.98, { align: 'center' });

  // 6. Cancellation Reason Checkboxes (4 rows x 2 columns)
  const cbStartY = 272.22;

  function drawCheckboxRow(colX, rowIdx, item) {
    const ry = cbStartY + rowIdx * rowH;
    const isChecked = Boolean(activeReasons[item.id]);

    // Outer table cells
    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(1.0);
    doc.rect(colX, ry, 51.6, rowH, 'S');
    doc.rect(colX + 51.6, ry, 103.2, rowH, 'S');

    // Inner checkbox rectangle matching original PDF dimensions
    const bx = colX + 5.2;
    const by = ry + 2.3;
    const bw = 28.5;
    const bh = 10.0;
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(0.75);
    doc.rect(bx, by, bw, bh, 'FD');

    // Draw crisp checkmark if selected
    if (isChecked) {
      const cx = bx + bw / 2;
      const cy = by + bh / 2;
      doc.setDrawColor(0, 0, 0);
      doc.setLineWidth(1.05);
      doc.setLineCap('round');
      doc.setLineJoin('round');
      doc.line(cx - 2.6, cy + 0.1, cx - 0.6, cy + 2.3);
      doc.line(cx - 0.6, cy + 2.3, cx + 3.0, cy - 2.3);
      doc.setLineCap('butt');
      doc.setLineJoin('miter');
    }

    // Label text
    doc.setFont(fontFamily, 'normal');
    doc.setFontSize(11);
    doc.setTextColor(0, 0, 0);
    doc.text(item.label, colX + 53.58, ry + 10.98);
  }

  CORVIA_CHECKBOX_LEFT.forEach((item, idx) => drawCheckboxRow(72.54, idx, item));
  CORVIA_CHECKBOX_RIGHT.forEach((item, idx) => drawCheckboxRow(278.94, idx, item));

  // 7. Dates Section (Close From / Gray Bar / Open)
  doc.setFont(fontFamily, 'normal');
  doc.setFontSize(11);
  doc.setTextColor(0, 0, 0);
  doc.text('Dates:', 84.48, 384.48);

  const datesStartY = 359.34;
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(1.0);

  // Row 0: Close From (auto-populated with Date)
  doc.rect(124.14, datesStartY, 103.2, rowH, 'S');
  doc.rect(227.34, datesStartY, 258.0, rowH, 'S');
  doc.setFont(fontFamily, 'normal');
  doc.setFontSize(11);
  doc.setTextColor(0, 0, 0);
  doc.text('Close From:', 126.12, datesStartY + 10.98);
  drawFittedValue(cleanDate, 232.0, datesStartY + 10.7, 248.0, 10);

  // Row 1: Solid Gray Separator Bar
  doc.setFillColor(129, 129, 129);
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(1.0);
  doc.rect(124.14, datesStartY + rowH, 361.2, rowH, 'FD');

  // Row 2: Open (left blank for cancellation)
  const openY = datesStartY + rowH * 2;
  doc.rect(124.14, openY, 103.2, rowH, 'S');
  doc.rect(227.34, openY, 258.0, rowH, 'S');
  doc.setFont(fontFamily, 'normal');
  doc.setFontSize(11);
  doc.setTextColor(0, 0, 0);
  doc.text('Open:', 126.12, openY + 10.98);

  // 8. Bottom Signatures & Auto-Synced Date Lines
  const sigRows = [
    { lineY: 475.5, labelY: 486.49, sigLabel: 'Merchant Signature' },
    { lineY: 548.1, labelY: 559.08, sigLabel: 'ISO/Agent Signature' }
  ];

  sigRows.forEach((sig) => {
    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(1.0);

    // Left signature line & label
    doc.line(72.48, sig.lineY, 227.52, sig.lineY);
    doc.setFont(fontFamily, 'normal');
    doc.setFontSize(11);
    doc.setTextColor(0, 0, 0);
    doc.text(sig.sigLabel, 150.0, sig.labelY, { align: 'center' });

    // Right date line, label & auto-synced date value above line
    doc.line(330.48, sig.lineY, 485.52, sig.lineY);
    doc.text('Date', 408.0, sig.labelY, { align: 'center' });
    drawFittedValue(cleanDate, 408.0, sig.lineY - 3.5, 148.0, 10, { align: 'center' });
  });

  return doc;
}

/**
 * Generates a Blob of the Corvia Cancellation PDF.
 */
export async function generateCorviaCancellationPdfBlob(options) {
  const [fonts, logoDataUrl] = await Promise.all([loadCalibriFonts(), loadCorviaLogo()]);
  const doc = buildCorviaCancellationPdf({ ...options, fonts, logoDataUrl });
  return doc.output('blob');
}

/**
 * Saves or downloads the Corvia Cancellation PDF using the shared directory handle or browser download.
 */
export async function saveOrDownloadCorviaCancellationPdf({
  fileName = 'Corvia_Cancellation.pdf',
  dirHandle = null,
  ...pdfOptions
}) {
  const [fonts, logoDataUrl] = await Promise.all([loadCalibriFonts(), loadCorviaLogo()]);
  const doc = buildCorviaCancellationPdf({ ...pdfOptions, fonts, logoDataUrl });
  return savePdfDocument(doc, fileName, dirHandle);
}
