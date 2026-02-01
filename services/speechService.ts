// Simple wrapper for Web Speech API
// Note: SpeechRecognition is not supported in all browsers (Works best in Chrome/Android)

export const speechService = {
  // Text to Speech
  speak: (text: string, lang: string = 'hi-IN') => {
    if (!window.speechSynthesis) {
      alert("Text-to-speech not supported in this browser.");
      return;
    }
    
    // Cancel any ongoing speech
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    
    // Try to match language, fallback to Hindi/English
    // Most devices support 'hi-IN', 'en-IN', 'bn-IN', 'mr-IN'
    utterance.lang = lang; 
    utterance.rate = 0.9; // Slightly slower for clarity
    utterance.pitch = 1;

    window.speechSynthesis.speak(utterance);
  },

  stopSpeaking: () => {
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  },

  // Speech to Text
  startListening: (
    onResult: (text: string) => void, 
    onEnd: () => void,
    lang: string = 'hi-IN'
  ) => {
    // @ts-ignore - SpeechRecognition is still prefixed in some browsers
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert("Voice search not supported in this browser. Try Chrome.");
      onEnd();
      return null;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = lang;
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      onResult(transcript);
    };

    recognition.onerror = (event: any) => {
      console.error("Speech recognition error", event.error);
      onEnd();
    };

    recognition.onend = () => {
      onEnd();
    };

    try {
        recognition.start();
        return recognition;
    } catch (e) {
        console.error(e);
        onEnd();
        return null;
    }
  }
};