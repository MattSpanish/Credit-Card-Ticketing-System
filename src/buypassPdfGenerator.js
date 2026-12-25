import { jsPDF } from 'jspdf';
import {
  loadCalibriFonts,
  applyCalibriFont,
  savePdfDocument
} from './closeAccountPdfGenerator';

// Locked constants enforced across both UI and generated PDF
export const BUYPASS_NETWORK = 'BUYPASS';
export const BUYPASS_SUPPORT_PHONE = '(800) 733-3322';

// Preset Equipment Type options selectable at the top of the Buypass PDF form
export const BUYPASS_EQUIPMENT_OPTIONS = [
  'VERIFONE COMMANDER / RUBY 2 / RUBY CI',
  'FD150 W/ RP10 [BUYPASS]',
  'GILBARCO PASSPORT',
  'PAXBROADPOSPAY1.0SMSDWRC [BUYPASS]',
  'Nexgo MFE V201 DwSrsSs [BUYPASS]'
];

export const BUYPASS_BASE_ENTITLEMENTS = [
  { id: 'visa', label: 'VISA' },
  { id: 'mastercard', label: 'MASTERCARD' },
  { id: 'discover', label: 'DISCOVER' },
  { id: 'americanExpress', label: 'AMERICAN EXPRESS' },
  { id: 'debit', label: 'DEBIT' },
  { id: 'diners', label: 'DINERS' },
  { id: 'jcb', label: 'JCB' },
  { id: 'wrightExpress', label: 'WRIGHT EXPRESS' },
  { id: 'voyager', label: 'VOYAGER' }
];

export const BUYPASS_EBT_ENTITLEMENT = { id: 'ebt', label: 'EBT' };

export const BUYPASS_ENTITLEMENTS = [
  ...BUYPASS_BASE_ENTITLEMENTS,
  BUYPASS_EBT_ENTITLEMENT
];

export function getVisibleBuypassEntitlements(includeEbt = true) {
  return includeEbt ? BUYPASS_ENTITLEMENTS : BUYPASS_BASE_ENTITLEMENTS;
}

/**
 * Returns default editable state for the Buypass VAR Profile PDF.
 * Network, Support phone, and base Entitlements are always included;
 * Equipment is editable and EBT is checked by default.
 */
export function getDefaultBuypassFormState() {
  return {
    // Merchant Information
    merchantName: '',
    merchantAddress: '',
    merchantCity: '',
    merchantState: '',
    merchantZip: '',
    telephone: '',
    merchantId: '',

    // Configuration Information (Network is locked constant; Equipment & Buypass MID editable)
    equipment: '',
    buypassMerchantId: '',

    // Entitlements (all 9 base entitlements always included; EBT checked by default)
    includeEbt: true
  };
}

/**
 * Draws a crisp vector checkmark (matching the Word template's heavy checkmark glyph)
 * anchored with its lower vertex at (cx, cy).
 */
function drawHeavyCheckmark(doc, x, y, scale = 1) {
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(1.35 * scale);
  doc.setLineCap('round');
  doc.setLineJoin('round');

  // Small upward-left tick to bottom trough, then smooth sweep up-right
  doc.line(x, y + 4.4 * scale, x + 2.4 * scale, y + 7.2 * scale);
  doc.line(x + 2.4 * scale, y + 7.2 * scale, x + 8.6 * scale, y + 0.3 * scale);
}

/**
 * Fits text inside a bounded width, scaling font size slightly down if needed so
 * long merchant names/addresses never overflow the right table border.
 */
function drawFittedCellText(doc, fontFamily, text, x, baselineY, maxWidth, baseSize = 10.5) {
  const clean = (text || '').trim();
  if (!clean) return;

  doc.setFont(fontFamily, 'normal');
  doc.setTextColor(0, 0, 0);

  let size = baseSize;
  doc.setFontSize(size);
  while (size > 7.5 && doc.getTextWidth(clean) > maxWidth) {
    size -= 0.5;
    doc.setFontSize(size);
  }

  let display = clean;
  if (doc.getTextWidth(display) > maxWidth) {
    while (display.length > 3 && doc.getTextWidth(`${display}...`) > maxWidth) {
      display = display.slice(0, -1);
    }
    display = `${display}...`;
  }

  doc.text(display, x, baselineY);
}

