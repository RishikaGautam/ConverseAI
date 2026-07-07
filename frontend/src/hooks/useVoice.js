import { useCallback, useRef, useState } from "react";

const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

export function useVoice() {
  const [listening, setListening]   = useState(false);
  const [speaking, setSpeaking]     = useState(false);
  const [liveText, setLiveText]     = useState("");
  const recognizerRef               = useRef(null);
  const isSupported                 = Boolean(SR);

  // Resolve a good English voice — voices load asynchronously in some browsers
  function getVoice() {
    const voices = window.speechSynthesis.getVoices();
    return (
      voices.find((v) => v.lang === "en-US" && /natural|neural|premium/i.test(v.name)) ||
      voices.find((v) => v.lang === "en-US") ||
      voices[0] ||
      null
    );
  }

  const speak = useCallback((text, onDone) => {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate  = 1.0;
    utter.pitch = 1.0;
    const voice = getVoice();
    if (voice) utter.voice = voice;
    utter.onstart = () => setSpeaking(true);
    utter.onend   = () => { setSpeaking(false); onDone?.(); };
    utter.onerror = () => { setSpeaking(false); onDone?.(); };
    // Chrome desktop sometimes stalls synthesis; this keeps it alive
    window.speechSynthesis.speak(utter);
  }, []);

  const stopSpeaking = useCallback(() => {
    window.speechSynthesis.cancel();
    setSpeaking(false);
  }, []);

  const startListening = useCallback((onFinal) => {
    if (!SR) return;
    stopSpeaking();

    const r = new SR();
    r.lang            = "en-US";
    r.continuous      = false;
    r.interimResults  = true;
    recognizerRef.current = r;

    r.onstart  = () => setListening(true);
    r.onend    = () => { setListening(false); setLiveText(""); };
    r.onerror  = () => { setListening(false); setLiveText(""); };

    r.onresult = (e) => {
      const text = Array.from(e.results)
        .map((res) => res[0].transcript)
        .join("");
      setLiveText(text);
      if (e.results[e.results.length - 1].isFinal && text.trim()) {
        onFinal(text.trim());
      }
    };

    r.start();
  }, [stopSpeaking]);

  const stopListening = useCallback(() => {
    recognizerRef.current?.stop();
    setListening(false);
    setLiveText("");
  }, []);

  return { isSupported, listening, speaking, liveText, speak, stopSpeaking, startListening, stopListening };
}
