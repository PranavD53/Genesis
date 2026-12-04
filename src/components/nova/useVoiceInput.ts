import { useEffect, useRef, useState } from 'react';

// Formats the server accepts: Chrome, Edge and Firefox record WebM or Ogg; Safari records MP4.
const RECORDING_TYPES = ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/mp4'];
const MAX_RECORDING_MS = 25_000; // Sarvam's real-time limit is 30 s
const PAUSE_MS = 1_500; // a pause this long after speech sends the request
const NO_SPEECH_MS = 8_000; // give up when nothing is said
const SPEECH_LEVEL = 0.015; // input loudness (RMS) that counts as speech

type Outcome = 'send' | 'silent' | 'cancel';

/**
 * Push-to-talk for Nova. start() opens the microphone. The recording ends when the founder pauses,
 * taps stop, or talks for 25 s, and the microphone is released as soon as it ends.
 */
export function useVoiceInput(onRecorded: (recording: Blob) => void, onProblem: (message: string) => void) {
  const [listening, setListening] = useState(false);
  const finishRef = useRef<((outcome: Outcome) => void) | null>(null);
  const opening = useRef(false);
  const mounted = useRef(true);
  const handlers = useRef({ onRecorded, onProblem });
  handlers.current = { onRecorded, onProblem };

  // Never leave the microphone on once Nova is gone.
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      finishRef.current?.('cancel');
    };
  }, []);

  const start = async () => {
    if (finishRef.current || opening.current) return;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined' || typeof AudioContext === 'undefined') {
      handlers.current.onProblem("This browser can't record audio. Type to Nova instead.");
      return;
    }
    // Made during the tap or key press, so the browser lets it run.
    const audioContext = new AudioContext();
    void audioContext.resume();
    let stream: MediaStream;
    opening.current = true;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
      void audioContext.close();
      const blocked = err instanceof DOMException && (err.name === 'NotAllowedError' || err.name === 'SecurityError');
      handlers.current.onProblem(
        blocked
          ? 'Microphone access is blocked. Allow it in your browser settings to talk to Nova.'
          : "Couldn't find a working microphone. Check it's connected, or type to Nova instead."
      );
      return;
    } finally {
      opening.current = false;
    }
    const release = () => {
      stream.getTracks().forEach(track => track.stop());
      void audioContext.close();
    };
    if (!mounted.current) return release();

    try {
      const mimeType = RECORDING_TYPES.find(type => MediaRecorder.isTypeSupported(type));
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      const chunks: Blob[] = [];
      recorder.ondataavailable = e => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      // Watch the input level, so a pause after speaking sends the request without a second tap.
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 2048;
      audioContext.createMediaStreamSource(stream).connect(analyser);
      const samples = new Float32Array(analyser.fftSize);
      const startedAt = Date.now();
      let lastSpeech = 0;
      let outcome: Outcome = 'send';

      const finish = (how: Outcome) => {
        if (recorder.state === 'inactive') return;
        outcome = how;
        recorder.stop();
      };

      recorder.onstop = () => {
        window.clearInterval(timer);
        if (finishRef.current === finish) finishRef.current = null;
        release();
        setListening(false);
        if (outcome === 'send' && chunks.length > 0) {
          handlers.current.onRecorded(new Blob(chunks, { type: recorder.mimeType || mimeType || 'audio/webm' }));
        } else if (outcome === 'silent') {
          handlers.current.onProblem("I didn't hear anything. Tap the mic and try again.");
        }
      };

      recorder.start();
      const timer = window.setInterval(() => {
        const now = Date.now();
        if (now - startedAt > MAX_RECORDING_MS) return finish('send');
        // A suspended audio graph reads as silence, so judge pauses only while it runs.
        if (audioContext.state !== 'running') return;
        analyser.getFloatTimeDomainData(samples);
        let sum = 0;
        for (const s of samples) sum += s * s;
        if (Math.sqrt(sum / samples.length) > SPEECH_LEVEL) lastSpeech = now;
        if (lastSpeech && now - lastSpeech > PAUSE_MS) finish('send');
        else if (!lastSpeech && now - startedAt > NO_SPEECH_MS) finish('silent');
      }, 100);
      finishRef.current = finish;
      setListening(true);
    } catch {
      release();
      handlers.current.onProblem("Couldn't start recording. Type to Nova instead.");
    }
  };

  return {
    listening,
    start,
    /** Stop now and send what was said. */
    stop: () => finishRef.current?.('send'),
    /** Stop now and discard the recording. */
    cancel: () => finishRef.current?.('cancel')
  };
}
