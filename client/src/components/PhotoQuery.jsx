import { useState, useRef, useCallback, useEffect } from 'react';

/**
 * PhotoQuery — camera capture component for FieldBrieff
 * Captures a photo, sends to /tool/analyze-image (Gemini Vision),
 * then injects the description into the active ElevenLabs conversation.
 *
 * Props:
 *   conversation  — the useConversation() instance from the parent
 *   isConnected   — whether the voice session is active
 */

/**
 * Smart camera opener — works on both laptop (front cam) and mobile (rear cam).
 * Strategy:
 *   1. Enumerate devices to check if multiple cameras exist.
 *   2. On mobile (touch device) try 'environment' (rear) first.
 *   3. Fall back to 'user' (front) if environment fails.
 *   4. Final fallback: any video device, no facingMode constraint.
 */
async function openBestCamera() {
  const isTouchDevice = navigator.maxTouchPoints > 0;

  const attempts = isTouchDevice
    ? [
        { video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } } },
        { video: { facingMode: 'user', width: { ideal: 1280 } } },
        { video: true },
      ]
    : [
        { video: { facingMode: 'user', width: { ideal: 1280 } } },
        { video: true },
      ];

  for (const constraints of attempts) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      return stream;
    } catch {
      // try next option
    }
  }
  throw new Error('No camera found — check browser permissions.');
}

