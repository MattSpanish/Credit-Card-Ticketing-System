import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  formatPhoneNumber,
  loadMerchantDatabase,
  parseMerchantAddressParts
} from './merchantDatabase';
import {
  BUYPASS_NETWORK,
  BUYPASS_SUPPORT_PHONE,
  BUYPASS_EQUIPMENT_OPTIONS,
  getVisibleBuypassEntitlements,
  getDefaultBuypassFormState,
  saveOrDownloadBuypassPdf
} from './buypassPdfGenerator';

function sanitizeFilePart(value) {
  return (value || '')
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '_')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '');
}

export default function BuypassTool({
  directoryHandle,
  savedFolderName,
  onOpenFolderSettings,
  showToast
}) {
  const [formData, setFormData] = useState(() => getDefaultBuypassFormState());
  const [fileName, setFileName] = useState('Buypass_VAR_Profile.pdf');
  const [isCustomFileName, setIsCustomFileName] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  // Merchant database autocomplete state for MID lookup
  const [merchants, setMerchants] = useState([]);
  const [isLoadingMerchants, setIsLoadingMerchants] = useState(false);
  const [showMidSuggestions, setShowMidSuggestions] = useState(false);
  const [matchedMerchantInfo, setMatchedMerchantInfo] = useState(null);

  const midWrapRef = useRef(null);

  // Load merchant CSV database once on mount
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

  // Close suggestions dropdown on outside click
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

  const toggleEbt = () => {
    setFormData((prev) => ({
      ...prev,
      includeEbt: !prev.includeEbt
    }));
  };

  const handleSelectEquipmentType = (equipmentOption) => {
    updateField('equipment', equipmentOption);
  };

  const updateAutoFileName = (merchantNameVal, midVal) => {
    if (isCustomFileName) return;
    const base = sanitizeFilePart(merchantNameVal || midVal);
    setFileName(base ? `Buypass_${base}.pdf` : 'Buypass_VAR_Profile.pdf');
  };

  // Auto-populates Merchant Information fields when a MID match is found/selected
  const applyMerchantMatch = (match) => {
    if (!match) return;
    const addr = parseMerchantAddressParts(match.address, match.state, match.zip);
    const formattedPhone = formatPhoneNumber(match.phone || '');

    setFormData((prev) => ({
      ...prev,
      merchantId: match.mid || prev.merchantId,
      merchantName: match.store || '',
      merchantAddress: addr.street || '',
      merchantCity: addr.city || '',
      merchantState: addr.state || '',
      merchantZip: addr.zip || '',
      telephone: formattedPhone
    }));

    setMatchedMerchantInfo(match.store || match.mid);
    updateAutoFileName(match.store, match.mid);
  };

  // Search by typing in Merchant ID (MID) — supports partial MID/DBA suggestions and exact MID match
  const handleMidChange = (e) => {
    const val = e.target.value;
    const trimmed = val.trim().toLowerCase();

    updateField('merchantId', val);
    setShowMidSuggestions(trimmed.length >= 2);
    setMatchedMerchantInfo(null);

    if (trimmed.length >= 4 && merchants.length > 0) {
      const exactMatch = merchants.find(
        (m) => m.mid && m.mid.trim().toLowerCase() === trimmed
      );
      if (exactMatch) {
        applyMerchantMatch(exactMatch);
        setShowMidSuggestions(false);
        return;
      }
    }

    updateAutoFileName(formData.merchantName, val);
  };

  const handleSelectSuggestion = (match) => {
    applyMerchantMatch(match);
    setShowMidSuggestions(false);
    showToast(`Auto-filled merchant details for MID ${match.mid}`, 'success');
  };

  const midSuggestions = useMemo(() => {
    const q = (formData.merchantId || '').trim().toLowerCase();
    if (q.length < 2 || merchants.length === 0) return [];
    return merchants
      .filter(
        (m) =>
          (m.mid && m.mid.toLowerCase().includes(q)) ||
          (m.store && m.store.toLowerCase().includes(q))
      )
      .slice(0, 15);
  }, [formData.merchantId, merchants]);

  const visibleEntitlements = useMemo(
    () => getVisibleBuypassEntitlements(Boolean(formData.includeEbt)),
    [formData.includeEbt]
  );

  const handleResetForm = () => {
    setFormData(getDefaultBuypassFormState());
    setMatchedMerchantInfo(null);
    if (!isCustomFileName) {
      setFileName('Buypass_VAR_Profile.pdf');
    }
    showToast('Form cleared.', 'info');
  };

  const handleGeneratePdf = async () => {
    if (!formData.equipment || !formData.equipment.trim()) {
      showToast('Please select an Equipment Type before generating the PDF.', 'error');
      const selectEl = document.getElementById('buypass-equipment-select');
      if (selectEl) selectEl.focus();
      return;
    }

    setIsGenerating(true);
    try {
      const result = await saveOrDownloadBuypassPdf({
        formData,
        fileName: fileName.trim() || 'Buypass_VAR_Profile.pdf',
        dirHandle: directoryHandle
      });

      if (result.method === 'direct-folder') {
        showToast(`PDF saved directly to "${savedFolderName}" as "${result.fileName}"!`, 'success');
      } else {
        showToast(`PDF saved to your Downloads folder as "${result.fileName}"!`, 'success');
      }
    } catch (err) {
      console.error('Error generating Buypass PDF:', err);
      showToast('Error generating PDF: ' + err.message, 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  // Exact percentage helpers matching 612 x 792 Letter page in buypassPdfGenerator.js
  const px = (pt) => `${(pt / 612) * 100}%`;
  const py = (pt) => `${(pt / 792) * 100}%`;

  const renderPreviewTableSection = ({
    startY,
    title,
    rows,
    rowH = 17.5,
    lastRowH = null,
    isEntitlements = false
  }) => {
    const headerH = 18.0;
    const totalDataH = rows.reduce((sum, _, idx) => {
      const h = idx === rows.length - 1 && lastRowH ? lastRowH : rowH;
      return sum + h;
    }, 0);
    const totalH = headerH + totalDataH;

    return (
      <div
        className="buypass-tpl-table"
        style={{
          left: px(72.0),
          top: py(startY),
          width: px(476.0),
          height: py(totalH)
        }}
      >
        {/* Header Row */}
        <div
          className="buypass-tpl-table-header"
          style={{ height: `${(headerH / totalH) * 100}%` }}
        >
          <span>{title}</span>
        </div>

        {/* Data Rows */}
        {rows.map((row, idx) => {
          const h = idx === rows.length - 1 && lastRowH ? lastRowH : rowH;
          const heightPct = `${(h / totalH) * 100}%`;

          if (isEntitlements) {
            return (
              <div key={row.id} className="buypass-tpl-row" style={{ height: heightPct }}>
                <div className="buypass-tpl-cell-left buypass-tpl-ent-check">
                  <svg className="buypass-tpl-check-svg" viewBox="0 0 16 14" aria-hidden="true">
                    <path
                      d="M2.2 7.4 L5.5 11.4 L13.8 2.2"
                      fill="none"
                      stroke="#000000"
                      strokeWidth="2.1"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
                <div className="buypass-tpl-cell-right buypass-tpl-ent-label">
                  {row.label}
                </div>
              </div>
            );
          }

          return (
            <div key={row.label} className="buypass-tpl-row" style={{ height: heightPct }}>
              <div className="buypass-tpl-cell-left">{row.label}</div>
              <div className="buypass-tpl-cell-right">{row.value || ''}</div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="tool-detail-section">
      <div className="tool-detail-header">
        <div className="tool-detail-header-top">
          <h2 className="tool-detail-heading">Buypass PDF</h2>
          <div className="d-flex align-items-center gap-2">
            <button
              type="button"
              className="btn-tools-settings"
              onClick={handleResetForm}
              title="Clear all editable fields"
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
        {/* Left Column: Form Controls */}
        <div className="tool-form-card patel-form-scroll">
          {/* 1. Select Equipment Type Dropdown */}
          <div className="form-group mb-3">
            <label htmlFor="buypass-equipment-select" className="form-label-header">
              <span className="form-step-badge">1</span>
              <span>Select Equipment Type</span>
            </label>
            <select
              id="buypass-equipment-select"
              className="tool-input buypass-equipment-select"
              value={formData.equipment}
              onChange={(e) => handleSelectEquipmentType(e.target.value)}
            >
              <option value="">-- Select Equipment Type --</option>
              {BUYPASS_EQUIPMENT_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>

          {/* 2. Merchant Information */}
          <div className="patel-section-card mb-3">
            <div className="patel-section-card-title">
              <span className="form-step-badge">2</span>
              <span>Merchant Information</span>
            </div>

            {/* Merchant ID (MID) with live search/autocomplete */}
            <div className="mb-2" ref={midWrapRef} style={{ position: 'relative' }}>
              <div className="d-flex align-items-center justify-content-between mb-1">
                <label htmlFor="buypass-mid-input" className="patel-input-label m-0">
                  Merchant ID (MID)
                </label>
                {isLoadingMerchants ? (
                  <span className="patel-mid-status">Loading MIDs...</span>
                ) : matchedMerchantInfo ? (
                  <span className="patel-mid-status matched">
                    <i className="bi bi-check-circle-fill me-1"></i>
                    Matched: {matchedMerchantInfo}
                  </span>
                ) : (
                  merchants.length > 0 && (
                    <span className="patel-mid-status">{merchants.length} merchants ready</span>
                  )
                )}
              </div>

              <input
                id="buypass-mid-input"
                type="text"
                className="tool-input"
                value={formData.merchantId}
                onChange={handleMidChange}
                onFocus={() => {
                  if ((formData.merchantId || '').trim().length >= 2) {
                    setShowMidSuggestions(true);
                  }
                }}
                autoComplete="off"
              />

              {showMidSuggestions && midSuggestions.length > 0 && (
                <div className="patel-mid-suggestions" role="listbox">
                  {midSuggestions.map((m) => (
                    <button
                      key={`${m.mid}-${m.store}`}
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
                          {m.address && <span>{m.address}</span>}
                          {m.phone && <span>{formatPhoneNumber(m.phone)}</span>}
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="mb-2">
              <label htmlFor="buypass-merchant-name" className="patel-input-label">
                Merchant Name
              </label>
              <input
                id="buypass-merchant-name"
                type="text"
                className="tool-input"
                value={formData.merchantName}
                onChange={(e) => {
                  const val = e.target.value;
                  updateField('merchantName', val);
                  updateAutoFileName(val, formData.merchantId);
                }}
              />
            </div>

            <div className="mb-2">
              <label htmlFor="buypass-merchant-address" className="patel-input-label">
                Merchant Address
              </label>
              <input
                id="buypass-merchant-address"
                type="text"
                className="tool-input"
                value={formData.merchantAddress}
                onChange={(e) => updateField('merchantAddress', e.target.value)}
              />
            </div>

            <div className="patel-field-grid-3 mb-2">
              <div>
                <label htmlFor="buypass-merchant-city" className="patel-input-label">
                  Merchant City
                </label>
                <input
                  id="buypass-merchant-city"
                  type="text"
                  className="tool-input"
                  value={formData.merchantCity}
                  onChange={(e) => updateField('merchantCity', e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="buypass-merchant-state" className="patel-input-label">
                  Merchant State
                </label>
                <input
                  id="buypass-merchant-state"
                  type="text"
                  className="tool-input"
                  value={formData.merchantState}
                  onChange={(e) => updateField('merchantState', e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="buypass-merchant-zip" className="patel-input-label">
                  Merchant Zip Code
                </label>
                <input
                  id="buypass-merchant-zip"
                  type="text"
                  className="tool-input"
                  value={formData.merchantZip}
                  onChange={(e) => updateField('merchantZip', e.target.value)}
                />
              </div>
            </div>

            <div>
              <label htmlFor="buypass-telephone" className="patel-input-label">
                Telephone
              </label>
              <input
                id="buypass-telephone"
                type="text"
                className="tool-input"
                value={formData.telephone}
                onChange={(e) => updateField('telephone', e.target.value)}
              />
            </div>
          </div>

          {/* 3. Configuration Information (Network locked & Equipment set via Step 1 dropdown) */}
          <div className="patel-section-card mb-3">
            <div className="patel-section-card-title">
              <span className="form-step-badge">3</span>
              <span>Configuration Information</span>
            </div>

            <div>
              <label htmlFor="buypass-cfg-mid" className="patel-input-label">
                BUYPASS Merchant ID (MID)
              </label>
              <input
                id="buypass-cfg-mid"
                type="text"
                className="tool-input"
                value={formData.buypassMerchantId}
                onChange={(e) => updateField('buypassMerchantId', e.target.value)}
              />
            </div>
          </div>

          {/* 4. Entitlements (Only EBT toggle; all other 9 entitlements always included) */}
          <div className="patel-section-card mb-3">
            <div className="patel-section-card-title">
              <span className="form-step-badge">4</span>
              <span>Entitlements</span>
            </div>

            <label className="buypass-ent-check-card">
              <input
                type="checkbox"
                checked={Boolean(formData.includeEbt)}
                onChange={toggleEbt}
              />
              <span>EBT</span>
            </label>
          </div>

          {/* 5. Output PDF File Name */}
          <div className="form-group mb-3">
            <label htmlFor="buypass-filename-input" className="form-label-header">
              <span className="form-step-badge">5</span>
              <span>PDF File Name</span>
            </label>
            <input
              type="text"
              id="buypass-filename-input"
              className="tool-input"
              value={fileName}
              onChange={(e) => {
                setIsCustomFileName(true);
                setFileName(e.target.value);
              }}
            />
          </div>

          {/* Generate Action */}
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

        {/* Right Column: Live Template Preview */}
        <div className="tool-preview-card pdf-preview-card-wrap">
          <div className="preview-header">
            <div className="d-flex align-items-center gap-2">
              <i className="bi bi-file-earmark-pdf-fill" style={{ color: '#ef4444', fontSize: '1.15rem' }}></i>
              <h5 className="m-0" style={{ fontSize: '0.92rem', fontWeight: '700' }}>PDF Document Preview</h5>
              <span className="preview-proc-badge">BUYPASS</span>
            </div>
          </div>

          <div className="pdf-sheet-canvas">
            <div className="buypass-sheet-paper" aria-label="Buypass VAR Profile PDF Live Preview">
              {/* Top Blue Banner */}
              <div
                className="buypass-tpl-banner"
                style={{
                  left: px(71.0),
                  top: py(35.0),
                  width: px(470.0),
                  height: py(21.0)
                }}
              >
                BUYPASS VAR PROFILE
              </div>

              {/* 1. Merchant Information */}
              {renderPreviewTableSection({
                startY: 85.0,
                title: 'Merchant Information',
                rowH: 17.5,
                lastRowH: 18.5,
                rows: [
                  { label: 'Merchant Name', value: formData.merchantName },
                  { label: 'Merchant Address', value: formData.merchantAddress },
                  { label: 'Merchant City', value: formData.merchantCity },
                  { label: 'Merchant State', value: formData.merchantState },
                  { label: 'Merchant Zip Code', value: formData.merchantZip },
                  { label: 'Telephone', value: formData.telephone },
                  { label: 'Merchant ID (MID)', value: formData.merchantId }
                ]
              })}

              {/* 2. Configuration Information (Network locked; Equipment & Buypass MID live) */}
              {renderPreviewTableSection({
                startY: 245.0,
                title: 'Configuration Information',
                rowH: 17.5,
                lastRowH: 17.5,
                rows: [
                  { label: 'Network', value: BUYPASS_NETWORK },
                  { label: 'Equipment', value: formData.equipment },
                  { label: 'BUYPASS Merchant ID (MID)', value: formData.buypassMerchantId }
                ]
              })}

              {/* 3. Support Information (Locked) */}
              {renderPreviewTableSection({
                startY: 335.0,
                title: 'Support Information',
                rowH: 19.5,
                lastRowH: 19.5,
                rows: [{ label: 'BUYPASS Support', value: BUYPASS_SUPPORT_PHONE }]
              })}

              {/* 4. Entitlements (9 default rows + dynamic EBT row below VOYAGER) */}
              {renderPreviewTableSection({
                startY: 396.0,
                title: 'Entitlements',
                rowH: 27.5,
                lastRowH: 27.5,
                isEntitlements: true,
                rows: visibleEntitlements
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
