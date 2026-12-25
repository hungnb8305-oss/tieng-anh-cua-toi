import React, { useEffect, useRef, useState } from 'react';
import {
  FileAudio,
  Headphones,
  Pause,
  Play,
  RotateCcw,
  Undo2,
} from 'lucide-react';
import { AudioTrackMeta } from '../types';

interface AudioTrackPlayerProps {
  track: AudioTrackMeta;
}

function formatSeconds(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

/**
 * Trình phát Audio cho phần Listening:
 * - Gắn theo Track (`/audio/<fileName>`)
 * - Nút Phát/Tạm dừng, Tua lùi 5 giây, Nghe lại từ đầu
 * - Chỉnh tốc độ 0.75x / 1x cho người mới luyện nghe A2
 * - Nếu chưa có file mp3 trong `/public/audio/`, tự động hiện Placeholder hướng dẫn tên file cần chép vào
 *   mà không chặn người học xem và làm thử câu hỏi.
 */
export const AudioTrackPlayer: React.FC<AudioTrackPlayerProps> = ({ track }) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [audioStatus, setAudioStatus] = useState<'loading' | 'ready' | 'missing'>('loading');
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<0.75 | 1>(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const audioSrc = `/audio/${track.fileName}`;

  // Reset trình phát khi người học chuyển sang đề Track khác
  useEffect(() => {
    setAudioStatus('loading');
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current.playbackRate = speed;
      audioRef.current.load();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [track.fileName]);

  const applyPlaybackRate = (nextSpeed: 0.75 | 1) => {
    setSpeed(nextSpeed);
    if (audioRef.current) {
      audioRef.current.playbackRate = nextSpeed;
    }
  };

  const togglePlay = async () => {
    const el = audioRef.current;
    if (!el || audioStatus !== 'ready') return;
    if (isPlaying) {
      el.pause();
      setIsPlaying(false);
    } else {
      try {
        el.playbackRate = speed;
        await el.play();
        setIsPlaying(true);
      } catch {
        setAudioStatus('missing');
      }
    }
  };

  const handleRestart = async () => {
    const el = audioRef.current;
    if (!el || audioStatus !== 'ready') return;
    el.currentTime = 0;
    setCurrentTime(0);
    el.playbackRate = speed;
    try {
      await el.play();
      setIsPlaying(true);
    } catch {
      // ignore autoplay block
    }
  };

  const handleRewind5s = () => {
    const el = audioRef.current;
    if (!el || audioStatus !== 'ready') return;
    el.currentTime = Math.max(0, el.currentTime - 5);
    setCurrentTime(el.currentTime);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const el = audioRef.current;
    const nextTime = Number(e.target.value);
    setCurrentTime(nextTime);
    if (el && audioStatus === 'ready') {
      el.currentTime = nextTime;
    }
  };

  return (
    <div className="sticky top-14 z-20 bg-white/95 dark:bg-slate-900/95 backdrop-blur rounded-2xl border border-teal-200 dark:border-teal-900/70 shadow-xs p-4 space-y-3">
      <audio
        ref={audioRef}
        src={audioSrc}
        preload="metadata"
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) {
            setDuration(d);
            setAudioStatus('ready');
          } else {
            setAudioStatus('missing');
          }
        }}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onEnded={() => setIsPlaying(false)}
        onError={() => {
          setIsPlaying(false);
          setAudioStatus('missing');
        }}
      />

      {/* Dòng tiêu đề Track + nút chỉnh tốc độ 0.75x / 1x */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-teal-700 text-white flex items-center justify-center shrink-0">
            <Headphones className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
              {track.trackLabel}
            </p>
            {track.contextVi && (
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {track.contextVi}
              </p>
            )}
          </div>
        </div>

        {/* Chuyển đổi tốc độ phát 0.75x / 1x */}
        <div
          className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-0.5 border border-slate-200 dark:border-slate-700 shrink-0"
          role="group"
          aria-label="Tốc độ phát âm thanh"
        >
          {([0.75, 1] as const).map((rate) => (
            <button
              key={rate}
              type="button"
              onClick={() => applyPlaybackRate(rate)}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                speed === rate
                  ? 'bg-teal-700 text-white shadow-2xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
              }`}
            >
              {rate}x
            </button>
          ))}
        </div>
      </div>

      {/* Trạng thái đã có file mp3 vs Placeholder chưa có file mp3 */}
      {audioStatus === 'missing' ? (
        <div className="p-3 rounded-xl bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/70 flex items-start gap-2.5 text-xs">
          <FileAudio className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1 text-amber-900 dark:text-amber-200 leading-relaxed">
            <p className="font-bold">
              Chưa có file âm thanh cho {track.trackLabel}
            </p>
            <p>
              Hãy chép file mp3 vào thư mục{' '}
              <code className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/70 font-mono font-semibold">
                public/audio/{track.fileName}
              </code>{' '}
              để bật trình phát. Bạn vẫn có thể xem trước toàn bộ câu hỏi và làm thử bên dưới.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={audioStatus !== 'ready'}
              onClick={togglePlay}
              className="w-10 h-10 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-40 text-white flex items-center justify-center shrink-0 transition active:scale-95"
              aria-label={isPlaying ? 'Tạm dừng' : 'Phát bài nghe'}
            >
              {isPlaying ? (
                <Pause className="w-4 h-4" />
              ) : (
                <Play className="w-4 h-4 ml-0.5" />
              )}
            </button>

            <button
              type="button"
              disabled={audioStatus !== 'ready'}
              onClick={handleRewind5s}
              title="Tua lùi 5 giây"
              className="px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-40 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1 shrink-0 transition"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>-5s</span>
            </button>

            <button
              type="button"
              disabled={audioStatus !== 'ready'}
              onClick={handleRestart}
              title="Nghe lại từ đầu"
              className="px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-40 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1 shrink-0 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Nghe lại</span>
            </button>

            <div className="flex-1 flex items-center gap-2 min-w-0">
              <input
                type="range"
                min={0}
                max={duration || 100}
                step={0.5}
                disabled={audioStatus !== 'ready'}
                value={currentTime}
                onChange={handleSeek}
                className="w-full accent-teal-700 cursor-pointer"
              />
            </div>

            <span className="text-xs font-mono text-slate-500 dark:text-slate-400 shrink-0">
              {formatSeconds(currentTime)}/{formatSeconds(duration)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
