import React, { useState, useRef, useEffect } from 'react';
import { Mic, Square, Play, Pause, RotateCcw, Trash2, Volume2, Check } from 'lucide-react';

const VoiceRecorder = ({ onAudioReady, onRecordingComplete, onAudioClear, existingAudio = null, initialAudio = null, label = "Voice Note" }) => {
  const resolvedInitial = existingAudio ?? initialAudio ?? null;
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioUrl, setAudioUrl] = useState(resolvedInitial);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackTime, setPlaybackTime] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
  const [permissionError, setPermissionError] = useState(null);

  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const timerIntervalRef = useRef(null);
  const audioPlayerRef = useRef(null);

  useEffect(() => {
    setAudioUrl(existingAudio ?? initialAudio ?? null);
  }, [existingAudio, initialAudio]);

  useEffect(() => {
    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  const formatTime = (seconds) => {
    if (!seconds || isNaN(seconds) || !isFinite(seconds)) return "00:00";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const startRecording = async () => {
    setPermissionError(null);
    audioChunksRef.current = [];
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const preferredTypes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg;codecs=opus'
      ];
      const supportedMime =
        typeof MediaRecorder !== 'undefined' && typeof MediaRecorder.isTypeSupported === 'function'
          ? preferredTypes.find(t => MediaRecorder.isTypeSupported(t)) || ''
          : '';

      const mediaRecorder = supportedMime
        ? new MediaRecorder(stream, { mimeType: supportedMime })
        : new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const finalType = mediaRecorder.mimeType || supportedMime || 'audio/webm';
        const audioBlob = new Blob(audioChunksRef.current, { type: finalType });
        if (audioBlob.size > 0) {
          const reader = new FileReader();
          reader.readAsDataURL(audioBlob);
          reader.onloadend = () => {
            const base64Data = reader.result;
            setAudioUrl(base64Data);
            if (onAudioReady) onAudioReady(base64Data);
            if (onRecordingComplete) onRecordingComplete(base64Data);
          };
        } else {
          setPermissionError("Recording was empty. Please speak for at least 1 second before pressing Stop.");
        }

        // Stop all audio tracks to release microphone
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start(250);
      setIsRecording(true);
      setRecordingTime(0);

      timerIntervalRef.current = setInterval(() => {
        setRecordingTime(prev => {
          if (prev >= 180) { // Limit to 3 minutes
            stopRecording();
            return 180;
          }
          return prev + 1;
        });
      }, 1000);
    } catch (err) {
      console.error("Microphone access error:", err);
      setPermissionError("Microphone permission denied. Please allow microphone access in your browser.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
    }
    setIsRecording(false);
  };

  const discardRecording = () => {
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
    }
    setAudioUrl(null);
    setIsPlaying(false);
    setRecordingTime(0);
    setPlaybackTime(0);
    if (onAudioClear) onAudioClear();
    if (onRecordingComplete) onRecordingComplete(null);
  };

  const togglePlayback = () => {
    if (!audioPlayerRef.current) return;
    if (isPlaying) {
      audioPlayerRef.current.pause();
      setIsPlaying(false);
    } else {
      audioPlayerRef.current.play().then(() => {
        setIsPlaying(true);
      }).catch(err => {
        console.error("Playback failed:", err);
      });
    }
  };

  return (
    <div className="bg-gradient-to-r from-indigo-50/60 via-purple-50/40 to-slate-50 p-4 rounded-2xl border border-indigo-100 space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-xs font-black text-indigo-950 flex items-center gap-2">
          <Volume2 size={16} className="text-indigo-600" />
          <span>{label}</span>
        </label>
        {audioUrl && (
          <span className="text-[10px] font-black text-emerald-700 bg-emerald-100/80 px-2.5 py-0.5 rounded-lg flex items-center gap-1">
            <Check size={12} /> Voice Ready
          </span>
        )}
      </div>

      {permissionError && (
        <p className="text-xs font-bold text-red-600 bg-red-50 p-2.5 rounded-xl border border-red-200">
          ⚠️ {permissionError}
        </p>
      )}

      {/* Case 1: Currently Recording */}
      {isRecording && (
        <div className="flex items-center justify-between p-3.5 bg-red-50 border border-red-200 rounded-xl animate-pulse">
          <div className="flex items-center gap-3">
            <span className="w-3.5 h-3.5 rounded-full bg-red-600 animate-ping" />
            <div>
              <p className="text-xs font-black text-red-800">Recording Voice Note...</p>
              <p className="text-[11px] font-bold text-red-600">{formatTime(recordingTime)} / 03:00</p>
            </div>
          </div>
          <button
            type="button"
            onClick={stopRecording}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 shadow-md shadow-red-500/20 active:scale-95 transition-all"
          >
            <Square size={14} className="fill-white" /> Stop
          </button>
        </div>
      )}

      {/* Case 2: Audio Recorded — Playback & Re-record */}
      {!isRecording && audioUrl && (
        <div className="p-3 bg-white rounded-xl border border-indigo-200 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-sm">
          <audio
            ref={audioPlayerRef}
            src={audioUrl}
            onTimeUpdate={(e) => setPlaybackTime(e.target.currentTime)}
            onLoadedMetadata={(e) => setAudioDuration(e.target.duration)}
            onEnded={() => {
              setIsPlaying(false);
              setPlaybackTime(0);
            }}
            className="hidden"
          />

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <button
              type="button"
              onClick={togglePlayback}
              className="w-10 h-10 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white flex items-center justify-center shadow-md shadow-indigo-500/20 active:scale-95 transition-all shrink-0"
            >
              {isPlaying ? <Pause size={18} className="fill-white" /> : <Play size={18} className="fill-white ml-0.5" />}
            </button>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black text-slate-800">Recorded Audio</span>
                <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-1.5 py-0.2 rounded">
                  {formatTime(playbackTime)} {audioDuration > 0 ? `/ ${formatTime(audioDuration)}` : ''}
                </span>
              </div>
              {/* Sound wave visualizer */}
              <div className="flex items-center gap-0.5 mt-1 h-3">
                {[40, 75, 50, 90, 60, 30, 80, 50, 100, 70, 45, 85].map((height, i) => (
                  <span
                    key={i}
                    style={{ height: isPlaying ? `${height}%` : '30%' }}
                    className={`w-1 rounded-full transition-all duration-200 ${
                      isPlaying ? 'bg-indigo-600 animate-pulse' : 'bg-slate-300'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-center">
            <button
              type="button"
              onClick={startRecording}
              title="Record again"
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold flex items-center gap-1 transition-all"
            >
              <RotateCcw size={12} /> Re-record
            </button>
            <button
              type="button"
              onClick={discardRecording}
              title="Delete audio"
              className="p-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg text-xs font-bold transition-all"
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Case 3: Idle — Not recording & No audio yet */}
      {!isRecording && !audioUrl && (
        <div className="flex items-center justify-end">
          <button
            type="button"
            onClick={startRecording}
            className="w-full sm:w-auto px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 shadow-md shadow-indigo-600/20 active:scale-95 transition-all cursor-pointer"
          >
            <Mic size={15} /> Record Voice
          </button>
        </div>
      )}
    </div>
  );
};

export default VoiceRecorder;
