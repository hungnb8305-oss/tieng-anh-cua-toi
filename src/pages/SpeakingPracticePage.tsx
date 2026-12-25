import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  HelpCircle,
  Mic,
  MicOff,
  Play,
  RotateCcw,
  Shuffle,
  Square,
  Volume2,
} from 'lucide-react';
import rawSpeaking15Data from '../data/speaking_15_1.json';
import {
  evaluateSpokenSentence,
  Speaking15Sentence,
  Speaking15Topic,
  SpeakingEvalResult,
} from '../lib/speakingEval';
import { speakEnglish } from '../lib/tts';

const PROGRESS_STORAGE_KEY = 'a2_speaking_15_1_progress_v1';
const CUSTOM_TEXT_STORAGE_KEY = 'a2_speaking_15_1_custom_v1';

interface SentenceProgressRecord {
  bestScore: number;
  practicedCount: number;
  mastered: boolean;
  lastPracticedAt: string;
}

type ProgressMap = Record<string, SentenceProgressRecord>;
type CustomTextMap = Record<string, string>;

// Khai báo kiểu tối giản cho Web Speech Recognition trên trình duyệt
interface BrowserSpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

interface BrowserSpeechRecognitionEvent {
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
}

type SpeechRecognitionConstructor = new () => BrowserSpeechRecognitionInstance;

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

function loadProgressMap(): ProgressMap {
  try {
    const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ProgressMap) : {};
  } catch {
    return {};
  }
}

function saveProgressMap(map: ProgressMap): void {
  try {
    localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Bỏ qua lỗi quota nếu trình duyệt chặn storage
  }
}

function loadCustomTextMap(): CustomTextMap {
  try {
    const raw = localStorage.getItem(CUSTOM_TEXT_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as CustomTextMap) : {};
  } catch {
    return {};
  }
}

