
import React, { useState, useRef, useEffect } from 'react';
import { Search, ChevronLeft, Play, Pause, Trash2, Mic2, X } from 'lucide-react';
import { Recording } from '../types';

interface Props {
  recordings: Recording[];
  onBack: () => void;
  onDelete: (id: string) => void;
}

const RecordingList: React.FC<Props> = ({ recordings, onBack, onDelete }) => {
  const [search, setSearch] = useState('');
  const [playingId, setPlayingId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const filtered = recordings.filter(r => 
    r.transcript.toLowerCase().includes(search.toLowerCase())
  );

  const formatDate = (ts: number) => {
    return new Intl.DateTimeFormat('en-US', { 
      month: 'short', 
      day: 'numeric', 
      hour: '2-digit',
      minute: '2-digit'
    }).format(ts);
  };

  const handlePlayPause = (e: React.MouseEvent, recording: Recording) => {
    e.stopPropagation();
    if (playingId === recording.id) {
      audioRef.current?.pause();
      setPlayingId(null);
    } else {
      if (audioRef.current) {
        audioRef.current.src = recording.audioUrl;
        audioRef.current.play();
        setPlayingId(recording.id);
      }
    }
  };

  const handleDelete = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (playingId === id) {
      audioRef.current?.pause();
      setPlayingId(null);
    }
    onDelete(id);
  };

  return (
    <div className="fixed inset-0 z-[100] bg-[#020617] flex flex-col h-full animate-in slide-in-from-left duration-300 overflow-hidden">
      <audio 
        ref={audioRef} 
        onEnded={() => setPlayingId(null)} 
        className="hidden" 
      />

      {/* Search Header */}
      <div className="bg-slate-950/90 backdrop-blur-xl p-6 pb-4 flex flex-col gap-4 border-b border-white/5">
        <div className="flex items-center gap-4">
          <button 
            onClick={onBack} 
            className="p-2 -ml-2 text-slate-400 hover:text-white transition-colors active:scale-90"
          >
            <ChevronLeft size={28} />
          </button>
          <h2 className="text-2xl font-display font-bold text-white tracking-tight">Recordings</h2>
        </div>
        
        <div className="relative group">
          <div className="absolute inset-0 bg-cyan-500/5 blur-md rounded-2xl opacity-0 group-focus-within:opacity-100 transition-opacity pointer-events-none" />
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-cyan-400 transition-colors pointer-events-none" size={20} />
          
          <input 
            ref={inputRef}
            type="text"
            placeholder="Search your memories..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-2xl py-4 pl-12 pr-12 text-slate-200 placeholder-slate-600 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20 transition-all text-base shadow-inner"
          />

          {search && (
            <button 
              onClick={() => setSearch('')}
              className="absolute right-4 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-white transition-colors"
            >
              <X size={18} />
            </button>
          )}
        </div>
      </div>

      {/* List Area */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4 pb-24">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-slate-600 space-y-4">
            <div className="w-16 h-16 rounded-full bg-slate-900 border border-dashed border-slate-800 flex items-center justify-center">
              <Mic2 size={24} className="opacity-20" />
            </div>
            <div className="text-center">
              <p className="font-medium text-slate-400">No fragments found</p>
              <p className="text-xs mt-1 text-slate-600">Your recordings will appear here.</p>
            </div>
          </div>
        ) : (
          filtered.map((recording) => (
            <div 
              key={recording.id}
              className={`bg-slate-900/40 border p-5 rounded-3xl transition-all relative group overflow-hidden ${playingId === recording.id ? 'border-cyan-500/40 bg-slate-900/60' : 'border-white/[0.03] hover:border-white/10'}`}
            >
              <div className="flex justify-between items-start mb-3">
                <div className="flex items-center gap-2">
                  <div className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-widest border transition-colors ${playingId === recording.id ? 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30' : 'bg-slate-800 text-slate-500 border-slate-700'}`}>
                    Entry
                  </div>
                  <div className="text-slate-500 text-[10px] font-mono">
                    {formatDate(recording.timestamp)}
                  </div>
                </div>
                
                <div className="flex items-center gap-2">
                  <button 
                    onClick={(e) => handlePlayPause(e, recording)}
                    className={`p-2 rounded-full transition-all active:scale-90 ${playingId === recording.id ? 'bg-cyan-500 text-white shadow-lg shadow-cyan-500/20' : 'bg-slate-800 text-slate-400 hover:text-white'}`}
                  >
                    {playingId === recording.id ? <Pause size={18} /> : <Play size={18} className="ml-0.5" />}
                  </button>
                  <button 
                    onClick={(e) => handleDelete(e, recording.id)}
                    className="p-2 rounded-full bg-slate-800 text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-all active:scale-90"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>

              <p className="text-slate-200 text-sm leading-relaxed mb-4 font-normal">
                "{recording.transcript}"
              </p>
              
              <div className="flex items-center gap-3">
                <div className="h-1 flex-1 bg-slate-800 rounded-full overflow-hidden">
                  <div className={`h-full bg-cyan-500/40 transition-all duration-300 ${playingId === recording.id ? 'w-full animate-pulse' : 'w-1/4'}`} />
                </div>
                <span className="text-[9px] text-slate-600 font-bold uppercase tracking-tighter">Nebula Sync: OK</span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default RecordingList;
