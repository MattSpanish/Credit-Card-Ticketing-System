import React, { useState, useEffect } from 'react';
import {
  generateCloseAccountPdfBlob,
  saveOrDownloadCloseAccountPdf,
  getDefaultCheckboxState
} from './closeAccountPdfGenerator';
import CorviaCancellationTool from './CorviaCancellationTool';
import PatelProcessingTool from './PatelProcessingTool';
import BuypassTool from './BuypassTool';
import {
  PDF_TOOL_CONFIGS,
  getInitialSavedFolderNames,
  persistToolFolderName,
  loadAllToolDirectoryHandles,
  persistToolDirectoryHandle
} from './toolFolderStorage';

export default function ToolsPage({ onBackToDashboard }) {
  // Currently active tool inside the Tools Hub
  const [activeTool, setActiveTool] = useState('close-account-pdf');

  // Generator form state
  const [processor, setProcessor] = useState('NASHVILLE'); // 'NASHVILLE' or 'TSYS'
  const [reason, setReason] = useState('');
  const [fileName, setFileName] = useState('Close_Account_NASHVILLE.pdf');
  const [isCustomFileName, setIsCustomFileName] = useState(false);

  // Editable Checkbox States mapped by item id
  const [checkedItems, setCheckedItems] = useState(() => getDefaultCheckboxState('NASHVILLE'));

  // Independent per-tool save directory settings
  const [savedFolderNames, setSavedFolderNames] = useState(() => getInitialSavedFolderNames());
  const [directoryHandles, setDirectoryHandles] = useState({});
  const [folderSettingsToolId, setFolderSettingsToolId] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);

  // Restore persisted directory handles per tool on mount
  useEffect(() => {
    let active = true;
    loadAllToolDirectoryHandles().then((loaded) => {
      if (active && loaded && Object.keys(loaded).length > 0) {
        setDirectoryHandles((prev) => ({ ...loaded, ...prev }));
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // PDF Preview State
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState(null);

  // Select processor variant: automatically applies default checkbox settings for that processor
  const handleSelectProcessor = (selectedProc) => {
    setProcessor(selectedProc);
    setCheckedItems(getDefaultCheckboxState(selectedProc));
    if (!isCustomFileName) {
      setFileName(`Close_Account_${selectedProc}.pdf`);
    }
  };

  // Toggle individual item checkbox by clicking directly on the preview sheet
  const handleToggleCheckbox = (id) => {
    setCheckedItems((prev) => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  // Live PDF preview blob generator with debounce
  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const blob = await generateCloseAccountPdfBlob({
          processor,
          reason: reason.trim() || 'N/A',
          checkedItems
        });
        const url = URL.createObjectURL(blob);
        if (active) {
          setPdfPreviewUrl((prev) => {
            if (prev) URL.revokeObjectURL(prev);
            return url;
          });
        }
      } catch (err) {
        console.error('Failed to create live PDF preview:', err);
      }
    }, 220);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [processor, reason, checkedItems]);

  // Cleanup blob URL on unmount
  useEffect(() => {
    return () => {
      if (pdfPreviewUrl) {
        URL.revokeObjectURL(pdfPreviewUrl);
      }
    };
  }, [pdfPreviewUrl]);

  // Configure save folder for a specific tool without affecting any other tool
  const handleChooseFolder = async (toolId = folderSettingsToolId) => {
    const cfg = PDF_TOOL_CONFIGS[toolId];
    if (!cfg) return;

    if (typeof window.showDirectoryPicker === 'function') {
      try {
        const handle = await window.showDirectoryPicker({
          mode: 'readwrite',
          startIn: 'documents'
        });
        const name = handle.name || 'Selected Folder';
        setDirectoryHandles((prev) => ({ ...prev, [toolId]: handle }));
        setSavedFolderNames((prev) => ({ ...prev, [toolId]: name }));
        persistToolFolderName(toolId, name);
        await persistToolDirectoryHandle(toolId, handle);
        showToast(`${cfg.label} save folder set to "${name}"`, 'success');
      } catch (err) {
        if (err.name === 'SecurityError') {
          showToast(
            'The browser blocked that folder because it contains Windows system files. Please choose or create a regular folder (e.g. in Documents, Desktop, or C:\\CloseAccounts).',
            'error'
          );
        } else if (err.name !== 'AbortError') {
          console.error(err);
          showToast('Could not access folder: ' + err.message, 'error');
        }
      }
    } else {
      const currentName = savedFolderNames[toolId] || '';
      const promptName = window.prompt(
        `Enter preferred folder name/label for ${cfg.label}:`,
        currentName || 'Downloads'
      );
      if (promptName !== null) {
        const cleaned = promptName.trim() || 'Downloads';
        setSavedFolderNames((prev) => ({ ...prev, [toolId]: cleaned }));
        persistToolFolderName(toolId, cleaned);
        showToast(`${cfg.label} save folder label set to "${cleaned}"`, 'info');
      }
    }
  };

  const handleResetFolder = async (toolId = folderSettingsToolId) => {
    const cfg = PDF_TOOL_CONFIGS[toolId];
    if (!cfg) return;

    setDirectoryHandles((prev) => {
      const next = { ...prev };
      delete next[toolId];
      return next;
    });
    setSavedFolderNames((prev) => ({ ...prev, [toolId]: '' }));
    persistToolFolderName(toolId, '');
    await persistToolDirectoryHandle(toolId, null);
    showToast(`${cfg.label} reset to default browser downloads`, 'info');
  };

  const showToast = (text, type = 'success') => {
    setStatusMessage({ text, type });
    setTimeout(() => {
      setStatusMessage(null);
    }, 4500);
  };

  // Generate & Download/Save PDF
  const handleGeneratePdf = async () => {
    if (!reason.trim()) {
      showToast('Please enter a Reason for Closing before generating.', 'error');
      const reasonEl = document.getElementById('close-account-reason');
      if (reasonEl) reasonEl.focus();
      return;
    }

    const closeAccountDirHandle = directoryHandles['close-account-pdf'] || null;
    const closeAccountFolderName = savedFolderNames['close-account-pdf'] || '';

    setIsGenerating(true);
    try {
      const result = await saveOrDownloadCloseAccountPdf({
        processor,
        reason: reason.trim(),
        checkedItems,
        fileName: fileName || `Close_Account_${processor}.pdf`,
        dirHandle: closeAccountDirHandle
      });

      if (result.method === 'direct-folder') {
        showToast(`PDF saved directly to "${closeAccountFolderName}" as "${result.fileName}"!`, 'success');
      } else {
        showToast(`PDF saved to your Downloads folder as "${result.fileName}"!`, 'success');
      }
    } catch (err) {
      console.error(err);
      showToast('Error generating PDF: ' + err.message, 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="tools-page-container">
      {/* Toast Banner */}
      {statusMessage && (
        <div className={`kb-toast-alert kb-toast-${statusMessage.type}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>
          <i
            className={`bi ${
              statusMessage.type === 'success'
                ? 'bi-check-circle-fill'
                : statusMessage.type === 'error'
                ? 'bi-exclamation-triangle-fill'
                : 'bi-info-circle-fill'
            } me-2`}
          ></i>
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* Page Header */}
      <div className="tools-page-header">
        <div>
          <div className="tools-kicker">
            <span className="kicker-pill">
              <i className="bi bi-tools me-1" aria-hidden="true"></i> Support Utilities
            </span>
          </div>
          <h1>TOOLS & UTILITIES</h1>
          <p className="panel-subtitle">
            Specialized productivity utilities, document generators, and automated workflow tools.
          </p>
        </div>
        <button
          type="button"
          className="announcement-back-btn"
          onClick={onBackToDashboard}
          title="Return to Ticketing Dashboard"
        >
          <i className="bi bi-arrow-left" aria-hidden="true"></i> Back to Dashboard
        </button>
      </div>

      {/* Tools Hub Navigation Cards */}
      <div className="tools-nav-grid tools-nav-single tools-nav-multi">
        <div
          className={`tool-nav-card ${activeTool === 'close-account-pdf' ? 'active' : ''}`}
          onClick={() => setActiveTool('close-account-pdf')}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setActiveTool('close-account-pdf');
            }
          }}
        >
          <div className="tool-card-icon-wrap" style={{ background: 'rgba(37, 99, 235, 0.15)', color: '#3b82f6' }}>
            <i className="bi bi-file-earmark-pdf-fill"></i>
          </div>
          <div className="tool-card-info">
            <div className="tool-card-title-row">
              <h4>Close Account PDF</h4>
            </div>
          </div>
        </div>

        <div
          className={`tool-nav-card ${activeTool === 'corvia-cancellation-pdf' ? 'active' : ''}`}
          onClick={() => setActiveTool('corvia-cancellation-pdf')}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setActiveTool('corvia-cancellation-pdf');
            }
          }}
        >
          <div className="tool-card-icon-wrap" style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#10b981' }}>
            <i className="bi bi-file-earmark-x-fill"></i>
          </div>
          <div className="tool-card-info">
            <div className="tool-card-title-row">
              <h4>Corvia Cancellation PDF</h4>
            </div>
          </div>
        </div>

        <div
          className={`tool-nav-card ${activeTool === 'patel-processing-pdf' ? 'active' : ''}`}
          onClick={() => setActiveTool('patel-processing-pdf')}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setActiveTool('patel-processing-pdf');
            }
          }}
        >
          <div className="tool-card-icon-wrap" style={{ background: 'rgba(168, 85, 247, 0.15)', color: '#a855f7' }}>
            <i className="bi bi-file-earmark-text-fill"></i>
          </div>
          <div className="tool-card-info">
            <div className="tool-card-title-row">
              <h4>TID Creation PDF</h4>
            </div>
          </div>
        </div>

        <div
          className={`tool-nav-card ${activeTool === 'buypass-pdf' ? 'active' : ''}`}
          onClick={() => setActiveTool('buypass-pdf')}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setActiveTool('buypass-pdf');
            }
          }}
        >
          <div className="tool-card-icon-wrap" style={{ background: 'rgba(68, 114, 196, 0.18)', color: '#60a5fa' }}>
            <i className="bi bi-file-earmark-check-fill"></i>
          </div>
          <div className="tool-card-info">
            <div className="tool-card-title-row">
              <h4>Buypass PDF</h4>
            </div>
          </div>
        </div>
      </div>

      {/* Active Tool View: Buypass PDF */}
      {activeTool === 'buypass-pdf' && (
        <BuypassTool
          directoryHandle={directoryHandles['buypass-pdf'] || null}
          savedFolderName={savedFolderNames['buypass-pdf'] || ''}
          onOpenFolderSettings={() => setFolderSettingsToolId('buypass-pdf')}
          showToast={showToast}
        />
      )}

      {/* Active Tool View: Patel Processing PDF Generator */}
      {activeTool === 'patel-processing-pdf' && (
        <PatelProcessingTool
          directoryHandle={directoryHandles['patel-processing-pdf'] || null}
          savedFolderName={savedFolderNames['patel-processing-pdf'] || ''}
          onOpenFolderSettings={() => setFolderSettingsToolId('patel-processing-pdf')}
          showToast={showToast}
        />
      )}

      {/* Active Tool View: Corvia Cancellation PDF Generator */}
      {activeTool === 'corvia-cancellation-pdf' && (
        <CorviaCancellationTool
          directoryHandle={directoryHandles['corvia-cancellation-pdf'] || null}
          savedFolderName={savedFolderNames['corvia-cancellation-pdf'] || ''}
          onOpenFolderSettings={() => setFolderSettingsToolId('corvia-cancellation-pdf')}
          showToast={showToast}
        />
      )}

      {/* Active Tool View: Close Account PDF Generator */}
      {activeTool === 'close-account-pdf' && (
        <div className="tool-detail-section">
          <div className="tool-detail-header">
            <div className="tool-detail-header-top">
              <h2 className="tool-detail-heading">Close Account PDF</h2>
              <button
                type="button"
                className="btn-tools-settings"
                onClick={() => setFolderSettingsToolId('close-account-pdf')}
                title={
                  savedFolderNames['close-account-pdf']
                    ? `Saving to: ${savedFolderNames['close-account-pdf']}`
                    : 'Configure Save Folder'
                }
              >
                <i className="bi bi-gear-fill me-1"></i>
                <span className="settings-btn-label">Folder Settings</span>
                {savedFolderNames['close-account-pdf'] && (
                  <span className="settings-folder-chip">
                    {savedFolderNames['close-account-pdf']}
                  </span>
                )}
              </button>
            </div>
          </div>

          <div className="tool-generator-grid">
            {/* Left Column: Form Controls */}
            <div className="tool-form-card">
              {/* 1. Processor Variant Selection */}
              <div className="form-group mb-3">
                <label className="form-label-header">
                  <span className="form-step-badge">1</span>
                  <span>Select Processor Variant</span>
                </label>
                <div className="processor-toggle-grid">
                  <div
                    className={`processor-card ${processor === 'NASHVILLE' ? 'selected' : ''}`}
                    onClick={() => handleSelectProcessor('NASHVILLE')}
                    role="button"
                    tabIndex={0}
                  >
                    <div className="processor-card-radio">
                      <input
                        type="radio"
                        id="proc-nashville"
                        name="processor"
                        checked={processor === 'NASHVILLE'}
                        onChange={() => handleSelectProcessor('NASHVILLE')}
                      />
                    </div>
                    <div className="processor-card-content">
                      <div className="processor-title">NASHVILLE</div>
                    </div>
                  </div>

                  <div
                    className={`processor-card ${processor === 'TSYS' ? 'selected' : ''}`}
                    onClick={() => handleSelectProcessor('TSYS')}
                    role="button"
                    tabIndex={0}
                  >
                    <div className="processor-card-radio">
                      <input
                        type="radio"
                        id="proc-tsys"
                        name="processor"
                        checked={processor === 'TSYS'}
                        onChange={() => handleSelectProcessor('TSYS')}
                      />
                    </div>
                    <div className="processor-card-content">
                      <div className="processor-title">TSYS</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. Reason for Closing */}
              <div className="form-group mb-3">
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <label htmlFor="close-account-reason" className="form-label-header m-0">
                    <span className="form-step-badge">2</span>
                    <span>Reason for Closing</span>
                  </label>
                  <span className="text-muted" style={{ fontSize: '0.72rem' }}>
                    {reason.length} characters
                  </span>
                </div>
                <textarea
                  id="close-account-reason"
                  className="tool-textarea"
                  rows="2"
                  value={reason}
                  placeholder="Enter reason for closing the account..."
                  onChange={(e) => setReason(e.target.value)}
                ></textarea>
              </div>

              {/* 3. Output File Name */}
              <div className="form-group mb-3">
                <label htmlFor="close-account-filename" className="form-label-header">
                  <span className="form-step-badge">3</span>
                  <span>PDF File Name</span>
                </label>
                <input
                  type="text"
                  id="close-account-filename"
                  className="tool-input"
                  value={fileName}
                  onChange={(e) => {
                    setIsCustomFileName(true);
                    setFileName(e.target.value);
                  }}
                  placeholder={`Close_Account_${processor}.pdf`}
                />
              </div>

              {/* Generator Actions */}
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

            {/* Right Column: Live PDF Document Preview */}
            <div className="tool-preview-card pdf-preview-card-wrap">
              <div className="preview-header">
                <div className="d-flex align-items-center gap-2">
                  <i className="bi bi-file-earmark-pdf-fill" style={{ color: '#ef4444', fontSize: '1.15rem' }}></i>
                  <h5 className="m-0" style={{ fontSize: '0.92rem', fontWeight: '700' }}>PDF Document Preview</h5>
                  <span className="preview-proc-badge">{processor}</span>
                </div>

                <div className="preview-header-controls">
                  <div className="sheet-quick-nav">
                    <button
                      type="button"
                      className="btn-quick-nav"
                      onClick={() => {
                        const el = document.getElementById('doc-sheet-page-1');
                        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }}
                      title="Scroll to Page 1"
                    >
                      Page 1
                    </button>
                    <button
                      type="button"
                      className="btn-quick-nav"
                      onClick={() => {
                        const el = document.getElementById('doc-sheet-page-2');
                        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }}
                      title="Scroll to Page 2"
                    >
                      Page 2
                    </button>
                  </div>
                </div>
              </div>

              {/* Continuous 2-Page Document Canvas with Interactive Checkboxes */}
              <div className="pdf-sheet-canvas">
                {/* PAGE 1 */}
                <div id="doc-sheet-page-1" className="pdf-sheet-paper">
                  <div className="sheet-content">
                    {/* Document Title */}
                    <div className="sheet-header">
                      <div className="sheet-title">Close Processing Accounts Workflow (First Data & TSYS)</div>
                    </div>

                    {/* Section 1 */}
                    <div className="sheet-section">
                      <div className="sheet-sec-heading">1.  Closure Request Verification</div>
                      <div
                        className="sheet-item"
                        onClick={() => handleToggleCheckbox('sec1_confirm_request')}
                        title="Click to toggle checkbox"
                      >
                        <span className={`sheet-check ${checkedItems['sec1_confirm_request'] ? 'checked' : 'unchecked'}`}>
                          {checkedItems['sec1_confirm_request'] ? '\u2612' : '\u2610'}
                        </span>
                        <span>Confirm closure request from client (email/case/ticket)</span>
                      </div>
                      <div
                        className="sheet-item"
                        onClick={() => handleToggleCheckbox('sec1_confirm_reason')}
                        title="Click to toggle checkbox"
                      >
                        <span className={`sheet-check ${checkedItems['sec1_confirm_reason'] ? 'checked' : 'unchecked'}`}>
                          {checkedItems['sec1_confirm_reason'] ? '\u2612' : '\u2610'}
                        </span>
                        <span>Confirm closure reason</span>
                      </div>
                      <div className="sheet-reason-line">
                        <span>
                          Reason for Closing: <span className="sheet-reason-text">{reason.trim() || ''}</span>
                        </span>
                      </div>
                      <div
                        className="sheet-item"
                        onClick={() => handleToggleCheckbox('sec1_check_terms')}
                        title="Click to toggle checkbox"
                      >
                        <span className={`sheet-check ${checkedItems['sec1_check_terms'] ? 'checked' : 'unchecked'}`}>
                          {checkedItems['sec1_check_terms'] ? '\u2612' : '\u2610'}
                        </span>
                        <span>Check contract terms / early termination fees</span>
                      </div>
                    </div>

                    {/* Section 2 */}
                    <div className="sheet-section">
                      <div className="sheet-sec-heading">2.  Account Review</div>
                      {[
                        { id: 'sec2_no_pending_txns', text: 'Ensure no pending transactions' },
                        { id: 'sec2_batches_settled', text: 'Confirm all batches are settled' },
                        { id: 'sec2_check_disputes', text: 'Check for disputes/chargebacks' },
                        { id: 'sec2_no_pending_deposits', text: 'Verify no pending deposits' }
                      ].map((item) => (
                        <div
                          key={item.id}
                          className="sheet-item"
                          onClick={() => handleToggleCheckbox(item.id)}
                          title="Click to toggle checkbox"
                        >
                          <span className={`sheet-check ${checkedItems[item.id] ? 'checked' : 'unchecked'}`}>
                            {checkedItems[item.id] ? '\u2612' : '\u2610'}
                          </span>
                          <span>{item.text}</span>
                        </div>
                      ))}
                    </div>

                    {/* Section 3: First Data (FD) Workflow */}
                    <div className="sheet-section">
                      <div className="sheet-sec-heading">3.  First Data (FD) Workflow</div>
                      {[
                        { id: 'sec3_login_fd', text: 'Log in to First Data platform' },
                        { id: 'sec3_search_acct', text: 'Search merchant account' },
                        { id: 'sec3_verify_details', text: 'Verify account details and status' },
                        { id: 'sec3_close_fd', text: 'Close merchant account in FD system' }
                      ].map((item) => (
                        <div
                          key={item.id}
                          className="sheet-item"
                          onClick={() => handleToggleCheckbox(item.id)}
                          title="Click to toggle checkbox"
                        >
                          <span className={`sheet-check ${checkedItems[item.id] ? 'checked' : 'unchecked'}`}>
                            {checkedItems[item.id] ? '\u2612' : '\u2610'}
                          </span>
                          <span>{item.text}</span>
                        </div>
                      ))}
                    </div>

                    {/* Section 4: TSYS Workflow */}
                    <div className="sheet-section">
                      <div className="sheet-sec-heading">4.  TSYS Workflow</div>
                      {[
                        { id: 'sec4_access_tsys', text: 'Access TSYS system' },
                        { id: 'sec4_locate_mid', text: 'Locate merchant account using MID' },
                        { id: 'sec4_verify_status', text: 'Verify account status and activity' },
                        { id: 'sec4_close_tsys', text: 'Close account in TSYS' },
                        { id: 'sec4_remove_configs', text: 'Remove terminal configurations' }
                      ].map((item) => (
                        <div
                          key={item.id}
                          className="sheet-item"
                          onClick={() => handleToggleCheckbox(item.id)}
                          title="Click to toggle checkbox"
                        >
                          <span className={`sheet-check ${checkedItems[item.id] ? 'checked' : 'unchecked'}`}>
                            {checkedItems[item.id] ? '\u2612' : '\u2610'}
                          </span>
                          <span>{item.text}</span>
                        </div>
                      ))}
                    </div>

                    {/* Section 5 (Page 1 items) */}
                    <div className="sheet-section">
                      <div className="sheet-sec-heading">5.  Equipment Handling</div>
                      {[
                        { id: 'sec5_identify_terminals', text: 'Identify all active terminals/devices' },
                        { id: 'sec5_confirm_returns', text: 'Confirm return requirements (with Krupali)' },
                        { id: 'sec5_send_instructions', text: 'Send return instructions to client with return label' }
                      ].map((item) => (
                        <div
                          key={item.id}
                          className="sheet-item"
                          onClick={() => handleToggleCheckbox(item.id)}
                          title="Click to toggle checkbox"
                        >
                          <span className={`sheet-check ${checkedItems[item.id] ? 'checked' : 'unchecked'}`}>
                            {checkedItems[item.id] ? '\u2612' : '\u2610'}
                          </span>
                          <span>{item.text}</span>
                        </div>
                      ))}
                    </div>

                    <div className="sheet-page-footer">Page 1 of 2</div>
                  </div>
                </div>

                {/* PAGE 2 */}
                <div id="doc-sheet-page-2" className="pdf-sheet-paper">
                  <div className="sheet-content">
                    {/* Continuation of Section 5 */}
                    <div className="sheet-section">
                      {[
                        {
                          id: 'sec5_deactivate_devices',
                          text: 'Deactivate devices in system / Disable any gateway/API integrations (Dejavoo, Valor, Clover, P98 Terminals, Auth.net, NMI, P98 Gateway, Clover Software)'
                        },
                        {
                          id: 'sec5_deactivate_buypass',
                          text: 'Deactivate ALL buypass IDs under the MID if it is a gas station. (This is done in buypass tools, disable the Buypass Merchant ID and Terminal ID)'
                        }
                      ].map((item) => (
                        <div
                          key={item.id}
                          className="sheet-item"
                          onClick={() => handleToggleCheckbox(item.id)}
                          title="Click to toggle checkbox"
                        >
                          <span className={`sheet-check ${checkedItems[item.id] ? 'checked' : 'unchecked'}`}>
                            {checkedItems[item.id] ? '\u2612' : '\u2610'}
                          </span>
                          <span>{item.text}</span>
                        </div>
                      ))}
                    </div>

                    {/* Section 6 */}
                    <div className="sheet-section">
                      <div className="sheet-sec-heading">6.  Financial Closure (Verify with Billing Department)</div>
                      {[
                        { id: 'sec6_apply_fees', text: 'Apply final fees' },
                        { id: 'sec6_check_balances', text: 'Check outstanding balances' },
                        { id: 'sec6_final_adjustments', text: 'Process final billing adjustments' }
                      ].map((item) => (
                        <div
                          key={item.id}
                          className="sheet-item"
                          onClick={() => handleToggleCheckbox(item.id)}
                          title="Click to toggle checkbox"
                        >
                          <span className={`sheet-check ${checkedItems[item.id] ? 'checked' : 'unchecked'}`}>
                            {checkedItems[item.id] ? '\u2612' : '\u2610'}
                          </span>
                          <span>{item.text}</span>
                        </div>
                      ))}
                    </div>

                    {/* Section 7 */}
                    <div className="sheet-section">
                      <div className="sheet-sec-heading">7.  Communication</div>
                      {[
                        { id: 'sec7_send_email', text: 'Send closure confirmation email/message' },
                        { id: 'sec7_effective_date', text: 'Include closure effective date' },
                        { id: 'sec7_final_statement', text: 'Provide final statement if needed' }
                      ].map((item) => (
                        <div
                          key={item.id}
                          className="sheet-item"
                          onClick={() => handleToggleCheckbox(item.id)}
                          title="Click to toggle checkbox"
                        >
                          <span className={`sheet-check ${checkedItems[item.id] ? 'checked' : 'unchecked'}`}>
                            {checkedItems[item.id] ? '\u2612' : '\u2610'}
                          </span>
                          <span>{item.text}</span>
                        </div>
                      ))}
                    </div>

                    {/* Section 8 */}
                    <div className="sheet-section">
                      <div className="sheet-sec-heading">8.  Final Verification</div>
                      {[
                        { id: 'sec8_confirm_closed', text: 'Confirm account closed in all systems' },
                        { id: 'sec8_no_active_services', text: 'Ensure no active services remain' }
                      ].map((item) => (
                        <div
                          key={item.id}
                          className="sheet-item"
                          onClick={() => handleToggleCheckbox(item.id)}
                          title="Click to toggle checkbox"
                        >
                          <span className={`sheet-check ${checkedItems[item.id] ? 'checked' : 'unchecked'}`}>
                            {checkedItems[item.id] ? '\u2612' : '\u2610'}
                          </span>
                          <span>{item.text}</span>
                        </div>
                      ))}
                    </div>

                    <div className="sheet-page-footer">Page 2 of 2</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Independent Save Folder Settings Modal per Tool */}
      {folderSettingsToolId && PDF_TOOL_CONFIGS[folderSettingsToolId] && (() => {
        const activeCfg = PDF_TOOL_CONFIGS[folderSettingsToolId];
        const currentFolderName = savedFolderNames[folderSettingsToolId] || '';
        const currentDirHandle = directoryHandles[folderSettingsToolId] || null;

        return (
          <div className="folder-settings-modal-overlay" onClick={() => setFolderSettingsToolId(null)}>
            <div className="folder-settings-modal-card" onClick={(e) => e.stopPropagation()}>
              <div className="folder-settings-modal-header">
                <div className="d-flex align-items-center gap-2">
                  <i className="bi bi-gear-fill" style={{ color: 'var(--accent, #00d2b4)', fontSize: '1.2rem' }}></i>
                  <div>
                    <h4 className="m-0" style={{ fontSize: '1.05rem', fontWeight: '700' }}>Save Folder Settings</h4>
                    <div style={{ fontSize: '0.76rem', color: 'var(--accent, #00d2b4)', fontWeight: '600' }}>
                      {activeCfg.label}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-close-modal"
                  onClick={() => setFolderSettingsToolId(null)}
                  title="Close"
                >
                  <i className="bi bi-x-lg"></i>
                </button>
              </div>
              <div className="folder-settings-modal-body">
                <p className="folder-settings-info">
                  Configure the save location specifically for <strong>{activeCfg.label}</strong>. Other PDF generators keep their own independent folders.
                </p>
                <div
                  className="folder-system-warning-banner"
                  style={{
                    background: 'rgba(239, 68, 68, 0.08)',
                    border: '1px solid rgba(239, 68, 68, 0.25)',
                    borderRadius: '8px',
                    padding: '10px 14px',
                    marginBottom: '16px',
                    fontSize: '0.82rem',
                    color: 'var(--text-secondary, #cbd5e1)',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '10px'
                  }}
                >
                  <i className="bi bi-shield-exclamation" style={{ color: '#f87171', fontSize: '1.15rem', flexShrink: 0, marginTop: '2px' }}></i>
                  <div>
                    <strong style={{ color: '#fca5a5', display: 'block', marginBottom: '3px' }}>Avoid System Folders & Drive Roots</strong>
                    Chromium browsers (Chrome / Edge) enforce a security sandbox that blocks access to drive roots (like <code>C:\</code>) or folders containing system files.
                    Please select or create a dedicated subfolder (such as inside <strong>Documents</strong>, <strong>Desktop</strong>, or <code>C:\CloseAccounts</code>) to allow direct writing without browser warnings.
                  </div>
                </div>
                <div className="folder-config-card">
                  <div className="folder-icon-wrap">
                    <i className="bi bi-folder2-open"></i>
                  </div>
                  <div className="folder-details">
                    <div className="folder-name-label">
                      {currentFolderName ? (
                        <>
                          <strong style={{ color: 'var(--text-primary, #ffffff)' }}>Custom Folder: {currentFolderName}</strong>
                          {currentDirHandle && <span className="folder-status-badge">Direct Write Active</span>}
                        </>
                      ) : (
                        <strong style={{ color: 'var(--text-primary, #ffffff)' }}>Default Downloads Folder</strong>
                      )}
                    </div>
                    <div className="folder-sub">
                      {currentFolderName
                        ? `${activeCfg.label} PDFs will be saved directly into "${currentFolderName}".`
                        : "Default: PDFs save automatically to your computer's Downloads folder."}
                    </div>
                  </div>
                </div>
              </div>
              <div className="folder-settings-modal-footer">
                {currentFolderName && (
                  <button
                    type="button"
                    className="btn-folder-modal-reset me-auto"
                    onClick={() => handleResetFolder(folderSettingsToolId)}
                  >
                    <i className="bi bi-arrow-counterclockwise me-1"></i> Reset to Default
                  </button>
                )}
                <button
                  type="button"
                  className="btn-folder-modal-choose"
                  onClick={() => handleChooseFolder(folderSettingsToolId)}
                >
                  <i className="bi bi-folder2-open me-1"></i> {currentFolderName ? 'Change Folder' : 'Select Folder'}
                </button>
                <button
                  type="button"
                  className="btn-folder-modal-done"
                  onClick={() => setFolderSettingsToolId(null)}
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
