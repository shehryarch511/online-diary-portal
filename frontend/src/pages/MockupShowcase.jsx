import React, { useState, useEffect, useRef } from 'react';
import { BookOpen, UserCheck, Trash2, CheckCircle, ShieldCheck, Award, AlertTriangle, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const MockupShowcase = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('screen1');
  const canvasRef = useRef(null);

  // Demo Pakistani Tutors
  const [tutors, setTutors] = useState([
    { id: 1, name: 'Sir Hamza Tariq', phone: '+92-300-5551234', student: 'Shehryar Ali (Grade 10-B)', subject: 'Mathematics (Subject Specific)', color: 'blue' },
    { id: 2, name: 'Ms. Sana Fatima', phone: '+92-302-8889900', student: 'Muhammad Ali (Grade 6-A)', subject: 'Urdu & Islamiyat (Subject Specific)', color: 'orange' },
    { id: 3, name: 'Sir Umer Farooq', phone: '+92-333-7774411', student: 'Shehryar Ali (Grade 10-B)', subject: 'Physics & Chemistry', color: 'purple' }
  ]);

  const [completedDiaries, setCompletedDiaries] = useState({ 1: true });

  const deleteTutor = (id) => {
    setTutors(tutors.filter(t => t.id !== id));
  };

  // Canvas Drawing Logic
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const width = canvas.width = canvas.offsetWidth;
    const height = canvas.height = canvas.offsetHeight;

    ctx.clearRect(0, 0, width, height);

    // Background Grid
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    for (let x = 0; x < width; x += 30) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke();
    }
    for (let y = 0; y < height; y += 30) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
    }

    // Nodes for flow chart
    const nodes = [
      { id: 'screen1', label: '1. Parent: Add/Delete Tutor', x: width * 0.15, y: height * 0.5, color: '#38bdf8' },
      { id: 'screen2', label: '2. Tutor: Subject Diaries', x: width * 0.38, y: height * 0.5, color: '#34d399' },
      { id: 'screen3', label: '3. Tutor: Exam Results', x: width * 0.62, y: height * 0.5, color: '#c084fc' },
      { id: 'screen4', label: '4. Academic Complaints', x: width * 0.85, y: height * 0.5, color: '#fbbf24' }
    ];

    // Connecting line
    ctx.beginPath();
    ctx.moveTo(nodes[0].x, nodes[0].y);
    for (let i = 1; i < nodes.length; i++) {
      ctx.lineTo(nodes[i].x, nodes[i].y);
    }
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.3)';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Render nodes
    nodes.forEach(node => {
      const isActive = node.id === activeTab;

      if (isActive) {
        ctx.beginPath();
        ctx.arc(node.x, node.y, 22, 0, Math.PI * 2);
        ctx.fillStyle = node.color + '33';
        ctx.fill();
      }

      ctx.beginPath();
      ctx.arc(node.x, node.y, isActive ? 14 : 9, 0, Math.PI * 2);
      ctx.fillStyle = node.color;
      ctx.fill();

      ctx.fillStyle = isActive ? '#ffffff' : '#94a3b8';
      ctx.font = isActive ? 'bold 12px sans-serif' : '500 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(node.label, node.x, node.y + 34);
    });

  }, [activeTab]);

  return (
    <div className="min-h-screen bg-slate-950 text-white font-sans p-6">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* HEADER */}
        <header className="bg-slate-900/80 border border-slate-800 rounded-3xl p-5 flex flex-col md:flex-row items-center justify-between gap-4 shadow-xl">
          <div className="flex items-center gap-4">
            <button onClick={() => navigate(-1)} className="p-2.5 bg-slate-800 hover:bg-slate-700 rounded-2xl border border-slate-700">
              <ArrowLeft size={18} />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-xl text-[10px] font-black uppercase">
                  🇵🇰 Pakistani School & Home Tuition Suite
                </span>
              </div>
              <h1 className="text-2xl font-black uppercase tracking-tight mt-1">Interactive Mockup Showcase</h1>
            </div>
          </div>

          {/* TAB BUTTONS */}
          <div className="flex flex-wrap gap-2 bg-slate-950 p-2 rounded-2xl border border-slate-800">
            {[
              { id: 'screen1', label: '👨‍👩‍👧 Parent: Tutor Mgmt' },
              { id: 'screen2', label: '📖 Tutor: Subject Diaries' },
              { id: 'screen3', label: '📊 Tutor: Exam Results' },
              { id: 'screen4', label: '⚠️ Academic Concerns' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${
                  activeTab === tab.id ? 'bg-sky-600 text-white shadow-lg shadow-sky-600/30' : 'text-slate-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </header>

        {/* HTML5 CANVAS VISUALIZER */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 shadow-xl">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-black text-sky-400 uppercase tracking-widest">🎨 Interactive Canvas Flow Visualizer</h3>
            <span className="text-[10px] font-bold text-slate-400">Click tabs above to switch live mockups</span>
          </div>
          <canvas ref={canvasRef} className="w-full h-44 bg-slate-950 rounded-2xl border border-slate-800/80" />
        </div>

        {/* SCREEN 1: PARENT HOME TUTOR MANAGEMENT */}
        {activeTab === 'screen1' && (
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-8 space-y-6 shadow-2xl">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between border-b border-slate-800 pb-4 gap-4">
              <div>
                <span className="px-3 py-1 bg-sky-500/10 text-sky-400 rounded-xl text-[10px] font-black uppercase">Parent Portal Feature</span>
                <h2 className="text-2xl font-black uppercase tracking-tight mt-1">Home Tutor Management Screen</h2>
              </div>
              <span className="text-xs font-bold text-slate-400">Parent: Ahmad Ali • Student: Shehryar Ali (Grade 10-B)</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Form Mockup */}
              <div className="bg-slate-950 p-6 rounded-2xl border border-slate-800 space-y-4">
                <h3 className="text-sm font-black text-sky-400 uppercase tracking-wider flex items-center gap-2">
                  <UserCheck size={16} /> Register & Assign Pakistani Home Tutor
                </h3>

                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-400">Tutor Full Name</label>
                  <input type="text" readOnly value="Sir Hamza Tariq" className="w-full bg-slate-900 border border-slate-800 p-3 rounded-xl text-xs font-bold" />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-400">Mobile / WhatsApp #</label>
                  <input type="text" readOnly value="+92-300-5551234" className="w-full bg-slate-900 border border-slate-800 p-3 rounded-xl text-xs font-bold" />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-400">Tuition Subject Scope</label>
                  <select className="w-full bg-slate-900 border border-slate-800 p-3 rounded-xl text-xs font-bold text-white">
                    <option>Mathematics (Subject Specific)</option>
                    <option>Physics (Subject Specific)</option>
                    <option>Urdu Literature (Subject Specific)</option>
                    <option>Full Subject Home Tutor (All Subjects)</option>
                  </select>
                </div>

                <button className="w-full py-3.5 bg-sky-600 hover:bg-sky-500 rounded-xl text-xs font-black uppercase tracking-wider text-white shadow-lg shadow-sky-600/30">
                  ✅ Save Tutor to SQL Database
                </button>
              </div>

              {/* Active Tutors List */}
              <div className="space-y-4">
                <h3 className="text-sm font-black text-emerald-400 uppercase tracking-wider">
                  📋 Active Home Tutors List ({tutors.length})
                </h3>

                {tutors.map(t => (
                  <div key={t.id} className="bg-slate-950 p-5 rounded-2xl border border-slate-800 flex items-center justify-between">
                    <div>
                      <h4 className="font-black text-white text-sm">{t.name}</h4>
                      <p className="text-xs text-sky-400 font-bold mt-0.5">{t.subject}</p>
                      <p className="text-[10px] text-slate-400 font-medium">{t.student} • {t.phone}</p>
                    </div>
                    <button onClick={() => deleteTutor(t.id)} className="p-2.5 bg-red-500/10 hover:bg-red-500/30 text-red-400 rounded-xl border border-red-500/20 text-xs font-bold flex items-center gap-1">
                      <Trash2 size={14} /> Remove
                    </button>
                  </div>
                ))}

                {tutors.length === 0 && (
                  <div className="p-8 text-center bg-slate-950 rounded-2xl border border-dashed border-slate-800">
                    <p className="text-slate-400 text-xs font-bold">No active tutors in database.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* SCREEN 2: TUTOR HUB SUBJECT DIARIES */}
        {activeTab === 'screen2' && (
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-8 space-y-6 shadow-2xl">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between border-b border-slate-800 pb-4 gap-4">
              <div>
                <span className="px-3 py-1 bg-emerald-500/10 text-emerald-400 rounded-xl text-[10px] font-black uppercase">Tutor Hub Feature</span>
                <h2 className="text-2xl font-black uppercase tracking-tight mt-1">Daily Homework & Subject Banners Screen</h2>
              </div>
              <span className="text-xs font-bold text-slate-400">Assigned Student: Shehryar Ali (Grade 10-B)</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Mathematics Card */}
              <div className="bg-slate-950 rounded-3xl border border-slate-800 overflow-hidden flex flex-col">
                <div style={{ background: 'linear-gradient(135deg, #1d4ed8 0%, #1e40af 100%)' }} className="p-5 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">➕</span>
                    <div>
                      <p className="text-[9px] font-black uppercase text-white/70 tracking-widest">SUBJECT NAME</p>
                      <h4 className="text-lg font-black text-white">Mathematics</h4>
                    </div>
                  </div>
                  <span className="text-xs font-bold">Oct 24</span>
                </div>
                <div className="p-6 space-y-4 flex-grow flex flex-col justify-between">
                  <span className="inline-block px-3 py-1 bg-blue-500/20 text-blue-300 text-xs font-black uppercase rounded-xl border border-blue-500/30">
                    Subject: Mathematics
                  </span>
                  <p className="text-xs font-bold text-white leading-relaxed">
                    Chapter 4 Quadratic Equations: Exercise #4.3 (Q1 to Q5) written register task.
                  </p>
                  <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 text-xs">
                    <p className="text-[9px] font-black text-sky-400 uppercase">📌 Teacher Note</p>
                    <p className="text-slate-300 italic">"Ms. Alisha: Practice factorization formulas."</p>
                  </div>
                  <button
                    onClick={() => setCompletedDiaries(p => ({ ...p, 1: !p[1] }))}
                    className={`w-full py-3 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 ${
                      completedDiaries[1] ? 'bg-emerald-600 text-white' : 'bg-slate-900 text-slate-300 border border-slate-800'
                    }`}
                  >
                    <CheckCircle size={15} />
                    {completedDiaries[1] ? '✓ Tuition Practice Done' : 'Mark Practice Completed'}
                  </button>
                </div>
              </div>

              {/* Urdu Card */}
              <div className="bg-slate-950 rounded-3xl border border-slate-800 overflow-hidden flex flex-col">
                <div style={{ background: 'linear-gradient(135deg, #c2410c 0%, #9a3412 100%)' }} className="p-5 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">🖊️</span>
                    <div>
                      <p className="text-[9px] font-black uppercase text-white/70 tracking-widest">SUBJECT NAME</p>
                      <h4 className="text-lg font-black text-white">Urdu Literature</h4>
                    </div>
                  </div>
                  <span className="text-xs font-bold">Oct 24</span>
                </div>
                <div className="p-6 space-y-4 flex-grow flex flex-col justify-between">
                  <span className="inline-block px-3 py-1 bg-orange-500/20 text-orange-300 text-xs font-black uppercase rounded-xl border border-orange-500/30">
                    Subject: Urdu Literature
                  </span>
                  <p className="text-xs font-bold text-white leading-relaxed">
                    Lesson 'Nishan-e-Haider': Word meanings and summary written work in notebook.
                  </p>
                  <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 text-xs">
                    <p className="text-[9px] font-black text-sky-400 uppercase">📌 Teacher Note</p>
                    <p className="text-slate-300 italic">"Mr. Ali: Focus on neat handwriting."</p>
                  </div>
                  <button className="w-full py-3 rounded-xl text-xs font-black uppercase tracking-wider bg-slate-900 text-slate-300 border border-slate-800 flex items-center justify-center gap-2">
                    <CheckCircle size={15} /> Mark Practice Completed
                  </button>
                </div>
              </div>

              {/* Physics Card */}
              <div className="bg-slate-950 rounded-3xl border border-slate-800 overflow-hidden flex flex-col">
                <div style={{ background: 'linear-gradient(135deg, #a16207 0%, #854d0e 100%)' }} className="p-5 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">⚡</span>
                    <div>
                      <p className="text-[9px] font-black uppercase text-white/70 tracking-widest">SUBJECT NAME</p>
                      <h4 className="text-lg font-black text-white">Physics</h4>
                    </div>
                  </div>
                  <span className="text-xs font-bold">Oct 23</span>
                </div>
                <div className="p-6 space-y-4 flex-grow flex flex-col justify-between">
                  <span className="inline-block px-3 py-1 bg-yellow-500/20 text-yellow-300 text-xs font-black uppercase rounded-xl border border-yellow-500/30">
                    Subject: Physics
                  </span>
                  <p className="text-xs font-bold text-white leading-relaxed">
                    Unit 3 Dynamics: Solve numerical problems 3.1 to 3.4.
                  </p>
                  <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 text-xs">
                    <p className="text-[9px] font-black text-sky-400 uppercase">📌 Teacher Note</p>
                    <p className="text-slate-300 italic">"Mr. Sadaf: Derivation formula test tomorrow."</p>
                  </div>
                  <button className="w-full py-3 rounded-xl text-xs font-black uppercase tracking-wider bg-emerald-600 text-white flex items-center justify-center gap-2">
                    <CheckCircle size={15} /> ✓ Tuition Practice Done
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SCREEN 3: EXAM MARKSHEETS */}
        {activeTab === 'screen3' && (
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-8 space-y-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div>
                <span className="px-3 py-1 bg-purple-500/10 text-purple-400 rounded-xl text-[10px] font-black uppercase">Marksheets Screen</span>
                <h2 className="text-2xl font-black uppercase tracking-tight mt-1">Quiz & Exam Marksheets Screen</h2>
              </div>
              <span className="text-xs font-bold text-slate-400">Student: Shehryar Ali</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-slate-950 p-6 rounded-3xl border border-slate-800 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                  <div>
                    <span className="px-3 py-1 bg-sky-500/10 text-sky-400 text-[10px] font-black uppercase rounded-xl">Mathematics</span>
                    <h3 className="text-lg font-black mt-2">Mid-Term Quiz 1</h3>
                  </div>
                  <div className="text-right">
                    <span className="text-3xl font-black text-sky-400">48 / 50</span>
                    <p className="text-xs font-black text-emerald-400 uppercase mt-1">Grade: A+</p>
                  </div>
                </div>
                <div className="p-4 bg-slate-900 rounded-2xl border border-slate-800 text-xs">
                  <p className="text-[9px] font-black text-sky-400 uppercase">School Teacher Remarks</p>
                  <p className="text-slate-300 italic">"Ms. Alisha: Outstanding performance in algebra."</p>
                </div>
              </div>

              <div className="bg-slate-950 p-6 rounded-3xl border border-slate-800 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                  <div>
                    <span className="px-3 py-1 bg-yellow-500/10 text-yellow-400 text-[10px] font-black uppercase rounded-xl">Physics</span>
                    <h3 className="text-lg font-black mt-2">First Term Exam</h3>
                  </div>
                  <div className="text-right">
                    <span className="text-3xl font-black text-yellow-400">85 / 100</span>
                    <p className="text-xs font-black text-emerald-400 uppercase mt-1">Grade: A</p>
                  </div>
                </div>
                <div className="p-4 bg-slate-900 rounded-2xl border border-slate-800 text-xs">
                  <p className="text-[9px] font-black text-sky-400 uppercase">School Teacher Remarks</p>
                  <p className="text-slate-300 italic">"Mr. Sadaf: Good work in theory."</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SCREEN 4: ACADEMIC CONCERNS */}
        {activeTab === 'screen4' && (
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-8 space-y-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div>
                <span className="px-3 py-1 bg-amber-500/10 text-amber-400 rounded-xl text-[10px] font-black uppercase">Academic Filter</span>
                <h2 className="text-2xl font-black uppercase tracking-tight mt-1">Academic Issues Screen</h2>
              </div>
            </div>

            <div className="bg-slate-950 p-6 rounded-3xl border border-amber-800/40 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-base font-black text-white flex items-center gap-2">
                  <AlertTriangle size={18} className="text-amber-400" /> Inconsistent Geometry Step Grading
                </h4>
                <span className="px-3 py-1 bg-amber-500/10 text-amber-400 rounded-xl text-[10px] font-black uppercase">Pending</span>
              </div>
              <p className="text-xs text-slate-300 font-medium">
                "Parent reported that geometry diagram marks were deducted without prior rubrics."
              </p>
              <div className="flex gap-4 text-[10px] font-black text-slate-400 uppercase pt-2 border-t border-slate-800">
                <span>Subject: <strong className="text-white">Mathematics</strong></span>
                <span>Teacher: <strong className="text-white">Ms. Alisha</strong></span>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default MockupShowcase;
