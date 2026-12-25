import React, { useState } from 'react';
import { Volume2 } from 'lucide-react';
import { isSpeechSupported, speakEnglish } from '../lib/tts';

interface SpeakButtonProps {
  text: string;
  label?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const SpeakButton: React.FC<SpeakButtonProps> = ({
  text,
  label,
  size = 'md',
  className = '',
}) => {
  const [speaking, setSpeaking] = useState(false);
  const supported = isSpeechSupported();

  const handleSpeak = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!supported) return;
    setSpeaking(true);
    speakEnglish(text);
    window.setTimeout(() => setSpeaking(false), 900);
  };

  const sizeClasses = {
    sm: 'px-2.5 py-1.5 text-xs gap-1',
    md: 'px-3.5 py-2 text-sm gap-1.5',
    lg: 'px-4 py-2.5 text-base gap-2',
  }[size];

  return (
    <button
      type="button"
      onClick={handleSpeak}
      disabled={!supported}
      title={supported ? 'Phát âm giọng Anh-Anh (en-GB)' : 'Trình duyệt không hỗ trợ phát âm'}
      className={`inline-flex items-center justify-center rounded-xl font-medium transition active:scale-95 ${
        speaking
          ? 'bg-teal-600 text-white shadow-sm'
          : 'bg-teal-50 text-teal-700 hover:bg-teal-100 dark:bg-teal-900/40 dark:text-teal-300 dark:hover:bg-teal-900/60'
      } disabled:opacity-40 ${sizeClasses} ${className}`}
    >
      <Volume2 className={size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
      {label && <span>{label}</span>}
    </button>
  );
};
