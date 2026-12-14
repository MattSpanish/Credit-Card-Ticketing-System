import { jsPDF } from 'jspdf';
import patelLogoUrl from './patel-logo.png';
import {
  arrayBufferToBase64,
  savePdfDocument
} from './closeAccountPdfGenerator';

/**
 * Returns blank editable default state for all Patel Processing Order Form fields.
 * Nothing is locked or pre-filled with fixed values.
 */
export function getDefaultPatelFormState() {
  return {
    // Top Header Section
    orderDate: '',
    dbaName: '',
    mid: '',
    dbaAddress: '',
    phone: '',
    email: '',

    // Shipping Address (strictly separate; never auto-filled from MID lookup)
    shipSameAsDba: false,
    shipName: '',
    shipAddress: '',
    shipCityStateZip: '',
    shipPhone: '',

    // Billing Information
    agentName: '',
    invoiceAgentYes: false,
    invoiceAgentNo: false,
    invoiceMerchantYes: false,
    invoiceMerchantNo: false,
    inHouseYes: false,
    inHouseNo: false,
    billingNotes: '',

    // Vars Sheet Details
    isReplacement: false,
    isRefurbished: false,
    equipmentDetail: '',
    tid: '',
    dlid: '',
    resetKey: '',
    tpn: '',
    epi: '',
    cashDiscount: '',
    dualPricing: '',
    autoClose: '',
    nextDayFunding: '',
    sn: '',
    firmware: '',
    broadPos: '',

    // Bottom Sign-Off & Notes
    orderBy: '',
    varCreatedBy: '',
    programmedBy: '',
    downloadedBy: '',
    note: ''
  };
}

let cachedPatelLogoDataUrl = null;
let logoLoadPromise = null;

/**
 * Preloads and caches the Patel Processing PNG logo as a data URL for jsPDF.
 */
export async function loadPatelLogo() {
  if (cachedPatelLogoDataUrl) return cachedPatelLogoDataUrl;
  if (logoLoadPromise) return logoLoadPromise;

  logoLoadPromise = (async () => {
    try {
      if (typeof patelLogoUrl === 'string' && patelLogoUrl.startsWith('data:')) {
        cachedPatelLogoDataUrl = patelLogoUrl;
        return cachedPatelLogoDataUrl;
      }

      if (typeof window !== 'undefined' && window.fetch && patelLogoUrl) {
        const res = await fetch(patelLogoUrl);
        if (res.ok) {
          const buf = await res.arrayBuffer();
          cachedPatelLogoDataUrl = `data:image/png;base64,${arrayBufferToBase64(buf)}`;
          return cachedPatelLogoDataUrl;
        }
      } else if (typeof window === 'undefined' && typeof process !== 'undefined' && process.versions?.node) {
        try {
          const req = typeof require !== 'undefined' ? require : null;
          if (req) {
            const fs = req('fs');
            const path = req('path');
            const logoPath = path.resolve(process.cwd(), 'src/patel-logo.png');
            if (fs.existsSync(logoPath)) {
              cachedPatelLogoDataUrl = `data:image/png;base64,${fs.readFileSync(logoPath).toString('base64')}`;
              return cachedPatelLogoDataUrl;
            }
          }
        } catch (_) {}
      }
    } catch (err) {
      console.warn('Could not load Patel Processing logo:', err);
    }
    return null;
  })();

  return logoLoadPromise;
}

if (typeof window !== 'undefined') {
  loadPatelLogo().catch(() => {});
}

/**
 * Splits a multi-line or long string evenly across N stacked boxes with given widths (in pt).
 */
export function splitTextAcrossBoxes(doc, text, boxWidths, fontSize = 8) {
  const raw = (text || '').replace(/\r\n/g, '\n');
  if (!raw.trim()) return boxWidths.map(() => '');

  const paragraphs = raw.split('\n');
  const results = [];
  let boxIdx = 0;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(fontSize);

  for (let p = 0; p < paragraphs.length && boxIdx < boxWidths.length; p++) {
    const words = paragraphs[p].split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      results.push('');
      boxIdx++;
      continue;
    }

    let current = '';
    for (let w = 0; w < words.length; w++) {
      const candidate = current ? `${current} ${words[w]}` : words[w];
      const maxW = Math.max(20, boxWidths[boxIdx] - 8);
      if (doc.getTextWidth(candidate) <= maxW || !current) {
        current = candidate;
      } else {
        results.push(current);
        boxIdx++;
        if (boxIdx >= boxWidths.length) {
          // Append remaining words onto the last box if all boxes are filled
          const rest = words.slice(w).join(' ');
          results[results.length - 1] = `${results[results.length - 1]} ${rest}`;
          current = '';
          break;
        }
        current = words[w];
      }
    }

    if (current && boxIdx < boxWidths.length) {
      results.push(current);
      boxIdx++;
    }
  }

  while (results.length < boxWidths.length) {
    results.push('');
  }
  return results.slice(0, boxWidths.length);
}

