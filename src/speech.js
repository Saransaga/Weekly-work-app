import { Capacitor } from '@capacitor/core';
import { SpeechRecognition } from '@capacitor-community/speech-recognition';

const isNative = Capacitor.isNativePlatform();
let _partialListener = null;
let _stateListener = null;
let _active = false;

window.NativeSpeech = {
  isNative,
  isActive() { return _active; },

  async start(base, onUpdate, onDone) {
    if (!isNative) return false;
    _active = true;
    try {
      await SpeechRecognition.requestPermissions();

      if (_partialListener) { _partialListener.remove(); _partialListener = null; }
      if (_stateListener) { _stateListener.remove(); _stateListener = null; }

      _partialListener = await SpeechRecognition.addListener('partialResults', data => {
        const text = data.matches?.[0] || '';
        onUpdate(base + text);
      });

      _stateListener = await SpeechRecognition.addListener('listeningState', s => {
        if (s.status === 'stopped' && _active) {
          _active = false;
          if (_partialListener) { _partialListener.remove(); _partialListener = null; }
          if (_stateListener) { _stateListener.remove(); _stateListener = null; }
          onDone();
        }
      });

      await SpeechRecognition.start({
        language: 'en-US',
        maxResults: 2,
        partialResults: true,
        popup: false
      });

      return true;
    } catch(e) {
      console.error('NativeSpeech error:', e);
      _active = false;
      onDone();
      return false;
    }
  },

  async stop(onDone) {
    _active = false;
    if (_partialListener) { _partialListener.remove(); _partialListener = null; }
    if (_stateListener) { _stateListener.remove(); _stateListener = null; }
    try { await SpeechRecognition.stop(); } catch(e) {}
    if (onDone) onDone();
  }
};
