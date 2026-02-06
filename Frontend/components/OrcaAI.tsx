import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  MessageCircle,
  X,
  Send,
  Bot,
  User,
  Loader2,
  Sparkles,
  Minimize2,
  Maximize2,
  Trash2
} from 'lucide-react';
import { chatAPI, ChatMessage } from '../services/api';

// ============================================
// MARKDOWN RENDERER FOR CODE BLOCKS
// ============================================
const MessageContent: React.FC<{ content: string }> = ({ content }) => {
  // Split content by code blocks
  const parts = content.split(/(```[\s\S]*?```)/g);

  return (
    <div className="space-y-2">
      {parts.map((part, index) => {
        if (part.startsWith('```') && part.endsWith('```')) {
          // Extract language and code
          const lines = part.slice(3, -3).split('\n');
          const language = lines[0] || 'code';
          const code = lines.slice(1).join('\n');

          return (
            <div key={index} className="bg-slate-900 rounded-xl overflow-hidden my-2">
              <div className="flex items-center justify-between px-3 py-1.5 bg-slate-800 text-xs text-slate-400">
                <span>{language}</span>
              </div>
              <pre className="p-3 overflow-x-auto text-sm">
                <code className="text-green-400 font-mono">{code}</code>
              </pre>
            </div>
          );
        }

        // Handle inline code with backticks
        const inlineParts = part.split(/(`[^`]+`)/g);
        return (
          <p key={index} className="leading-relaxed whitespace-pre-wrap">
            {inlineParts.map((inlinePart, i) => {
              if (inlinePart.startsWith('`') && inlinePart.endsWith('`')) {
                return (
                  <code key={i} className="bg-slate-200 text-pink-600 px-1.5 py-0.5 rounded text-sm font-mono">
                    {inlinePart.slice(1, -1)}
                  </code>
                );
              }
              // Handle bold text
              const boldParts = inlinePart.split(/(\*\*[^*]+\*\*)/g);
              return boldParts.map((boldPart, j) => {
                if (boldPart.startsWith('**') && boldPart.endsWith('**')) {
                  return <strong key={`${i}-${j}`} className="font-bold">{boldPart.slice(2, -2)}</strong>;
                }
                return boldPart;
              });
            })}
          </p>
        );
      })}
    </div>
  );
};

// ============================================
// MAIN ORCA AI COMPONENT
// ============================================
const OrcaAI: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Scroll to bottom of messages container only (not the page)
  const scrollToBottom = useCallback(() => {
    if (messagesContainerRef.current) {
      const container = messagesContainerRef.current;
      container.scrollTop = container.scrollHeight;
    }
  }, []);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  // Focus input when chat opens (without scrolling the page)
  useEffect(() => {
    if (isOpen && inputRef.current) {
      // Use preventScroll to avoid page jumping
      setTimeout(() => {
        inputRef.current?.focus({ preventScroll: true });
      }, 100);
    }
  }, [isOpen]);

  const handleSend = async () => {
    if (!inputValue.trim() || isLoading) return;

    const userMessage: ChatMessage = {
      role: 'user',
      content: inputValue.trim(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsLoading(true);

    try {
      const response = await chatAPI.sendMessage(userMessage.content, messages);

      const assistantMessage: ChatMessage = {
        role: 'assistant',
        content: response.response || response.message || 'Sorry, I could not process your request. Please check if the backend server is running.',
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch {
      const errorMessage: ChatMessage = {
        role: 'assistant',
        content: 'Could not connect to the server. Please check if the backend is running on http://localhost:8000.',
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const clearChat = () => {
    setMessages([]);
  };

  const toggleExpand = () => {
    setIsExpanded(!isExpanded);
  };

  // Handle input focus without page scroll
  const handleInputFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    e.target.focus({ preventScroll: true });
  };

  return (
    <>
      {/* Chat Window */}
      {isOpen && (
        <div
          className={`fixed z-[9999] bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-in slide-in-from-bottom-4 fade-in duration-300 ${
            isExpanded
              ? 'inset-4 md:inset-auto md:bottom-6 md:right-6 md:w-[550px] md:h-[calc(100vh-100px)] md:max-h-[700px]'
              : 'bottom-24 right-4 w-[360px] h-[500px] md:bottom-6 md:right-6 md:w-[400px] md:h-[520px]'
          }`}
          style={{ isolation: 'isolate' }}
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-[#0060A9] to-[#00A0E3] p-4 flex items-center justify-between flex-shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
                <Bot size={22} className="text-white" />
              </div>
              <div>
                <h3 className="text-white font-bold text-lg flex items-center gap-2">
                  OrcaAI
                  <Sparkles size={14} className="text-yellow-300" />
                </h3>
                <p className="text-blue-100 text-xs font-medium">Your AI Learning Assistant</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={clearChat}
                className="p-2 hover:bg-white/20 rounded-lg transition-colors text-white/80 hover:text-white"
                title="Clear chat"
              >
                <Trash2 size={18} />
              </button>
              <button
                onClick={toggleExpand}
                className="p-2 hover:bg-white/20 rounded-lg transition-colors text-white/80 hover:text-white hidden md:block"
                title={isExpanded ? 'Minimize' : 'Expand'}
              >
                {isExpanded ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-2 hover:bg-white/20 rounded-lg transition-colors text-white/80 hover:text-white"
              >
                <X size={20} />
              </button>
            </div>
          </div>

          {/* Messages Area - with isolated scroll */}
          <div
            ref={messagesContainerRef}
            className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50 overscroll-contain"
            style={{ overscrollBehavior: 'contain' }}
          >
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center px-6">
                <div className="w-20 h-20 bg-gradient-to-br from-blue-100 to-cyan-100 rounded-2xl flex items-center justify-center mb-4 shadow-lg">
                  <Bot size={40} className="text-[#00A0E3]" />
                </div>
                <h4 className="text-lg font-bold text-slate-800 mb-2">Welcome to OrcaAI!</h4>
                <p className="text-slate-500 text-sm leading-relaxed mb-6">
                  I'm here to help you learn AI & ML concepts, debug code, and guide you through your projects.
                </p>
                <div className="grid grid-cols-1 gap-2 w-full max-w-xs">
                  {[
                    "Explain what is RAG?",
                    "How do I train a model?",
                    "What is prompt engineering?"
                  ].map((suggestion, idx) => (
                    <button
                      key={idx}
                      onClick={() => {
                        setInputValue(suggestion);
                        inputRef.current?.focus({ preventScroll: true });
                      }}
                      className="text-left px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-600 hover:border-[#00A0E3] hover:text-[#00A0E3] transition-colors shadow-sm"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <>
                {messages.map((message, index) => (
                  <div
                    key={index}
                    className={`flex gap-3 ${message.role === 'user' ? 'flex-row-reverse' : ''}`}
                  >
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                        message.role === 'user'
                          ? 'bg-gradient-to-br from-purple-500 to-pink-500'
                          : 'bg-gradient-to-br from-[#00A0E3] to-[#0060A9]'
                      }`}
                    >
                      {message.role === 'user' ? (
                        <User size={16} className="text-white" />
                      ) : (
                        <Bot size={16} className="text-white" />
                      )}
                    </div>
                    <div
                      className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                        message.role === 'user'
                          ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-tr-sm'
                          : 'bg-white border border-slate-200 text-slate-700 shadow-sm rounded-tl-sm'
                      }`}
                    >
                      {message.role === 'assistant' ? (
                        <MessageContent content={message.content} />
                      ) : (
                        <p className="text-sm leading-relaxed">{message.content}</p>
                      )}
                    </div>
                  </div>
                ))}
                {isLoading && (
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#00A0E3] to-[#0060A9] flex items-center justify-center flex-shrink-0">
                      <Bot size={16} className="text-white" />
                    </div>
                    <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm">
                      <div className="flex items-center gap-2 text-slate-500">
                        <Loader2 size={16} className="animate-spin" />
                        <span className="text-sm">Thinking...</span>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Input Area */}
          <div className="p-4 bg-white border-t border-slate-200 flex-shrink-0">
            <div className="flex items-center gap-2 bg-slate-100 rounded-xl px-4 py-2 border-2 border-transparent focus-within:border-[#00A0E3] focus-within:bg-white transition-all">
              <input
                ref={inputRef}
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyPress={handleKeyPress}
                onFocus={handleInputFocus}
                placeholder="Ask me anything about AI/ML..."
                className="flex-1 bg-transparent border-none outline-none text-sm text-slate-700 placeholder-slate-400"
                disabled={isLoading}
              />
              <button
                onClick={handleSend}
                disabled={!inputValue.trim() || isLoading}
                className="w-9 h-9 bg-gradient-to-r from-[#00A0E3] to-[#0060A9] rounded-lg flex items-center justify-center text-white disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-lg transition-all hover:scale-105 active:scale-95"
              >
                {isLoading ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <Send size={18} />
                )}
              </button>
            </div>
            <p className="text-[10px] text-slate-400 mt-2 text-center">
              Responses may not always be accurate.
            </p>
          </div>
        </div>
      )}

      {/* Floating Robot Mascot — speech bubble on hover only */}
      {!isOpen && (
        <div className="fixed bottom-5 right-5 z-[9999] group/bot">
          {/* Speech Bubble — only appears on hover */}
          <div
            onClick={() => setIsOpen(true)}
            className="absolute bottom-full right-0 mb-2 opacity-0 scale-90 translate-y-2 group-hover/bot:opacity-100 group-hover/bot:scale-100 group-hover/bot:translate-y-0 transition-all duration-300 pointer-events-none group-hover/bot:pointer-events-auto cursor-pointer"
          >
            <div className="bg-white rounded-xl shadow-xl border border-slate-200/80 px-4 py-2.5 relative">
              <p className="text-xs font-bold text-[#0060A9] whitespace-nowrap">Need help, champ? 👋</p>
              <div className="absolute -bottom-1.5 right-6 w-3 h-3 bg-white border-r border-b border-slate-200/80 rotate-45"></div>
            </div>
          </div>

          {/* 3D-style Robot Mascot */}
          <button
            onClick={() => setIsOpen(true)}
            className="relative cursor-pointer group-hover/bot:scale-105 transition-transform duration-300"
            style={{ width: 72, height: 72 }}
          >
            <svg viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full" style={{ filter: 'drop-shadow(0 6px 16px rgba(0,80,140,0.30))' }}>
              {/* === ANTENNA STICK === */}
              <rect x="57" y="6" width="6" height="14" rx="3" fill="url(#antStick)" />
              {/* Antenna ball */}
              <circle cx="60" cy="6" r="5" fill="url(#antBall)" />
              <ellipse cx="58.5" cy="4.5" rx="2" ry="1.5" fill="white" opacity="0.55" />
              {/* Glow ring */}
              <circle cx="60" cy="6" r="8" fill="none" stroke="#00D4FF" strokeWidth="1" opacity="0.2">
                <animate attributeName="r" values="8;11;8" dur="2.5s" repeatCount="indefinite" />
                <animate attributeName="opacity" values="0.2;0.05;0.2" dur="2.5s" repeatCount="indefinite" />
              </circle>

              {/* === HEAD (3D rounded) === */}
              {/* Shadow under head */}
              <ellipse cx="60" cy="70" rx="30" ry="4" fill="#0A1929" opacity="0.08" />
              {/* Main head shape */}
              <rect x="20" y="20" width="80" height="52" rx="22" fill="url(#head3d)" />
              {/* 3D top highlight */}
              <rect x="28" y="22" width="64" height="16" rx="8" fill="white" opacity="0.18" />
              {/* Subtle rim light */}
              <rect x="20" y="20" width="80" height="52" rx="22" stroke="white" strokeWidth="0.8" opacity="0.15" />
              {/* Bottom chin shadow */}
              <rect x="28" y="60" width="64" height="10" rx="5" fill="#0A1929" opacity="0.06" />

              {/* === VISOR (dark screen) === */}
              <rect x="28" y="32" width="64" height="26" rx="13" fill="url(#visor3d)" />
              {/* Visor glass reflection */}
              <rect x="32" y="34" width="56" height="8" rx="4" fill="white" opacity="0.06" />
              {/* Visor glow border */}
              <rect x="28" y="32" width="64" height="26" rx="13" stroke="#00C8FF" strokeWidth="0.6" opacity="0.25" />

              {/* === LEFT EYE (3D glowing) === */}
              <circle cx="44" cy="45" r="9" fill="white" />
              <circle cx="44" cy="45" r="9" fill="url(#eyeOuter)" opacity="0.15" />
              <circle cx="44" cy="45" r="6.5" fill="url(#iris3d)" />
              <circle cx="44" cy="45" r="6.5" stroke="#0090CC" strokeWidth="0.5" opacity="0.4" />
              {/* Pupil */}
              <circle cx="45" cy="44" r="3.5" fill="#0A1929">
                <animate attributeName="cx" values="45;46.5;45;43.5;45" dur="5s" repeatCount="indefinite" />
              </circle>
              {/* Reflections */}
              <circle cx="47" cy="42" r="2" fill="white" opacity="0.9" />
              <circle cx="42" cy="47" r="1" fill="white" opacity="0.45" />
              {/* Eye glow */}
              <circle cx="44" cy="45" r="11" fill="#00D4FF" opacity="0.06">
                <animate attributeName="opacity" values="0.06;0.12;0.06" dur="3s" repeatCount="indefinite" />
              </circle>

              {/* === RIGHT EYE (3D glowing) === */}
              <circle cx="76" cy="45" r="9" fill="white" />
              <circle cx="76" cy="45" r="9" fill="url(#eyeOuter)" opacity="0.15" />
              <circle cx="76" cy="45" r="6.5" fill="url(#iris3d)" />
              <circle cx="76" cy="45" r="6.5" stroke="#0090CC" strokeWidth="0.5" opacity="0.4" />
              {/* Pupil */}
              <circle cx="77" cy="44" r="3.5" fill="#0A1929">
                <animate attributeName="cx" values="77;78.5;77;75.5;77" dur="5s" repeatCount="indefinite" />
              </circle>
              {/* Reflections */}
              <circle cx="79" cy="42" r="2" fill="white" opacity="0.9" />
              <circle cx="74" cy="47" r="1" fill="white" opacity="0.45" />
              {/* Eye glow */}
              <circle cx="76" cy="45" r="11" fill="#00D4FF" opacity="0.06">
                <animate attributeName="opacity" values="0.06;0.12;0.06" dur="3s" repeatCount="indefinite" />
              </circle>

              {/* === MOUTH (friendly smile) === */}
              <path d="M48 60 Q60 68 72 60" stroke="white" strokeWidth="2.5" strokeLinecap="round" fill="none" opacity="0.8" />

              {/* === LEFT EAR === */}
              <rect x="10" y="38" width="10" height="16" rx="5" fill="url(#ear3d)" />
              <rect x="10" y="38" width="10" height="16" rx="5" stroke="white" strokeWidth="0.5" opacity="0.1" />
              <circle cx="15" cy="46" r="2.5" fill="#003D5C" opacity="0.5" />
              <circle cx="15" cy="46" r="1.5" fill="#00E5A0" opacity="0.85">
                <animate attributeName="opacity" values="0.85;0.25;0.85" dur="2s" repeatCount="indefinite" />
              </circle>

              {/* === RIGHT EAR === */}
              <rect x="100" y="38" width="10" height="16" rx="5" fill="url(#ear3d)" />
              <rect x="100" y="38" width="10" height="16" rx="5" stroke="white" strokeWidth="0.5" opacity="0.1" />
              <circle cx="105" cy="46" r="2.5" fill="#003D5C" opacity="0.5" />
              <circle cx="105" cy="46" r="1.5" fill="#00E5A0" opacity="0.85">
                <animate attributeName="opacity" values="0.85;0.25;0.85" dur="2s" begin="0.6s" repeatCount="indefinite" />
              </circle>

              {/* === NECK === */}
              <rect x="50" y="70" width="20" height="8" rx="4" fill="url(#neck3d)" />

              {/* === BODY (rounded torso) === */}
              <rect x="28" y="76" width="64" height="34" rx="14" fill="url(#body3d)" />
              <rect x="28" y="76" width="64" height="34" rx="14" stroke="white" strokeWidth="0.6" opacity="0.1" />
              {/* Body top highlight */}
              <rect x="34" y="78" width="52" height="8" rx="4" fill="white" opacity="0.12" />
              {/* Chest panel */}
              <rect x="44" y="84" width="32" height="18" rx="6" fill="#003D5C" opacity="0.35" />
              <rect x="44" y="84" width="32" height="18" rx="6" stroke="#00B4F0" strokeWidth="0.5" opacity="0.2" />
              {/* Core energy light */}
              <circle cx="60" cy="93" r="5" fill="url(#coreGlow)" opacity="0.9">
                <animate attributeName="opacity" values="0.9;0.4;0.9" dur="2s" repeatCount="indefinite" />
              </circle>
              <circle cx="60" cy="93" r="8" fill="#00D4FF" opacity="0.08">
                <animate attributeName="r" values="8;12;8" dur="2s" repeatCount="indefinite" />
              </circle>
              {/* Side indicator dots */}
              <circle cx="50" cy="88" r="1.2" fill="#00A0E3" opacity="0.5" />
              <circle cx="50" cy="98" r="1.2" fill="#00A0E3" opacity="0.5" />
              <circle cx="70" cy="88" r="1.2" fill="#00A0E3" opacity="0.5" />
              <circle cx="70" cy="98" r="1.2" fill="#00A0E3" opacity="0.5" />

              {/* === LEFT ARM === */}
              <rect x="14" y="80" width="14" height="20" rx="7" fill="url(#arm3d)" />
              <rect x="14" y="80" width="14" height="20" rx="7" stroke="white" strokeWidth="0.5" opacity="0.1" />
              <circle cx="21" cy="90" r="3" fill="#003D5C" opacity="0.2" />

              {/* === RIGHT ARM (waving) === */}
              <g>
                <animateTransform attributeName="transform" type="rotate" values="0 107 80;-8 107 80;0 107 80;8 107 80;0 107 80" dur="3s" repeatCount="indefinite" />
                <rect x="92" y="80" width="14" height="20" rx="7" fill="url(#arm3d)" />
                <rect x="92" y="80" width="14" height="20" rx="7" stroke="white" strokeWidth="0.5" opacity="0.1" />
                <circle cx="99" cy="90" r="3" fill="#003D5C" opacity="0.2" />
              </g>

              {/* === DEFS === */}
              <defs>
                <linearGradient id="antStick" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#C0DCE8" />
                  <stop offset="100%" stopColor="#8CB8CC" />
                </linearGradient>
                <radialGradient id="antBall" cx="42%" cy="35%">
                  <stop offset="0%" stopColor="#FFE87A" />
                  <stop offset="60%" stopColor="#FFD700" />
                  <stop offset="100%" stopColor="#E6A800" />
                </radialGradient>
                <linearGradient id="head3d" x1="20" y1="18" x2="100" y2="74">
                  <stop offset="0%" stopColor="#F0F8FF" />
                  <stop offset="35%" stopColor="#E0F0FA" />
                  <stop offset="70%" stopColor="#C8E4F4" />
                  <stop offset="100%" stopColor="#A0CCE4" />
                </linearGradient>
                <linearGradient id="visor3d" x1="28" y1="32" x2="92" y2="58">
                  <stop offset="0%" stopColor="#0D2137" />
                  <stop offset="50%" stopColor="#0A1929" />
                  <stop offset="100%" stopColor="#071320" />
                </linearGradient>
                <radialGradient id="eyeOuter" cx="50%" cy="40%">
                  <stop offset="0%" stopColor="#E0F4FF" />
                  <stop offset="100%" stopColor="#B0D8F0" />
                </radialGradient>
                <radialGradient id="iris3d" cx="42%" cy="38%">
                  <stop offset="0%" stopColor="#80EEFF" />
                  <stop offset="40%" stopColor="#00D4FF" />
                  <stop offset="100%" stopColor="#0088CC" />
                </radialGradient>
                <linearGradient id="ear3d" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#D8ECF5" />
                  <stop offset="100%" stopColor="#A0C8DD" />
                </linearGradient>
                <linearGradient id="neck3d" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#B8D8E8" />
                  <stop offset="100%" stopColor="#90B8CC" />
                </linearGradient>
                <linearGradient id="body3d" x1="28" y1="76" x2="92" y2="112">
                  <stop offset="0%" stopColor="#EAF4FB" />
                  <stop offset="40%" stopColor="#D4E8F5" />
                  <stop offset="100%" stopColor="#A8CCDF" />
                </linearGradient>
                <linearGradient id="arm3d" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#DCF0FA" />
                  <stop offset="100%" stopColor="#A8CCE0" />
                </linearGradient>
                <radialGradient id="coreGlow" cx="50%" cy="50%">
                  <stop offset="0%" stopColor="#80F0FF" />
                  <stop offset="50%" stopColor="#00D4FF" />
                  <stop offset="100%" stopColor="#0088CC" />
                </radialGradient>
              </defs>
            </svg>
            {/* Online dot */}
            <span className="absolute top-1 right-1 w-3.5 h-3.5 bg-green-400 border-2 border-white rounded-full shadow-sm">
              <span className="absolute inset-0 bg-green-400 rounded-full animate-ping opacity-40"></span>
            </span>
          </button>
        </div>
      )}
    </>
  );
};

export default OrcaAI;