export default function PhotoQuery({ onImageAnalyzed, isConnected }) {
  const [state, setState] = useState('idle'); // idle | capturing | analyzing | done | error
  const [preview, setPreview] = useState(null);
  const [result, setResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const [facingMode, setFacingMode] = useState('environment'); // for flip toggle
  const [hasMultipleCameras, setHasMultipleCameras] = useState(false);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  // Assign stream to video element AFTER 'capturing' state causes the <video> to render.
  // Without this, srcObject is set while videoRef.current is still null (idle state = no video in DOM).
  useEffect(() => {
    if (state === 'capturing' && streamRef.current && videoRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
    }
  }, [state]);

  // ── Open camera ──────────────────────────────────────────────────────────
  const openCamera = useCallback(async () => {
    setErrorMsg(null);
    setResult(null);
    setPreview(null);

    try {
      // Check how many video input devices exist (for flip button)
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoDevices = devices.filter(d => d.kind === 'videoinput');
      setHasMultipleCameras(videoDevices.length > 1);

      const stream = await openBestCamera();
      streamRef.current = stream;

      // Detect actual facingMode from track settings
      const track = stream.getVideoTracks()[0];
      const settings = track.getSettings();
      setFacingMode(settings.facingMode || 'user');

      // srcObject is assigned in the useEffect once the <video> element renders
      setState('capturing');
    } catch (err) {
      console.error('[PhotoQuery] Camera error:', err);
      setErrorMsg(err.message || 'Camera access denied. Check browser permissions.');
      setState('error');
    }
  }, []);

  // ── Flip between front / rear camera ─────────────────────────────────────
  const flipCamera = useCallback(async () => {
    // Stop current stream
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }

    const nextFacing = facingMode === 'environment' ? 'user' : 'environment';
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: nextFacing, width: { ideal: 1280 } },
      });
      streamRef.current = stream;
      setFacingMode(nextFacing);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(() => {});
      }
    } catch (err) {
      console.error('[PhotoQuery] Flip error:', err);
      try {
        const fallback = await openBestCamera();
        streamRef.current = fallback;
        if (videoRef.current) {
          videoRef.current.srcObject = fallback;
          videoRef.current.play().catch(() => {});
        }
      } catch {}
    }
  }, [facingMode]);

  // ── Close camera stream ───────────────────────────────────────────────────
  const closeCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    setState('idle');
    setPreview(null);
  }, []);

  // ── Capture frame → analyze → inject into conversation ───────────────────
  const captureAndAnalyze = useCallback(async () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    // Draw current video frame to canvas
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Generate preview data URL
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    setPreview(dataUrl);

    // Stop camera stream
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }

    setState('analyzing');

    try {
      // Strip "data:image/jpeg;base64," prefix
      const base64 = dataUrl.split(',')[1];

      const response = await fetch('/tool/analyze-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: base64, mimeType: 'image/jpeg' }),
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.detail || err.error || 'Analysis failed');
      }

      const { description } = await response.json();
      setResult(description);
      setState('done');

      // Hand off to VoiceAgent — it decides whether to send now or queue for connect
      onImageAnalyzed?.(
        `The field worker has pointed their camera at equipment on the job site. ` +
        `Gemini Vision identified the following: ${description} ` +
        `Use this as visual context when answering their next question.`
      );

    } catch (err) {
      console.error('[PhotoQuery] Analysis error:', err);
      setErrorMsg(err.message || 'Analysis failed');
      setState('error');
    }
  }, [onImageAnalyzed, isConnected]);

  // ── Reset to idle ─────────────────────────────────────────────────────────
  const reset = useCallback(() => {
    closeCamera();
    setResult(null);
    setPreview(null);
    setErrorMsg(null);
    setState('idle');
  }, [closeCamera]);

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="photo-query">
      <canvas ref={canvasRef} style={{ display: 'none' }} />

      {/* Idle — show camera trigger button */}
      {state === 'idle' && (
        <button
          id="photo-query-btn"
          className="pq-trigger-btn"
          onClick={openCamera}
          aria-label="Point camera at equipment"
        >
          <svg className="pq-camera-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
            <circle cx="12" cy="13" r="4" />
          </svg>
          <span>Photo Query</span>
        </button>
      )}

      {/* Capturing — live camera viewfinder */}
      {state === 'capturing' && (
        <div className="pq-viewfinder">
          <div className="pq-vf-header">
            <span className="pq-vf-label">Point at panel, junction box, or pipe</span>
            <button className="pq-close-btn" onClick={closeCamera} aria-label="Close camera">✕</button>
          </div>
          <div className="pq-vf-frame">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="pq-video"
            />
            {/* Corner guides */}
            <div className="pq-corner pq-corner-tl" />
            <div className="pq-corner pq-corner-tr" />
            <div className="pq-corner pq-corner-bl" />
            <div className="pq-corner pq-corner-br" />
          </div>

          <div className="pq-capture-row">
            <button
              id="pq-capture-btn"
              className="pq-capture-btn"
              onClick={captureAndAnalyze}
              aria-label="Capture photo"
            >
              <div className="pq-shutter" />
            </button>

            {hasMultipleCameras && (
              <button
                className="pq-flip-btn"
                onClick={flipCamera}
                aria-label="Flip camera"
                title="Switch camera"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" width="20" height="20">
                  <path d="M1 4v6h6" />
                  <path d="M23 20v-6h-6" />
                  <path d="M20.49 9A9 9 0 0 0 5.64 5.64L1 10m22 4-4.64 4.36A9 9 0 0 1 3.51 15" />
                </svg>
              </button>
            )}
          </div>

          <p className="pq-vf-hint">
            {facingMode === 'environment' ? '📷 Rear camera' : '🤳 Front camera'}
            {' · '}Tap the button to capture
          </p>
        </div>
      )}

      {/* Analyzing — preview + spinner */}
      {state === 'analyzing' && (
        <div className="pq-analyzing">
          {preview && (
            <img src={preview} alt="Captured frame" className="pq-preview-img" />
          )}
          <div className="pq-spinner-wrap">
            <div className="pq-spinner" />
            <span>Analyzing with Gemini Vision…</span>
          </div>
        </div>
      )}

      {/* Done — show description + inject confirmation */}
      {state === 'done' && (
        <div className="pq-result">
          {preview && (
            <img src={preview} alt="Captured frame" className="pq-preview-img" />
          )}
          <div className="pq-result-body">
            <div className="pq-result-label">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/>
              </svg>
              Gemini Vision Analysis
            </div>
            <p className="pq-result-text">{result}</p>
            {isConnected && (
              <div className="pq-injected-note">
                ✓ Sent to FieldBrieff — listen for the spoken answer
              </div>
            )}
            {!isConnected && (
              <div className="pq-not-connected-note">
                Start a voice session to get a spoken answer about this
              </div>
            )}
          </div>
          <button className="pq-reset-btn" onClick={reset}>
            Scan another
          </button>
        </div>
      )}

      {/* Error state */}
      {state === 'error' && (
        <div className="pq-error-state">
          <span className="pq-error-msg">{errorMsg}</span>
          <button className="pq-reset-btn" onClick={reset}>Try again</button>
        </div>
      )}
    </div>
  );
}
