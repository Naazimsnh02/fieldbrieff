import { useConversation } from '@elevenlabs/react';
import { useState, useCallback, useEffect, useRef } from 'react';

const NUM_BARS = 24;

export default function VoiceAgent({ agentId }) {
  const [messages, setMessages] = useState([]);
  const [error, setError] = useState(null);
  const barsRef = useRef([]);

  const conversation = useConversation({
    onConnect: () => {
      console.log('Connected to FieldBrieff');
      setError(null);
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

  // Animate visualizer bars
  useEffect(() => {
    if (!isConnected) return;

    let frame;
    const animate = () => {
      barsRef.current.forEach((bar, i) => {
        if (!bar) return;
        const base = isSpeaking ? 20 : 6;
        const variance = isSpeaking ? 28 : 8;
        const speed = isSpeaking ? 0.008 : 0.003;
        const h = base + Math.sin(Date.now() * speed + i * 0.7) * variance * Math.random();
        bar.style.height = `${Math.max(3, h)}px`;
        bar.style.opacity = isSpeaking ? '0.8' : '0.4';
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
    ? 'Ready'
    : isSpeaking
      ? 'FieldBrieff is speaking'
      : 'Listening';

  const indicatorClass = !isConnected
    ? ''
    : isSpeaking
      ? 'speaking'
      : 'active';

  return (
    <div className="voice-console">
      {/* Header */}
      <div className="console-header">
        <span className="console-title">Voice Console</span>
        <div className={`console-indicator ${indicatorClass}`}>
          <div className="console-indicator-dot" />
          {statusText}
        </div>
      </div>

      {/* Waveform / PTT area */}
      <div className={`waveform-area ${isConnected ? 'active' : ''}`}>
        {/* Visualizer */}
        {isConnected && (
          <div className="visualizer">
            {Array.from({ length: NUM_BARS }).map((_, i) => (
              <div
                key={i}
                ref={el => barsRef.current[i] = el}
                className="vis-bar"
                style={{
                  height: '4px',
                  background: isSpeaking ? 'var(--accent)' : 'var(--green)',
                }}
              />
            ))}
          </div>
        )}

        {/* PTT Button */}
        {!isConnected ? (
          <button className="ptt-btn" onClick={startConversation} aria-label="Start conversation">
            <svg className="ptt-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
              <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
              <line x1="12" y1="19" x2="12" y2="23" />
              <line x1="8" y1="23" x2="16" y2="23" />
            </svg>
          </button>
        ) : (
          <button className="ptt-btn stop" onClick={stopConversation} aria-label="End conversation">
            <div className="stop-icon" />
          </button>
        )}

        {/* Label */}
        <span className={`ptt-label ${isConnected ? 'active' : ''}`}>
          {!isConnected ? 'Tap to connect' : 'Tap to end'}
        </span>

        {/* Error */}
        {error && (
          <div style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '11px',
            color: 'var(--red)',
            marginTop: '8px',
          }}>
            {error}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="console-footer">
        <span className="latency-tag">WebRTC / Low Latency</span>
        <span className="webrtc-badge">WebRTC</span>
      </div>
    </div>
  );
}
