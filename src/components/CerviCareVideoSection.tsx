import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Play, RotateCcw, Volume2, VolumeX, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';

export const CERVICARE_PROMO_VIDEO_URL =
  '/assets/aistudio/cervicare_promo_voiceover_e81a9b7e.mp4';

const VIDEO_CHAPTERS = [
  { time: 0, label: '0:00', title: "Every Woman's Health" },
  { time: 11, label: '0:11', title: 'Awareness & Screening' },
  { time: 25, label: '0:25', title: 'CerviCare Platform' },
  { time: 37, label: '0:37', title: 'Doctors & Hospitals' },
  { time: 45, label: '0:45', title: 'Labs & Diagnostics' },
  { time: 67, label: '1:07', title: 'Connected Ecosystem' },
];

interface CerviCareVideoSectionProps {
  onNavigate?: (to: string) => void;
  compact?: boolean;
}

export function CerviCareVideoSection({
  onNavigate,
  compact = false,
}: CerviCareVideoSectionProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const pendingSeekRef = useRef<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [activeChapter, setActiveChapter] = useState(0);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    // Gentle muted preview autoplay so the film is immediately alive on load.
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting && video.paused) {
          video.play().catch(() => {});
        }
      },
      { threshold: 0.25 }
    );
    observer.observe(video);

    return () => observer.disconnect();
  }, []);

  const handleLoadedMetadata = () => {
    const video = videoRef.current;
    if (video && pendingSeekRef.current !== null) {
      video.currentTime = pendingSeekRef.current;
      pendingSeekRef.current = null;
    }
  };

  const handlePlayWithSound = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.currentTime > 90) {
      video.currentTime = 0;
    }
    video.muted = false;
    setIsMuted(false);
    video.play().catch(() => {
      // Fallback: keep playing muted if browser blocks audio
      video.muted = true;
      setIsMuted(true);
      video.play().catch(() => {});
    });
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    const nextMuted = !video.muted;
    video.muted = nextMuted;
    setIsMuted(nextMuted);
    if (!nextMuted && video.paused) {
      video.play().catch(() => {});
    }
  };

  const restartWithSound = () => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = 0;
    video.muted = false;
    setIsMuted(false);
    setActiveChapter(0);
    video.play().catch(() => {});
  };

  const jumpTo = (time: number, index: number) => {
    const video = videoRef.current;
    setActiveChapter(index);
    if (!video) return;
    if (video.readyState >= 1) {
      video.currentTime = time;
    } else {
      pendingSeekRef.current = time;
    }
    video.muted = false;
    setIsMuted(false);
    video.play().catch(() => {});
  };

  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video) return;
    const t = video.currentTime;
    let current = 0;
    for (let i = 0; i < VIDEO_CHAPTERS.length; i++) {
      if (t >= VIDEO_CHAPTERS[i].time) current = i;
    }
    setActiveChapter(current);
  };

  return (
    <section
      id="cervicare-film"
      className={`${
        compact
          ? 'py-14 lg:py-16 bg-[#F5F9FC] border-y border-[#102C46]/8'
          : 'py-20 lg:py-24 bg-[#071B2E] text-white'
      }`}
    >
      <div className="mx-auto max-w-[1320px] px-5 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
          {/* Left Video Copy */}
          <div className="lg:col-span-5 space-y-5">
            <p
              className={`text-xs font-semibold uppercase tracking-[0.14em] ${
                compact ? 'text-[#0E877F]' : 'text-[#5EE3D8]'
              }`}
            >
              CerviCare Film · Hindi Voiceover
            </p>
            <h2
              className={`font-display text-[clamp(1.75rem,3vw,2.55rem)] font-bold leading-[1.12] tracking-[-0.025em] ${
                compact ? 'text-[#102C46]' : 'text-white'
              }`}
            >
              Every Woman&apos;s Health Matters.
            </h2>
            <p
              className={`text-base font-medium leading-relaxed ${
                compact ? 'text-[#0E877F]' : 'text-[#f1b98a]'
              }`}
            >
              हर महिला की सेहत मायने रखती है — जागरूकता • स्क्रीनिंग • सही मार्गदर्शन
            </p>
            <p
              className={`text-[15px] leading-[1.72] ${
                compact ? 'text-[#233746]/82' : 'text-white/78'
              }`}
            >
              Watch how CerviCare brings together awareness, cervical screening coordination, trained healthcare professionals, diagnostic laboratories, and qualified doctors into one connected platform.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={isPlaying && !isMuted ? restartWithSound : handlePlayWithSound}
                className={`inline-flex items-center gap-2 rounded-full px-5.5 py-2.5 text-sm font-semibold cursor-pointer transition-colors ${
                  compact
                    ? 'bg-[#102C46] text-white hover:bg-[#13A89E]'
                    : 'bg-[#f6ece2] text-[#071B2E] hover:bg-[#5EE3D8]'
                }`}
              >
                {isPlaying && !isMuted ? (
                  <>
                    <RotateCcw className="h-4 w-4" />
                    Replay with Sound
                  </>
                ) : (
                  <>
                    <Volume2 className="h-4 w-4" />
                    {isPlaying ? 'Unmute Hindi Voiceover' : 'Watch with Sound'}
                  </>
                )}
              </button>
              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate('/book')}
                  className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-semibold cursor-pointer transition-colors ${
                    compact
                      ? 'border border-[#102C46]/20 text-[#102C46] hover:border-[#13A89E] hover:text-[#0E877F]'
                      : 'border border-white/22 text-white hover:border-[#5EE3D8] hover:text-[#5EE3D8]'
                  }`}
                >
                  Book a Screening
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>

            <p
              className={`inline-flex items-center gap-2 text-xs ${
                compact ? 'text-[#233746]/65' : 'text-white/55'
              }`}
            >
              <Play className="h-3.5 w-3.5 shrink-0" />
              1 min 34 sec overview · Full audio &amp; chapter controls enabled
            </p>
          </div>

          {/* Right Cinema Video Frame */}
          <div className="lg:col-span-7">
            <div
              className={`relative overflow-hidden rounded-[1.5rem] border shadow-[0_26px_70px_rgba(4,12,24,0.38)] ${
                compact
                  ? 'border-[#102C46]/12 bg-[#071B2E]'
                  : 'border-white/15 bg-[#04101c]'
              }`}
            >
              <div className="relative aspect-video w-full bg-[#04101c]">
                <video
                  ref={videoRef}
                  src={CERVICARE_PROMO_VIDEO_URL}
                  muted={isMuted}
                  loop
                  playsInline
                  controls
                  preload="auto"
                  onLoadedMetadata={handleLoadedMetadata}
                  onPlay={() => setIsPlaying(true)}
                  onPause={() => setIsPlaying(false)}
                  onVolumeChange={(e) => setIsMuted(e.currentTarget.muted)}
                  onTimeUpdate={handleTimeUpdate}
                  className="h-full w-full object-contain bg-[#04101c]"
                  aria-label="CerviCare introduction video with Hindi voiceover"
                />

                {/* Non-blocking subtle Unmute corner button when autoplaying muted */}
                {isMuted && isPlaying && (
                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-label="Unmute Hindi voiceover"
                    className="absolute right-3.5 top-3.5 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-[#071B2E]/88 px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer transition-colors hover:border-[#5EE3D8] hover:text-[#5EE3D8] shadow-lg"
                  >
                    <VolumeX className="h-3.5 w-3.5" />
                    Tap for Sound
                  </button>
                )}
              </div>
            </div>

            {/* Interactive Video Chapters */}
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {VIDEO_CHAPTERS.map((chapter, idx) => {
                const active = activeChapter === idx && isPlaying;
                return (
                  <button
                    key={chapter.time}
                    type="button"
                    onClick={() => jumpTo(chapter.time, idx)}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left cursor-pointer transition-colors ${
                      compact
                        ? active
                          ? 'border-[#13A89E] bg-[#DDF5F1]/75 text-[#102C46]'
                          : 'border-[#102C46]/10 bg-white text-[#233746]/85 hover:border-[#13A89E]/50'
                        : active
                          ? 'border-[#5EE3D8] bg-[#13A89E]/22 text-white'
                          : 'border-white/12 bg-white/5 text-white/75 hover:border-white/30 hover:text-white'
                    }`}
                  >
                    <span
                      className={`font-mono text-[11px] tabular-nums shrink-0 ${
                        compact ? 'text-[#0E877F]' : 'text-[#5EE3D8]'
                      }`}
                    >
                      {chapter.label}
                    </span>
                    <span className="truncate text-[12px] font-medium">{chapter.title}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

interface VideoModalProps {
  open: boolean;
  onClose: () => void;
}

export function CerviCareVideoModal({ open, onClose }: VideoModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="video-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#04101c]/82 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="video-modal-title"
        >
          <motion.div
            key="video-modal-panel"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.24, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl overflow-hidden rounded-3xl border border-white/14 bg-[#071B2E] shadow-[0_32px_90px_rgba(0,0,0,0.55)]"
          >
            <div className="flex items-center justify-between gap-4 border-b border-white/12 px-5 py-3.5 sm:px-6">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5EE3D8]">
                  Hindi Voiceover Film
                </p>
                <h2 id="video-modal-title" className="font-display text-base font-bold text-white sm:text-lg">
                  CerviCare — One Connected Healthcare Ecosystem
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close video player"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/18 text-white/85 cursor-pointer transition-colors hover:border-[#5EE3D8] hover:text-[#5EE3D8]"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>
            <div className="aspect-video w-full bg-black">
              <video
                src={CERVICARE_PROMO_VIDEO_URL}
                controls
                autoPlay
                playsInline
                preload="auto"
                className="h-full w-full object-contain"
                aria-label="CerviCare introduction video"
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
