import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, Volume2 } from 'lucide-react';

const VoicePlayer = ({
  audioUrl,
  title = "Voice Note",
  speaker = "Teacher",
  textFallback = null,
  compact = false
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isReadingAloud, setIsReadingAloud] = useState(false);
  const [playError, setPlayError] = useState(false);
  const audioRef = useRef(null);

  useEffect(() => {
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setPlayError(false);
  }, [audioUrl]);

  useEffect(() => {
    return () => {
      if (window.speechSynthesis && window.speechSynthesis.speaking) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const hasValidDuration = duration > 0 && isFinite(duration) && !isNaN(duration);

  const formatTime = (secs) => {
    if (!secs || isNaN(secs) || !isFinite(secs) || secs < 0) return "0:00";
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const togglePlay = () => {
    if (!audioRef.current) return;
    setPlayError(false);
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      if (window.speechSynthesis && window.speechSynthesis.speaking) {
        window.speechSynthesis.cancel();
        setIsReadingAloud(false);
      }
      audioRef.current
        .play()
        .then(() => {
          setIsPlaying(true);
        })
        .catch((err) => {
          console.error("Playback error:", err);
          setPlayError(true);
          setIsPlaying(false);
        });
    }
  };

  const handleReadAloud = () => {
    if (!window.speechSynthesis) return;

    if (isReadingAloud) {
      window.speechSynthesis.cancel();
      setIsReadingAloud(false);
      return;
    }

    if (audioRef.current && isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    }

    const text = textFallback || "No text available";
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.92;
    utterance.pitch = 1.0;
    utterance.onend = () => setIsReadingAloud(false);
    utterance.onerror = () => setIsReadingAloud(false);

    setIsReadingAloud(true);
    window.speechSynthesis.speak(utterance);
  };

  const cleanAudio = typeof audioUrl === "string" && audioUrl.trim().length > 0 ? audioUrl.trim() : null;
  if (!cleanAudio && !textFallback) return null;

  if (compact) {
    if (cleanAudio) {
      return (
        <div className="flex items-center gap-2 bg-indigo-50/80 px-3 py-1.5 rounded-xl border border-indigo-200/80">
          <audio
            key={cleanAudio}
            ref={audioRef}
            src={cleanAudio}
            preload="metadata"
            onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
            onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
            onDurationChange={(e) => setDuration(e.currentTarget.duration)}
            onEnded={() => { setIsPlaying(false); setCurrentTime(0); }}
            className="hidden"
          />
          <button
            type="button"
            onClick={togglePlay}
            className="w-7 h-7 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white flex items-center justify-center shrink-0 shadow-sm cursor-pointer"
          >
            {isPlaying ? <Pause size={12} className="fill-white" /> : <Play size={12} className="fill-white ml-0.5" />}
          </button>
          <span className="text-[11px] font-black text-indigo-900">
            🎙️ {hasValidDuration ? formatTime(duration) : formatTime(currentTime)}
          </span>
        </div>
      );
    }
    return null;
  }

  const progressPercent = hasValidDuration
    ? Math.min(100, (currentTime / duration) * 100)
    : isPlaying
    ? 60
    : 0;

  return (
    <div className="p-4 bg-gradient-to-r from-indigo-50/90 via-purple-50/50 to-sky-50/90 rounded-2xl border border-indigo-200/70 shadow-xs space-y-3">
      {cleanAudio ? (
        <>
          <audio
            key={cleanAudio}
            ref={audioRef}
            src={cleanAudio}
            preload="metadata"
            onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
            onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
            onDurationChange={(e) => setDuration(e.currentTarget.duration)}
            onEnded={() => {
              setIsPlaying(false);
              setCurrentTime(0);
            }}
            onError={() => {
              setPlayError(true);
              setIsPlaying(false);
            }}
            className="hidden"
          />

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${isPlaying ? 'bg-emerald-500 animate-ping' : 'bg-emerald-500'}`} />
              <span className="text-xs font-black text-slate-800 truncate">
                🎙️ {title}
              </span>
              {speaker && (
                <span className="text-[10px] font-bold text-indigo-700 bg-white px-2 py-0.5 rounded-md border border-indigo-100 shrink-0">
                  {speaker}
                </span>
              )}
            </div>
            <span className="text-[10px] font-bold text-slate-500 font-mono shrink-0">
              {hasValidDuration ? `${formatTime(currentTime)} / ${formatTime(duration)}` : formatTime(currentTime)}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={togglePlay}
              className="w-11 h-11 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white flex items-center justify-center shadow-md shadow-indigo-600/25 active:scale-95 transition-all shrink-0 cursor-pointer"
              title={isPlaying ? "Pause" : "Play Voice Note"}
            >
              {isPlaying ? <Pause size={18} className="fill-white" /> : <Play size={18} className="fill-white ml-0.5" />}
            </button>

            <div className="flex-1 space-y-1.5">
              <div
                className="w-full bg-indigo-200/60 rounded-full h-2 overflow-hidden cursor-pointer"
                onClick={(e) => {
                  if (!audioRef.current || !hasValidDuration) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  const pos = (e.clientX - rect.left) / rect.width;
                  audioRef.current.currentTime = pos * duration;
                }}
              >
                <div
                  className={`bg-indigo-600 h-full rounded-full transition-all duration-150 ${!hasValidDuration && isPlaying ? 'animate-pulse' : ''}`}
                  style={{ width: `${progressPercent}%` }}
                />
              </div>

              <div className="flex items-center justify-between h-4 px-1">
                {[35, 65, 45, 95, 75, 40, 85, 60, 100, 70, 50, 90, 65, 45, 80, 55, 95, 40].map((h, i) => (
                  <span
                    key={i}
                    style={{ height: isPlaying ? `${h}%` : '25%' }}
                    className={`w-1 rounded-full transition-all duration-150 ${
                      isPlaying ? 'bg-indigo-600 animate-pulse' : 'bg-indigo-300/80'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          {playError && (
            <p className="text-[11px] font-bold text-rose-600">
              Audio format could not be played in this browser.
            </p>
          )}
        </>
      ) : textFallback ? (
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-black text-slate-800 flex items-center gap-1.5">
            <Volume2 size={14} className="text-indigo-600" />
            <span>Listen Aloud</span>
          </p>
          <button
            type="button"
            onClick={handleReadAloud}
            className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all shadow-sm active:scale-95 cursor-pointer ${
              isReadingAloud
                ? 'bg-rose-600 text-white'
                : 'bg-indigo-600 hover:bg-indigo-700 text-white'
            }`}
          >
            {isReadingAloud ? (
              <>
                <Pause size={13} className="fill-white" /> Stop
              </>
            ) : (
              <>
                <Volume2 size={13} /> Listen
              </>
            )}
          </button>
        </div>
      ) : null}
    </div>
  );
};

export default VoicePlayer;
