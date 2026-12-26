import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Globe,
  Loader2,
  MessageCircleHeart,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { CERVICARE_LOGO_URL } from './CerviCareLogo.tsx';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  error?: boolean;
}

const LANGUAGES = [
  { code: 'auto', label: 'Auto-detect (Any language)', speech: 'en-IN' },
  { code: 'English', label: 'English', speech: 'en-IN' },
  { code: 'Hindi', label: 'हिन्दी (Hindi)', speech: 'hi-IN' },
  { code: 'Gujarati', label: 'ગુજરાતી (Gujarati)', speech: 'gu-IN' },
  { code: 'Bengali', label: 'বাংলা (Bengali)', speech: 'bn-IN' },
  { code: 'Marathi', label: 'मराठी (Marathi)', speech: 'mr-IN' },
  { code: 'Tamil', label: 'தமிழ் (Tamil)', speech: 'ta-IN' },
  { code: 'Telugu', label: 'తెలుగు (Telugu)', speech: 'te-IN' },
  { code: 'Kannada', label: 'ಕನ್ನಡ (Kannada)', speech: 'kn-IN' },
  { code: 'Malayalam', label: 'മലയാളം (Malayalam)', speech: 'ml-IN' },
  { code: 'Punjabi', label: 'ਪੰਜਾਬੀ (Punjabi)', speech: 'pa-IN' },
  { code: 'Urdu', label: 'اردو (Urdu)', speech: 'ur-PK' },
  { code: 'Arabic', label: 'العربية (Arabic)', speech: 'ar-SA' },
  { code: 'Spanish', label: 'Español (Spanish)', speech: 'es-ES' },
  { code: 'French', label: 'Français (French)', speech: 'fr-FR' },
  { code: 'German', label: 'Deutsch (German)', speech: 'de-DE' },
  { code: 'Portuguese', label: 'Português (Portuguese)', speech: 'pt-BR' },
  { code: 'Chinese (Simplified)', label: '中文 (Chinese)', speech: 'zh-CN' },
  { code: 'Japanese', label: '日本語 (Japanese)', speech: 'ja-JP' },
  { code: 'Korean', label: '한국어 (Korean)', speech: 'ko-KR' },
  { code: 'Russian', label: 'Русский (Russian)', speech: 'ru-RU' },
  { code: 'Indonesian', label: 'Bahasa Indonesia', speech: 'id-ID' },
  { code: 'Turkish', label: 'Türkçe (Turkish)', speech: 'tr-TR' },
  { code: 'Swahili', label: 'Kiswahili (Swahili)', speech: 'sw-KE' },
];

const STARTER_PROMPTS = [
  'How does home cervical screening work?',
  'What is the difference between HPV and Pap test?',
  'How can I book a home screening?',
  'I am a doctor/nurse — how do I join CerviCare?',
  'मुझे हिंदी में सर्वाइकल स्क्रीनिंग के बारे में बताएं',
  'ગુજરાતીમાં હોમ સ્ક્રીનિંગ કેવી રીતે થાય છે?',
];

const ALLOWED_ROUTES = new Set([
  '/',
  '/about',
  '/cervical-screening',
  '/services',
  '/how-it-works',
  '/for-doctors',
  '/for-nurses',
  '/partners',
  '/book',
  '/contact',
  '/portal',
]);

function makeWelcomeMessage(): ChatMessage {
  return {
    id: 'welcome',
    role: 'assistant',
    content:
      "Welcome to **CerviCare** — *Your Health. Your Comfort. Our Care.*\n\nAsk me anything about cervical health screening, the 8-step home visit journey, HPV vs Pap tests, booking, upcoming services, or joining as a doctor, nurse, or healthcare partner — **in any language**.",
  };
}

