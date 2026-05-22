import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { Send, Bot, User, Loader2, RefreshCw } from 'lucide-react';

export default function ChatInterface({ onReset }) {
  const [messages, setMessages] = useState([
    { role: 'ai', content: 'Hello! I have successfully processed your document. What would you like to know about it?' }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    
    // Format history for backend
    const history = [];
    for (let i = 1; i < messages.length; i += 2) {
      if (messages[i] && messages[i-1]) {
        // Assume pairs of (ai, user) but backend needs (user, ai)
        // Wait, the backend actually needs a list of objects or pairs.
        // Let's send history as a list of dicts: {"user": ..., "ai": ...}
      }
    }
    
    // Easier history format for this specific backend implementation
    const formattedHistory = [];
    let currentUserMsg = null;
    messages.forEach(msg => {
      if (msg.role === 'user') {
        currentUserMsg = msg.content;
      } else if (msg.role === 'ai' && currentUserMsg) {
        formattedHistory.push({ user: currentUserMsg, ai: msg.content });
        currentUserMsg = null;
      }
    });

    const newMessages = [...messages, { role: 'user', content: userMessage }];
    setMessages(newMessages);
    setIsLoading(true);

    try {
      let apiBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000';
      if (apiBaseUrl.endsWith('/')) {
        apiBaseUrl = apiBaseUrl.slice(0, -1);
      }
      const response = await axios.post(`${apiBaseUrl}/chat`, {
        query: userMessage,
        history: formattedHistory
      });

      let answerText = '';
      const ans = response.data.answer;
      if (typeof ans === 'string') {
        answerText = ans;
      } else if (Array.isArray(ans)) {
        answerText = ans.map(part => typeof part === 'string' ? part : (part?.text || JSON.stringify(part))).join('\n');
      } else if (ans !== null && ans !== undefined) {
        answerText = typeof ans === 'object' ? JSON.stringify(ans) : String(ans);
      } else {
        answerText = 'Received an empty response.';
      }

      setMessages([...newMessages, { role: 'ai', content: answerText }]);
    } catch (error) {
      setMessages([...newMessages, { 
        role: 'ai', 
        content: "Sorry, I encountered an error while trying to answer that. " + (error.response?.data?.detail || "")
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto h-[85vh] flex flex-col glass-dark rounded-3xl overflow-hidden animate-fade-in shadow-2xl">
      {/* Header */}
      <div className="p-6 border-b border-white/10 bg-white/5 flex justify-between items-center backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-lg">
            <Bot size={24} className="text-white" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-200 to-purple-200">
              Document Assistant
            </h2>
            <p className="text-xs text-green-400 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-green-500 inline-block animate-pulse"></span>
              Online & Ready
            </p>
          </div>
        </div>
        <button 
          onClick={onReset}
          className="p-2 hover:bg-white/10 rounded-full transition-colors text-slate-300 hover:text-white"
          title="Upload new document"
        >
          <RefreshCw size={20} />
        </button>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6 scroll-smooth">
        {messages.map((msg, index) => (
          <div 
            key={index} 
            className={`flex gap-4 max-w-[85%] ${msg.role === 'user' ? 'ml-auto flex-row-reverse' : ''}`}
          >
            <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center mt-1
              ${msg.role === 'user' ? 'bg-blue-600' : 'bg-purple-600'}`}>
              {msg.role === 'user' ? <User size={16} /> : <Bot size={16} />}
            </div>
            <div className={`p-4 rounded-2xl shadow-md backdrop-blur-sm
              ${msg.role === 'user' 
                ? 'bg-blue-600/80 text-white rounded-tr-sm' 
                : 'glass text-slate-200 rounded-tl-sm'}`}>
              <p className="leading-relaxed whitespace-pre-wrap">{msg.content}</p>
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex gap-4 max-w-[85%]">
            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-purple-600 flex items-center justify-center mt-1">
              <Bot size={16} />
            </div>
            <div className="p-4 rounded-2xl glass text-slate-200 rounded-tl-sm flex items-center gap-2">
              <div className="flex space-x-1">
                <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 border-t border-white/10 bg-black/20 backdrop-blur-lg">
        <form onSubmit={handleSend} className="relative flex items-center max-w-3xl mx-auto">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a question about your document..."
            className="w-full bg-white/10 border border-white/20 rounded-full py-4 pl-6 pr-14 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all shadow-inner"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="absolute right-2 p-2 bg-blue-600 hover:bg-blue-500 text-white rounded-full transition-all disabled:opacity-50 disabled:hover:bg-blue-600 flex items-center justify-center shadow-lg"
          >
            {isLoading ? <Loader2 size={20} className="animate-spin" /> : <Send size={20} className="ml-1" />}
          </button>
        </form>
      </div>
    </div>
  );
}
