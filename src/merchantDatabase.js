// Shared Merchant Database loader & helpers (Google Sheets CSV source)

export const MERCHANT_API_URL =
  'https://docs.google.com/spreadsheets/d/e/2PACX-1vQ7Te8cSSVUsKh0Ms4xJvibikE9ZCj_lB0tkoZx-2mZv5jOKjEpSdqa436wFP72LdH3cm2AmbsoMFgq/pub?output=csv';

/**
 * Parses CSV text handling quoted fields, embedded commas, and newlines.
 */
export function parseCSV(text) {
  const rows = [];
  let currentRow = [];
  let currentCell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const nextChar = text[i + 1];

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        currentCell += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      currentRow.push(currentCell.trim());
      currentCell = '';
    } else if ((char === '\n' || char === '\r') && !inQuotes) {
      if (char === '\r' && nextChar === '\n') i++;
      currentRow.push(currentCell.trim());
      rows.push(currentRow);
      currentRow = [];
      currentCell = '';
    } else {
      currentCell += char;
    }
  }

  if (currentCell || currentRow.length > 0) {
    currentRow.push(currentCell.trim());
    rows.push(currentRow);
  }

  return rows.filter((r) => r.join('').trim() !== '');
}

/**
 * Formats 10-digit US phone numbers as (XXX) XXX-XXXX.
 */
export function formatPhoneNumber(phoneStr) {
  if (!phoneStr) return '';
  let digits = String(phoneStr).replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('1')) {
    digits = digits.slice(1);
  }
  if (digits.length === 10) {
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
  }
  return phoneStr;
}

let cachedMerchants = null;
let pendingFetch = null;

/**
 * Fetches and caches the full merchant directory including MID, DBA Name,
 * Contact Name, Phone Number, DBA Address, State, and ZIP.
 */
export async function loadMerchantDatabase(forceRefresh = false) {
  if (!forceRefresh && Array.isArray(cachedMerchants) && cachedMerchants.length > 0) {
    return cachedMerchants;
  }
  if (!forceRefresh && pendingFetch) {
    return pendingFetch;
  }

  pendingFetch = (async () => {
    try {
      const response = await fetch(MERCHANT_API_URL);
      if (!response.ok) throw new Error(`Failed to fetch merchant CSV (${response.status})`);

      const text = await response.text();
      const rows = parseCSV(text);
      if (rows.length < 2) return [];

      const headers = rows[0].map((h) => (h || '').trim().toLowerCase());
      const midIdx = headers.findIndex((h) => h === 'mid' || h.includes('merchant id'));
      const storeIdx = headers.findIndex(
        (h) => h === 'merchant dba' || h.includes('dba') || h.includes('store')
      );
      const contactIdx = headers.findIndex(
        (h) => h === 'contact name' || h.includes('contact') || h === 'merchant name'
      );
      const phoneIdx = headers.findIndex((h) => h === 'phone number' || h.includes('phone'));
      const addressIdx = headers.findIndex(
        (h) => h === 'business track - address' || h.includes('address')
      );
      const stateIdx = headers.findIndex(
        (h) => h === 'business track - state' || h === 'state'
      );
      const zipIdx = headers.findIndex(
        (h) => h === 'business track - zip' || h === 'zip'
      );

      if (midIdx === -1) {
        console.error("Could not find 'MID' column in merchant CSV.");
        return [];
      }

      const list = [];
      for (let i = 1; i < rows.length; i++) {
        const row = rows[i];
        if (row.length <= midIdx) continue;

        const midVal = (row[midIdx] || '').trim();
        const storeVal = storeIdx !== -1 ? (row[storeIdx] || '').trim() : '';
        const contactVal = contactIdx !== -1 ? (row[contactIdx] || '').trim() : '';
        const phoneVal = phoneIdx !== -1 ? (row[phoneIdx] || '').trim() : '';
        const addressVal = addressIdx !== -1 ? (row[addressIdx] || '').trim() : '';
        const stateVal = stateIdx !== -1 ? (row[stateIdx] || '').trim() : '';
        const zipVal = zipIdx !== -1 ? (row[zipIdx] || '').trim() : '';

        if (midVal || storeVal) {
          list.push({
            mid: midVal,
            store: storeVal,
            merchant: contactVal,
            phone: phoneVal,
            address: addressVal,
            state: stateVal,
            zip: zipVal
          });
        }
      }

      cachedMerchants = list;
      return list;
    } catch (error) {
      console.error('Merchant API Fetch Error:', error);
      return cachedMerchants || [];
    } finally {
      pendingFetch = null;
    }
  })();

  return pendingFetch;
}
