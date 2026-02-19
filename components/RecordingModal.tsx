
import React, { useEffect, useState, useRef } from 'react';
import { X, Square, Mic, Sparkles } from 'lucide-react';

interface Props {
  onStop: (blob: Blob, mimeType: string) => void;
  onCancel: () => void;
}

const RecordingModal: React.FC<Props> = ({ onStop, onCancel }) => {
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const [timer, setTimer] = useState(0);

  useEffect(() => {
    startRecording();
    const interval = setInterval(() => setTimer(prev => prev + 1), 1000);
    return () => {
      clearInterval(interval);
      if (mediaRecorderRef.current && isRecording) {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') 
        ? 'audio/webm;codecs=opus' 
        : 'audio/webm';
        
      const mediaRecorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const finalMimeType = mediaRecorderRef.current?.mimeType || 'audio/webm';
        const audioBlob = new Blob(audioChunksRef.current, { type: finalMimeType });
        onStop(audioBlob, finalMimeType);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error("Failed to start recording:", err);
      onCancel();
    }
  };

  const handleStop = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/80 backdrop-blur-md p-6">
      <div className="relative w-full max-w-md bg-[#0f172a] border border-slate-800 rounded-[3rem] p-10 flex flex-col items-center shadow-2xl overflow-hidden">
        {/* Glow effect */}
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-transparent via-cyan-500 to-transparent animate-pulse" />
        
        <button 
          onClick={onCancel}
          className="absolute top-6 right-6 p-2 text-slate-500 hover:text-white transition-colors"
        >
          <X size={24} />
        </button>

        <h2 className="text-xl font-display font-bold text-white mb-10 tracking-tight">Capturing Voice...</h2>

        {/* Animated Visualizer */}
        <div className="flex items-end justify-center gap-2 h-24 mb-10">
          {[...Array(15)].map((_, i) => (
            <div 
              key={i}
              className="w-1.5 bg-cyan-500 rounded-full animate-pulse"
              style={{ 
                height: `${25 + Math.random() * 75}%`,
                animationDelay: `${i * 0.05}s`,
                opacity: 0.4 + (Math.random() * 0.6)
              }}
            />
          ))}
        </div>

        <div className="text-5xl font-mono text-cyan-400 mb-12 tabular-nums font-bold drop-shadow-[0_0_10px_rgba(34,211,238,0.3)]">
          {formatTime(timer)}
        </div>

        <button
          onClick={handleStop}
          className="group relative flex items-center justify-center w-24 h-24 bg-red-500 hover:bg-red-600 rounded-full transition-all active:scale-90 shadow-xl shadow-red-500/20"
        >
          <Square className="text-white group-hover:scale-110 transition-transform" size={36} />
          <div className="absolute inset-0 rounded-full border-4 border-white/20 animate-ping" />
        </button>

        <p className="mt-8 text-[10px] text-slate-500 font-bold uppercase tracking-[0.2em]">End Recording</p>
      </div>
    </div>
  );
};

export default RecordingModal;
