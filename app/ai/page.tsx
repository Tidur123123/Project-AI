"use client";
import { useState, useEffect, useRef } from 'react';
import { Sparkles, Send, Bot, User, Brain, ShieldCheck, Coins, RefreshCw, Trash2, ArrowRight } from 'lucide-react';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export default function AIAssistantPage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: "Hello! I am DepreAI, your intelligent IFRS 16 Compliance & Depreciation Assistant. I can analyze your assets, audit depreciation methods, and answer financial questions. How can I assist you today?",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [assets, setAssets] = useState<any[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load assets from localStorage for context injection
  useEffect(() => {
    const storedAssets = localStorage.getItem('assets');
    if (storedAssets) {
      setAssets(JSON.parse(storedAssets));
    }
  }, []);

  // Auto scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleSend = async (textToSend?: string) => {
    const messageText = textToSend || input;
    if (!messageText.trim() || isLoading) return;

    if (!textToSend) setInput('');

    const newUserMessage: Message = {
      role: 'user',
      content: messageText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages((prev) => [...prev, newUserMessage]);
    setIsLoading(true);

    try {
      // Build a smart context prompt including current assets if relevant
      let finalPrompt = messageText;
      if (messageText.toLowerCase().includes('asset') || messageText.toLowerCase().includes('depreciation') || messageText.toLowerCase().includes('analyze') || messageText.toLowerCase().includes('audit')) {
        const assetSummary = assets.length > 0 
          ? assets.map(a => `- ${a.name} (ID: ${a.id}, Category: ${a.category}, Cost: ${a.cost}, Method: ${a.method}, Status: ${a.status})`).join('\n')
          : 'No assets registered yet.';
          
        finalPrompt = `You are DepreAI, an expert IFRS 16 asset depreciation assistant. Below is the list of company assets:\n${assetSummary}\n\nUser Question:\n${messageText}\n\nProvide a comprehensive, professional financial response focusing on compliance, optimal depreciation practices, and audit readiness.`;
      }

      const response = await fetch('/api/gemini', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt: finalPrompt,
          model: 'gemma-4-31b-it'
        })
      });

      const data = await response.json();

      if (!response.ok || data.error) {
        throw new Error(data.error || 'Failed to generate response');
      }

      const assistantMessage: Message = {
        role: 'assistant',
        content: data.text,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error: any) {
      console.error('Error sending message:', error);
      const errorMessage: Message = {
        role: 'assistant',
        content: `Error: ${error.message || 'Something went wrong. Please make sure GEMINI_API_KEY is configured in your .env.local file.'}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const clearChat = () => {
    setMessages([
      {
        role: 'assistant',
        content: "Chat cleared! How can I help you analyze your financial portfolios and compliance models today?",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);
  };

  const runPredefinedQuery = (query: string) => {
    handleSend(query);
  };

  return (
    <div className="max-w-7xl mx-auto h-[calc(100vh-140px)] flex flex-col lg:flex-row gap-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Left panel: Quick Actions & Status */}
      <div className="w-full lg:w-80 flex flex-col gap-6 shrink-0">
        <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-3xl shadow-xl flex flex-col justify-between relative overflow-hidden group">
          <div className="absolute -right-12 -top-12 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl group-hover:bg-indigo-500/20 transition-all" />
          
          <div>
            <div className="w-12 h-12 bg-indigo-500/10 text-indigo-400 rounded-2xl flex items-center justify-center mb-4">
              <Brain className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">DepreAI Engine</h3>
            <p className="text-sm text-slate-400 dark:text-slate-500 leading-relaxed mb-4">
              Analyzing IFRS 16 regulations, optimal tax schedules, and portfolio values in real-time.
            </p>
          </div>

          <div className="border-t border-slate-200 dark:border-slate-800/80 pt-4 space-y-3">
            <div className="flex justify-between text-xs font-medium">
              <span className="text-slate-400 dark:text-slate-500">Model Name:</span>
              <span className="text-indigo-400">gemma-4-31b-it</span>
            </div>
            <div className="flex justify-between text-xs font-medium">
              <span className="text-slate-400 dark:text-slate-500">Grounding Search:</span>
              <span className="text-emerald-400 flex items-center gap-1">Enabled <ShieldCheck className="w-3.5 h-3.5" /></span>
            </div>
            <div className="flex justify-between text-xs font-medium">
              <span className="text-slate-400 dark:text-slate-500">Connected Assets:</span>
              <span className="text-slate-900 dark:text-white font-bold">{assets.length} Assets</span>
            </div>
          </div>
        </div>

        {/* Quick Insights Cards */}
        <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-3xl shadow-xl flex-1 flex flex-col gap-3">
          <h4 className="text-sm font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">Quick Analytical Prompts</h4>
          
          <button 
            onClick={() => runPredefinedQuery("Analyze my current asset portfolio. Are there any risks or optimizations regarding the Straight Line method versus Double Declining?")}
            className="flex items-center justify-between text-left p-3.5 rounded-2xl bg-white dark:bg-slate-950 hover:bg-indigo-500/10 hover:border-indigo-500/30 border border-slate-200 dark:border-slate-800/60 transition-all group"
          >
            <div className="flex items-center gap-3">
              <RefreshCw className="w-4 h-4 text-indigo-400" />
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Audit Portfolio Method</span>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-1 transition-transform" />
          </button>

          <button 
            onClick={() => runPredefinedQuery("Explain the specific steps required to remain fully compliant under the IFRS 16 lease and asset guidelines.")}
            className="flex items-center justify-between text-left p-3.5 rounded-2xl bg-white dark:bg-slate-950 hover:bg-indigo-500/10 hover:border-indigo-500/30 border border-slate-200 dark:border-slate-800/60 transition-all group"
          >
            <div className="flex items-center gap-3">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">IFRS 16 Compliance Check</span>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-1 transition-transform" />
          </button>

          <button 
            onClick={() => runPredefinedQuery("How can I structure asset scrap values or useful life parameters to legally maximize our corporate tax savings?")}
            className="flex items-center justify-between text-left p-3.5 rounded-2xl bg-white dark:bg-slate-950 hover:bg-indigo-500/10 hover:border-indigo-500/30 border border-slate-200 dark:border-slate-800/60 transition-all group"
          >
            <div className="flex items-center gap-3">
              <Coins className="w-4 h-4 text-amber-400" />
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Tax Optimization Tips</span>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
      </div>

      {/* Right panel: Main Chat Window */}
      <div className="flex-1 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl flex flex-col overflow-hidden relative">
        {/* Chat Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-900/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600/10 text-indigo-400 flex items-center justify-center animate-pulse">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white">DepreAI Copilot</h3>
              <p className="text-xs text-emerald-400 flex items-center gap-1 font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" /> Online & Fully Ready
              </p>
            </div>
          </div>
          <button 
            onClick={clearChat}
            className="p-2.5 text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 rounded-xl transition-all border border-slate-200 dark:border-slate-800/80"
            title="Clear Chat History"
          >
            <Trash2 className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Messages Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-thin">
          {messages.map((message, index) => (
            <div 
              key={index}
              className={`flex gap-4 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {message.role === 'assistant' && (
                <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center shrink-0">
                  <Bot className="w-4.5 h-4.5" />
                </div>
              )}
              
              <div className={`max-w-[75%] rounded-2xl p-4 shadow-md ${
                message.role === 'user' 
                  ? 'bg-indigo-600 text-slate-900 dark:text-white rounded-tr-none' 
                  : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 rounded-tl-none border border-slate-200 dark:border-slate-800'
              }`}>
                {/* Content rendering supports newline format */}
                <p className="text-sm leading-relaxed whitespace-pre-line font-medium">{message.content}</p>
                <div className={`text-[10px] mt-2 text-right opacity-60 ${
                  message.role === 'user' ? 'text-slate-900 dark:text-indigo-200' : 'text-slate-400'
                }`}>
                  {message.timestamp}
                </div>
              </div>

              {message.role === 'user' && (
                <div className="w-8 h-8 rounded-lg bg-indigo-600/10 text-indigo-400 flex items-center justify-center shrink-0">
                  <User className="w-4.5 h-4.5" />
                </div>
              )}
            </div>
          ))}

          {isLoading && (
            <div className="flex gap-4 justify-start items-center">
              <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center shrink-0 animate-spin">
                <Brain className="w-4.5 h-4.5" />
              </div>
              <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl rounded-tl-none p-4 flex gap-1.5 items-center">
                <span className="w-2.5 h-2.5 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-2.5 h-2.5 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-2.5 h-2.5 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
          <form 
            onSubmit={(e) => { e.preventDefault(); handleSend(); }}
            className="flex gap-3 relative"
          >
            <input 
              type="text" 
              placeholder={isLoading ? "DepreAI is typing..." : "Type your query about assets, compliance or calculations..."}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={isLoading}
              className="flex-1 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-2xl pl-4 pr-12 py-3.5 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all text-sm disabled:opacity-50"
            />
            <button 
              type="submit" 
              disabled={isLoading || !input.trim()}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-10 h-10 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-200 dark:disabled:bg-slate-850 disabled:text-slate-400 dark:disabled:text-slate-600 text-slate-900 dark:text-white rounded-xl flex items-center justify-center transition-all"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
