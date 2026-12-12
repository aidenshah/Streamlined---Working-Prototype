import React, { useState, useRef, useEffect } from 'react';
import {
  Bot,
  Send,
  BookOpen,
  Mail,
  ShieldAlert,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  Maximize2,
  X,
  AlertCircle,
} from 'lucide-react';
import { EditableBlock } from './EditableBlock.tsx';

interface ChatMessage {
  id: string;
  sender: 'assistant' | 'user';
  text: string;
  timestamp: string;
  sourceDoc?: string;
  isError?: boolean;
  suggestContactJian?: boolean;
}

const QUICK_QUESTIONS = [
  'How do I calibrate the Hanna DO probe?',
  'Water level is high & muddy—can I sample?',
  'What are the BACT sterile bottle rules?',
  'What is the BAT 100-organism sorting procedure?',
  'When are the 2026 meter maintenance return dates?',
  'Can I sample if my partner cannot make it?',
];

function renderFormattedText(text: string): React.ReactNode {
  const lines = text.split('\n');
  return lines.map((line, lineIdx) => {
    const cleanLine = line
      .replace(/^#{1,4}\s+/, '')
      .replace(/^\s*[-*]\s+/, '• ');
    const parts = cleanLine.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
    const isHeading = /^#{1,4}\s+/.test(line);

    return (
      <React.Fragment key={lineIdx}>
        <span className={isHeading ? 'font-bold text-[#083D63] block mt-2 first:mt-0' : undefined}>
          {parts.map((part, partIdx) => {
            if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
              return (
                <strong key={partIdx} className="font-bold">
                  {part.slice(2, -2)}
                </strong>
              );
            }
            if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
              return (
                <em key={partIdx} className="italic text-slate-600">
                  {part.slice(1, -1)}
                </em>
              );
            }
            return <React.Fragment key={partIdx}>{part}</React.Fragment>;
          })}
        </span>
        {lineIdx < lines.length - 1 && !isHeading && <br />}
      </React.Fragment>
    );
  });
}