function renderInlineFormatted(text: string, onNavigate: (to: string) => void): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  // Matches [label](/route), **bold**, or *italic*
  const regex = /(\[([^\]]+)\]\((\/[a-z-]*)\)|\*\*([^*]+)\*\*|\*([^*]+)\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }
    if (match[2] && match[3]) {
      const normalized =
        ALLOWED_ROUTES.has(match[3])
          ? match[3]
          : /^\/how-/.test(match[3])
            ? '/how-it-works'
            : null;
      if (normalized) {
        tokens.push(
          <button
            key={`lnk-${keyIdx++}`}
            type="button"
            onClick={() => onNavigate(normalized)}
            className="inline-flex items-center gap-0.5 font-semibold text-[#0E877F] underline decoration-[#13A89E]/50 underline-offset-2 hover:text-[#102C46] cursor-pointer"
          >
            {match[2]}
            <ArrowRight className="inline h-3 w-3" />
          </button>,
        );
      } else {
        tokens.push(
          <span key={`txt-${keyIdx++}`} className="font-semibold text-[#102C46]">
            {match[2]}
          </span>,
        );
      }
    } else if (match[4]) {
      tokens.push(
        <strong key={`b-${keyIdx++}`} className="font-semibold text-[#102C46]">
          {match[4]}
        </strong>,
      );
    } else if (match[5]) {
      tokens.push(
        <em key={`i-${keyIdx++}`} className="italic">
          {match[5]}
        </em>,
      );
    } else {
      tokens.push(match[0]);
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }
  return tokens;
}

function MessageContent({ content, onNavigate }: { content: string; onNavigate: (to: string) => void }) {
  const blocks = content.split('\n');
  return (
    <div className="space-y-1.5 text-[13.5px] leading-[1.6]">
      {blocks.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={i} className="h-1" />;
        }
        if (/^[-•*]\s+/.test(trimmed)) {
          return (
            <div key={i} className="flex items-start gap-2 pl-1">
              <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#13A89E]" />
              <span>{renderInlineFormatted(trimmed.replace(/^[-•*]\s+/, ''), onNavigate)}</span>
            </div>
          );
        }
        const numbered = trimmed.match(/^(\d+)\.\s+(.*)/);
        if (numbered) {
          return (
            <div key={i} className="flex items-start gap-2 pl-0.5">
              <span className="font-mono text-[11px] font-semibold text-[#0E877F] tabular-nums mt-[2px] shrink-0">
                {numbered[1]}.
              </span>
              <span>{renderInlineFormatted(numbered[2], onNavigate)}</span>
            </div>
          );
        }
        return <p key={i}>{renderInlineFormatted(trimmed, onNavigate)}</p>;
      })}
    </div>
  );
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

