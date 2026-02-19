
import React, { useState, useEffect } from 'react';
import { Mic, ListMusic, Sparkles, X, Info, Zap, Clock } from 'lucide-react';
import { Recording, AppView } from './types';
import { geminiService } from './services/geminiService';
import { dbService } from './services/dbService';
import StarsBackground from './components/StarsBackground';
import RecordingModal from './components/RecordingModal';
import RecordingList from './components/RecordingList';
import NebulaCanvas from './components/NebulaCanvas';

const App: React.FC = () => {
  const [view, setView] = useState<AppView>('home');
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [showSampleModal, setShowSampleModal] = useState(false);
  const [nebulaDetail, setNebulaDetail] = useState<Recording | null>(null);

  // Load recordings on mount from IndexedDB
  useEffect(() => {
    const load = async () => {
      try {
        const stored = await dbService.getAllRecordings();
        const processed = stored.map(r => ({
          ...r,
          audioUrl: URL.createObjectURL(r.audioBlob)
        }));
        setRecordings(processed.sort((a, b) => b.timestamp - a.timestamp));
      } catch (err) {
        console.error("Failed to load recordings:", err);
      }
    };
    load();
  }, []);

  const handleStopRecording = async (blob: Blob, mimeType: string) => {
    setIsRecording(false);
    setIsTranscribing(true);
    
    const reader = new FileReader();
    reader.readAsDataURL(blob);
    reader.onloadend = async () => {
      const base64data = reader.result?.toString().split(',')[1];
      if (base64data) {
        const transcript = await geminiService.transcribeAudio(base64data, mimeType);
        
        const newRecording: Recording = {
          id: Date.now().toString(),
          timestamp: Date.now(),
          audioUrl: URL.createObjectURL(blob),
          transcript: transcript,
          duration: 0 
        };

        await dbService.saveRecording(newRecording, blob);
        setRecordings(prev => [newRecording, ...prev]);
      }
      setIsTranscribing(false);
      setView('home');
    };
  };

  const deleteRecording = async (id: string) => {
    await dbService.deleteRecording(id);
    setRecordings(prev => prev.filter(r => r.id !== id));
  };

  const formatTimestamp = (ts: number) => {
    return new Intl.DateTimeFormat('en-US', { 
      month: 'short', 
      day: 'numeric', 
      hour: '2-digit', 
      minute: '2-digit' 
    }).format(ts);
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden text-slate-200 font-sans">
      <StarsBackground />

      <main className={`relative h-full flex flex-col items-center justify-center p-6 transition-all duration-500 ${view !== 'home' ? 'scale-90 opacity-0 pointer-events-none' : 'scale-100 opacity-100'}`}>
        <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-cyan-600/10 blur-[120px] rounded-full animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-72 h-72 bg-purple-600/10 blur-[120px] rounded-full animate-pulse delay-1000" />

        <div className="text-center mb-16 z-10">
          <h1 className="text-5xl font-display font-bold text-white mb-2 tracking-tighter">STARVOICE</h1>
          <p className="text-slate-400 font-medium tracking-widest text-xs uppercase">Your Universe, Recorded</p>
        </div>

        <button
          onClick={() => setIsRecording(true)}
          disabled={isTranscribing}
          className={`group relative w-44 h-44 rounded-full flex items-center justify-center bg-slate-900 border border-slate-700/50 shadow-2xl transition-all active:scale-95 z-10 ${isTranscribing ? 'cursor-not-allowed opacity-50' : 'hover:border-cyan-400'}`}
        >
          <div className="absolute inset-[-10px] rounded-full border border-cyan-400/20 animate-[spin_10s_linear_infinite]" />
          <div className="absolute inset-[-20px] rounded-full border border-purple-400/10 animate-[spin_15s_linear_infinite_reverse]" />
          
          <div className={`w-36 h-36 rounded-full flex flex-col items-center justify-center bg-slate-900 shadow-inner border border-slate-800 transition-colors ${isTranscribing ? '' : 'group-hover:bg-slate-800'}`}>
            {isTranscribing ? (
              <div className="flex flex-col items-center">
                <Sparkles className="text-cyan-400 animate-spin mb-2" size={32} />
                <span className="text-[10px] font-bold text-cyan-400 tracking-tighter uppercase">Analyzing...</span>
              </div>
            ) : (
              <>
                <Mic className="text-white group-hover:text-cyan-400 transition-colors mb-1" size={40} />
                <span className="text-[10px] font-bold text-slate-500 tracking-tighter uppercase">Record Entry</span>
              </>
            )}
          </div>
        </button>

        <div className="absolute bottom-12 w-full px-8 flex justify-between items-center z-10">
          <button 
            onClick={() => setView('list')}
            className="flex flex-col items-center gap-1 text-slate-400 hover:text-white transition-colors group"
          >
            <ListMusic size={24} className="group-hover:scale-110 transition-transform" />
            <span className="text-[10px] font-bold uppercase tracking-widest">Recordings</span>
          </button>

          <button 
            onClick={() => setView('nebula')}
            className="flex flex-col items-center gap-1 text-slate-400 hover:text-white transition-colors group"
          >
            <Sparkles size={24} className="group-hover:scale-110 transition-transform" />
            <span className="text-[10px] font-bold uppercase tracking-widest">Nebula</span>
          </button>
        </div>
      </main>

      {isRecording && (
        <RecordingModal onStop={handleStopRecording} onCancel={() => setIsRecording(false)} />
      )}

      {view === 'list' && (
        <RecordingList 
          recordings={recordings} 
          onBack={() => setView('home')} 
          onDelete={deleteRecording} 
        />
      )}

      {view === 'nebula' && (
        <NebulaCanvas 
          recordings={recordings} 
          onBack={() => setView('home')} 
          onSelectRecording={(r) => setNebulaDetail(r)} 
          onSelectSample={() => setShowSampleModal(true)} 
        />
      )}

      {/* Real Nebula Detail Modal */}
      {nebulaDetail && (
        <div className="fixed inset-0 z-[160] bg-black/95 backdrop-blur-2xl flex flex-col p-4 sm:p-6 animate-in fade-in zoom-in duration-300">
           <button onClick={() => setNebulaDetail(null)} className="self-end p-2 text-slate-400 hover:text-white mb-2 active:scale-90">
              <X size={28} />
            </button>
            <div className="flex-1 max-w-xl mx-auto w-full flex flex-col overflow-hidden">
               <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-3 h-3 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.8)]" />
                    <h2 className="text-xl sm:text-2xl font-display font-bold text-white tracking-tight">Nebula Node</h2>
                  </div>
                  <div className="flex items-center gap-2 text-slate-500 font-mono text-[9px] bg-white/5 px-2.5 py-1 rounded-full border border-white/10">
                    <Clock size={10} />
                    {formatTimestamp(nebulaDetail.timestamp)}
                  </div>
               </div>

               <div className="flex-1 space-y-4 bg-slate-900/50 p-5 rounded-[2rem] border border-white/5 overflow-y-auto shadow-2xl">
                 <div className="space-y-2">
                   <h4 className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">Transcript Fragment</h4>
                   <p className="text-slate-200 leading-relaxed italic text-base sm:text-lg font-light">"{nebulaDetail.transcript}"</p>
                 </div>
                 
                 <div className="pt-4 border-t border-white/10 space-y-4">
                    <div className="flex items-start gap-3">
                        <div className="mt-0.5 p-1.5 bg-purple-500/10 rounded-lg">
                            <Zap size={16} className="text-purple-400" />
                        </div>
                        <div>
                            <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest mb-0.5">Emotion Mapping</p>
                            <p className="text-[11px] text-slate-400 leading-relaxed">Future version will analyze emotional resonance to determine color and position.</p>
                        </div>
                    </div>

                    <div className="flex items-start gap-3">
                        <div className="mt-0.5 p-1.5 bg-cyan-500/10 rounded-lg">
                            <Sparkles size={16} className="text-cyan-400" />
                        </div>
                        <div>
                            <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest mb-0.5">Constellation Link</p>
                            <p className="text-[11px] text-slate-400 leading-relaxed">Connects to past fragments with similar themes to form patterns.</p>
                        </div>
                    </div>
                 </div>
               </div>

               <div className="mt-4 text-center">
                  <p className="text-[9px] text-slate-600 font-bold uppercase tracking-[0.3em]">Nebula v0.1 Analysis</p>
               </div>
            </div>
        </div>
      )}

      {/* Sample Nebula Modal */}
      {showSampleModal && (
        <div className="fixed inset-0 z-[150] bg-black/95 backdrop-blur-2xl flex flex-col p-4 sm:p-6 animate-in fade-in duration-300">
           <button onClick={() => setShowSampleModal(false)} className="self-end p-2 text-slate-400 hover:text-white mb-2 active:scale-90">
              <X size={28} />
            </button>
            <div className="flex-1 max-w-xl mx-auto w-full flex flex-col overflow-hidden">
               <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <Sparkles className="text-cyan-400" size={24} />
                    <h2 className="text-xl sm:text-2xl font-display font-bold text-white tracking-tight">Sample Nebula</h2>
                  </div>
                  <div className="flex items-center gap-2 text-slate-500 font-mono text-[9px] bg-white/5 px-2.5 py-1 rounded-full border border-white/10">
                    <Clock size={10} />
                    Demo Instance
                  </div>
               </div>
               
               <div className="flex-1 space-y-4 bg-slate-900/50 p-5 rounded-[2rem] border border-white/5 overflow-y-auto shadow-2xl">
                 <div className="space-y-2">
                   <h4 className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">Sample Fragment</h4>
                   <p className="text-slate-100 leading-relaxed italic text-lg sm:text-xl font-light">
                     "I am too tired today due to work in the office. I feel mentally occupied with so many different things, and it's hard to find a moment of quiet in my own head. Just need to rest."
                   </p>
                 </div>

                 <div className="pt-4 border-t border-white/10 space-y-4">
                    <div className="flex items-start gap-3">
                        <div className="mt-0.5 p-1.5 bg-red-500/10 rounded-lg">
                            <Zap size={16} className="text-red-400" />
                        </div>
                        <div>
                            <p className="text-[9px] font-bold text-red-400 uppercase tracking-widest mb-0.5">Emotion: Mental Exhaustion</p>
                            <p className="text-[11px] text-slate-300 leading-relaxed">
                              Analysis identifies high <strong>Fatigue</strong> and <strong>Cognitive Load</strong>.
                            </p>
                        </div>
                    </div>

                    <div className="flex items-start gap-3">
                        <div className="mt-0.5 p-1.5 bg-purple-500/10 rounded-lg">
                            <Sparkles size={16} className="text-purple-400" />
                        </div>
                        <div>
                            <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest mb-0.5">Constellation Link</p>
                            <p className="text-[11px] text-slate-400 leading-relaxed">
                              Links with other "Work Stress" fragments from last week, mapping a pattern of over-extension.
                            </p>
                        </div>
                    </div>
                 </div>
               </div>

               <div className="mt-4 text-center">
                  <p className="text-[9px] text-slate-600 font-bold uppercase tracking-[0.3em]">Nebula v0.1 Prototype</p>
               </div>
            </div>
        </div>
      )}
    </div>
  );
};

export default App;