export const Chatbot: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'msg-init',
      sender: 'assistant',
      text: 'Hello! I am the StreamWatch Assistant. Pick a common question below or type your own question about sampling, equipment, or stream safety.',
      timestamp: 'Ready',
      sourceDoc: 'StreamWatch Assistant Skill',
    },
  ]);
  const [inputQuery, setInputQuery] = useState('');
  const [selectedQuestion, setSelectedQuestion] = useState('');
  const [showSafetyRule, setShowSafetyRule] = useState(false);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages, isTyping, isFullScreen]);

  const handleSendMessage = async (queryText: string) => {
    const trimmed = queryText.trim();
    if (!trimmed || isTyping) return;

    const userMessage: ChatMessage = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const historyForServer = messages
      .filter((m) => m.id !== 'msg-init' && !m.isError)
      .map((m) => ({
        role: m.sender === 'user' ? ('user' as const) : ('model' as const),
        text: m.text,
      }));

    setMessages((prev) => [...prev, userMessage]);
    setInputQuery('');
    setIsTyping(true);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 40000);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          message: trimmed,
          history: historyForServer,
        }),
      });

      const rawText = await response.text();
      let data: { reply?: string; sourceDoc?: string; error?: string } = {};
      if (rawText) {
        try {
          data = JSON.parse(rawText) as { reply?: string; sourceDoc?: string; error?: string };
        } catch {
          // Non-JSON response (e.g. proxy HTML error)
        }
      }

      if (!response.ok || !data.reply) {
        throw new Error(
          data.error ||
            `Unable to get a response right now (HTTP ${response.status}). Please try again or email Jian Smith.`
        );
      }

      const lowerReply = data.reply.toLowerCase();
      const mentionsContact =
        lowerReply.includes('jian') ||
        lowerReply.includes('staff') ||
        lowerReply.includes('unsafe') ||
        lowerReply.includes('do not enter');

      const botResponse: ChatMessage = {
        id: `ast-${Date.now()}`,
        sender: 'assistant',
        text: data.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        sourceDoc: data.sourceDoc || 'StreamWatch Assistant Skill & 2026 Handbooks',
        suggestContactJian: mentionsContact,
      };

      setMessages((prev) => [...prev, botResponse]);
    } catch (err: unknown) {
      const errMessage =
        err instanceof DOMException && err.name === 'AbortError'
          ? 'The request took too long to respond. Please try asking again or email Jian Smith.'
          : err instanceof Error
          ? err.message
          : 'Could not reach the StreamWatch Assistant. Please try again.';
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: 'assistant',
          text: errMessage,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          isError: true,
          suggestContactJian: true,
        },
      ]);
    } finally {
      clearTimeout(timeoutId);
      setIsTyping(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void handleSendMessage(inputQuery);
  };

  const handleReset = () => {
    setMessages([
      {
        id: `reset-${Date.now()}`,
        sender: 'assistant',
        text: 'Chat cleared. Pick a common question below or type your own.',
        timestamp: 'Ready',
        sourceDoc: 'StreamWatch Assistant Skill',
      },
    ]);
  };

  const renderChatBox = (fullScreenMode: boolean) => (
    <div
      className={
        fullScreenMode
          ? 'fixed inset-0 z-50 bg-white flex flex-col'
          : 'bg-white rounded-2xl border border-[#9ACDED]/80 shadow-2xs overflow-hidden flex flex-col h-[540px]'
      }
    >
      {/* Chat Header */}
      <div className="bg-[#0A1118] text-white px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 border-b border-[#1077BF]/45 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[#1077BF] flex items-center justify-center text-white shrink-0">
            <Bot className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="font-bold text-base block truncate">StreamWatch Gemini Chat</span>
            <span className="text-xs text-[#9ACDED] block truncate">
              Powered by StreamWatch Skill &amp; 2026 Handbooks
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleReset}
            className="min-h-[40px] text-sm font-semibold text-[#9ACDED] hover:text-white flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Clear</span>
          </button>

          {fullScreenMode && (
            <button
              type="button"
              onClick={() => setIsFullScreen(false)}
              className="min-h-[40px] text-sm font-bold text-white bg-[#1077BF] hover:bg-[#0B5990] flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl transition-colors whitespace-nowrap"
            >
              <X className="w-4 h-4" />
              <span>Close Full Chat</span>
            </button>
          )}
        </div>
      </div>

      {/* Messages Area */}
      <div
        ref={chatContainerRef}
        className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-[#F5FAFE]"
      >
        <div className={fullScreenMode ? 'max-w-4xl mx-auto space-y-4' : 'space-y-4'}>
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[92%] sm:max-w-[78%] rounded-2xl p-4 text-base leading-relaxed ${
                  msg.sender === 'user'
                    ? 'bg-[#1077BF] text-white rounded-br-none shadow-2xs'
                    : msg.isError
                    ? 'bg-rose-50 border border-rose-300 text-rose-950 rounded-bl-none shadow-2xs'
                    : 'bg-white border border-[#9ACDED]/75 text-[#0A1118] rounded-bl-none shadow-2xs'
                }`}
              >
                {msg.isError && (
                  <div className="flex items-center gap-2 font-bold text-rose-800 mb-1">
                    <AlertCircle className="w-5 h-5 shrink-0" />
                    <span>Notice</span>
                  </div>
                )}

                <div className="break-words">{renderFormattedText(msg.text)}</div>

                {msg.sourceDoc && !msg.isError && (
                  <div className="mt-3 pt-2 border-t border-slate-100 flex items-center gap-1.5 text-sm text-slate-600 font-medium">
                    <BookOpen className="w-4 h-4 text-[#1077BF] shrink-0" />
                    <span>{msg.sourceDoc}</span>
                  </div>
                )}

                {msg.suggestContactJian && (
                  <div className="mt-3 pt-2 border-t border-slate-100">
                    <a
                      href="mailto:jsmith@thewatershed.org?subject=StreamWatch%20Question"
                      className="min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 bg-[#EDF7FD] hover:bg-[#DFF1FB] text-[#083D63] border border-[#9ACDED] rounded-xl text-sm font-bold transition-colors"
                    >
                      <Mail className="w-4 h-4 text-[#1077BF]" />
                      <span>Email Jian Smith</span>
                    </a>
                  </div>
                )}
              </div>
              <span className="text-xs text-slate-500 mt-1 px-1 tabular-nums">
                {msg.sender === 'user' ? 'You' : 'Assistant'} · {msg.timestamp}
              </span>
            </div>
          ))}

          {isTyping && (
            <div className="text-[#083D63] text-base font-medium py-1">
              Checking StreamWatch handbooks...
            </div>
          )}
        </div>
      </div>

      {/* Common Questions Dropdown */}
      <div className="px-4 py-3 bg-white border-t border-slate-100 shrink-0">
        <div className={fullScreenMode ? 'max-w-4xl mx-auto' : undefined}>
          <select
            aria-label="Common Questions"
            value={selectedQuestion}
            disabled={isTyping}
            onChange={(e) => {
              const val = e.target.value;
              if (val) {
                void handleSendMessage(val);
                setSelectedQuestion('');
              }
            }}
            className="w-full min-h-[48px] px-3.5 py-2 text-base font-semibold bg-[#EDF7FD] border border-[#9ACDED] rounded-xl text-[#083D63] focus:ring-2 focus:ring-[#1077BF] disabled:opacity-60"
          >
            <option value="">Pick a Common Question...</option>
            {QUICK_QUESTIONS.map((q) => (
              <option key={q} value={q}>
                {q}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Input Bar */}
      <form
        onSubmit={handleFormSubmit}
        className="p-3 sm:p-4 bg-white border-t border-[#9ACDED]/60 shrink-0"
      >
        <div className={`flex items-center gap-2.5 ${fullScreenMode ? 'max-w-4xl mx-auto' : ''}`}>
          <input
            type="text"
            placeholder="Type your question here..."
            value={inputQuery}
            disabled={isTyping}
            onChange={(e) => setInputQuery(e.target.value)}
            className="flex-1 min-h-[48px] px-4 py-2 text-base border border-[#9ACDED] rounded-xl focus:ring-2 focus:ring-[#1077BF] disabled:bg-slate-50"
          />
          <button
            type="submit"
            disabled={!inputQuery.trim() || isTyping}
            className="min-h-[48px] px-5 py-2 bg-[#1077BF] hover:bg-[#0B5990] disabled:bg-slate-300 text-white rounded-xl text-base font-bold flex items-center gap-1.5 transition-colors shrink-0"
          >
            <span>Send</span>
            <Send className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );

  return (
    <div className="space-y-5">
      {/* Simple Top Header */}
      <div className="bg-white rounded-2xl border border-[#9ACDED]/80 p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <EditableBlock
              blockKey="chatbot_title"
              as="h2"
              className="text-2xl sm:text-3xl font-extrabold text-[#0A1118]"
              defaultText="StreamWatch Help Chat"
            />
            <EditableBlock
              blockKey="chatbot_subtitle"
              as="p"
              className="text-base text-slate-600 leading-relaxed"
              defaultText="Ask quick questions about sampling steps, gear, or safety."
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setIsFullScreen(true)}
              className="min-h-[48px] flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#1077BF] hover:bg-[#0B5990] text-white font-bold text-base shadow-sm transition-colors whitespace-nowrap"
            >
              <Maximize2 className="w-4 h-4 shrink-0" />
              <span>Open Full Gemini Chat</span>
            </button>

            <button
              type="button"
              aria-expanded={showSafetyRule}
              onClick={() => setShowSafetyRule((prev) => !prev)}
              className="min-h-[48px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#EEF9E5] hover:bg-[#DFF3CF] border border-[#6FC934]/75 text-[#2C5E0C] font-bold text-base transition-colors whitespace-nowrap"
            >
              <ShieldAlert className="w-5 h-5 shrink-0" />
              <span>Safety Rule</span>
              {showSafetyRule ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {showSafetyRule && (
          <div className="p-4 bg-[#EEF9E5]/85 border border-[#6FC934]/70 rounded-xl text-base text-[#0A1118] flex items-start gap-2.5">
            <ShieldAlert className="w-5 h-5 text-[#428915] shrink-0 mt-0.5" />
            <EditableBlock
              blockKey="chatbot_safety_notice"
              defaultText="Safety First: Never enter high, fast, or icy water. Contact Jian right away."
            />
          </div>
        )}
      </div>

      {/* Embedded Chat Panel or Full-Screen Modal */}
      {renderChatBox(isFullScreen)}
    </div>
  );
};
