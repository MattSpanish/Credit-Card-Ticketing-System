import React, { useState, useEffect, useRef, useMemo } from 'react';
import { jsPDF } from 'jspdf';
import patelLogo from './patel-logo.png';
import {
  formatPhoneNumber,
  loadMerchantDatabase
} from './merchantDatabase';
import {
  getDefaultPatelFormState,
  splitTextAcrossBoxes,
  saveOrDownloadPatelProcessingPdf
} from './patelProcessingPdfGenerator';
import { formatIsoDateToUs, getTodayUsDate } from './corviaCancellationPdfGenerator';

function sanitizeFilePart(value) {
  return (value || '')
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '_')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '');
}

// Reusable jsPDF instance solely for matching multi-box text wrapping in the live preview
let previewMeasureDoc = null;
function getMeasureDoc() {
  if (!previewMeasureDoc) {
    previewMeasureDoc = new jsPDF({ unit: 'pt', format: 'letter' });
  }
  return previewMeasureDoc;
}

export default function PatelProcessingTool({
  directoryHandle,
  savedFolderName,
  onOpenFolderSettings,
  showToast
}) {
  const [formData, setFormData] = useState(() => getDefaultPatelFormState());
  const [fileName, setFileName] = useState('Patel_Processing_Order_Form.pdf');
  const [isCustomFileName, setIsCustomFileName] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  // Merchant database autocomplete state for MID lookup
  const [merchants, setMerchants] = useState([]);
  const [isLoadingMerchants, setIsLoadingMerchants] = useState(false);
  const [showMidSuggestions, setShowMidSuggestions] = useState(false);
  const [matchedMerchantInfo, setMatchedMerchantInfo] = useState(null);

  const midWrapRef = useRef(null);
  const datePickerRef = useRef(null);

  // Fetch merchant CSV directory once on mount
  useEffect(() => {
    let active = true;
    setIsLoadingMerchants(true);
    loadMerchantDatabase()
      .then((list) => {
        if (active && Array.isArray(list)) {
          setMerchants(list);
        }
      })
      .finally(() => {
        if (active) setIsLoadingMerchants(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Close MID suggestions dropdown on outside click
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (midWrapRef.current && !midWrapRef.current.contains(e.target)) {
        setShowMidSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const updateField = (key, value) => {
    setFormData((prev) => ({
      ...prev,
      [key]: value
    }));
  };

  const toggleCheckbox = (key) => {
    setFormData((prev) => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  // Toggle mutually-exclusive YES / NO checkbox pair while allowing unchecking
  const toggleYesNo = (yesKey, noKey, side) => {
    setFormData((prev) => {
      if (side === 'yes') {
        const nextYes = !prev[yesKey];
        return { ...prev, [yesKey]: nextYes, [noKey]: nextYes ? false : prev[noKey] };
      }
      const nextNo = !prev[noKey];
      return { ...prev, [noKey]: nextNo, [yesKey]: nextNo ? false : prev[yesKey] };
    });
  };

  const updateAutoFileName = (dbaVal, midVal) => {
    if (isCustomFileName) return;
    const base = sanitizeFilePart(dbaVal || midVal);
    setFileName(base ? `Patel_Processing_${base}.pdf` : 'Patel_Processing_Order_Form.pdf');
  };

  // Populates ONLY the top merchant fields (never touches Shipping Address!)
  const applyMerchantMatchTopFieldsOnly = (match) => {
    if (!match) return;
    const formattedPhone = formatPhoneNumber(match.phone || '');
    setFormData((prev) => ({
      ...prev,
      mid: match.mid || prev.mid,
      dbaName: match.store || '',
      dbaAddress: match.address || '',
      phone: formattedPhone
    }));
    setMatchedMerchantInfo(match.store || match.mid);
    updateAutoFileName(match.store, match.mid);
  };

  // Handle typing in MID field with autocomplete + exact-MID auto-fill
  const handleMidChange = (e) => {
    const val = e.target.value;
    const trimmed = val.trim().toLowerCase();

    updateField('mid', val);
    setShowMidSuggestions(trimmed.length >= 2);
    setMatchedMerchantInfo(null);

    if (trimmed.length >= 4 && merchants.length > 0) {
      const exactMatch = merchants.find(
        (m) => m.mid && m.mid.trim().toLowerCase() === trimmed
      );
      if (exactMatch) {
        applyMerchantMatchTopFieldsOnly(exactMatch);
        setShowMidSuggestions(false);
        return;
      }
    }

    updateAutoFileName(formData.dbaName, val);
  };

  const handleSelectSuggestion = (match) => {
    applyMerchantMatchTopFieldsOnly(match);
    setShowMidSuggestions(false);
    showToast(`Auto-filled merchant details for MID ${match.mid}`, 'success');
  };

  const midSuggestions = useMemo(() => {
    const q = (formData.mid || '').trim().toLowerCase();
    if (q.length < 2 || merchants.length === 0) return [];
    return merchants
      .filter(
        (m) =>
          (m.mid && m.mid.toLowerCase().includes(q)) ||
          (m.store && m.store.toLowerCase().includes(q))
      )
      .slice(0, 15);
  }, [formData.mid, merchants]);

  const handleResetForm = () => {
    setFormData(getDefaultPatelFormState());
    setMatchedMerchantInfo(null);
    if (!isCustomFileName) {
      setFileName('Patel_Processing_Order_Form.pdf');
    }
    showToast('Form cleared.', 'info');
  };

  const handleGeneratePdf = async () => {
    setIsGenerating(true);
    try {
      const result = await saveOrDownloadPatelProcessingPdf({
        formData,
        fileName: fileName.trim() || 'Patel_Processing_Order_Form.pdf',
        dirHandle: directoryHandle
      });

      if (result.method === 'direct-folder') {
        showToast(`PDF saved directly to "${savedFolderName}" as "${result.fileName}"!`, 'success');
      } else {
        showToast(`PDF saved to your Downloads folder as "${result.fileName}"!`, 'success');
      }
    } catch (err) {
      console.error('Error generating Patel Processing PDF:', err);
      showToast('Error generating PDF: ' + err.message, 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  // Multi-box splits mirrored identically to PDF output
  const [shipAddr1, shipAddr2] = useMemo(
    () => splitTextAcrossBoxes(getMeasureDoc(), formData.shipAddress, [180.02, 225.75]),
    [formData.shipAddress]
  );
  const [shipCity1, shipCity2] = useMemo(
    () => splitTextAcrossBoxes(getMeasureDoc(), formData.shipCityStateZip, [125.56, 224.36]),
    [formData.shipCityStateZip]
  );
  const [billLine1, billLine2] = useMemo(
    () => splitTextAcrossBoxes(getMeasureDoc(), formData.billingNotes, [222.38, 222.38]),
    [formData.billingNotes]
  );
  const [note1, note2, note3] = useMemo(
    () => splitTextAcrossBoxes(getMeasureDoc(), formData.note, [434.92, 434.92, 434.92]),
    [formData.note]
  );

  // Percentage helpers for exact 612 x 792 Letter coordinate mapping in preview
  const px = (pt) => `${(pt / 612) * 100}%`;
  const py = (pt) => `${(pt / 792) * 100}%`;

  const renderPreviewInputBox = (x, yTop, w, h, value) => (
    <div
      className="patel-tpl-box"
      style={{ left: px(x), top: py(yTop), width: px(w), height: py(h) }}
      title={value || ''}
    >
      <span>{value}</span>
    </div>
  );

  const renderPreviewCheckbox = (x, yTop, checked, onClick, title) => (
    <button
      type="button"
      className={`patel-tpl-cb ${checked ? 'checked' : ''}`}
      style={{ left: px(x), top: py(yTop), width: px(15.91), height: py(15.91) }}
      onClick={onClick}
      title={title}
      aria-label={title}
    >
      {checked ? '\u2713' : ''}
    </button>
  );

  const renderPreviewLabel = (x, yTop, text, className = 'patel-tpl-lbl') => (
    <div className={className} style={{ left: px(x), top: py(yTop) }}>
      {text}
    </div>
  );

  return (
    <div className="tool-detail-section">
      <div className="tool-detail-header">
        <div className="tool-detail-header-top">
          <h2 className="tool-detail-heading">Patel Processing PDF Generator</h2>
          <div className="d-flex align-items-center gap-2">
            <button
              type="button"
              className="btn-tools-settings"
              onClick={handleResetForm}
              title="Clear all form fields"
            >
              <i className="bi bi-arrow-counterclockwise me-1"></i>
              <span>Clear Form</span>
            </button>
            <button
              type="button"
              className="btn-tools-settings"
              onClick={onOpenFolderSettings}
              title={savedFolderName ? `Saving to: ${savedFolderName}` : 'Configure Save Folder'}
            >
              <i className="bi bi-gear-fill me-1"></i>
              <span className="settings-btn-label">Folder Settings</span>
              {savedFolderName && (
                <span className="settings-folder-chip">{savedFolderName}</span>
              )}
            </button>
          </div>
        </div>
      </div>

      <div className="tool-generator-grid patel-generator-grid">
        {/* Left Column: Editable Form Controls */}
        <div className="tool-form-card patel-form-scroll">
          {/* 1. Merchant & Order Details */}
          <div className="patel-section-card mb-3">
            <div className="patel-section-card-title">
              <span className="form-step-badge">1</span>
              <span>Order &amp; Merchant Information</span>
            </div>

            <div className="patel-field-grid-2">
              <div className="form-group">
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <label htmlFor="patel-order-date" className="patel-input-label m-0">
                    Order Date
                  </label>
                  <button
                    type="button"
                    className="quick-chip-btn"
                    onClick={() => updateField('orderDate', getTodayUsDate())}
                  >
                    Today
                  </button>
                </div>
                <div className="corvia-date-input-row">
                  <input
                    id="patel-order-date"
                    type="text"
                    className="tool-input"
                    value={formData.orderDate}
                    onChange={(e) => updateField('orderDate', e.target.value)}
                  />
                  <button
                    type="button"
                    className="corvia-calendar-btn"
                    onClick={() => {
                      if (datePickerRef.current?.showPicker) {
                        datePickerRef.current.showPicker();
                      } else if (datePickerRef.current) {
                        datePickerRef.current.click();
                      }
                    }}
                    title="Pick date from calendar"
                    aria-label="Pick date from calendar"
                  >
                    <i className="bi bi-calendar3"></i>
                  </button>
                  <input
                    ref={datePickerRef}
                    type="date"
                    className="corvia-hidden-date-picker"
                    onChange={(e) => {
                      if (e.target.value) updateField('orderDate', formatIsoDateToUs(e.target.value));
                    }}
                    tabIndex={-1}
                    aria-hidden="true"
                  />
                </div>
              </div>

              {/* MID with Automatic Merchant Lookup */}
              <div className="form-group" ref={midWrapRef} style={{ position: 'relative' }}>
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <label htmlFor="patel-mid-input" className="patel-input-label m-0">
                    MID
                  </label>
                  {isLoadingMerchants ? (
                    <span className="patel-mid-status">Loading MIDs...</span>
                  ) : matchedMerchantInfo ? (
                    <span className="patel-mid-status matched">
                      <i className="bi bi-check-circle-fill me-1"></i>Matched
                    </span>
                  ) : null}
                </div>
                <input
                  id="patel-mid-input"
                  type="text"
                  className="tool-input"
                  autoComplete="off"
                  value={formData.mid}
                  onChange={handleMidChange}
                  onFocus={() => {
                    if ((formData.mid || '').trim().length >= 2 && midSuggestions.length > 0) {
                      setShowMidSuggestions(true);
                    }
                  }}
                  placeholder="Enter or search MID / DBA..."
                />

                {showMidSuggestions && midSuggestions.length > 0 && (
                  <div className="patel-mid-suggestions" role="listbox">
                    {midSuggestions.map((m, idx) => (
                      <button
                        key={`${m.mid}-${idx}`}
                        type="button"
                        className="patel-mid-suggestion-item"
                        onClick={() => handleSelectSuggestion(m)}
                      >
                        <div className="patel-mid-sug-top">
                          <strong>{m.store || 'Unknown Store'}</strong>
                          <span className="patel-mid-sug-code">{m.mid}</span>
                        </div>
                        {(m.address || m.phone) && (
                          <div className="patel-mid-sug-sub">
                            {m.address ? <span>{m.address}</span> : null}
                            {m.phone ? <span>{formatPhoneNumber(m.phone)}</span> : null}
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="form-group mt-2">
              <label htmlFor="patel-dba-name" className="patel-input-label">DBA Name</label>
              <input
                id="patel-dba-name"
                type="text"
                className="tool-input"
                value={formData.dbaName}
                onChange={(e) => {
                  updateField('dbaName', e.target.value);
                  updateAutoFileName(e.target.value, formData.mid);
                }}
              />
            </div>

            <div className="form-group mt-2">
              <label htmlFor="patel-dba-address" className="patel-input-label">DBA Address</label>
              <input
                id="patel-dba-address"
                type="text"
                className="tool-input"
                value={formData.dbaAddress}
                onChange={(e) => updateField('dbaAddress', e.target.value)}
              />
            </div>

            <div className="patel-field-grid-2 mt-2">
              <div className="form-group">
                <label htmlFor="patel-phone" className="patel-input-label">Phone #</label>
                <input
                  id="patel-phone"
                  type="text"
                  className="tool-input"
                  value={formData.phone}
                  onChange={(e) => updateField('phone', e.target.value)}
                />
              </div>
              <div className="form-group">
                <label htmlFor="patel-email" className="patel-input-label">Email</label>
                <input
                  id="patel-email"
                  type="text"
                  className="tool-input"
                  value={formData.email}
                  onChange={(e) => updateField('email', e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* 2. Vars Sheet Details */}
          <div className="patel-section-card mb-3">
            <div className="patel-section-card-title justify-content-between">
              <div className="d-flex align-items-center gap-2">
                <span className="form-step-badge">2</span>
                <span>Vars Sheet Details</span>
              </div>
              <div className="d-flex align-items-center gap-3">
                <label className="patel-inline-checkbox">
                  <input
                    type="checkbox"
                    checked={formData.isReplacement}
                    onChange={() => toggleCheckbox('isReplacement')}
                  />
                  <span>Replacement</span>
                </label>
                <label className="patel-inline-checkbox">
                  <input
                    type="checkbox"
                    checked={formData.isRefurbished}
                    onChange={() => toggleCheckbox('isRefurbished')}
                  />
                  <span>Refurbished</span>
                </label>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="patel-equipment-detail" className="patel-input-label">Equipment Detail</label>
              <input
                id="patel-equipment-detail"
                type="text"
                className="tool-input"
                value={formData.equipmentDetail}
                onChange={(e) => updateField('equipmentDetail', e.target.value)}
              />
            </div>

            <div className="patel-field-grid-3 mt-2">
              <div className="form-group">
                <label htmlFor="patel-tid" className="patel-input-label">TID</label>
                <input
                  id="patel-tid"
                  type="text"
                  className="tool-input"
                  value={formData.tid}
                  onChange={(e) => updateField('tid', e.target.value)}
                />
              </div>
              <div className="form-group">
                <label htmlFor="patel-dlid" className="patel-input-label">DLID</label>
                <input
                  id="patel-dlid"
                  type="text"
                  className="tool-input"
                  value={formData.dlid}
                  onChange={(e) => updateField('dlid', e.target.value)}
                />
              </div>
              <div className="form-group">
                <label htmlFor="patel-reset-key" className="patel-input-label">Reset Key</label>
                <input
                  id="patel-reset-key"
                  type="text"
                  className="tool-input"
                  value={formData.resetKey}
                  onChange={(e) => updateField('resetKey', e.target.value)}
                />
              </div>
            </div>

            <div className="patel-field-grid-2 mt-2">
              <div className="form-group">
                <label htmlFor="patel-tpn" className="patel-input-label">TPN</label>
                <input
                  id="patel-tpn"
                  type="text"
                  className="tool-input"
                  value={formData.tpn}
                  onChange={(e) => updateField('tpn', e.target.value)}
                />
              </div>
              <div className="form-group">
                <label htmlFor="patel-epi" className="patel-input-label">EPI</label>
                <input
                  id="patel-epi"
                  type="text"
                  className="tool-input"
                  value={formData.epi}
                  onChange={(e) => updateField('epi', e.target.value)}
                />
              </div>
              <div className="form-group">
                <label htmlFor="patel-cash-discount" className="patel-input-label">Cash Discount</label>
                <input
                  id="patel-cash-discount"
                  type="text"
                  className="tool-input"
                  value={formData.cashDiscount}
                  onChange={(e) => updateField('cashDiscount', e.target.value)}
                />
              </div>
              <div className="form-group">
                <label htmlFor="patel-dual-pricing" className="patel-input-label">Dual Pricing</label>
                <input
                  id="patel-dual-pricing"
                  type="text"
                  className="tool-input"
                  value={formData.dualPricing}
                  onChange={(e) => updateField('dualPricing', e.target.value)}
                />
              </div>
              <div className="form-group">
                <label htmlFor="patel-auto-close" className="patel-input-label">Auto-Close</label>
                <input
                  id="patel-auto-close"
                  type="text"
                  className="tool-input"
                  value={formData.autoClose}
                  onChange={(e) => updateField('autoClose', e.target.value)}
                />
              </div>
              <div className="form-group">
                <label htmlFor="patel-next-day-funding" className="patel-input-label">Next Day Funding</label>
                <input
                  id="patel-next-day-funding"
                  type="text"
                  className="tool-input"
                  value={formData.nextDayFunding}
                  onChange={(e) => updateField('nextDayFunding', e.target.value)}
                />
              </div>
            </div>

            <div className="form-group mt-2">
              <label htmlFor="patel-sn" className="patel-input-label">S.N</label>
              <input
                id="patel-sn"
                type="text"
                className="tool-input"
                value={formData.sn}
                onChange={(e) => updateField('sn', e.target.value)}
              />
            </div>

            <div className="patel-field-grid-2 mt-2">
              <div className="form-group">
                <label htmlFor="patel-firmware" className="patel-input-label">Firmware</label>
                <input
                  id="patel-firmware"
                  type="text"
                  className="tool-input"
                  value={formData.firmware}
                  onChange={(e) => updateField('firmware', e.target.value)}
                />
              </div>
              <div className="form-group">
                <label htmlFor="patel-broad-pos" className="patel-input-label">Broad POS</label>
                <input
                  id="patel-broad-pos"
                  type="text"
                  className="tool-input"
                  value={formData.broadPos}
                  onChange={(e) => updateField('broadPos', e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* 3. Sign-Off & Notes */}
          <div className="patel-section-card mb-3">
            <div className="patel-section-card-title">
              <span className="form-step-badge">3</span>
              <span>Sign-Off &amp; Notes</span>
            </div>

            <div className="patel-field-grid-2">
              <div className="form-group">
                <label htmlFor="patel-order-by" className="patel-input-label">Order By</label>
                <input
                  id="patel-order-by"
                  type="text"
                  className="tool-input"
                  value={formData.orderBy}
                  onChange={(e) => updateField('orderBy', e.target.value)}
                />
              </div>
              <div className="form-group">
                <label htmlFor="patel-var-created-by" className="patel-input-label">VAR Created By</label>
                <input
                  id="patel-var-created-by"
                  type="text"
                  className="tool-input"
                  value={formData.varCreatedBy}
                  onChange={(e) => updateField('varCreatedBy', e.target.value)}
                />
              </div>
              <div className="form-group">
                <label htmlFor="patel-programmed-by" className="patel-input-label">Programmed By</label>
                <input
                  id="patel-programmed-by"
                  type="text"
                  className="tool-input"
                  value={formData.programmedBy}
                  onChange={(e) => updateField('programmedBy', e.target.value)}
                />
              </div>
              <div className="form-group">
                <label htmlFor="patel-downloaded-by" className="patel-input-label">Downloaded By</label>
                <input
                  id="patel-downloaded-by"
                  type="text"
                  className="tool-input"
                  value={formData.downloadedBy}
                  onChange={(e) => updateField('downloadedBy', e.target.value)}
                />
              </div>
            </div>

            <div className="form-group mt-2">
              <label htmlFor="patel-note" className="patel-input-label">Note</label>
              <textarea
                id="patel-note"
                rows="3"
                className="tool-textarea"
                value={formData.note}
                onChange={(e) => updateField('note', e.target.value)}
              />
            </div>
          </div>

          {/* 4. Output File Name & Generate Button */}
          <div className="form-group mb-3">
            <label htmlFor="patel-filename-input" className="form-label-header">
              <span className="form-step-badge">4</span>
              <span>PDF File Name</span>
            </label>
            <input
              type="text"
              id="patel-filename-input"
              className="tool-input"
              value={fileName}
              onChange={(e) => {
                setIsCustomFileName(true);
                setFileName(e.target.value);
              }}
              placeholder="Patel_Processing_Order_Form.pdf"
            />
          </div>

          <div className="tool-actions-bar">
            <button
              type="button"
              className="btn-tool-primary btn-sm"
              onClick={handleGeneratePdf}
              disabled={isGenerating}
            >
              {isGenerating ? (
                <>
                  <span className="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true"></span>
                  Generating PDF...
                </>
              ) : (
                <>
                  <i className="bi bi-file-earmark-pdf-fill me-1"></i>
                  Generate PDF
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right Column: Live 1:1 Template Preview */}
        <div className="tool-preview-card pdf-preview-card-wrap">
          <div className="preview-header">
            <div className="d-flex align-items-center gap-2">
              <i className="bi bi-file-earmark-pdf-fill" style={{ color: '#ef4444', fontSize: '1.15rem' }}></i>
              <h5 className="m-0" style={{ fontSize: '0.92rem', fontWeight: '700' }}>PDF Document Preview</h5>
              <span className="preview-proc-badge">PATEL PROCESSING</span>
            </div>
          </div>

          <div className="pdf-sheet-canvas">
            <div className="patel-sheet-paper" aria-label="Patel Processing Order Form Live Preview">
              {/* Header Logo */}
              <img
                src={patelLogo}
                alt="Patel Processing Logo"
                className="patel-tpl-logo"
              />

              {/* ORDER FORM Title */}
              <div className="patel-tpl-title">ORDER FORM</div>

              {/* Top Section */}
              {renderPreviewLabel(381.0, 97.6, 'ORDER DATE:')}
              {renderPreviewInputBox(442.06, 95.04, 97.64, 14.15, formData.orderDate)}

              {renderPreviewLabel(72.0, 115.6, 'DBA NAME:')}
              {renderPreviewInputBox(124.63, 113.02, 415.31, 14.5, formData.dbaName)}

              {renderPreviewLabel(72.0, 134.8, 'MID:')}
              {renderPreviewInputBox(93.44, 132.39, 447.43, 14.15, formData.mid)}

              {renderPreviewLabel(72.0, 154.0, 'DBA ADDRESS:')}
              {renderPreviewInputBox(138.12, 151.59, 402.39, 14.15, formData.dbaAddress)}

              {renderPreviewLabel(72.0, 173.4, 'PHONE #:')}
              {renderPreviewInputBox(115.02, 171.08, 125.56, 14.15, formData.phone)}
              {renderPreviewLabel(244.5, 173.5, 'EMAIL:')}
              {renderPreviewInputBox(277.58, 171.49, 262.41, 14.14, formData.email)}

              {/* Shipping & Billing Outer Table Box */}
              <div
                className="patel-tpl-hdr-bar"
                style={{ left: px(72.0), top: py(192.24), width: px(233.76), height: py(12.96) }}
              >
                <span>SHIPPING ADDRESS</span>
              </div>
              <div
                className="patel-tpl-hdr-bar"
                style={{ left: px(305.76), top: py(192.24), width: px(233.76), height: py(12.96) }}
              >
                <span>BILLING INFORMATION</span>
              </div>
              <div
                className="patel-tpl-col-box"
                style={{ left: px(72.0), top: py(205.2), width: px(233.76), height: py(147.24) }}
              />
              <div
                className="patel-tpl-col-box"
                style={{ left: px(305.76), top: py(205.2), width: px(233.76), height: py(147.24) }}
              />

              {/* Left Column: Shipping Address */}
              {renderPreviewCheckbox(89.37, 216.44, formData.shipSameAsDba, () => toggleCheckbox('shipSameAsDba'), 'Toggle Same as DBA Address')}
              {renderPreviewLabel(110.2, 219.5, 'SAME AS DBA ADDRESS')}
              {renderPreviewLabel(227.2, 219.5, 'IF DIFFERENT:')}

              {renderPreviewLabel(77.64, 241.0, 'NAME:')}
              {renderPreviewInputBox(106.93, 238.89, 195.15, 14.14, formData.shipName)}

              {renderPreviewLabel(77.64, 263.4, 'ADDRESS:')}
              {renderPreviewInputBox(122.94, 261.2, 180.02, 14.15, shipAddr1)}
              {renderPreviewInputBox(77.38, 278.66, 225.75, 14.14, shipAddr2)}

              {renderPreviewLabel(77.64, 297.2, 'CITY, STATE, ZIP CODE:')}
              {renderPreviewInputBox(177.57, 295.07, 125.56, 14.15, shipCity1)}
              {renderPreviewInputBox(78.43, 312.17, 224.36, 14.15, shipCity2)}

              {renderPreviewLabel(77.64, 331.2, 'PHONE #:')}
              {renderPreviewInputBox(119.97, 328.93, 181.77, 14.14, formData.shipPhone)}

              {/* Right Column: Billing Information */}
              {renderPreviewLabel(311.4, 218.2, 'AGENT NAME:')}
              {renderPreviewInputBox(373.58, 215.82, 160.12, 14.15, formData.agentName)}

              {renderPreviewLabel(311.4, 240.0, 'INVOICE TO AGENT:')}
              {renderPreviewCheckbox(426.49, 236.93, formData.invoiceAgentYes, () => toggleYesNo('invoiceAgentYes', 'invoiceAgentNo', 'yes'), 'Invoice to Agent: YES')}
              {renderPreviewLabel(447.0, 240.0, 'YES')}
              {renderPreviewCheckbox(478.86, 236.59, formData.invoiceAgentNo, () => toggleYesNo('invoiceAgentYes', 'invoiceAgentNo', 'no'), 'Invoice to Agent: NO')}
              {renderPreviewLabel(499.5, 240.0, 'NO')}

              {renderPreviewLabel(311.4, 262.0, 'INVOICE TO MERCHANT:')}
              {renderPreviewCheckbox(426.14, 258.93, formData.invoiceMerchantYes, () => toggleYesNo('invoiceMerchantYes', 'invoiceMerchantNo', 'yes'), 'Invoice to Merchant: YES')}
              {renderPreviewLabel(447.0, 262.0, 'YES')}
              {renderPreviewCheckbox(478.51, 259.28, formData.invoiceMerchantNo, () => toggleYesNo('invoiceMerchantYes', 'invoiceMerchantNo', 'no'), 'Invoice to Merchant: NO')}
              {renderPreviewLabel(499.5, 262.0, 'NO')}

              {renderPreviewLabel(311.4, 284.0, 'IN-HOUSE ACCOUNT:')}
              {renderPreviewCheckbox(406.94, 280.57, formData.inHouseYes, () => toggleYesNo('inHouseYes', 'inHouseNo', 'yes'), 'In-House Account: YES')}
              {renderPreviewLabel(428.0, 284.0, 'YES')}
              {renderPreviewCheckbox(461.05, 280.57, formData.inHouseNo, () => toggleYesNo('inHouseYes', 'inHouseNo', 'no'), 'In-House Account: NO')}
              {renderPreviewLabel(481.5, 284.0, 'NO')}

              {renderPreviewInputBox(311.79, 302.6, 222.38, 14.15, billLine1)}
              {renderPreviewInputBox(312.08, 322.38, 222.38, 14.15, billLine2)}

              {/* VARS SHEET DETAILS Section */}
              {renderPreviewLabel(72.44, 362.0, 'VARS SHEET DETAILS', 'patel-tpl-section-title')}

              {renderPreviewCheckbox(71.76, 382.88, formData.isReplacement, () => toggleCheckbox('isReplacement'), 'Toggle Replacement')}
              {renderPreviewLabel(97.16, 386.4, 'REPLACEMENT:')}
              {renderPreviewCheckbox(181.72, 382.59, formData.isRefurbished, () => toggleCheckbox('isRefurbished'), 'Toggle Refurbished')}
              {renderPreviewLabel(208.29, 386.4, 'REFURBISHED:')}

              {renderPreviewLabel(72.0, 407.6, 'EQUIPMENT DETAIL:')}
              {renderPreviewInputBox(161.51, 405.08, 378.31, 14.49, formData.equipmentDetail)}

              {renderPreviewLabel(72.0, 428.3, 'TID:')}
              {renderPreviewInputBox(90.29, 425.68, 104.97, 14.5, formData.tid)}
              {renderPreviewLabel(200.5, 428.3, 'DLID:')}
              {renderPreviewInputBox(225.92, 425.68, 150.0, 14.5, formData.dlid)}
              {renderPreviewLabel(380.2, 428.3, 'RESET KEY:')}
              {renderPreviewInputBox(430.08, 425.62, 108.81, 14.49, formData.resetKey)}

              {renderPreviewLabel(72.0, 449.0, 'TPN:')}
              {renderPreviewInputBox(93.61, 446.27, 180.02, 14.49, formData.tpn)}
              {renderPreviewLabel(280.6, 449.0, 'EPI:')}
              {renderPreviewInputBox(300.1, 446.27, 180.02, 14.49, formData.epi)}

              {renderPreviewLabel(72.0, 469.7, 'CASH DICSOUNT:')}
              {renderPreviewInputBox(147.2, 466.87, 170.6, 14.49, formData.cashDiscount)}
              {renderPreviewLabel(321.7, 469.7, 'DUAL PRICING:')}
              {renderPreviewInputBox(386.15, 467.22, 152.09, 14.5, formData.dualPricing)}

              {renderPreviewLabel(72.0, 490.4, 'AUTO-CLOSE:')}
              {renderPreviewInputBox(131.31, 488.16, 183.16, 14.5, formData.autoClose)}
              {renderPreviewLabel(320.0, 490.4, 'NEXT DAY FUNDING:')}
              {renderPreviewInputBox(409.89, 488.51, 128.36, 14.49, formData.nextDayFunding)}

              {renderPreviewLabel(72.0, 511.1, 'S.N:')}
              {renderPreviewInputBox(90.12, 508.41, 448.12, 14.49, formData.sn)}

              {renderPreviewLabel(72.0, 531.2, 'FIRMWARE:')}
              {renderPreviewInputBox(123.98, 528.31, 194.34, 14.5, formData.firmware)}
              {renderPreviewLabel(320.81, 531.2, 'BROAD POS:')}
              {renderPreviewInputBox(379.87, 528.31, 158.38, 14.5, formData.broadPos)}

              {/* Bottom Sign-Off & Notes */}
              {renderPreviewLabel(72.0, 594.0, 'ORDER BY:')}
              {renderPreviewInputBox(120.49, 591.5, 415.66, 14.49, formData.orderBy)}

              {renderPreviewLabel(72.0, 613.8, 'VAR CREATED BY:')}
              {renderPreviewInputBox(151.56, 611.04, 384.59, 14.49, formData.varCreatedBy)}

              {renderPreviewLabel(72.0, 635.2, 'PROGRAMMED BY:')}
              {renderPreviewInputBox(154.18, 632.69, 381.45, 14.5, formData.programmedBy)}

              {renderPreviewLabel(72.0, 655.6, 'DOWNLOADED BY:')}
              {renderPreviewInputBox(155.75, 652.94, 379.35, 14.49, formData.downloadedBy)}

              {renderPreviewLabel(73.6, 678.0, 'NOTE:')}
              {renderPreviewInputBox(101.23, 675.08, 434.92, 14.49, note1)}
              {renderPreviewInputBox(101.67, 695.44, 434.92, 14.49, note2)}
              {renderPreviewInputBox(101.67, 715.81, 434.92, 14.49, note3)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
