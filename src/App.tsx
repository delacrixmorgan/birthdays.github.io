/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useRef, useEffect, useCallback } from 'react';
import { flushSync } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Cake, 
  FileUp, 
  Calendar, 
  CheckCircle2, 
  ArrowLeft, 
  Download, 
  RefreshCcw,
  Sparkles,
  Info,
  Sun,
  Moon,
  X
} from 'lucide-react';
import { parseVCF } from './lib/vcard';
import { Birthday, generateICS, CalendarType } from './lib/calendar';

type State = 'UPLOAD' | 'OVERVIEW' | 'DONE';

export default function App() {
  const [step, setStep] = useState<State>('UPLOAD');
  const [birthdays, setBirthdays] = useState<Birthday[]>([]);
  const [calendarType, setCalendarType] = useState<CalendarType>('recurring');
  const [targetYear, setTargetYear] = useState<number>(new Date().getFullYear());
  const [icsContent, setIcsContent] = useState<string>('');
  const [isHovering, setIsHovering] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const toolRef = useRef<HTMLElement>(null);

  const isStandalone = useIsStandalone();
  const [aboutOpen, setAboutOpen] = useState(false);
  const openAbout = useCallback(() => setAboutOpen(true), []);
  const closeAbout = useCallback(() => setAboutOpen(false), []);

  const [isDark, setIsDark] = useState(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('theme');
      if (stored) return stored === 'dark';
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
  }, [isDark]);

  const toggleTheme = (e: React.MouseEvent<HTMLButtonElement>) => {
    const next = !isDark;
    const root = document.documentElement;
    const apply = () => {
      flushSync(() => setIsDark(next));
      root.classList.toggle('dark', next);
    };

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!document.startViewTransition || prefersReducedMotion) {
      apply();
      return;
    }

    // Reveal from the centre of the toggle button (works for mouse and keyboard)
    const rect = e.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    // Pause CSS colour transitions so the new snapshot is already in its final state
    root.classList.add('theme-switching');
    const transition = document.startViewTransition(apply);

    transition.ready.then(() => {
      root.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${endRadius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 500,
          easing: 'cubic-bezier(0.65, 0, 0.35, 1)',
          pseudoElement: '::view-transition-new(root)',
        }
      );
    });

    transition.finished.finally(() => root.classList.remove('theme-switching'));
  };

  const scrollToTool = () => {
    toolRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleFileUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      const parsed = parseVCF(content);
      if (parsed.length > 0) {
        setBirthdays(parsed);
        setStep('OVERVIEW');
        scrollToTool();
      } else {
        alert("No birthdays found or incorrect file format. Ensure cards have 'FN' and 'BDAY' fields.");
      }
    };
    reader.readAsText(file);
  };

  const handleGenerate = () => {
    try {
      const content = generateICS(birthdays, calendarType, targetYear);
      setIcsContent(content);
      setStep('DONE');
      scrollToTool();
    } catch (e) {
      alert("Error generating calendar. Please try again.");
    }
  };

  const downloadFile = () => {
    // 1. Get the current date and format it as DDMMYYYY
    const now = new Date();
    const day = String(now.getDate()).padStart(2, '0');
    const month = String(now.getMonth() + 1).padStart(2, '0'); // Months are 0-indexed
    const year = now.getFullYear();
    const dateStr = `${day}${month}${year}`;

    const blob = new Blob([icsContent], { type: 'text/calendar' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `birthdays_${calendarType}_${dateStr}.ics`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const reset = () => {
    setBirthdays([]);
    setStep('UPLOAD');
    setIcsContent('');
    scrollToTool();
  };

  const StepIndicator = ({ num, label, active, completed }: { num: number, label: string, active: boolean, completed: boolean }) => (
    <div className="flex items-center gap-2">
      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 ${
        completed ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]' : 
        active ? 'bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)]' : 
        'bg-[var(--md-sys-color-surface-container-lowest)] border border-[var(--md-sys-color-outline-variant)] text-[var(--md-sys-color-on-surface-variant)]'
      }`}>
        {completed ? '✓' : num}
      </div>
      <span className={`text-sm ${active ? 'font-bold' : 'font-medium transition-opacity opacity-70'}`}>{label}</span>
      {num < 3 && <div className="w-8 h-[1px] bg-[var(--md-sys-color-outline-variant)] ml-2 hidden md:block" />}
    </div>
  );


  const iconButtonClass =
    'w-10 h-10 rounded-full flex items-center justify-center bg-[var(--md-sys-color-surface-container)] border border-[var(--md-sys-color-surface-variant)] hover:bg-[var(--md-sys-color-surface-container-high)] transition-all';

  const themeToggle = (
    <button onClick={toggleTheme} className={iconButtonClass} aria-label="Toggle theme">
      {isDark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );

  const logo = (
    <div className="flex items-center gap-2">
      <div className="w-8 h-8 bg-[var(--md-sys-color-primary)] rounded-lg flex items-center justify-center text-[var(--md-sys-color-on-primary)]">
        <Cake size={18} />
      </div>
      <span className="font-bold text-lg tracking-tight">Birthdays</span>
    </div>
  );

  const converterCard = (
    <div className="w-full max-w-[860px] min-h-[640px] bg-[var(--md-sys-color-surface-container)] rounded-[40px] shadow-2xl border border-[var(--md-sys-color-surface-variant)] flex flex-col overflow-hidden relative">
      
      {/* Header / Stepper */}
      <header className={`px-6 md:px-12 pt-8 md:pt-10 pb-6 flex flex-col md:flex-row items-start md:items-center gap-6 ${isStandalone ? 'justify-center' : 'justify-between'}`}>
        {/* The app's top bar already names it, so the title only shows on the website. */}
        {!isStandalone && (
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Birthdays</h2>
            <p className="text-sm text-[var(--md-sys-color-on-surface-variant)] opacity-70">Convert VCF to iCalendar</p>
          </div>
        )}
        <nav className="flex items-center gap-3 md:gap-4">
          <StepIndicator num={1} label="Upload" active={step === 'UPLOAD'} completed={['OVERVIEW', 'DONE'].includes(step)} />
          <StepIndicator num={2} label="Overview" active={step === 'OVERVIEW'} completed={step === 'DONE'} />
          <StepIndicator num={3} label="Done" active={step === 'DONE'} completed={false} />
        </nav>
      </header>

      <main className="flex-1 px-6 md:px-12 pb-8 md:pb-12 relative">
        <AnimatePresence mode="wait">
          {step === 'UPLOAD' && (
            <motion.div
              key="step-upload"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="h-full flex flex-col justify-center"
            >
              <div
                onDragOver={(e) => { e.preventDefault(); setIsHovering(true); }}
                onDragLeave={() => setIsHovering(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsHovering(false);
                  const file = e.dataTransfer.files[0];
                  if (file && file.name.endsWith('.vcf')) handleFileUpload(file);
                }}
                className={`
                  border-2 border-dashed rounded-[32px] px-6 py-12 md:p-24 flex flex-col items-center justify-center transition-all duration-300
                  ${isHovering ? 'border-[var(--md-sys-color-primary)] bg-[var(--md-sys-color-primary-container)]/30' : 'border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-lowest)]/20'}
                `}
              >
                <motion.div 
                  whileHover={{ rotate: 10 }}
                  className="bg-[var(--md-sys-color-surface-container-lowest)] p-6 rounded-3xl shadow-sm mb-6"
                >
                  <FileUp size={48} className="text-[var(--md-sys-color-primary)]" />
                </motion.div>
                <h2 className="text-2xl font-semibold mb-2">Drop VCF File</h2>
                <p className="text-sm text-[var(--md-sys-color-on-surface-variant)] opacity-60 mb-8 max-w-xs text-center">
                  Drag and drop your contact export file here, or click to browse.
                </p>
                
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  className="hidden" 
                  accept=".vcf"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleFileUpload(file);
                  }}
                />
                
                <button 
                  id="select-vcf-btn"
                  onClick={() => fileInputRef.current?.click()}
                  className="bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] px-10 py-4 rounded-[20px] font-bold shadow-lg shadow-[var(--md-sys-color-primary)]/20 hover:scale-[1.02] active:scale-[0.98] transition-all"
                >
                  Select VCF File
                </button>
              </div>

              <div className="mt-8 flex gap-4 text-xs text-[var(--md-sys-color-on-surface-variant)] leading-relaxed max-w-lg mx-auto bg-[var(--md-sys-color-surface-container-lowest)]/30 p-5 rounded-3xl border border-[var(--md-sys-color-surface-variant)]">
                <Info size={20} className="shrink-0 text-[var(--md-sys-color-primary)] opacity-60" />
                <p className="opacity-70">
                  <span className="font-bold block mb-1 text-[10px] uppercase tracking-wider">Privacy First</span>
                  Your contact data is processed entirely on your device using local JavaScript. We never upload your VCF file to any server.
                </p>
              </div>
            </motion.div>
          )}

          {step === 'OVERVIEW' && (
            <motion.div
              key="step-overview"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="grid grid-cols-12 gap-8 h-full items-start"
            >
              {/* Left: Controls */}
              <aside className="col-span-12 md:col-span-5 flex flex-col gap-6">
                <motion.div 
                  initial={{ x: -20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  className="p-6 bg-[var(--md-sys-color-primary-container)] rounded-[24px] flex items-center gap-4 border border-[var(--md-sys-color-primary-container)]"
                >
                  <div className="text-4xl">🎉</div>
                  <div>
                    <div className="text-xl font-bold text-[var(--md-sys-color-on-primary-fixed)]">{birthdays.length} Birthdays Found</div>
                    <div className="text-sm text-[var(--md-sys-color-on-primary-container)] opacity-80">Ready to generate your calendar</div>
                  </div>
                </motion.div>

                <div className="bg-[var(--md-sys-color-surface-container-lowest)]/50 border border-[var(--md-sys-color-surface-variant)] rounded-[24px] p-6 space-y-6">
                  <div>
                    <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--md-sys-color-on-surface-variant)] block mb-3 opacity-60">Format Options</label>
                    <div className="flex p-1 bg-[var(--md-sys-color-surface-variant)]/40 rounded-xl">
                      <button 
                        onClick={() => setCalendarType('with_age')}
                        className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all ${calendarType === 'with_age' ? 'bg-[var(--md-sys-color-surface-container-lowest)] shadow-sm' : 'text-[var(--md-sys-color-on-surface-variant)] hover:opacity-70'}`}
                      >
                        With Age
                      </button>
                      <button 
                        onClick={() => setCalendarType('recurring')}
                        className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all ${calendarType === 'recurring' ? 'bg-[var(--md-sys-color-surface-container-lowest)] shadow-sm' : 'text-[var(--md-sys-color-on-surface-variant)] hover:opacity-70'}`}
                      >
                        Recurring
                      </button>
                    </div>
                  </div>

                  <AnimatePresence>
                    {calendarType === 'with_age' && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                      >
                        <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--md-sys-color-on-surface-variant)] block mb-3 opacity-60">Target Year</label>
                        <div className="relative">
                          <select 
                            value={targetYear}
                            onChange={(e) => setTargetYear(parseInt(e.target.value))}
                            className="w-full appearance-none bg-[var(--md-sys-color-surface-container-lowest)] border border-[var(--md-sys-color-outline-variant)] rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--md-sys-color-primary)]/20"
                          >
                            {Array.from({ length: 11 }, (_, i) => 2026 + i).map(year => (
                              <option key={year} value={year}>{year}</option>
                            ))}
                          </select>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <button 
                  id="generate-calendar-btn"
                  onClick={handleGenerate}
                  className="w-full bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] font-bold py-5 rounded-[24px] shadow-xl shadow-[var(--md-sys-color-primary)]/20 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                >
                  <Calendar size={20} />
                  Generate Calendar
                </button>
                
                <button 
                  onClick={() => setStep('UPLOAD')}
                  className="text-xs font-bold text-[var(--md-sys-color-on-surface-variant)] uppercase tracking-widest opacity-40 hover:opacity-80 transition-opacity flex items-center justify-center gap-1"
                >
                  <ArrowLeft size={12} />
                  Change File
                </button>
              </aside>

              {/* Right: Preview List */}
              <section className="col-span-12 md:col-span-7 flex flex-col h-full">
                <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--md-sys-color-on-surface-variant)] mb-3 opacity-60">Preview (Top 5)</label>
                <div className="bg-[var(--md-sys-color-surface-container-lowest)]/40 border border-[var(--md-sys-color-surface-variant)] rounded-[32px] overflow-hidden flex flex-col flex-1 shadow-inner">
                  <div className="divide-y divide-[var(--md-sys-color-surface-variant)] flex-1 overflow-y-auto px-6 custom-scrollbar">
                    {birthdays.slice(0, 5).map((b, i) => {
                      const age = b.originalYear ? (targetYear - b.originalYear) : 0;
                      const ageStr = (calendarType === 'with_age' && age > 0) ? `${age}${getOrdinal(age)} Birthday` : `Birthday`;
                      const initials = b.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
                      
                      return (
                        <motion.div 
                          key={i} 
                          initial={{ y: 10, opacity: 0 }}
                          animate={{ y: 0, opacity: 1 }}
                          transition={{ delay: i * 0.05 }}
                          className="py-5 flex items-center justify-between group"
                        >
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-full bg-[var(--md-sys-color-secondary-container)] flex items-center justify-center font-bold text-[var(--md-sys-color-primary)] shadow-sm">
                              {initials}
                            </div>
                            <div>
                              <div className="text-sm font-bold text-[var(--md-sys-color-on-surface)]">{b.name}</div>
                              <div className="text-[11px] text-[var(--md-sys-color-on-surface-variant)] opacity-60">
                                Born {b.date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: b.originalYear ? 'numeric' : undefined })}
                              </div>
                            </div>
                          </div>
                          <div className="text-[10px] font-bold uppercase tracking-tight px-3 py-1.5 bg-[var(--md-sys-color-surface-container)] rounded-full border border-[var(--md-sys-color-surface-variant)] text-[var(--md-sys-color-primary)] group-hover:bg-[var(--md-sys-color-primary-container)] transition-colors">
                            {ageStr}
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                  <div className="p-4 bg-[var(--md-sys-color-surface-container)]/80 border-t border-[var(--md-sys-color-surface-variant)] text-center">
                    <p className="text-[10px] text-[var(--md-sys-color-on-surface-variant)] font-bold opacity-40 uppercase tracking-widest">
                      {birthdays.length > 5 ? `+ ${birthdays.length - 5} additional birthdays found` : 'All detected birthdays listed'}
                    </p>
                  </div>
                </div>
              </section>
            </motion.div>
          )}

          {step === 'DONE' && (
            <motion.div
              key="step-done"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="h-full flex flex-col items-center justify-center text-center py-12"
            >
              <motion.div
                initial={{ scale: 0, rotate: -45 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: 'spring', damping: 12, stiffness: 100 }}
                className="w-32 h-32 bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-primary)] rounded-[48px] flex items-center justify-center mb-8 shadow-xl"
              >
                <CheckCircle2 size={64} strokeWidth={3} />
              </motion.div>
              
              <h2 className="text-4xl font-bold mb-4 tracking-tight">Calendar is Ready</h2>
              <p className="text-[var(--md-sys-color-on-surface-variant)] opacity-60 mb-10 max-w-sm mx-auto">
                Your .ics file has been successfully generated. You can now import it into Apple Calendar, Google, or Outlook.
              </p>

              <div className="w-full max-w-sm space-y-4">
                <button 
                  id="download-ics-btn"
                  onClick={downloadFile}
                  className="w-full bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] py-5 rounded-[24px] font-bold text-lg flex items-center justify-center gap-3 shadow-2xl shadow-[var(--md-sys-color-primary)]/30 hover:scale-[1.02] active:scale-[0.98] transition-all"
                >
                  <Download size={24} />
                  Download .ics File
                </button>
                
                <button 
                  id="convert-another-btn"
                  onClick={reset}
                  className="w-full bg-transparent text-[var(--md-sys-color-on-surface-variant)]/60 py-4 rounded-[24px] font-bold uppercase tracking-widest text-xs flex items-center justify-center gap-2 hover:bg-[var(--md-sys-color-surface-variant)]/30 transition-colors"
                >
                  <RefreshCcw size={14} />
                  Process Another File
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );

  // Installed PWA: product only. The converter is the whole screen and the
  // intro content is tucked away in the About sheet.
  if (isStandalone) {
    return (
      <div className="min-h-dvh flex flex-col bg-[var(--md-sys-color-background)] font-sans text-[var(--md-sys-color-on-background)] transition-colors duration-300">
        <div inert={aboutOpen} className="flex-1 flex flex-col">
          <nav className="sticky top-0 z-50 px-6 py-4 flex justify-between items-center bg-[var(--md-sys-color-background)]/80 backdrop-blur-md border-b border-[var(--md-sys-color-surface-variant)]">
            {logo}
            <div className="flex items-center gap-3">
              <button
                onClick={openAbout}
                className={iconButtonClass}
                aria-label="About Birthdays"
                aria-haspopup="dialog"
              >
                <Info size={18} />
              </button>
              {themeToggle}
            </div>
          </nav>
          <main ref={toolRef} className="flex-1 flex items-center justify-center p-4 md:p-8">
            {converterCard}
          </main>
        </div>
        <AboutSheet open={aboutOpen} onClose={closeAbout} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--md-sys-color-background)] font-sans text-[var(--md-sys-color-on-background)] transition-colors duration-300">
      {/* Navbar */}
      <nav className="fixed top-0 w-full z-50 px-8 py-6 flex justify-between items-center bg-[var(--md-sys-color-background)]/80 backdrop-blur-md border-b border-[var(--md-sys-color-surface-variant)]">
        <a href="#">{logo}</a>
        <div className="hidden md:flex gap-8 text-sm font-medium opacity-60">
          <a href="#how-it-works" className="hover:opacity-100">How it works</a>
          <a href="#features" className="hover:opacity-100">Features</a>
          <a href="#faq" className="hover:opacity-100">FAQ</a>
        </div>
        <div className="flex items-center gap-3">
          {themeToggle}
          <button 
            onClick={scrollToTool}
            className="bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] px-5 py-2 rounded-full text-sm font-bold shadow-lg shadow-[var(--md-sys-color-primary)]/20 hover:scale-105 active:scale-95 transition-all"
          >
            Try Now
          </button>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-40 pb-20 px-8 flex flex-col items-center text-center overflow-hidden">
        {/* Decorative background blobs */}
        <div className="absolute -bottom-20 -left-20 w-80 h-80 bg-[var(--md-sys-color-primary-container)] rounded-full mix-blend-multiply filter blur-3xl opacity-20 pointer-events-none"></div>
        <div className="absolute top-20 -right-20 w-80 h-80 bg-[var(--md-sys-color-primary)] rounded-full mix-blend-multiply filter blur-3xl opacity-10 pointer-events-none"></div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="max-w-3xl z-10"
        >
          <div className="inline-block px-4 py-1.5 rounded-full bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)] text-[10px] font-bold uppercase tracking-widest mb-6 border border-[var(--md-sys-color-primary-container)]">
            vCard to iCalendar Converter
          </div>
          <h1 className="text-6xl md:text-8xl font-bold tracking-tighter leading-[0.9] mb-8">
            Never miss a <span className="text-[var(--md-sys-color-primary)]">meaningful</span> moment again.
          </h1>
          <p className="text-xl text-[var(--md-sys-color-on-surface-variant)] opacity-60 mb-12 max-w-2xl mx-auto leading-relaxed">
            {HERO_DESCRIPTION}
          </p>
          <div className="flex flex-col md:flex-row gap-4 justify-center items-center">
            <button 
              onClick={scrollToTool}
              className="px-8 py-4 bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] rounded-[20px] font-bold text-lg shadow-2xl shadow-[var(--md-sys-color-primary)]/20 hover:scale-105 transition-all"
            >
              Start Converting
            </button>
            <div className="flex items-center gap-2 text-sm text-[var(--md-sys-color-on-surface-variant)] opacity-40">
              <CheckCircle2 size={16} />
              No data uploaded
              <span className="mx-1">•</span>
              <CheckCircle2 size={16} />
              Free forever
            </div>
          </div>
        </motion.div>
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.4, duration: 1 }}
          className="mt-20 w-full max-w-5xl relative z-10 px-4"
        >
          <div className="rounded-[40px] overflow-hidden shadow-3xl /50 backdrop-blur-sm">
            <img 
              src="https://images.unsplash.com/photo-1553135422-400ee5852b27?auto=format&fit=crop&q=80&w=2000" 
              alt="Birthday celebration — convert vCard contacts to iCalendar birthday events" 
              className="w-full aspect-[16/9] object-cover contrast-110 saturate-[0.8]"
              referrerPolicy="no-referrer"
            />
            {/* Overlay Gradient */}
            <div className="absolute inset-0 bg-gradient-to-t from-[var(--md-sys-color-background)] via-transparent opacity-60"></div>
          </div>
        </motion.div>
      </section>

      {/* Converter Section */}
      <section ref={toolRef} id="converter" className="py-24 px-8 flex justify-center bg-[var(--md-sys-color-surface-container)]/50">
        {converterCard}
      </section>

      {/* How it Works Section */}
      <section id="how-it-works" className="py-24 px-8 max-w-7xl mx-auto">
        <div className="text-center mb-20">
          <h2 className="text-4xl font-bold tracking-tight mb-4 text-[var(--md-sys-color-on-background)]">Three Simple Steps</h2>
          <p className="text-[var(--md-sys-color-on-surface-variant)] opacity-60 max-w-xl mx-auto">From contact list to calendar events in under 30 seconds.</p>
        </div>
        <div className="grid md:grid-cols-3 gap-12">
          {STEPS.map((step, i) => (
            <div key={i} className="flex flex-col gap-6">
              <div className="text-6xl font-bold font-serif opacity-10 leading-none">{step.num}</div>
              <h3 className="text-xl font-bold">{step.title}</h3>
              <p className="text-[var(--md-sys-color-on-surface-variant)] opacity-60 leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="py-24 px-8 bg-[var(--md-sys-color-primary-container)]/10">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-2 gap-16 items-center">
            <div>
              <h2 className="text-5xl font-bold tracking-tight mb-8 leading-[1.1]">Powerful features for a <br/><span className="text-[var(--md-sys-color-primary)]">clutter-free</span> brain.</h2>
              <div className="space-y-8">
                {FEATURES.map((feat, i) => (
                  <div key={i} className="flex gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-[var(--md-sys-color-surface-container-lowest)] border border-[var(--md-sys-color-surface-variant)] flex items-center justify-center text-[var(--md-sys-color-primary)] shadow-sm">
                      <feat.icon />
                    </div>
                    <div>
                      <h4 className="font-bold mb-1">{feat.title}</h4>
                      <p className="text-sm text-[var(--md-sys-color-on-surface-variant)] opacity-60 leading-relaxed">{feat.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-[var(--md-sys-color-surface-container-lowest)] rounded-[48px] p-12 shadow-2xl border border-[var(--md-sys-color-surface-variant)]">
              <div className="aspect-square bg-[var(--md-sys-color-surface-container)] rounded-[32px] flex items-center justify-center relative overflow-hidden">
                <Cake size={120} className="text-[var(--md-sys-color-primary)] opacity-10 absolute -right-10 -bottom-10" />
                <div className="text-center z-10 px-8">
                  <div className="text-5xl font-bold font-serif mb-4 text-[var(--md-sys-color-primary)]">100%</div>
                  <div className="text-sm font-bold uppercase tracking-widest opacity-40">Private & Local</div>
                  <div className="h-[1px] w-12 bg-[var(--md-sys-color-primary)] mx-auto my-6 opacity-20"></div>
                  <p className="text-sm text-[var(--md-sys-color-on-surface-variant)] leading-relaxed">We utilize advanced client-side processing to ensure that not a single byte of your contact data ever touches our servers.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="py-24 px-8 max-w-4xl mx-auto">
        <h2 className="text-4xl font-bold text-center mb-16 tracking-tight">Common Questions</h2>
        <div className="space-y-4">
          {FAQS.map((item, i) => (
            <details key={i} className="group bg-[var(--md-sys-color-surface-container-lowest)] rounded-3xl border border-[var(--md-sys-color-surface-variant)] overflow-hidden">
              <summary className="list-none p-8 flex justify-between items-center cursor-pointer font-bold hover:bg-[var(--md-sys-color-surface-container)]/50 transition-colors">
                {item.q}
                <div className="w-8 h-8 rounded-full bg-[var(--md-sys-color-surface-container)] flex items-center justify-center group-open:rotate-180 transition-transform">
                  <ArrowLeft size={16} className="-rotate-90" />
                </div>
              </summary>
              <div className="px-8 pb-8 text-[var(--md-sys-color-on-surface-variant)] opacity-70 leading-relaxed text-sm">
                {item.a}
              </div>
            </details>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="py-20 px-8 border-t border-[var(--md-sys-color-surface-variant)]">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-12">
          <div className="flex flex-col items-center md:items-start gap-4">
            {logo}
            <p className="text-sm text-[var(--md-sys-color-on-surface-variant)] opacity-40 text-center md:text-left">
              vCard to iCalendar Converter.
            </p>
          </div>
          <div className="flex gap-12 text-xs font-bold uppercase tracking-widest text-[var(--md-sys-color-on-surface-variant)] opacity-40">
            {FOOTER_LINKS.map((link) => (
              <a key={link.label} href={link.href} className="hover:opacity-100">{link.label}</a>
            ))}
          </div>
          <a href="https://github.com/delacrixmorgan" className="text-[10px] text-[var(--md-sys-color-on-surface-variant)] opacity-20 font-bold uppercase tracking-[0.2em]">
            © 2026 Don't Say Bojio.
          </a>
        </div>
      </footer>
    </div>
  );
}


function getOrdinal(n: number): string {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return s[(v - 20) % 10] || s[v] || s[0];
}
// Intro content, shared by the website sections and the app's About sheet.

const HERO_DESCRIPTION =
  'Beautifully simple conversion of your contact birthdays into smart, recurring calendar events. Automated age calculation included.';

const STEPS = [
  { num: '01', title: 'Export Contacts', desc: 'Download your contacts as a VCF file from your iPhone, Android, or Google Contacts.' },
  { num: '02', title: 'Upload file', desc: "Drag your file here. We'll automatically identify every contact with a birthday field." },
  { num: '03', title: 'Import to Calendar', desc: 'Download the generated ICS file and open it—your calendar app will handle the rest.' },
];

const FEATURES = [
  { icon: Sparkles, title: 'Smart Age Calculation', desc: "Optionally include the target age (e.g., 'John's 30th Birthday') directly in the event title." },
  { icon: RefreshCcw, title: 'Recurring Events', desc: 'Generate truly annual events that sync across all your devices forever.' },
  { icon: Info, title: 'Local Processing', desc: "Your contact details are sensitive. That's why everything happens in your browser." },
];

const FAQS = [
  { q: 'How do I get a VCF file?', a: 'On iPhone: Go to Contacts > Select all > Export vCard. On Android/Google: Go to Google Contacts > Export > Choose vCard format.' },
  { q: 'Does this work with Google Calendar?', a: 'Yes! Once you download the .ics file, you can import it into Google Calendar via Settings > Import & Export.' },
  { q: 'Is there a limit on contact numbers?', a: 'No. Our browser-based parser can handle thousands of contacts in seconds.' },
];

const FOOTER_LINKS = [
  { label: 'Privacy', href: 'https://github.com/delacrixmorgan/birthdays.github.io/blob/main/PRIVACY_POLICY.md' },
  { label: 'Contact', href: 'mailto:delacrixmorgan@gmail.com' },
  { label: 'GitHub', href: 'https://github.com/delacrixmorgan/birthdays.github.io' },
];

// True when the site runs as an installed PWA (home screen or desktop app).
// Add ?app to the URL to preview the app layout in a normal browser tab.
const STANDALONE_QUERY = '(display-mode: standalone), (display-mode: fullscreen), (display-mode: minimal-ui)';

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  if (new URLSearchParams(window.location.search).has('app')) return true;
  const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return iosStandalone || window.matchMedia(STANDALONE_QUERY).matches;
}

function useIsStandalone(): boolean {
  const [standalone, setStandalone] = useState(detectStandalone);
  useEffect(() => {
    const media = window.matchMedia(STANDALONE_QUERY);
    const onChange = () => setStandalone(detectStandalone());
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);
  return standalone;
}

function AboutSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, [open, onClose]);

  const sectionLabel = 'text-[11px] font-bold uppercase tracking-wider text-[var(--md-sys-color-on-surface-variant)] opacity-60 mb-5';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="about"
          className="fixed inset-0 z-[60] flex items-end md:items-center justify-center md:p-8"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="about-title"
            initial={{ y: 40 }}
            animate={{ y: 0 }}
            exit={{ y: 40 }}
            transition={{ duration: 0.3, ease: [0.32, 0.72, 0, 1] }}
            className="relative w-full md:max-w-2xl max-h-[90dvh] overflow-y-auto overscroll-contain bg-[var(--md-sys-color-surface-container)] rounded-t-[32px] md:rounded-[32px] shadow-2xl border border-[var(--md-sys-color-surface-variant)]"
          >
            <header className="sticky top-0 z-10 flex items-center justify-between px-8 py-5 bg-[var(--md-sys-color-surface-container)]/90 backdrop-blur-md border-b border-[var(--md-sys-color-surface-variant)]">
              <h2 id="about-title" className="text-lg font-bold tracking-tight">About Birthdays</h2>
              <button
                ref={closeRef}
                onClick={onClose}
                aria-label="Close"
                className="w-9 h-9 rounded-full flex items-center justify-center bg-[var(--md-sys-color-surface-container-high)] hover:bg-[var(--md-sys-color-surface-variant)] transition-colors"
              >
                <X size={18} />
              </button>
            </header>

            <div className="px-8 py-10 space-y-12">
              {/* Intro */}
              <section>
                <div className="inline-block px-3 py-1 rounded-full bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)] text-[10px] font-bold uppercase tracking-widest mb-5">
                  vCard to iCalendar Converter
                </div>
                <p className="text-3xl md:text-4xl font-bold tracking-tighter leading-[1.05] mb-4">
                  Never miss a <span className="text-[var(--md-sys-color-primary)]">meaningful</span> moment again.
                </p>
                <p className="text-[var(--md-sys-color-on-surface-variant)] opacity-70 leading-relaxed">{HERO_DESCRIPTION}</p>
                <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-[var(--md-sys-color-on-surface-variant)] opacity-60">
                  <span className="flex items-center gap-2"><CheckCircle2 size={16} /> No data uploaded</span>
                  <span className="flex items-center gap-2"><CheckCircle2 size={16} /> Free forever</span>
                </div>
              </section>

              {/* How it works */}
              <section>
                <h3 className={sectionLabel}>How it works</h3>
                <ol className="space-y-6">
                  {STEPS.map((step) => (
                    <li key={step.num} className="flex gap-5">
                      <span className="text-3xl font-bold font-serif opacity-15 leading-none w-10 shrink-0">{step.num}</span>
                      <div>
                        <div className="font-bold mb-1">{step.title}</div>
                        <p className="text-sm text-[var(--md-sys-color-on-surface-variant)] opacity-60 leading-relaxed">{step.desc}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </section>

              {/* Features */}
              <section>
                <h3 className={sectionLabel}>Features</h3>
                <div className="space-y-6">
                  {FEATURES.map((feat) => (
                    <div key={feat.title} className="flex gap-4">
                      <div className="w-10 h-10 shrink-0 rounded-xl bg-[var(--md-sys-color-surface-container-lowest)] border border-[var(--md-sys-color-surface-variant)] flex items-center justify-center text-[var(--md-sys-color-primary)]">
                        <feat.icon size={18} />
                      </div>
                      <div>
                        <div className="font-bold mb-1">{feat.title}</div>
                        <p className="text-sm text-[var(--md-sys-color-on-surface-variant)] opacity-60 leading-relaxed">{feat.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* FAQ */}
              <section>
                <h3 className={sectionLabel}>Common questions</h3>
                <div className="space-y-3">
                  {FAQS.map((item) => (
                    <details key={item.q} className="group bg-[var(--md-sys-color-surface-container-lowest)] rounded-2xl border border-[var(--md-sys-color-surface-variant)] overflow-hidden">
                      <summary className="list-none p-5 flex justify-between items-center gap-4 cursor-pointer font-bold text-sm hover:bg-[var(--md-sys-color-surface-container)]/50 transition-colors">
                        {item.q}
                        <ArrowLeft size={16} className="-rotate-90 shrink-0 group-open:rotate-90 transition-transform" />
                      </summary>
                      <div className="px-5 pb-5 text-[var(--md-sys-color-on-surface-variant)] opacity-70 leading-relaxed text-sm">
                        {item.a}
                      </div>
                    </details>
                  ))}
                </div>
              </section>
            </div>

            <footer className="px-8 py-6 border-t border-[var(--md-sys-color-surface-variant)] flex flex-wrap items-center justify-between gap-4 text-[var(--md-sys-color-on-surface-variant)]">
              <div className="flex gap-6 text-xs font-bold uppercase tracking-widest opacity-50">
                {FOOTER_LINKS.map((link) => (
                  <a key={link.label} href={link.href} className="hover:opacity-100">{link.label}</a>
                ))}
              </div>
              <a href="https://github.com/delacrixmorgan" className="text-[10px] opacity-30 font-bold uppercase tracking-[0.2em]">
                © 2026 Don't Say Bojio.
              </a>
            </footer>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