export function CerviCareAssistant() {
  const { navigate } = useApp();
  const [open, setOpen] = useState(false);
  const [language, setLanguage] = useState('auto');
  const [messages, setMessages] = useState<ChatMessage[]>(() => [makeWelcomeMessage()]);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [listening, setListening] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const speechSupported = useMemo(() => {
    if (typeof window === 'undefined') return false;
    const w = window as unknown as Record<string, unknown>;
    return Boolean(w['SpeechRecognition'] || w['webkitSpeechRecognition']);
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open]);

  useEffect(() => {
    if (open) {
      const timer = setTimeout(() => inputRef.current?.focus(), 160);
      return () => clearTimeout(timer);
    }
  }, [open]);

  const handleNavigateFromChat = (to: string) => {
    navigate(to);
    if (window.innerWidth < 640) {
      setOpen(false);
    }
  };

  const toggleVoice = () => {
    if (!speechSupported) return;
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const w = window as unknown as Record<string, new () => SpeechRecognitionInstance>;
    const SpeechRec = w['SpeechRecognition'] || w['webkitSpeechRecognition'];
    if (!SpeechRec) return;

    const rec = new SpeechRec();
    const langMeta = LANGUAGES.find((l) => l.code === language);
    rec.lang = langMeta?.speech || 'en-IN';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) {
        setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  const sendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || streaming) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: text,
    };
    const assistantId = `a-${Date.now() + 1}`;
    const nextHistory = [...messages, userMsg];

    setInput('');
    setStreaming(true);
    setMessages([
      ...nextHistory,
      { id: assistantId, role: 'assistant', content: '' },
    ]);

    try {
      const payloadMessages = nextHistory
        .filter((m) => m.id !== 'welcome' && !m.error && m.content.trim().length > 0)
        .slice(-12)
        .map((m) => ({ role: m.role, content: m.content }));

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language,
          messages: payloadMessages,
        }),
      });

      if (!res.ok) {
        let errorMsg = 'Unable to get a response right now. Please try again.';
        try {
          const data = await res.json();
          if (data?.error) errorMsg = data.error;
        } catch {
          // ignore parse error
        }
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantId ? { ...m, content: errorMsg, error: true } : m)),
        );
        return;
      }

      if (!res.body) {
        throw new Error('Streaming is unavailable in this browser.');
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let fullText = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split(/\r?\n\r?\n/);
        buffer = events.pop() || '';

        for (const evt of events) {
          for (const rawLine of evt.split(/\r?\n/)) {
            const line = rawLine.trim();
            if (!line.startsWith('data:')) continue;
            const dataStr = line.slice(5).trim();
            if (dataStr === '[DONE]') continue;
            try {
              const parsed = JSON.parse(dataStr) as { text?: string; error?: string };
              if (parsed.error) {
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantId ? { ...m, content: parsed.error!, error: true } : m,
                  ),
                );
                return;
              }
              if (parsed.text) {
                fullText += parsed.text;
                setMessages((prev) =>
                  prev.map((m) => (m.id === assistantId ? { ...m, content: fullText } : m)),
                );
              }
            } catch {
              // ignore malformed keep-alive line
            }
          }
        }
      }

      if (buffer.trim()) {
        for (const rawLine of buffer.split(/\r?\n/)) {
          const line = rawLine.trim();
          if (!line.startsWith('data:')) continue;
          const dataStr = line.slice(5).trim();
          if (dataStr === '[DONE]') continue;
          try {
            const parsed = JSON.parse(dataStr) as { text?: string; error?: string };
            if (parsed.text) {
              fullText += parsed.text;
              setMessages((prev) =>
                prev.map((m) => (m.id === assistantId ? { ...m, content: fullText } : m)),
              );
            }
          } catch {
            // ignore
          }
        }
      }

      if (!fullText.trim()) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? { ...m, content: 'Please try asking your question again in a moment.', error: true }
              : m,
          ),
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Connection error. Please try again.';
      setMessages((prev) =>
        prev.map((m) => (m.id === assistantId ? { ...m, content: msg, error: true } : m)),
      );
    } finally {
      setStreaming(false);
    }
  };

  const resetChat = () => {
    setMessages([makeWelcomeMessage()]);
    setInput('');
  };

  return (
    <>
      {/* Floating Toggle Button */}
      <AnimatePresence>
        {!open && (
          <motion.button
            key="chat-fab"
            type="button"
            initial={{ opacity: 0, scale: 0.9, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 12 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onClick={() => setOpen(true)}
            aria-label="Open CerviCare multilingual guide assistant"
            className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-full bg-[#102C46] pl-2 pr-4.5 py-2 text-white shadow-[0_14px_38px_rgba(16,44,70,0.32)] ring-2 ring-[#5EE3D8]/40 cursor-pointer transition-colors hover:bg-[#0E877F]"
          >
            <span className="h-9 w-9 overflow-hidden rounded-full bg-[#082542] ring-1 ring-white/25 shrink-0">
              <img
                src={CERVICARE_LOGO_URL}
                alt="CerviCare Guide"
                className="h-full w-full object-cover"
                referrerPolicy="no-referrer"
              />
            </span>
            <span className="flex flex-col text-left leading-tight">
              <span className="font-display text-[13px] font-bold whitespace-nowrap">Ask CerviCare</span>
              <span className="text-[10.5px] text-[#7FE2DA] whitespace-nowrap">All languages</span>
            </span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Floating Chat Drawer */}
      <AnimatePresence>
        {open && (
          <motion.section
            key="chat-panel"
            role="dialog"
            aria-label="CerviCare multilingual AI guide"
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.97 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="fixed bottom-0 right-0 z-50 flex h-[86dvh] w-full flex-col overflow-hidden bg-white shadow-[0_24px_70px_rgba(16,44,70,0.28)] sm:bottom-5 sm:right-5 sm:h-[640px] sm:max-h-[calc(100dvh-2.5rem)] sm:w-[410px] sm:rounded-[1.75rem] border border-[#102C46]/12"
          >
            {/* Header */}
            <div className="cervi-navy-mesh px-4.5 py-3.5 text-white shrink-0">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="h-9 w-9 overflow-hidden rounded-full bg-[#082542] ring-2 ring-[#5EE3D8]/45 shrink-0">
                    <img
                      src={CERVICARE_LOGO_URL}
                      alt="CerviCare logo"
                      className="h-full w-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </span>
                  <div className="min-w-0">
                    <h2 className="font-display text-[14.5px] font-bold text-white truncate">
                      CerviCare Guide
                    </h2>
                    <p className="text-[11px] text-[#7FE2DA] truncate">
                      Multilingual support across all services
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={resetChat}
                    title="Reset conversation"
                    aria-label="Reset conversation"
                    className="rounded-lg p-1.5 text-white/75 hover:bg-white/12 hover:text-white cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    title="Close assistant"
                    aria-label="Close assistant"
                    className="rounded-lg p-1.5 text-white/75 hover:bg-white/12 hover:text-white cursor-pointer"
                  >
                    <X className="h-4.5 w-4.5" />
                  </button>
                </div>
              </div>

              {/* Language Selector */}
              <div className="mt-3 flex items-center gap-2 rounded-xl bg-white/10 px-3 py-1.5 border border-white/15">
                <Globe className="h-3.5 w-3.5 text-[#7FE2DA] shrink-0" />
                <select
                  aria-label="Choose assistant language"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-full bg-transparent text-xs font-medium text-white focus:outline-none cursor-pointer"
                >
                  {LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code} className="text-[#102C46] bg-white">
                      {l.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Messages Area */}
            <div
              ref={scrollRef}
              className="flex-1 overflow-y-auto bg-[#F5F9FC] px-4 py-4 space-y-3.5"
            >
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[88%] rounded-2xl px-4 py-3 ${
                        isUser
                          ? 'bg-[#102C46] text-white rounded-br-sm text-[13.5px] leading-relaxed'
                          : msg.error
                            ? 'bg-red-50 border border-red-200 text-red-900 rounded-bl-sm'
                            : 'bg-white border border-[#102C46]/10 text-[#233746] rounded-bl-sm shadow-[0_2px_10px_rgba(16,44,70,0.04)]'
                      }`}
                    >
                      {isUser ? (
                        <p className="whitespace-pre-wrap">{msg.content}</p>
                      ) : msg.content ? (
                        <MessageContent content={msg.content} onNavigate={handleNavigateFromChat} />
                      ) : (
                        <div className="flex items-center gap-2 text-xs text-[#233746]/60 py-0.5">
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-[#13A89E]" />
                          <span>Thinking…</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {/* Quick Starter Prompts on Fresh Conversation */}
              {messages.length === 1 && !streaming && (
                <div className="pt-2 space-y-2">
                  <p className="text-[11px] font-semibold text-[#233746]/55 px-1">
                    Popular questions
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {STARTER_PROMPTS.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => sendMessage(q)}
                        className="rounded-xl border border-[#102C46]/12 bg-white px-3 py-1.5 text-left text-[12px] font-medium text-[#102C46] cursor-pointer transition-colors hover:border-[#13A89E] hover:bg-[#DDF5F1]/40"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Composer */}
            <div className="border-t border-[#102C46]/10 bg-white px-3.5 pt-3 pb-3 shrink-0">
              <div className="flex items-end gap-2">
                {speechSupported && (
                  <button
                    type="button"
                    onClick={toggleVoice}
                    disabled={streaming}
                    aria-label={listening ? 'Stop voice input' : 'Speak your question'}
                    title={listening ? 'Stop listening' : 'Voice input'}
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border cursor-pointer transition-colors ${
                      listening
                        ? 'border-red-400 bg-red-50 text-red-700'
                        : 'border-[#102C46]/15 bg-[#F5F9FC] text-[#102C46] hover:border-[#13A89E]'
                    }`}
                  >
                    {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                  </button>
                )}
                <textarea
                  ref={inputRef}
                  rows={1}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      sendMessage();
                    }
                  }}
                  placeholder="Ask in any language…"
                  disabled={streaming}
                  className="max-h-24 min-h-[40px] flex-1 resize-none rounded-xl border border-[#102C46]/16 bg-[#F5F9FC] px-3.5 py-2.5 text-[13.5px] text-[#102C46] placeholder:text-[#233746]/45 focus:border-[#13A89E] focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => sendMessage()}
                  disabled={streaming || !input.trim()}
                  aria-label="Send message"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#102C46] text-white cursor-pointer transition-colors hover:bg-[#13A89E] disabled:opacity-40"
                >
                  {streaming ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                </button>
              </div>
              <p className="mt-2 flex items-center gap-1.5 px-1 text-[10.5px] leading-snug text-[#233746]/55">
                <MessageCircleHeart className="h-3 w-3 shrink-0 text-[#13A89E]" />
                <span>Informational guide only · Screening is not diagnosis. Consult a doctor for symptoms.</span>
              </p>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
}
