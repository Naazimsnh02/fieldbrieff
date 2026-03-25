import { useConversation } from '@elevenlabs/react';
import { useState, useCallback, useEffect, useRef } from 'react';
import PhotoQuery from './PhotoQuery';

const NUM_BARS = 40;

export default function VoiceAgent({ agentId }) {
  const [messages, setMessages] = useState([]);
  const [error, setError] = useState(null);
  const barsRef = useRef([]);
  const orbRef = useRef(null);
  const pendingContextRef = useRef(null); // image description waiting to be sent on connect

  const conversation = useConversation({
    onConnect: () => {
      console.log('Connected to FieldBrieff');
      setError(null);
      // Send any image description that was captured before the session started
      if (pendingContextRef.current) {
        conversation.sendContextualUpdate(pendingContextRef.current);
        console.log('[Vision] Sent pending image context on connect');
        pendingContextRef.current = null;
      }
    },
    onDisconnect: () => console.log('Disconnected'),
    onMessage: (message) => {
      console.log('Message:', message);
      setMessages(prev => [...prev, message]);
    },
    onError: (err) => {
      console.error('Error:', err);
      setError('Connection failed. Check mic permissions.');
    },
    onModeChange: (mode) => console.log('Mode:', mode),
  });

  const isConnected = conversation.status === 'connected';
  const isSpeaking = conversation.isSpeaking;

  // Animate circular visualizer bars
  useEffect(() => {
    if (!isConnected) return;

    let frame;
    const animate = () => {
      barsRef.current.forEach((bar, i) => {
        if (!bar) return;
        const angle = (i / NUM_BARS) * Math.PI * 2;
        const base = isSpeaking ? 18 : 6;
        const variance = isSpeaking ? 24 : 10;
        const speed = isSpeaking ? 0.006 : 0.003;
        const h = base + Math.sin(Date.now() * speed + i * 0.5 + angle) * variance * (0.5 + Math.random() * 0.5);
        const clampedH = Math.max(4, h);
        bar.style.height = `${clampedH}px`;
        bar.style.opacity = isSpeaking ? String(0.6 + Math.sin(Date.now() * 0.004 + i) * 0.3) : '0.35';
      });
      frame = requestAnimationFrame(animate);
    };
    animate();
    return () => cancelAnimationFrame(frame);
  }, [isConnected, isSpeaking]);

  const startConversation = useCallback(async () => {
    try {
      setError(null);
      await navigator.mediaDevices.getUserMedia({ audio: true });
      await conversation.startSession({ agentId });
    } catch (err) {
      console.error('Failed to start:', err);
      setError(err.message || 'Failed to start conversation');
    }
  }, [agentId, conversation]);

  const stopConversation = useCallback(async () => {
    await conversation.endSession();
  }, [conversation]);

  const statusText = !isConnected
    ? 'Ready to connect'
    : isSpeaking
      ? 'FieldBrieff is speaking'
      : 'Listening...';

  const stateClass = !isConnected
    ? 'idle'
    : isSpeaking
      ? 'speaking'
      : 'listening';

  return (
    <div className={`voice-console ${stateClass}`}>
      {/* Ambient glow layers */}
      <div className="vc-glow-layer" />
      <div className="vc-glow-layer secondary" />

      {/* Orb area */}
      <div className="vc-orb-area">
        {/* Pulse rings when active */}
        {isConnected && (
          <>
            <div className={`vc-ring vc-ring-1 ${stateClass}`} />
            <div className={`vc-ring vc-ring-2 ${stateClass}`} />
            <div className={`vc-ring vc-ring-3 ${stateClass}`} />
          </>
        )}

        {/* Circular visualizer */}
        {isConnected && (
          <div className={`vc-circular-vis ${stateClass}`}>
            {Array.from({ length: NUM_BARS }).map((_, i) => {
              const angle = (i / NUM_BARS) * 360;
              return (
                <div
                  key={i}
                  ref={el => barsRef.current[i] = el}
                  className="vc-vis-bar"
                  style={{
                    transform: `rotate(${angle}deg) translateY(-58px)`,
                    height: '4px',
                  }}
                />
              );
            })}
          </div>
        )}

        {/* Orb button */}
        <div ref={orbRef} className={`vc-orb ${stateClass}`}>
          <div className="vc-orb-inner">
            {!isConnected ? (
              <button className="vc-btn" onClick={startConversation} aria-label="Start conversation">
                <svg className="vc-mic-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                  <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                  <line x1="12" y1="19" x2="12" y2="23" />
                  <line x1="8" y1="23" x2="16" y2="23" />
                </svg>
              </button>
            ) : (
              <button className="vc-btn active" onClick={stopConversation} aria-label="End conversation">
                <div className="vc-stop-icon" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Status */}
      <div className={`vc-status ${stateClass}`}>
        <div className={`vc-status-dot ${stateClass}`} />
        <span>{statusText}</span>
      </div>

      {/* Label */}
      <span className={`vc-label ${stateClass}`}>
        {!isConnected ? 'Tap to start' : 'Tap to end session'}
      </span>

      {/* Photo Query — Gemini Vision bridge */}
      <div className="vc-photo-divider">
        <span>or</span>
      </div>
      <PhotoQuery
        onImageAnalyzed={(description) => {
          if (isConnected) {
            conversation.sendContextualUpdate(description);
            console.log('[Vision] Sent image context to active session');
          } else {
            pendingContextRef.current = description;
            console.log('[Vision] Stored image context — will send on connect');
          }
        }}
        isConnected={isConnected}
      />

      {/* Error */}
      {error && (
        <div className="vc-error">{error}</div>
      )}

    </div>
  );
}