/**
 * Builds the 1-page Patel Processing Order Form PDF preserving exact coordinates,
 * gray field boxes, section headers, checkboxes, and logo of the official template.
 */
export function buildPatelProcessingPdf({
  formData = {},
  logoDataUrl = null
}) {
  const data = { ...getDefaultPatelFormState(), ...(formData || {}) };
  const doc = new jsPDF({
    unit: 'pt',
    format: 'letter' // 612 x 792 pt
  });

  const TEAL = [42, 107, 140]; // rgb(0.165, 0.42, 0.549)
  const INPUT_GRAY = [230, 230, 230]; // 0.901962 g
  const HEADER_GRAY = [89, 89, 89]; // 0.349 g

  // Helper: Draw gray filled bordered text box and fit text safely inside it
  function drawInputBox(x, yTop, w, h, value, fontSize = 8) {
    doc.setFillColor(...INPUT_GRAY);
    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(0.75);
    doc.rect(x, yTop, w, h, 'FD');

    const str = (value || '').trim();
    if (!str) return;

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 0, 0);
    let size = fontSize;
    doc.setFontSize(size);
    const maxW = Math.max(10, w - 8);
    while (size > 5.5 && doc.getTextWidth(str) > maxW) {
      size -= 0.4;
      doc.setFontSize(size);
    }
    const baseline = yTop + h / 2 + size * 0.34;
    doc.text(str, x + 4, baseline);
  }

  // Helper: Draw white bordered checkbox with crisp vector checkmark when selected
  function drawCheckbox(x, yTop, size, checked) {
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(0.75);
    doc.rect(x, yTop, size, size, 'FD');

    if (checked) {
      const cx = x + size / 2;
      const cy = yTop + size / 2;
      doc.setDrawColor(0, 0, 0);
      doc.setLineWidth(1.35);
      doc.setLineCap('round');
      doc.setLineJoin('round');
      doc.line(cx - 3.6, cy + 0.2, cx - 0.8, cy + 3.2);
      doc.line(cx - 0.8, cy + 3.2, cx + 4.2, cy - 3.2);
      doc.setLineCap('butt');
      doc.setLineJoin('miter');
    }
  }

  // Helper: Draw standard 8pt uppercase bold label
  function drawLabel(text, x, yBaseline, size = 8) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(size);
    doc.setTextColor(0, 0, 0);
    doc.text(text, x, yBaseline);
  }

  // 1. Header Logo (exact template size & placement: 140.30 x 31.64 at x=235.85, yTop=36)
  const activeLogo = logoDataUrl || cachedPatelLogoDataUrl;
  if (activeLogo) {
    try {
      doc.addImage(activeLogo, 'PNG', 235.85, 36.0, 140.3, 31.64);
    } catch (err) {
      console.warn('Could not embed Patel logo into PDF:', err);
    }
  }

  // 2. Title: "ORDER FORM" in teal blue with underline
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(...TEAL);
  const titleText = 'ORDER FORM';
  doc.text(titleText, 306.0, 87.74, { align: 'center' });
  const titleW = doc.getTextWidth(titleText);
  doc.setDrawColor(...TEAL);
  doc.setLineWidth(0.75);
  doc.line(306.0 - titleW / 2, 90.0, 306.0 + titleW / 2, 90.0);

  // 3. Top Header Section (Order Date, DBA Name, MID, DBA Address, Phone #, Email)
  drawLabel('ORDER DATE:', 381.0, 105.48);
  drawInputBox(442.06, 95.04, 97.64, 14.15, data.orderDate);

  drawLabel('DBA NAME:', 72.0, 123.6);
  drawInputBox(124.63, 113.02, 415.31, 14.5, data.dbaName);

  drawLabel('MID:', 72.0, 142.8);
  drawInputBox(93.44, 132.39, 447.43, 14.15, data.mid);

  drawLabel('DBA ADDRESS:', 72.0, 162.0);
  drawInputBox(138.12, 151.59, 402.39, 14.15, data.dbaAddress);

  drawLabel('PHONE #:', 72.0, 181.3);
  drawInputBox(115.02, 171.08, 125.56, 14.15, data.phone);

  drawLabel('EMAIL:', 244.5, 181.5);
  drawInputBox(277.58, 171.49, 262.41, 14.14, data.email);

  // 4. Shipping Address & Billing Information Table Box (yTop = 192.24 .. 352.44)
  doc.setFillColor(...HEADER_GRAY);
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.6);
  doc.rect(72.0, 192.24, 233.76, 12.96, 'FD');
  doc.rect(305.76, 192.24, 233.76, 12.96, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(255, 255, 255);
  doc.text('SHIPPING ADDRESS', 77.64, 201.9);
  doc.text('BILLING INFORMATION', 311.4, 201.9);

  // Outer column borders for body (yTop = 205.20 .. 352.44)
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.6);
  doc.rect(72.0, 205.2, 233.76, 147.24, 'S');
  doc.rect(305.76, 205.2, 233.76, 147.24, 'S');

  // Left Column: SHIPPING ADDRESS
  drawCheckbox(89.37, 216.44, 15.91, data.shipSameAsDba);
  drawLabel('SAME AS DBA ADDRESS', 110.2, 227.04);
  drawLabel('IF DIFFERENT:', 227.2, 226.04);

  drawLabel('NAME:', 77.64, 248.63);
  drawInputBox(106.93, 238.89, 195.15, 14.14, data.shipName);

  drawLabel('ADDRESS:', 77.64, 271.08);
  const [shipAddrLine1, shipAddrLine2] = splitTextAcrossBoxes(doc, data.shipAddress, [180.02, 225.75]);
  drawInputBox(122.94, 261.2, 180.02, 14.15, shipAddrLine1);
  drawInputBox(77.38, 278.66, 225.75, 14.14, shipAddrLine2);

  drawLabel('CITY, STATE, ZIP CODE:', 77.64, 304.2);
  const [shipCity1, shipCity2] = splitTextAcrossBoxes(doc, data.shipCityStateZip, [125.56, 224.36]);
  drawInputBox(177.57, 295.07, 125.56, 14.15, shipCity1);
  drawInputBox(78.43, 312.17, 224.36, 14.15, shipCity2);

  drawLabel('PHONE #:', 77.64, 338.2);
  drawInputBox(119.97, 328.93, 181.77, 14.14, data.shipPhone);

  // Right Column: BILLING INFORMATION
  drawLabel('AGENT NAME:', 311.4, 225.6);
  drawInputBox(373.58, 215.82, 160.12, 14.15, data.agentName);

  drawLabel('INVOICE TO AGENT:', 311.4, 247.68);
  drawCheckbox(426.49, 236.93, 15.9, data.invoiceAgentYes);
  drawLabel('YES', 447.0, 247.68);
  drawCheckbox(478.86, 236.59, 15.91, data.invoiceAgentNo);
  drawLabel('NO', 499.5, 247.68);

  drawLabel('INVOICE TO MERCHANT:', 311.4, 269.76);
  drawCheckbox(426.14, 258.93, 15.91, data.invoiceMerchantYes);
  drawLabel('YES', 447.0, 269.76);
  drawCheckbox(478.51, 259.28, 15.91, data.invoiceMerchantNo);
  drawLabel('NO', 499.5, 269.76);

  drawLabel('IN-HOUSE ACCOUNT:', 311.4, 291.83);
  drawCheckbox(406.94, 280.57, 15.91, data.inHouseYes);
  drawLabel('YES', 428.0, 291.83);
  drawCheckbox(461.05, 280.57, 15.9, data.inHouseNo);
  drawLabel('NO', 481.5, 291.83);

  const [billLine1, billLine2] = splitTextAcrossBoxes(doc, data.billingNotes, [222.38, 222.38]);
  drawInputBox(311.79, 302.6, 222.38, 14.15, billLine1);
  drawInputBox(312.08, 322.38, 222.38, 14.15, billLine2);

  // 5. VARS SHEET DETAILS Section
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.96);
  doc.setTextColor(...TEAL);
  doc.text('VARS SHEET DETAILS', 72.44, 370.91);

  drawCheckbox(71.76, 382.88, 15.91, data.isReplacement);
  drawLabel('REPLACEMENT:', 97.16, 394.18);

  drawCheckbox(181.72, 382.59, 15.91, data.isRefurbished);
  drawLabel('REFURBISHED:', 208.29, 394.18);

  drawLabel('EQUIPMENT DETAIL:', 72.0, 415.48);
  drawInputBox(161.51, 405.08, 378.31, 14.49, data.equipmentDetail);

  drawLabel('TID:', 72.0, 436.18);
  drawInputBox(90.29, 425.68, 104.97, 14.5, data.tid);
  drawLabel('DLID:', 200.5, 436.18);
  drawInputBox(225.92, 425.68, 150.0, 14.5, data.dlid);
  drawLabel('RESET KEY:', 380.2, 436.18);
  drawInputBox(430.08, 425.62, 108.81, 14.49, data.resetKey);

  drawLabel('TPN:', 72.0, 456.88);
  drawInputBox(93.61, 446.27, 180.02, 14.49, data.tpn);
  drawLabel('EPI:', 280.6, 456.88);
  drawInputBox(300.1, 446.27, 180.02, 14.49, data.epi);

  drawLabel('CASH DICSOUNT:', 72.0, 477.58);
  drawInputBox(147.2, 466.87, 170.6, 14.49, data.cashDiscount);
  drawLabel('DUAL PRICING:', 321.7, 477.58);
  drawInputBox(386.15, 467.22, 152.09, 14.5, data.dualPricing);

  drawLabel('AUTO-CLOSE:', 72.0, 498.28);
  drawInputBox(131.31, 488.16, 183.16, 14.5, data.autoClose);
  drawLabel('NEXT DAY FUNDING:', 320.0, 498.28);
  drawInputBox(409.89, 488.51, 128.36, 14.49, data.nextDayFunding);

  drawLabel('S.N:', 72.0, 518.98);
  drawInputBox(90.12, 508.41, 448.12, 14.49, data.sn);

  drawLabel('FIRMWARE:', 72.0, 539.68);
  drawInputBox(123.98, 528.31, 194.34, 14.5, data.firmware);
  drawLabel('BROAD POS:', 320.81, 539.68);
  drawInputBox(379.87, 528.31, 158.38, 14.5, data.broadPos);

  // 6. Bottom Sign-Off & Notes Section
  drawLabel('ORDER BY:', 72.0, 601.72);
  drawInputBox(120.49, 591.5, 415.66, 14.49, data.orderBy);

  drawLabel('VAR CREATED BY:', 72.0, 621.8);
  drawInputBox(151.56, 611.04, 384.59, 14.49, data.varCreatedBy);

  drawLabel('PROGRAMMED BY:', 72.0, 643.0);
  drawInputBox(154.18, 632.69, 381.45, 14.5, data.programmedBy);

  drawLabel('DOWNLOADED BY:', 72.0, 663.5);
  drawInputBox(155.75, 652.94, 379.35, 14.49, data.downloadedBy);

  drawLabel('NOTE:', 73.6, 686.55);
  const [note1, note2, note3] = splitTextAcrossBoxes(doc, data.note, [434.92, 434.92, 434.92]);
  drawInputBox(101.23, 675.08, 434.92, 14.49, note1);
  drawInputBox(101.67, 695.44, 434.92, 14.49, note2);
  drawInputBox(101.67, 715.81, 434.92, 14.49, note3);

  return doc;
}

/**
 * Generates a Blob of the Patel Processing Order Form PDF.
 */
export async function generatePatelProcessingPdfBlob(formData) {
  const logoDataUrl = await loadPatelLogo();
  const doc = buildPatelProcessingPdf({ formData, logoDataUrl });
  return doc.output('blob');
}

/**
 * Saves or downloads the Patel Processing PDF using the shared directory handle or fallback download.
 */
export async function saveOrDownloadPatelProcessingPdf({
  formData,
  fileName = 'Patel_Processing_Order_Form.pdf',
  dirHandle = null
}) {
  const logoDataUrl = await loadPatelLogo();
  const doc = buildPatelProcessingPdf({ formData, logoDataUrl });
  return savePdfDocument(doc, fileName, dirHandle);
}