function saveCustomTextMap(map: CustomTextMap): void {
  try {
    localStorage.setItem(CUSTOM_TEXT_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Bỏ qua
  }
}

interface SentencePracticeCardProps {
  sentence: Speaking15Sentence;
  topicTitle: string;
  progress?: SentenceProgressRecord;
  customEnglish?: string;
  speechSupported: boolean;
  hideAnswerInitially?: boolean;
  onUpdateProgress: (sentenceId: string, score: number, manualMastered?: boolean) => void;
  onSaveCustomEnglish: (sentenceId: string, customText: string | null) => void;
}

const SentencePracticeCard: React.FC<SentencePracticeCardProps> = ({
  sentence,
  topicTitle,
  progress,
  customEnglish,
  speechSupported,
  hideAnswerInitially = false,
  onUpdateProgress,
  onSaveCustomEnglish,
}) => {
  const [variantIdx, setVariantIdx] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [showQuestionHint, setShowQuestionHint] = useState(false);
  const [answerRevealed, setAnswerRevealed] = useState(!hideAnswerInitially);

  // Chế độ chỉnh sửa câu theo thông tin cá nhân
  const [isEditingCustom, setIsEditingCustom] = useState(false);
  const [draftCustom, setDraftCustom] = useState('');

  // Nhận diện giọng nói (SpeechRecognition)
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [evalResult, setEvalResult] = useState<SpeakingEvalResult | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognitionInstance | null>(null);
  const latestTranscriptRef = useRef<string>('');

  // Thu âm giọng nói thật để tự nghe lại (MediaRecorder)
  const [isRecordingAudio, setIsRecordingAudio] = useState(false);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    setVariantIdx(0);
    setShowHint(false);
    setShowQuestionHint(false);
    setAnswerRevealed(!hideAnswerInitially);
    setIsEditingCustom(false);
    setEvalResult(null);
    setInterimTranscript('');
    setMicError(null);
    if (recognitionRef.current) {
      recognitionRef.current.abort();
      recognitionRef.current = null;
    }
    setIsListening(false);
  }, [sentence.id, hideAnswerInitially]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
      if (recordedAudioUrl) {
        URL.revokeObjectURL(recordedAudioUrl);
      }
    };
  }, [recordedAudioUrl]);

  const activeVariant = sentence.variants?.[variantIdx];
  const baseEnglish = activeVariant?.english ?? sentence.english;
  const activeEnglish = customEnglish?.trim() ? customEnglish.trim() : baseEnglish;
  const activePronVi = activeVariant?.pronunciationVi ?? sentence.pronunciationVi;
  const activeMeaningVi = activeVariant?.meaningVi ?? sentence.meaningVi;

  const handleToggleSpeechEval = () => {
    setMicError(null);
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setMicError(
        'Trình duyệt này chưa hỗ trợ chấm phát âm tự động. Bạn hãy dùng nút "Thu âm giọng tôi" kế bên để ghi âm và nghe lại đối chiếu nhé!'
      );
      return;
    }

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      return;
    }

    try {
      const recognition = new Ctor();
      recognition.lang = 'en-US';
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      latestTranscriptRef.current = '';
      setInterimTranscript('');
      setEvalResult(null);

      recognition.onresult = (event) => {
        let combined = '';
        for (let i = 0; i < event.results.length; i++) {
          combined += event.results[i][0].transcript + ' ';
        }
        const cleaned = combined.trim();
        latestTranscriptRef.current = cleaned;
        setInterimTranscript(cleaned);
      };

      recognition.onerror = (err) => {
        const code = err?.error ?? '';
        if (code === 'not-allowed' || code === 'service-not-allowed') {
          setMicError(
            'Chưa được cấp quyền Micro. Hãy bấm biểu tượng ổ khóa trên thanh địa chỉ trình duyệt để cho phép Micro.'
          );
        } else if (code === 'no-speech') {
          setMicError('Chưa thu được giọng nói. Hãy bấm nút Nói và đọc to ngay sau khi bấm nhé.');
        } else if (code !== 'aborted') {
          setMicError(
            'Không kết nối được bộ nhận diện giọng nói (có thể đang offline). Bạn vẫn dùng được nút "Thu âm giọng tôi" để tự nghe lại!'
          );
        }
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
        const finalSpoken = latestTranscriptRef.current.trim();
        if (finalSpoken) {
          const res = evaluateSpokenSentence(activeEnglish, finalSpoken);
          setEvalResult(res);
          setAnswerRevealed(true);
          onUpdateProgress(sentence.id, res.accuracyPercent);
        }
      };

      recognitionRef.current = recognition;
      setIsListening(true);
      recognition.start();
    } catch {
      setIsListening(false);
      setMicError('Không thể khởi động Micro trên trình duyệt này.');
    }
  };

  const handleToggleAudioRecord = async () => {
    setMicError(null);
    if (isRecordingAudio && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecordingAudio(false);
      return;
    }

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setMicError('Thiết bị này không hỗ trợ ghi âm trực tiếp trên trình duyệt.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        if (recordedAudioUrl) {
          URL.revokeObjectURL(recordedAudioUrl);
        }
        const url = URL.createObjectURL(blob);
        setRecordedAudioUrl(url);
        stream.getTracks().forEach((t) => t.stop());
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecordingAudio(true);
    } catch {
      setMicError('Vui lòng cho phép quyền Micro để thu âm giọng nói của bạn.');
    }
  };

  const playRecordedVoice = () => {
    if (!recordedAudioUrl) return;
    const audio = new Audio(recordedAudioUrl);
    void audio.play();
  };

  const startEditCustom = () => {
    setDraftCustom(activeEnglish);
    setIsEditingCustom(true);
    setAnswerRevealed(true);
  };

  const saveEditCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draftCustom.trim();
    if (!trimmed || trimmed === baseEnglish) {
      onSaveCustomEnglish(sentence.id, null);
    } else {
      onSaveCustomEnglish(sentence.id, trimmed);
    }
    setEvalResult(null);
    setIsEditingCustom(false);
  };

  const isMastered = Boolean(progress?.mastered);
  const isVietnameseCuePrompt =
    /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(
      sentence.examinerQuestion
    );
  const isCore151 = sentence.sourceTag !== 'A2 mở rộng';

  return (
    <div
      className={`rounded-2xl border p-4 sm:p-5 space-y-4 transition ${
        isMastered
          ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-200/80 dark:border-emerald-800/60'
          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
      }`}
    >
      {/* Câu hỏi của giám khảo */}
      <div className="rounded-xl bg-slate-100/80 dark:bg-slate-800/75 p-3 space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {isVietnameseCuePrompt ? 'Thẻ gợi ý Part 2' : 'Giám khảo hỏi'} • {topicTitle}
            </span>
            <span
              className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                isCore151
                  ? 'bg-teal-100/90 dark:bg-teal-950/80 text-teal-800 dark:text-teal-300'
                  : 'bg-indigo-100/90 dark:bg-indigo-950/80 text-indigo-800 dark:text-indigo-300'
              }`}
            >
              {isCore151 ? 'Gốc 15.1' : 'A2 thường gặp'}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowQuestionHint((p) => !p)}
              className="px-2 py-1 rounded-lg text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700 transition"
            >
              {showQuestionHint ? 'Ẩn gợi ý' : isVietnameseCuePrompt ? 'Xem hướng dẫn' : 'Đọc & dịch câu hỏi'}
            </button>
            {!isVietnameseCuePrompt && (
              <button
                type="button"
                onClick={() => speakEnglish(sentence.examinerQuestion, 0.9)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold transition"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>Nghe hỏi</span>
              </button>
            )}
          </div>
        </div>

        <p className="text-sm sm:text-base font-semibold text-slate-800 dark:text-slate-100">
          “{sentence.examinerQuestion}”
        </p>

        {showQuestionHint && (
          <div className="pt-1 border-t border-slate-200/80 dark:border-slate-700/70 text-xs space-y-0.5">
            <p className="text-amber-700 dark:text-amber-300 font-medium">
              Cách đọc: {sentence.examinerPronVi}
            </p>
            <p className="text-slate-600 dark:text-slate-300">
              Nghĩa: {sentence.examinerVi}
            </p>
          </div>
        )}
      </div>

      {/* Chọn nhanh biến thể có sẵn trong mục 15.1 (nếu có) */}
      {sentence.variants && sentence.variants.length > 1 && !customEnglish && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-slate-500 dark:text-slate-400 mr-1">
            Chọn mẫu trong sách:
          </span>
          {sentence.variants.map((v, idx) => (
            <button
              key={v.label}
              type="button"
              onClick={() => {
                setVariantIdx(idx);
                setEvalResult(null);
              }}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                variantIdx === idx
                  ? 'bg-teal-700 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>
      )}

      {/* Câu trả lời để tập nói */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
              Câu trả lời tập nói
            </span>
            {customEnglish && (
              <span className="px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-[11px] font-semibold">
                Câu cá nhân của bạn
              </span>
            )}
            {progress && progress.bestScore > 0 && (
              <span
                className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                  progress.bestScore >= 75
                    ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300'
                    : 'bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300'
                }`}
              >
                Cao nhất: {progress.bestScore}%
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={startEditCustom}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
              title="Đổi tên, quê quán, tuổi... theo đúng thông tin của bạn để tập nói đi thi"
            >
              <Edit3 className="w-3 h-3" />
              <span>Đổi theo ý bạn</span>
            </button>
            {customEnglish && (
              <button
                type="button"
                onClick={() => {
                  onSaveCustomEnglish(sentence.id, null);
                  setEvalResult(null);
                }}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition"
                title="Khôi phục câu mẫu gốc trong 15.1"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Câu gốc</span>
              </button>
            )}
          </div>
        </div>

        {isEditingCustom ? (
          <form onSubmit={saveEditCustom} className="space-y-2">
            <textarea
              rows={2}
              value={draftCustom}
              onChange={(e) => setDraftCustom(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-teal-400 dark:border-teal-600 bg-slate-50 dark:bg-slate-800 text-base font-medium focus:outline-none focus:ring-2 focus:ring-teal-600"
              placeholder="Nhập câu trả lời tiếng Anh của riêng bạn..."
            />
            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="px-3.5 py-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold transition"
              >
                Lưu câu của bạn
              </button>
              <button
                type="button"
                onClick={() => setIsEditingCustom(false)}
                className="px-3 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold"
              >
                Hủy
              </button>
            </div>
          </form>
        ) : !answerRevealed ? (
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-4 text-center space-y-2">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Đang ẩn câu mẫu để bạn tự phản xạ trả lời câu hỏi của giám khảo!
            </p>
            <button
              type="button"
              onClick={() => setAnswerRevealed(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 text-xs font-bold border border-teal-200 dark:border-teal-800"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Xem câu trả lời mẫu</span>
            </button>
          </div>
        ) : (
          <>
            <p className="text-lg sm:text-xl font-bold leading-relaxed text-slate-900 dark:text-white">
              “{activeEnglish}”
            </p>

            {/* Nút Hiện/Ẩn cách đọc gợi ý bằng tiếng Việt & dịch nghĩa */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowHint((p) => !p)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-teal-700 dark:text-teal-300 bg-teal-50/90 hover:bg-teal-100 dark:bg-teal-950/60 dark:hover:bg-teal-900/60 border border-teal-200/70 dark:border-teal-800/70 transition"
                >
                  {showHint ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5" />
                      <span>Ẩn cách đọc &amp; dịch</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5" />
                      <span>Hiện cách đọc &amp; dịch tiếng Việt</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => speakEnglish(activeEnglish, 0.72)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/50 dark:hover:bg-amber-900/60 text-amber-800 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/70 transition"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Nghe chậm 0.75x</span>
                </button>

                <button
                  type="button"
                  onClick={() => speakEnglish(activeEnglish, 0.96)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 transition"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Nghe chuẩn 1.0x</span>
                </button>
              </div>

              {showHint && (
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/75 border border-slate-200/80 dark:border-slate-700/80 px-3.5 py-2.5 space-y-1.5 text-sm">
                  {!customEnglish ? (
                    <>
                      <p className="text-amber-700 dark:text-amber-300 font-medium leading-relaxed">
                        <span className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500 mr-1.5">
                          Cách đọc:
                        </span>
                        {activePronVi}
                      </p>
                      <p className="text-slate-700 dark:text-slate-200 leading-relaxed">
                        <span className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500 mr-1.5">
                          Dịch nghĩa:
                        </span>
                        {activeMeaningVi}
                      </p>
                    </>
                  ) : (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Câu gốc trong sách: <strong>{baseEnglish}</strong> ({activePronVi} —{' '}
                      {activeMeaningVi})
                    </p>
                  )}
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Khu vực Bấm Mic Tập Nói + Thu âm nghe lại */}
      <div className="pt-1 flex flex-wrap items-center gap-2">
        {speechSupported && (
          <button
            type="button"
            onClick={handleToggleSpeechEval}
            className={`flex-1 min-w-[180px] py-3 px-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-xs transition active:scale-[0.99] ${
              isListening
                ? 'bg-rose-600 hover:bg-rose-700 text-white animate-pulse'
                : 'bg-teal-700 hover:bg-teal-800 text-white'
            }`}
          >
            {isListening ? (
              <>
                <MicOff className="w-4 h-4" />
                <span>Đang nghe... Bấm để chấm</span>
              </>
            ) : (
              <>
                <Mic className="w-4 h-4" />
                <span>Bấm Mic tập nói &amp; chấm điểm</span>
              </>
            )}
          </button>
        )}

        <button
          type="button"
          onClick={() => void handleToggleAudioRecord()}
          className={`py-3 px-3.5 rounded-xl font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 border transition ${
            isRecordingAudio
              ? 'bg-rose-50 dark:bg-rose-950/60 border-rose-400 text-rose-700 dark:text-rose-300 animate-pulse'
              : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
          }`}
        >
          {isRecordingAudio ? (
            <>
              <Square className="w-3.5 h-3.5 fill-rose-600 text-rose-600" />
              <span>Dừng thu</span>
            </>
          ) : (
            <>
              <Mic className="w-3.5 h-3.5 text-rose-500" />
              <span>Thu âm giọng tôi</span>
            </>
          )}
        </button>

        {recordedAudioUrl && !isRecordingAudio && (
          <button
            type="button"
            onClick={playRecordedVoice}
            className="py-3 px-3.5 rounded-xl font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/60 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 transition"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Nghe lại giọng mình</span>
          </button>
        )}

        <button
          type="button"
          onClick={() =>
            onUpdateProgress(sentence.id, progress?.bestScore ?? 100, !isMastered)
          }
          title={isMastered ? 'Bỏ đánh dấu đã thuộc' : 'Tự đánh dấu đã nói trôi chảy câu này'}
          className={`py-3 px-3 rounded-xl text-xs font-bold inline-flex items-center gap-1 border transition ${
            isMastered
              ? 'bg-emerald-600 border-emerald-600 text-white'
              : 'bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-emerald-400'
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>{isMastered ? 'Đã đạt' : 'Đánh dấu đạt'}</span>
        </button>
      </div>

      {/* Hiển thị lời đang nhận diện trực tiếp */}
      {isListening && (
        <div className="rounded-xl bg-rose-50/80 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/70 px-3.5 py-2.5 text-sm text-rose-800 dark:text-rose-200">
          <span className="font-semibold">Đang nghe: </span>
          <span className="italic">
            {interimTranscript || 'Hãy đọc to câu tiếng Anh vào micro...'}
          </span>
        </div>
      )}

      {micError && (
        <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-200 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
          <span>{micError}</span>
        </div>
      )}

      {/* Kết quả chấm phát âm từng từ */}
      {evalResult && (
        <div
          className={`rounded-2xl border p-4 space-y-3 ${
            evalResult.passed
              ? 'bg-emerald-50/85 dark:bg-emerald-950/35 border-emerald-200 dark:border-emerald-800/70'
              : 'bg-amber-50/85 dark:bg-amber-950/35 border-amber-200 dark:border-amber-800/70'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className={`text-lg font-extrabold ${
                  evalResult.passed
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : 'text-amber-700 dark:text-amber-300'
                }`}
              >
                Độ khớp: {evalResult.accuracyPercent}%
              </span>
              <span
                className={`px-2 py-0.5 rounded-lg text-xs font-bold ${
                  evalResult.passed
                    ? 'bg-emerald-600 text-white'
                    : 'bg-amber-600 text-white'
                }`}
              >
                {evalResult.passed ? 'Đạt chuẩn' : 'Cần luyện thêm'}
              </span>
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Chạm vào từ bất kỳ bên dưới để nghe phát âm riêng từ đó
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {evalResult.words.map((w, idx) => (
              <button
                key={`${w.displayWord}-${idx}`}
                type="button"
                onClick={() => speakEnglish(w.displayWord, 0.82)}
                title={`Bấm để nghe phát âm từ "${w.displayWord}"`}
                className={`px-2.5 py-1 rounded-lg text-sm font-bold border transition active:scale-95 ${
                  w.status === 'correct'
                    ? 'bg-emerald-100/90 dark:bg-emerald-900/60 border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200'
                    : w.status === 'close'
                    ? 'bg-amber-100/90 dark:bg-amber-900/60 border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200'
                    : 'bg-rose-100/90 dark:bg-rose-900/60 border-rose-300 dark:border-rose-700 text-rose-900 dark:text-rose-200 underline decoration-wavy'
                }`}
              >
                {w.displayWord}
              </button>
            ))}
          </div>

          {evalResult.transcript && (
            <p className="text-xs text-slate-600 dark:text-slate-300">
              <span className="font-semibold">Máy nghe được: </span>
              <span className="italic">“{evalResult.transcript}”</span>
            </p>
          )}

          <p className="text-xs font-medium text-slate-700 dark:text-slate-200">
            {evalResult.feedbackVi}
          </p>
        </div>
      )}
    </div>
  );
};

export const SpeakingPracticePage: React.FC = () => {
  const topics = useMemo(
    () => rawSpeaking15Data as unknown as Speaking15Topic[],
    []
  );

  const [mode, setMode] = useState<'topics' | 'interview'>('topics');
  const [sourceFilter, setSourceFilter] = useState<'all' | '15.1' | 'a2'>('all');
  const [selectedTopicId, setSelectedTopicId] = useState<string>('all');
  const [progressMap, setProgressMap] = useState<ProgressMap>(() => loadProgressMap());
  const [customTextMap, setCustomTextMap] = useState<CustomTextMap>(() =>
    loadCustomTextMap()
  );

  // Áp dụng bộ lọc nguồn câu hỏi (Tất cả / Gốc 15.1 / A2 thường gặp mở rộng)
  const filteredTopics = useMemo(() => {
    return topics
      .map((t) => {
        if (sourceFilter === 'all') return t;
        const matchingSentences = t.sentences.filter((s) =>
          sourceFilter === '15.1'
            ? s.sourceTag !== 'A2 mở rộng'
            : s.sourceTag === 'A2 mở rộng'
        );
        return { ...t, sentences: matchingSentences };
      })
      .filter((t) => t.sentences.length > 0);
  }, [topics, sourceFilter]);

  const countsBySource = useMemo(() => {
    let core151 = 0;
    let extraA2 = 0;
    for (const t of topics) {
      for (const s of t.sentences) {
        if (s.sourceTag === 'A2 mở rộng') extraA2++;
        else core151++;
      }
    }
    return { total: core151 + extraA2, core151, extraA2 };
  }, [topics]);

  // Chế độ phỏng vấn thử theo bộ lọc đang chọn
  const allFlatItems = useMemo(
    () =>
      filteredTopics.flatMap((t) =>
        t.sentences.map((s) => ({
          topic: t,
          sentence: s,
        }))
      ),
    [filteredTopics]
  );

  const [interviewQueue, setInterviewQueue] = useState<number[]>(() =>
    allFlatItems.map((_, idx) => idx)
  );
  const [interviewCursor, setInterviewCursor] = useState(0);
  const [blindInterview, setBlindInterview] = useState(true);

  useEffect(() => {
    setInterviewQueue(allFlatItems.map((_, idx) => idx));
    setInterviewCursor(0);
    if (
      selectedTopicId !== 'all' &&
      !filteredTopics.some((t) => t.id === selectedTopicId)
    ) {
      setSelectedTopicId('all');
    }
  }, [allFlatItems, filteredTopics, selectedTopicId]);

  const speechSupported = useMemo(() => Boolean(getSpeechRecognitionCtor()), []);

  const totalSentences = allFlatItems.length;
  const masteredSentencesCount = useMemo(
    () =>
      allFlatItems.filter(({ sentence }) => progressMap[sentence.id]?.mastered)
        .length,
    [allFlatItems, progressMap]
  );

  const handleUpdateProgress = (
    sentenceId: string,
    score: number,
    manualMastered?: boolean
  ) => {
    setProgressMap((prev) => {
      const old = prev[sentenceId];
      const nextBest = Math.max(old?.bestScore ?? 0, score);
      const nextMastered =
        manualMastered !== undefined
          ? manualMastered
          : Boolean(old?.mastered) || nextBest >= 75;
      const updated: ProgressMap = {
        ...prev,
        [sentenceId]: {
          bestScore: nextBest,
          practicedCount: (old?.practicedCount ?? 0) + 1,
          mastered: nextMastered,
          lastPracticedAt: new Date().toISOString(),
        },
      };
      saveProgressMap(updated);
      return updated;
    });
  };

  const handleSaveCustomEnglish = (sentenceId: string, customText: string | null) => {
    setCustomTextMap((prev) => {
      const next = { ...prev };
      if (!customText) {
        delete next[sentenceId];
      } else {
        next[sentenceId] = customText;
      }
      saveCustomTextMap(next);
      return next;
    });
  };

  const visibleTopics = useMemo(
    () =>
      selectedTopicId === 'all'
        ? filteredTopics
        : filteredTopics.filter((t) => t.id === selectedTopicId),
    [filteredTopics, selectedTopicId]
  );

  const speakQuestionIfEnglish = (q?: string) => {
    if (
      q &&
      !/[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(
        q
      )
    ) {
      speakEnglish(q, 0.92);
    }
  };

  const shuffleInterview = () => {
    const indices = allFlatItems.map((_, idx) => idx);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    setInterviewQueue(indices);
    setInterviewCursor(0);
    speakQuestionIfEnglish(allFlatItems[indices[0]]?.sentence.examinerQuestion);
  };

  const currentInterviewItem =
    allFlatItems[interviewQueue[interviewCursor] ?? 0] ?? allFlatItems[0];

  const speakWholeTopic = (topic: Speaking15Topic) => {
    const combined = topic.sentences
      .map((s) => customTextMap[s.id] ?? s.english)
      .join(' ');
    speakEnglish(combined, 0.92);
  };

  return (
    <div className="space-y-5 pb-6">
      {/* Đầu trang & Tiến độ tổng quan */}
      <section className="rounded-2xl bg-gradient-to-br from-teal-700 via-teal-800 to-emerald-900 text-white p-5 shadow-sm space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/15 text-teal-100 text-[11px] font-bold uppercase tracking-wider">
              Mục 15.1 &amp; Câu hỏi thi A2 thường gặp
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold leading-tight">
              Luyện Nói A2 ({topics.length} Chủ đề • {countsBySource.total} Câu)
            </h2>
            <p className="text-xs sm:text-sm text-teal-100/90">
              Gồm trọn 24 câu gốc 15.1 và {countsBySource.extraA2} câu hỏi – đáp A2 thường gặp nhất trong phòng thi.
            </p>
          </div>
          <div className="shrink-0 text-right bg-white/10 rounded-2xl px-3.5 py-2 border border-white/15">
            <p className="text-[11px] text-teal-100">Đã nói đạt</p>
            <p className="text-xl font-extrabold">
              {masteredSentencesCount}/{totalSentences}
            </p>
          </div>
        </div>

        <div className="w-full h-2 rounded-full bg-teal-950/60 overflow-hidden">
          <div
            className="h-full bg-emerald-400 rounded-full transition-all duration-300"
            style={{
              width: `${
                totalSentences > 0
                  ? Math.round((masteredSentencesCount / totalSentences) * 100)
                  : 0
              }%`,
            }}
          />
        </div>

        {/* Chuyển đổi 2 chế độ luyện nói */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={() => setMode('topics')}
            className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold transition ${
              mode === 'topics'
                ? 'bg-white text-teal-900 shadow-xs'
                : 'bg-teal-900/50 text-teal-100 hover:bg-teal-900/70 border border-white/15'
            }`}
          >
            Theo chủ đề (Tập từng câu)
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('interview');
              if (
                currentInterviewItem &&
                !/[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(
                  currentInterviewItem.sentence.examinerQuestion
                )
              ) {
                speakEnglish(currentInterviewItem.sentence.examinerQuestion, 0.92);
              }
            }}
            className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold transition ${
              mode === 'interview'
                ? 'bg-white text-teal-900 shadow-xs'
                : 'bg-teal-900/50 text-teal-100 hover:bg-teal-900/70 border border-white/15'
            }`}
          >
            Phỏng vấn thử (Phản xạ)
          </button>
        </div>
      </section>

      {/* Bộ lọc nhóm câu hỏi: Tất cả / Gốc 15.1 / Câu hỏi A2 thường gặp */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSourceFilter('all')}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
            sourceFilter === 'all'
              ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
          }`}
        >
          Tất cả ({countsBySource.total} câu)
        </button>
        <button
          type="button"
          onClick={() => setSourceFilter('15.1')}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
            sourceFilter === '15.1'
              ? 'bg-teal-700 text-white border-teal-700'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-teal-700 dark:text-teal-300'
          }`}
        >
          Gốc 15.1 ({countsBySource.core151} câu)
        </button>
        <button
          type="button"
          onClick={() => setSourceFilter('a2')}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
            sourceFilter === 'a2'
              ? 'bg-indigo-700 text-white border-indigo-700'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-indigo-700 dark:text-indigo-300'
          }`}
        >
          A2 thường gặp mở rộng ({countsBySource.extraA2} câu)
        </button>
      </div>

      {mode === 'topics' ? (
        <>
          {/* Thanh chọn nhanh các chủ đề */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            <button
              type="button"
              onClick={() => setSelectedTopicId('all')}
              className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-bold border transition ${
                selectedTopicId === 'all'
                  ? 'bg-teal-700 border-teal-700 text-white'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              Tất cả ({filteredTopics.length} chủ đề)
            </button>
            {filteredTopics.map((t) => {
              const doneInTopic = t.sentences.filter(
                (s) => progressMap[s.id]?.mastered
              ).length;
              const allTopicDone = doneInTopic === t.sentences.length;
              const isSelected = selectedTopicId === t.id;

              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedTopicId(t.id)}
                  className={`shrink-0 px-3 py-2 rounded-xl text-xs font-bold border inline-flex items-center gap-1.5 transition ${
                    isSelected
                      ? 'bg-teal-700 border-teal-700 text-white'
                      : allTopicDone
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <span>
                    {t.topicNumber}. {t.titleVi}
                  </span>
                  <span className="opacity-75 text-[11px]">
                    ({doneInTopic}/{t.sentences.length})
                  </span>
                </button>
              );
            })}
          </div>

          {/* Danh sách chủ đề & các câu tập nói */}
          <div className="space-y-6">
            {visibleTopics.map((topic) => (
              <section key={topic.id} className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                  <div>
                    <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                      {topic.topicNumber}. {topic.titleEn} ({topic.titleVi})
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {topic.unitNote} • {topic.sentences.length} mẫu câu
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => speakWholeTopic(topic)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 dark:bg-teal-950/60 dark:hover:bg-teal-900/60 text-teal-700 dark:text-teal-300 border border-teal-200/80 dark:border-teal-800/70 text-xs font-bold transition"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Nghe liền cả chủ đề</span>
                  </button>
                </div>

                {topic.tipVi && (
                  <div className="rounded-xl bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/70 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                    <HelpCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                    <span>{topic.tipVi}</span>
                  </div>
                )}

                <div className="space-y-3.5">
                  {topic.sentences.map((sentence) => (
                    <SentencePracticeCard
                      key={sentence.id}
                      sentence={sentence}
                      topicTitle={`${topic.topicNumber}. ${topic.titleVi}`}
                      progress={progressMap[sentence.id]}
                      customEnglish={customTextMap[sentence.id]}
                      speechSupported={speechSupported}
                      onUpdateProgress={handleUpdateProgress}
                      onSaveCustomEnglish={handleSaveCustomEnglish}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        </>
      ) : (
        /* Chế độ Phỏng vấn thử Part 1 */
        <section className="space-y-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-0.5">
              <p className="text-xs font-bold text-teal-700 dark:text-teal-400">
                Câu hỏi phỏng vấn {interviewCursor + 1} / {totalSentences}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Nghe giám khảo hỏi và bấm Mic trả lời ngay để rèn phản xạ phòng thi.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setBlindInterview((p) => !p)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                  blindInterview
                    ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300'
                    : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                {blindInterview ? 'Đang che câu mẫu' : 'Đang hiện câu mẫu'}
              </button>

              <button
                type="button"
                onClick={shuffleInterview}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>Trộn ngẫu nhiên</span>
              </button>
            </div>
          </div>

          {currentInterviewItem && (
            <SentencePracticeCard
              sentence={currentInterviewItem.sentence}
              topicTitle={`${currentInterviewItem.topic.topicNumber}. ${currentInterviewItem.topic.titleVi}`}
              progress={progressMap[currentInterviewItem.sentence.id]}
              customEnglish={customTextMap[currentInterviewItem.sentence.id]}
              speechSupported={speechSupported}
              hideAnswerInitially={blindInterview}
              onUpdateProgress={handleUpdateProgress}
              onSaveCustomEnglish={handleSaveCustomEnglish}
            />
          )}

          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              disabled={interviewCursor === 0}
              onClick={() => {
                const prevIdx = Math.max(0, interviewCursor - 1);
                setInterviewCursor(prevIdx);
                speakQuestionIfEnglish(
                  allFlatItems[interviewQueue[prevIdx]]?.sentence.examinerQuestion
                );
              }}
              className="px-4 py-3 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm font-bold disabled:opacity-40 transition"
            >
              Câu trước
            </button>

            <button
              type="button"
              onClick={() => {
                const nextIdx = (interviewCursor + 1) % totalSentences;
                setInterviewCursor(nextIdx);
                speakQuestionIfEnglish(
                  allFlatItems[interviewQueue[nextIdx]]?.sentence.examinerQuestion
                );
              }}
              className="flex-1 py-3 px-4 rounded-xl bg-slate-900 dark:bg-teal-600 hover:opacity-95 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition"
            >
              <span>Câu hỏi tiếp theo</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      )}
    </div>
  );
};
