import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import DuotoneIcon from './DuotoneIcon.jsx';
import { ICONS } from '../editor/duotoneIcons.js';
import CanvasGallery from './CanvasGallery.jsx';
import ConfirmModal from './ConfirmModal.jsx';
import { canvases } from '../lib/api.js';

export default function UploadScreen({
  onUpload,
  onNewCanvas,
  isGuest = false,
  savedCanvases = [],
  savedCanvasesLoading = false,
  onOpenCanvas,
  onRefreshCanvases,
  onDeleteCanvas,
}) {
  const inputRef = useRef();
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState(null);
  // Guests have no account work of their own — start them on the public feed.
  const [activeTab, setActiveTab] = useState(
    isGuest && savedCanvases.length === 0 ? 'public' : 'mine',
  );
  const [publicCanvases, setPublicCanvases] = useState([]);
  const [publicCanvasesLoading, setPublicCanvasesLoading] = useState(true);
  const [pendingDeleteCanvas, setPendingDeleteCanvas] = useState(null);
  const [previewCanvas, setPreviewCanvas] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [refreshAnimating, setRefreshAnimating] = useState(false);
  const refreshAnimationTimerRef = useRef(null);
  const hasSavedCanvases = savedCanvases.length > 0;
  const hasPublicCanvases = publicCanvases.length > 0;

  useEffect(() => {
    let cancelled = false;

    async function refreshPublicCanvases() {
      setPublicCanvasesLoading(true);
      try {
        const response = await canvases.listPublic();
        if (!cancelled) {
          setPublicCanvases(response.data.data.canvases || []);
        }
      } catch (fetchError) {
        console.error('Failed to load public canvases:', fetchError);
      } finally {
        if (!cancelled) setPublicCanvasesLoading(false);
      }
    }

    refreshPublicCanvases();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => () => {
    if (refreshAnimationTimerRef.current) {
      clearTimeout(refreshAnimationTimerRef.current);
    }
  }, []);

  useEffect(() => {
    if (!previewCanvas) return;
    const onKey = (e) => { if (e.key === 'Escape') setPreviewCanvas(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [previewCanvas]);

  const isMineTab = activeTab === 'mine';
  const galleryCanvases = isMineTab ? savedCanvases : publicCanvases;
  const galleryLoading = isMineTab ? savedCanvasesLoading : publicCanvasesLoading;
  const hasGalleryCanvases = isMineTab ? hasSavedCanvases : hasPublicCanvases;

  async function refreshActiveGallery() {
    if (isMineTab) {
      await onRefreshCanvases?.();
      return;
    }

    setPublicCanvasesLoading(true);
    try {
      const response = await canvases.listPublic();
      setPublicCanvases(response.data.data.canvases || []);
    } catch (fetchError) {
      console.error('Failed to refresh public canvases:', fetchError);
    } finally {
      setPublicCanvasesLoading(false);
    }
  }

  async function handleRefreshGallery() {
    if (galleryLoading) return;

    if (refreshAnimationTimerRef.current) {
      clearTimeout(refreshAnimationTimerRef.current);
    }

    setRefreshAnimating(true);

    try {
      await refreshActiveGallery();
    } finally {
      refreshAnimationTimerRef.current = setTimeout(() => {
        setRefreshAnimating(false);
        refreshAnimationTimerRef.current = null;
      }, 450);
    }
  }

  async function handleConfirmDelete() {
    if (!pendingDeleteCanvas || !onDeleteCanvas) return;

    setDeleteBusy(true);
    try {
      await onDeleteCanvas(pendingDeleteCanvas);
      setPendingDeleteCanvas(null);
    } finally {
      setDeleteBusy(false);
    }
  }

  function handleFile(file) {
    if (!file) return;
    if (!file.name.endsWith('.svg') && file.type !== 'image/svg+xml') {
      setError('Only SVG files are supported.');
      return;
    }
    setError(null);
    const reader = new FileReader();
    reader.onload = e => onUpload(e.target.result, file.name);
    reader.readAsText(file);
  }

  function onDrop(e) {
    e.preventDefault();
    setDragging(false);
    handleFile(e.dataTransfer.files[0]);
  }

  function loadDemo() {
    const demo = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1350" width="1080" height="1350">
  <rect id="bg" x="0" y="0" width="1080" height="1350" fill="#0B1220"/>
  <circle id="glow_1" cx="1010" cy="140" r="280" fill="#4F7CFF" opacity="0.16"/>
  <circle id="glow_2" cx="40" cy="1360" r="190" fill="#22D3EE" opacity="0.10"/>
  <rect id="accent_bar" x="0" y="0" width="1080" height="10" fill="#4F7CFF"/>
  <text id="eyebrow_text" x="80" y="150" fill="#22D3EE" font-size="24" font-weight="bold" font-family="sans-serif">NEW ARRIVAL</text>
  <text id="headline_text" x="80" y="250" fill="#F8FAFC" font-size="88" font-weight="bold" font-family="sans-serif"><tspan x="80" dy="0">Summer</tspan><tspan x="80" dy="96">Collection</tspan></text>
  <text id="subheadline_text" x="80" y="470" fill="#94A3B8" font-size="28" font-family="sans-serif">Fresh styles, made for warm days.</text>
  <rect id="hero_image" x="80" y="510" width="920" height="560" rx="28" fill="#141E33"/>
  <text id="hero_hint" x="540" y="800" fill="#37425C" font-size="26" font-weight="bold" text-anchor="middle" font-family="sans-serif">Drop your product photo here</text>
  <polygon id="discount_badge" data-type="star" data-x="812" data-y="440" data-width="190" data-height="190" data-arms="14" data-inner-ratio="0.74" points="812,440 1002,440 907,630" fill="#FACC15"/>
  <text id="discount_text" x="907" y="548" fill="#0B1220" font-size="40" font-weight="bold" text-anchor="middle" font-family="sans-serif">-40%</text>
  <text id="price_now_text" x="80" y="1150" fill="#F8FAFC" font-size="64" font-weight="bold" font-family="sans-serif">$49</text>
  <text id="price_was_text" x="250" y="1150" fill="#94A3B8" font-size="28" font-family="sans-serif">was $79</text>
  <rect id="cta_button" x="560" y="1095" width="440" height="76" rx="16" fill="#4F7CFF"/>
  <text id="cta_text" x="780" y="1143" fill="#FFFFFF" font-size="26" font-weight="bold" text-anchor="middle" font-family="sans-serif">Shop the drop</text>
  <text id="brand_text" x="80" y="1300" fill="#F8FAFC" font-size="24" font-weight="bold" font-family="sans-serif">SALESIVE</text>
  <text id="website_text" x="1000" y="1300" fill="#94A3B8" font-size="22" text-anchor="end" font-family="sans-serif">salesive.com</text>
  <circle id="social_dot_1" cx="300" cy="1292" r="14" fill="#1E293B"/>
  <circle id="social_dot_2" cx="340" cy="1292" r="14" fill="#1E293B"/>
  <circle id="social_dot_3" cx="380" cy="1292" r="14" fill="#1E293B"/>
</svg>`;
    onUpload(demo, 'demo-promo.svg');
  }

  return (
    <div
      className="animate-fade"
      style={{
        background: 'var(--bg-base)',
        flex: 1,
        width: '100%',
        overflowY: 'auto',
        overflowX: 'hidden',
      }}
    >
      <div style={{
        width: 'min(1080px, 92vw)',
        margin: '0 auto',
        padding: '40px 0 64px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
      }}>
      <div style={{ marginBottom: 40, textAlign: 'center' }}>
        <h1 style={{ fontSize: 28, fontWeight: 800, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.5px' }}>
          Salesive Graphics Engine
        </h1>
        <p style={{ color: 'var(--text-secondary)', marginTop: 8, fontSize: 14 }}>
          Upload an existing SVG or start drawing from scratch
        </p>
      </div>

      {/* Two-column entry points */}
      <div style={{ display: 'flex', gap: 16, alignItems: 'stretch' }}>
        {/* Upload drop zone */}
        <div
          onDragOver={e => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          onClick={() => inputRef.current.click()}
          style={{
            width: 300, minHeight: 220,
            border: `2px dashed ${dragging ? 'var(--accent)' : 'var(--border-strong)'}`,
            borderRadius: 12,
            background: dragging ? 'var(--accent-dim)' : 'var(--bg-surface)',
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10,
            cursor: 'pointer', transition: 'all 0.15s',
            boxShadow: dragging ? '0 0 24px var(--accent-glow)' : 'none',
            padding: 24,
          }}>
          <DuotoneIcon svg={ICONS.upload} size={36} style={{ color: dragging ? 'var(--accent)' : 'var(--text-muted)' }} />
          <div style={{ textAlign: 'center' }}>
            <p style={{ color: dragging ? 'var(--accent)' : 'var(--text-primary)', fontWeight: 600, fontSize: 14, margin: 0 }}>
              {dragging ? 'Drop SVG here' : 'Upload SVG'}
            </p>
            <p style={{ color: 'var(--text-muted)', fontSize: 12, marginTop: 4 }}>
              Drag & drop or click to browse
            </p>
          </div>
          <input ref={inputRef} type="file" accept=".svg,image/svg+xml" style={{ display: 'none' }}
            onChange={e => handleFile(e.target.files[0])} />
        </div>

        {/* Divider */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <div style={{ width: 1, flex: 1, background: 'var(--border)' }} />
          <span style={{ color: 'var(--text-muted)', fontSize: 12, fontWeight: 600 }}>or</span>
          <div style={{ width: 1, flex: 1, background: 'var(--border)' }} />
        </div>

        {/* New canvas */}
        <button onClick={onNewCanvas}
          style={{
            width: 300, minHeight: 220,
            border: '2px dashed var(--border-strong)',
            borderRadius: 12,
            background: 'var(--bg-surface)',
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10,
            cursor: 'pointer', transition: 'all 0.15s', padding: 24,
          }}
          onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.background = 'var(--accent-dim)'; }}
          onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border-strong)'; e.currentTarget.style.background = 'var(--bg-surface)'; }}>
          <DuotoneIcon svg={ICONS.pencil} size={36} style={{ color: 'var(--text-muted)' }} />
          <div style={{ textAlign: 'center' }}>
            <p style={{ color: 'var(--text-primary)', fontWeight: 600, fontSize: 14, margin: 0 }}>
              New Canvas
            </p>
            <p style={{ color: 'var(--text-muted)', fontSize: 12, marginTop: 4 }}>
              Draw shapes, text & images
            </p>
          </div>
        </button>
      </div>

      {error && (
        <p style={{ color: 'var(--red)', fontSize: 13, marginTop: 16 }}>{error}</p>
      )}

      {/* Demo shortcut */}
      <div style={{ marginTop: 28, display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{ height: 1, width: 60, background: 'var(--border)' }} />
        <button onClick={loadDemo}
          style={{
            padding: '6px 18px', borderRadius: 8,
            border: '1px solid var(--border-strong)',
            background: 'var(--bg-raised)', color: 'var(--text-secondary)',
            fontSize: 12, cursor: 'pointer', fontFamily: 'Syne, sans-serif',
            fontWeight: 500, transition: 'all 0.15s',
          }}
          onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.color = 'var(--accent)'; }}
          onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border-strong)'; e.currentTarget.style.color = 'var(--text-secondary)'; }}>
          Load demo SVG
        </button>
        <div style={{ height: 1, width: 60, background: 'var(--border)' }} />
      </div>

      <div style={{ width: '100%', marginTop: 42 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, marginBottom: 14 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 20, color: 'var(--text-primary)', letterSpacing: '-0.03em' }}>
              Canvas Gallery
            </h2>
            <p style={{ margin: '6px 0 0', fontSize: 12, color: 'var(--text-secondary)' }}>
              Switch between your saved work and the public canvas feed.
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              display: 'inline-flex',
              padding: 3,
              borderRadius: 999,
              border: '1px solid var(--border)',
              background: 'var(--bg-raised)',
              gap: 4,
            }}>
              {[
                { key: 'mine', label: 'My Work' },
                { key: 'public', label: 'Public' },
              ].map((tab) => {
                const active = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key)}
                    style={{
                      border: 'none',
                      borderRadius: 999,
                      padding: '8px 12px',
                      background: active ? 'var(--accent-dim)' : 'transparent',
                      color: active ? 'var(--accent)' : 'var(--text-secondary)',
                      fontSize: 12,
                      fontWeight: 700,
                      fontFamily: 'Syne, sans-serif',
                      cursor: 'pointer',
                    }}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
            <button
              onClick={handleRefreshGallery}
              disabled={galleryLoading}
              title="Refresh Gallery"
              aria-label="Refresh Gallery"
              style={{
                width: 38,
                height: 38,
                padding: 0,
                borderRadius: '50%',
                border: '1px solid var(--border)',
                background: 'var(--bg-raised)',
                color: 'var(--text-secondary)',
                cursor: galleryLoading ? 'default' : 'pointer',
                opacity: galleryLoading ? 0.85 : 1,
                transition: 'opacity 0.15s ease',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                width="18"
                height="18"
                fill="none"
                style={{
                  flexShrink: 0,
                  animation: (galleryLoading || refreshAnimating) ? 'spin 0.45s linear' : 'none',
                }}
              >
                <path
                  opacity="0.4"
                  d="M12 22C17.5228 22 22 17.5228 22 12C22 8.4 20.3025 6.05556 19.4537 5.33333C17.6226 3.2875 14.9617 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22Z"
                  fill="currentColor"
                />
                <path
                  d="M20.0092 2V5.13219C20.0092 5.42605 19.6418 5.55908 19.4537 5.33333C17.6226 3.2875 14.9617 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22C17.5228 22 22 17.5228 22 12"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.5"
                />
              </svg>
            </button>
          </div>
        </div>

        {galleryLoading && !hasGalleryCanvases ? (
          <div style={{
            borderRadius: 18,
            border: '1px dashed var(--border-strong)',
            padding: 28,
            background: 'rgba(255,255,255,0.02)',
            color: 'var(--text-muted)',
            fontSize: 13,
            textAlign: 'center',
          }}>
            {isMineTab ? 'Loading your canvases…' : 'Loading public canvases…'}
          </div>
        ) : (
          <div style={{ position: 'relative' }}>
            <CanvasGallery
              canvases={galleryCanvases}
              title={isMineTab ? 'Your Work' : 'Public Gallery'}
              subtitle={isMineTab
                ? 'Re-open drafts, continue saved work, and jump back into editing.'
                : 'Browse public canvases shared across the workspace.'}
              emptyMessage={isMineTab
                ? 'Your drafts and saved canvases will appear here once you start working.'
                : 'No public canvases available yet.'}
              onOpenCanvas={onOpenCanvas}
              onPreviewCanvas={(canvas) => setPreviewCanvas(canvas)}
              onDeleteCanvas={isMineTab ? (canvas) => setPendingDeleteCanvas(canvas) : null}
              showOwner={!isMineTab}
              compact
            />
            {galleryLoading && hasGalleryCanvases && (
              <div style={{
                position: 'absolute',
                top: 0,
                right: 0,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '8px 12px',
                borderRadius: 999,
                background: 'rgba(255,255,255,0.9)',
                border: '1px solid rgba(148,163,184,0.18)',
                boxShadow: '0 10px 24px rgba(15,23,42,0.08)',
                color: 'var(--text-secondary)',
                fontSize: 11,
                fontWeight: 700,
                pointerEvents: 'none',
              }}>
                <span style={{
                  width: 12,
                  height: 12,
                  borderRadius: '50%',
                  border: '2px solid rgba(13,101,217,0.18)',
                  borderTopColor: 'var(--accent)',
                  animation: 'spin 0.8s linear infinite',
                }} />
                Refreshing gallery
              </div>
            )}
          </div>
        )}
      </div>

      {pendingDeleteCanvas && (
        <ConfirmModal
          title="Delete canvas?"
          message={`"${pendingDeleteCanvas.name}" will be permanently removed from your work. This action cannot be undone.`}
          confirmLabel="Delete Canvas"
          danger
          busy={deleteBusy}
          onCancel={() => { if (!deleteBusy) setPendingDeleteCanvas(null); }}
          onConfirm={handleConfirmDelete}
        />
      )}

      {previewCanvas && createPortal((
        <div
          onClick={() => setPreviewCanvas(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 16,
            padding: 32,
            background: 'rgba(3,7,18,0.72)',
            backdropFilter: 'blur(4px)',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: 'min(880px, 92vw)',
              maxHeight: '82vh',
              width: '100%',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
              borderRadius: 20,
              overflow: 'hidden',
              border: '1px solid rgba(148,163,184,0.2)',
              background: 'var(--bg-elevated, #0f172a)',
              boxShadow: '0 24px 60px rgba(2,6,23,0.5)',
            }}
          >
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              padding: '14px 16px',
              borderBottom: '1px solid rgba(148,163,184,0.14)',
            }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {previewCanvas.name}
                </div>
                {previewCanvas.user?.name && (
                  <div style={{ marginTop: 2, fontSize: 11, color: 'var(--text-muted)' }}>
                    by {previewCanvas.user.name}
                  </div>
                )}
              </div>
              <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
                {onOpenCanvas && (
                  <button
                    onClick={() => { const c = previewCanvas; setPreviewCanvas(null); onOpenCanvas(c); }}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 6,
                      border: '1px solid rgba(13,101,217,0.28)',
                      background: 'var(--accent-dim)', color: 'var(--accent)',
                      borderRadius: 10, padding: '7px 12px',
                      fontSize: 12, fontWeight: 700, cursor: 'pointer',
                      fontFamily: 'Syne, sans-serif',
                    }}
                  >
                    <DuotoneIcon svg={ICONS.pencil} size={13} />
                    Open in editor
                  </button>
                )}
                <button
                  onClick={() => setPreviewCanvas(null)}
                  title="Close preview"
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    border: '1px solid rgba(148,163,184,0.24)',
                    background: 'rgba(148,163,184,0.1)', color: 'var(--text-secondary)',
                    borderRadius: 10, padding: '7px 10px', cursor: 'pointer',
                  }}
                >
                  <DuotoneIcon svg={ICONS.close} size={13} />
                </button>
              </div>
            </div>
            <div style={{
              flex: 1,
              minHeight: 0,
              padding: 20,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'repeating-conic-gradient(rgba(148,163,184,0.08) 0% 25%, transparent 0% 50%) 50% / 20px 20px',
            }}>
              {(previewCanvas.previewSvg || previewCanvas.svg) ? (
                <img
                  src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(previewCanvas.previewSvg || previewCanvas.svg)}`}
                  alt={previewCanvas.name}
                  style={{ maxWidth: '100%', maxHeight: '60vh', objectFit: 'contain', borderRadius: 8, background: '#fff' }}
                />
              ) : (
                <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>No preview available.</div>
              )}
            </div>
          </div>
        </div>
      ), document.body)}
      </div>
    </div>
  );
}