/**
 * Builds the 1-page BUYPASS VAR PROFILE PDF preserving the exact layout,
 * tables, blue banner, locked BUYPASS Support line, and editable Entitlements.
 */
export function buildBuypassPdf({ formData = {}, fonts = null }) {
  const doc = new jsPDF({
    unit: 'pt',
    format: 'letter' // 612 x 792 pt
  });

  const fontFamily = applyCalibriFont(doc, fonts);
  const includeEbt =
    formData.includeEbt !== undefined
      ? Boolean(formData.includeEbt)
      : formData.entitlements?.ebt !== undefined
      ? Boolean(formData.entitlements.ebt)
      : true;
  const data = {
    ...getDefaultBuypassFormState(),
    ...formData,
    includeEbt
  };

  // Shared table geometry aligned cleanly across all 4 sections
  const tableX = 72.0;
  const splitX = 256.0;
  const tableW = 476.0;
  const leftColW = splitX - tableX; // 184 pt
  const rightColW = tableW - leftColW; // 292 pt

  // 1. Top Blue Banner: BUYPASS VAR PROFILE
  doc.setFillColor(68, 114, 196); // #4472C4
  doc.rect(71.0, 35.0, 470.0, 21.0, 'F');
  doc.setFont(fontFamily, 'bold');
  doc.setFontSize(13.5);
  doc.setTextColor(255, 255, 255);
  doc.text('BUYPASS VAR PROFILE', 306.0, 49.8, { align: 'center' });

  // Helper to draw a two-column bordered section table with centered underlined header
  function drawSectionTable(startY, title, rows, rowHeight = 17.5, lastRowHeight = null) {
    const headerH = 18.0;
    const totalDataH = rows.reduce((sum, _, idx) => {
      const h = idx === rows.length - 1 && lastRowHeight ? lastRowHeight : rowHeight;
      return sum + h;
    }, 0);
    const totalH = headerH + totalDataH;

    // Outer border
    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(0.6);
    doc.rect(tableX, startY, tableW, totalH, 'S');

    // Header row divider + centered bold underlined title
    doc.line(tableX, startY + headerH, tableX + tableW, startY + headerH);
    doc.setFont(fontFamily, 'bold');
    doc.setFontSize(11.0);
    doc.setTextColor(0, 0, 0);
    const centerX = tableX + tableW / 2;
    const titleBaselineY = startY + 13.0;
    doc.text(title, centerX, titleBaselineY, { align: 'center' });
    const titleW = doc.getTextWidth(title);
    doc.setLineWidth(0.7);
    doc.line(centerX - titleW / 2, titleBaselineY + 1.4, centerX + titleW / 2, titleBaselineY + 1.4);

    // Column divider starting below header row
    doc.setLineWidth(0.6);
    doc.line(splitX, startY + headerH, splitX, startY + totalH);

    // Data rows
    let curY = startY + headerH;
    rows.forEach((row, idx) => {
      const h = idx === rows.length - 1 && lastRowHeight ? lastRowHeight : rowHeight;
      if (idx > 0) {
        doc.setLineWidth(0.6);
        doc.line(tableX, curY, tableX + tableW, curY);
      }

      const baselineY = curY + h - 4.4;

      // Left column label (right-aligned inside left cell)
      doc.setFont(fontFamily, 'normal');
      doc.setFontSize(10.5);
      doc.setTextColor(0, 0, 0);
      doc.text(row.label, splitX - 5.5, baselineY, { align: 'right' });

      // Right column value (left-aligned inside right cell)
      drawFittedCellText(doc, fontFamily, row.value, splitX + 5.5, baselineY, rightColW - 12.0, 10.5);

      curY += h;
    });
  }

  // 2. Merchant Information Table
  drawSectionTable(
    85.0,
    'Merchant Information',
    [
      { label: 'Merchant Name', value: data.merchantName },
      { label: 'Merchant Address', value: data.merchantAddress },
      { label: 'Merchant City', value: data.merchantCity },
      { label: 'Merchant State', value: data.merchantState },
      { label: 'Merchant Zip Code', value: data.merchantZip },
      { label: 'Telephone', value: data.telephone },
      { label: 'Merchant ID (MID)', value: data.merchantId }
    ],
    17.5,
    18.5
  );

  // 3. Configuration Information Table (Network is permanently locked; Equipment & Buypass MID editable)
  drawSectionTable(
    245.0,
    'Configuration Information',
    [
      { label: 'Network', value: BUYPASS_NETWORK },
      { label: 'Equipment', value: data.equipment },
      { label: 'BUYPASS Merchant ID (MID)', value: data.buypassMerchantId }
    ],
    17.5,
    17.5
  );

  // 4. Support Information Table (BUYPASS Support is permanently locked)
  drawSectionTable(
    335.0,
    'Support Information',
    [{ label: 'BUYPASS Support', value: BUYPASS_SUPPORT_PHONE }],
    19.5,
    19.5
  );

  // 5. Entitlements Table (base 9 always included; EBT row appears/disappears below VOYAGER)
  const visibleEntitlements = getVisibleBuypassEntitlements(data.includeEbt);
  const entStartY = 396.0;
  const entHeaderH = 18.0;
  const entRowH = 27.5;
  const entTotalH = entHeaderH + visibleEntitlements.length * entRowH;

  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.6);
  doc.rect(tableX, entStartY, tableW, entTotalH, 'S');
  doc.line(tableX, entStartY + entHeaderH, tableX + tableW, entStartY + entHeaderH);

  doc.setFont(fontFamily, 'bold');
  doc.setFontSize(11.0);
  doc.setTextColor(0, 0, 0);
  const entCenterX = tableX + tableW / 2;
  const entTitleBaseline = entStartY + 13.0;
  doc.text('Entitlements', entCenterX, entTitleBaseline, { align: 'center' });
  const entTitleW = doc.getTextWidth('Entitlements');
  doc.setLineWidth(0.7);
  doc.line(entCenterX - entTitleW / 2, entTitleBaseline + 1.4, entCenterX + entTitleW / 2, entTitleBaseline + 1.4);

  // Vertical divider across the active entitlement rows
  doc.setLineWidth(0.6);
  doc.line(splitX, entStartY + entHeaderH, splitX, entStartY + entTotalH);

  let curEntY = entStartY + entHeaderH;
  visibleEntitlements.forEach((item, idx) => {
    if (idx > 0) {
      doc.setLineWidth(0.6);
      doc.line(tableX, curEntY, tableX + tableW, curEntY);
    }

    drawHeavyCheckmark(doc, splitX - 20.0, curEntY + 7.5, 1.0);

    doc.setFont(fontFamily, 'normal');
    doc.setFontSize(10.5);
    doc.setTextColor(0, 0, 0);
    doc.text(item.label, splitX + 5.5, curEntY + entRowH - 5.2);

    curEntY += entRowH;
  });

  return doc;
}

/**
 * Generates a Blob of the Buypass VAR Profile PDF.
 */
export async function generateBuypassPdfBlob(formData) {
  const fonts = await loadCalibriFonts();
  const doc = buildBuypassPdf({ formData, fonts });
  return doc.output('blob');
}

/**
 * Saves or downloads the Buypass VAR Profile PDF using the tool's folder handle or fallback download.
 */
export async function saveOrDownloadBuypassPdf({
  formData,
  fileName = 'Buypass_VAR_Profile.pdf',
  dirHandle = null
}) {
  const fonts = await loadCalibriFonts();
  const doc = buildBuypassPdf({ formData, fonts });
  return savePdfDocument(doc, fileName, dirHandle);
}
