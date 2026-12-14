import React, { useState, useRef } from 'react';
import corviaLogo from './corvia-logo.jpg';
import {
  CORVIA_CONTACTS,
  CORVIA_LOCKED_FIELDS,
  CORVIA_CHECKBOX_LEFT,
  CORVIA_CHECKBOX_RIGHT,
  getDefaultCorviaCheckboxes,
  formatIsoDateToUs,
  getTodayUsDate,
  saveOrDownloadCorviaCancellationPdf
} from './corviaCancellationPdfGenerator';

function sanitizeFilePart(value) {
  return (value || '')
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '_')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '');
}

export default function CorviaCancellationTool({
  directoryHandle,
  savedFolderName,
  onOpenFolderSettings,
  showToast
}) {
  // 1. Contact person selection ('Charles' | 'Adrienne' | '')
  const [contactPerson, setContactPerson] = useState('');

  // 2. Date (single input syncs all 4 PDF date fields)
  const [dateValue, setDateValue] = useState('');

  // 3. Merchant DBA & MID
  const [merchantDba, setMerchantDba] = useState('');
  const [mid, setMid] = useState('');

  // 4. Reason checkboxes ("Other" checked by default; all others unchecked)
  const [checkedReasons, setCheckedReasons] = useState(() => getDefaultCorviaCheckboxes());

  // 5. Output PDF filename
  const [fileName, setFileName] = useState('Corvia_Cancellation.pdf');
  const [isCustomFileName, setIsCustomFileName] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  const datePickerRef = useRef(null);

  const selectedContact = CORVIA_CONTACTS[contactPerson] || null;

  const updateAutoFileName = (nextDba) => {
    if (isCustomFileName) return;
    const clean = sanitizeFilePart(nextDba);
    setFileName(clean ? `Corvia_Cancellation_${clean}.pdf` : 'Corvia_Cancellation.pdf');
  };

  const handleSelectContact = (key) => {
    setContactPerson(key);
  };

  const handleToggleCheckbox = (id) => {
    setCheckedReasons((prev) => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  const handleMerchantDbaChange = (e) => {
    const val = e.target.value;
    setMerchantDba(val);
    updateAutoFileName(val);
  };

  const handleSetToday = () => {
    setDateValue(getTodayUsDate());
  };

  const handleNativeDatePick = (e) => {
    const iso = e.target.value;
    if (iso) {
      setDateValue(formatIsoDateToUs(iso));
    }
  };

  const handleGeneratePdf = async () => {
    if (!selectedContact) {
      showToast('Please select a PDF Contact Person (Charles or Adrienne) first.', 'error');
      const contactEl = document.getElementById('corvia-contact-charles');
      if (contactEl) contactEl.focus();
      return;
    }

    if (!dateValue.trim()) {
      showToast('Please enter the Date before generating the PDF.', 'error');
      const dateEl = document.getElementById('corvia-date-input');
      if (dateEl) dateEl.focus();
      return;
    }

    if (!merchantDba.trim()) {
      showToast('Please enter the Merchant DBA before generating the PDF.', 'error');
      const dbaEl = document.getElementById('corvia-merchant-dba');
      if (dbaEl) dbaEl.focus();
      return;
    }

    if (!mid.trim()) {
      showToast('Please enter the MID before generating the PDF.', 'error');
      const midEl = document.getElementById('corvia-mid-input');
      if (midEl) midEl.focus();
      return;
    }

    setIsGenerating(true);
    try {
      const result = await saveOrDownloadCorviaCancellationPdf({
        contactPerson,
        date: dateValue.trim(),
        merchantDba: merchantDba.trim(),
        mid: mid.trim(),
        checkedReasons,
        fileName: fileName.trim() || 'Corvia_Cancellation.pdf',
        dirHandle: directoryHandle
      });

      if (result.method === 'direct-folder') {
        showToast(`PDF saved directly to "${savedFolderName}" as "${result.fileName}"!`, 'success');
      } else {
        showToast(`PDF saved to your Downloads folder as "${result.fileName}"!`, 'success');
      }
    } catch (err) {
      console.error('Error generating Corvia Cancellation PDF:', err);
      showToast('Error generating PDF: ' + err.message, 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  const trimmedDate = dateValue.trim();

  return (
    <div className="tool-detail-section">
      <div className="tool-detail-header">
        <div className="tool-detail-header-top">
          <h2 className="tool-detail-heading">Corvia Cancellation PDF Generator</h2>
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

      <div className="tool-generator-grid">
        {/* Left Column: Form Controls */}
        <div className="tool-form-card">
          {/* 1. Select PDF Contact Person */}
          <div className="form-group mb-3">
            <label className="form-label-header">
              <span className="form-step-badge">1</span>
              <span>Select PDF Contact Person</span>
            </label>
            <div className="processor-toggle-grid">
              {Object.values(CORVIA_CONTACTS).map((person) => (
                <div
                  key={person.key}
                  className={`processor-card ${contactPerson === person.key ? 'selected' : ''}`}
                  onClick={() => handleSelectContact(person.key)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleSelectContact(person.key);
                    }
                  }}
                >
                  <div className="processor-card-radio">
                    <input
                      type="radio"
                      id={`corvia-contact-${person.key.toLowerCase()}`}
                      name="corvia-contact-person"
                      checked={contactPerson === person.key}
                      onChange={() => handleSelectContact(person.key)}
                    />
                  </div>
                  <div className="processor-card-content">
                    <div className="processor-title">{person.label}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Auto-Populated & Locked Contact Details */}
          <div className="corvia-locked-panel mb-3">
            <div className="corvia-locked-panel-header">
              <i className="bi bi-lock-fill me-1"></i>
              <span>ISO Details (Auto-Populated &amp; Locked)</span>
            </div>
            <div className="corvia-locked-grid">
              <div className="corvia-locked-field">
                <label htmlFor="corvia-iso-contact">ISO Contact Name</label>
                <input
                  id="corvia-iso-contact"
                  type="text"
                  className="tool-input corvia-input-locked"
                  value={selectedContact ? selectedContact.isoContactName : ''}
                  placeholder="Select contact above..."
                  readOnly
                  disabled
                />
              </div>
              <div className="corvia-locked-field">
                <label htmlFor="corvia-iso-email">ISO Email Address</label>
                <input
                  id="corvia-iso-email"
                  type="text"
                  className="tool-input corvia-input-locked"
                  value={selectedContact ? selectedContact.isoEmail : ''}
                  placeholder="Select contact above..."
                  readOnly
                  disabled
                />
              </div>
            </div>
          </div>

          {/* 2. Date (Auto-syncs Top Date, Close From, and Both Bottom Date Lines) */}
          <div className="form-group mb-3">
            <div className="d-flex justify-content-between align-items-center mb-1">
              <label htmlFor="corvia-date-input" className="form-label-header m-0">
                <span className="form-step-badge">2</span>
                <span>Date</span>
              </label>
              <button
                type="button"
                className="quick-chip-btn"
                onClick={handleSetToday}
                title="Fill today's date"
              >
                Use Today
              </button>
            </div>
            <div className="corvia-date-input-row">
              <input
                id="corvia-date-input"
                type="text"
                className="tool-input"
                value={dateValue}
                onChange={(e) => setDateValue(e.target.value)}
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
                onChange={handleNativeDatePick}
                tabIndex={-1}
                aria-hidden="true"
              />
            </div>
          </div>

          {/* 3. Merchant DBA & MID */}
          <div className="corvia-two-col-inputs mb-3">
            <div className="form-group">
              <label htmlFor="corvia-merchant-dba" className="form-label-header">
                <span className="form-step-badge">3</span>
                <span>Merchant DBA</span>
              </label>
              <input
                id="corvia-merchant-dba"
                type="text"
                className="tool-input"
                value={merchantDba}
                onChange={handleMerchantDbaChange}
                placeholder="Enter Merchant DBA..."
              />
            </div>

            <div className="form-group">
              <label htmlFor="corvia-mid-input" className="form-label-header">
                <span className="form-step-badge">4</span>
                <span>MID</span>
              </label>
              <input
                id="corvia-mid-input"
                type="text"
                className="tool-input"
                value={mid}
                onChange={(e) => setMid(e.target.value)}
                placeholder="Enter Merchant ID..."
              />
            </div>
          </div>

          {/* 5. Output File Name */}
          <div className="form-group mb-3">
            <label htmlFor="corvia-filename-input" className="form-label-header">
              <span className="form-step-badge">5</span>
              <span>PDF File Name</span>
            </label>
            <input
              type="text"
              id="corvia-filename-input"
              className="tool-input"
              value={fileName}
              onChange={(e) => {
                setIsCustomFileName(true);
                setFileName(e.target.value);
              }}
              placeholder="Corvia_Cancellation.pdf"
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

        {/* Right Column: Faithful Live Preview of Original Corvia Template */}
        <div className="tool-preview-card pdf-preview-card-wrap">
          <div className="preview-header">
            <div className="d-flex align-items-center gap-2">
              <i className="bi bi-file-earmark-pdf-fill" style={{ color: '#ef4444', fontSize: '1.15rem' }}></i>
              <h5 className="m-0" style={{ fontSize: '0.92rem', fontWeight: '700' }}>PDF Document Preview</h5>
              <span className="preview-proc-badge">
                {selectedContact ? selectedContact.label.toUpperCase() : 'CORVIA'}
              </span>
            </div>
          </div>

          <div className="pdf-sheet-canvas">
            <div className="corvia-sheet-paper" aria-label="Corvia Cancellation PDF Live Preview">
              {/* Top-left Corvia Logo */}
              <img
                src={corviaLogo}
                alt="Corvia Logo"
                className="corvia-tpl-logo"
              />

              {/* Main Thick Black Outer Frame */}
              <div className="corvia-tpl-frame">
                {/* Dark Header Bar */}
                <div className="corvia-tpl-title-bar">
                  CANCELLATION/SEASONAL REQUEST
                </div>

                {/* Metadata Table (7 rows) */}
                <div className="corvia-tpl-meta-table">
                  {[
                    { label: 'DATE:', value: trimmedDate },
                    { label: 'ISO Name:', value: CORVIA_LOCKED_FIELDS.isoName },
                    { label: 'ISO Contact Name:', value: selectedContact ? selectedContact.isoContactName : '' },
                    { label: 'ISO Phone Number:', value: CORVIA_LOCKED_FIELDS.isoPhoneNumber },
                    { label: 'ISO Email Address:', value: selectedContact ? selectedContact.isoEmail : '' },
                    { label: 'Merchant DBA:', value: merchantDba.trim() },
                    { label: 'MID:', value: mid.trim() }
                  ].map((row) => (
                    <div key={row.label} className="corvia-tpl-meta-row">
                      <div className="corvia-tpl-meta-label">{row.label}</div>
                      <div className="corvia-tpl-meta-value">{row.value}</div>
                    </div>
                  ))}
                </div>

                {/* Select Request Row */}
                <div className="corvia-tpl-select-req">
                  <div className="corvia-tpl-select-req-label">Select Request:</div>
                  <div className="corvia-tpl-select-req-val">Cancel Merchant</div>
                </div>

                {/* Checkboxes Grid (4 rows x 2 columns) */}
                <div className="corvia-tpl-cb-section">
                  {[0, 1, 2, 3].map((rowIdx) => {
                    const leftItem = CORVIA_CHECKBOX_LEFT[rowIdx];
                    const rightItem = CORVIA_CHECKBOX_RIGHT[rowIdx];
                    const leftChecked = Boolean(checkedReasons[leftItem.id]);
                    const rightChecked = Boolean(checkedReasons[rightItem.id]);

                    return (
                      <div key={rowIdx} className="corvia-tpl-cb-row">
                        <div
                          className="corvia-tpl-cb-group left"
                          onClick={() => handleToggleCheckbox(leftItem.id)}
                          title={`Click to toggle "${leftItem.label}"`}
                        >
                          <div className="corvia-tpl-cb-box-cell">
                            <span className="corvia-tpl-cb-inner">
                              {leftChecked ? '\u2713' : ''}
                            </span>
                          </div>
                          <div className="corvia-tpl-cb-label-cell">{leftItem.label}</div>
                        </div>

                        <div
                          className="corvia-tpl-cb-group right"
                          onClick={() => handleToggleCheckbox(rightItem.id)}
                          title={`Click to toggle "${rightItem.label}"`}
                        >
                          <div className="corvia-tpl-cb-box-cell">
                            <span className="corvia-tpl-cb-inner">
                              {rightChecked ? '\u2713' : ''}
                            </span>
                          </div>
                          <div className="corvia-tpl-cb-label-cell">{rightItem.label}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Dates Section */}
                <div className="corvia-tpl-dates-label">Dates:</div>
                <div className="corvia-tpl-dates-box">
                  <div className="corvia-tpl-dates-row">
                    <div className="corvia-tpl-dates-key">Close From:</div>
                    <div className="corvia-tpl-dates-val">{trimmedDate}</div>
                  </div>
                  <div className="corvia-tpl-dates-gray-bar" />
                  <div className="corvia-tpl-dates-row">
                    <div className="corvia-tpl-dates-key">Open:</div>
                    <div className="corvia-tpl-dates-val"></div>
                  </div>
                </div>

                {/* Signature & Date Row 1 */}
                <div className="corvia-tpl-sig-row row-1">
                  <div className="corvia-tpl-sig-col left">
                    <div className="corvia-tpl-sig-line" />
                    <div className="corvia-tpl-sig-label">Merchant Signature</div>
                  </div>
                  <div className="corvia-tpl-sig-col right">
                    <div className="corvia-tpl-sig-date-val">{trimmedDate}</div>
                    <div className="corvia-tpl-sig-line" />
                    <div className="corvia-tpl-sig-label">Date</div>
                  </div>
                </div>

                {/* Signature & Date Row 2 */}
                <div className="corvia-tpl-sig-row row-2">
                  <div className="corvia-tpl-sig-col left">
                    <div className="corvia-tpl-sig-line" />
                    <div className="corvia-tpl-sig-label">ISO/Agent Signature</div>
                  </div>
                  <div className="corvia-tpl-sig-col right">
                    <div className="corvia-tpl-sig-date-val">{trimmedDate}</div>
                    <div className="corvia-tpl-sig-line" />
                    <div className="corvia-tpl-sig-label">Date</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
