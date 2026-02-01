import React, { useEffect, useState, useMemo } from 'react';
import { Layout } from '../components/Layout';
import { useApp } from '../context/AppContext';
import { storageService } from '../services/storageService';
import { speechService } from '../services/speechService';
import { Message } from '../types';
import { TRANSLATIONS } from '../constants';
import { UserCircle2, Search, Send, ChevronDown, ChevronUp, Mic, Loader2, Volume2 } from 'lucide-react';

export const Messages: React.FC = () => {
  const { user, language } = useApp();
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  
  // Voice State
  const [isListening, setIsListening] = useState(false);
  const [activeVoiceJobId, setActiveVoiceJobId] = useState<string | null>(null);
  
  const t = TRANSLATIONS[language];

  useEffect(() => {
    if (user) {
      refreshMessages();
    }
  }, [user]);

  const refreshMessages = async () => {
    if (user) {
      setLoading(true);
      const msgs = await storageService.getMessages(user.id);
      setMessages(msgs);
      setLoading(false);
    }
  };

  const conversations = useMemo(() => {
    if (!user) return [];

    const groups: Record<string, Message[]> = {};
    messages.forEach(msg => {
        const partnerId = msg.senderId === user.id ? msg.receiverId : msg.senderId;
        const key = `${msg.jobId}_${partnerId}`;
        if (!groups[key]) groups[key] = [];
        groups[key].push(msg);
    });

    return Object.entries(groups).map(([key, msgs]) => {
        const sortedMsgs = [...msgs].sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
        const lastMsg = sortedMsgs[sortedMsgs.length - 1];
        
        const incomingMsg = msgs.find(m => m.senderId !== user.id);
        const partnerName = incomingMsg ? incomingMsg.senderName : (user.role === 'WORKER' ? "Employer" : "Worker");
        const partnerId = msg => msg.senderId === user.id ? msg.receiverId : msg.senderId;

        return {
            key,
            jobId: lastMsg.jobId,
            jobTitle: lastMsg.jobTitle,
            partnerId: partnerId(lastMsg),
            partnerName,
            lastMessage: lastMsg,
            messages: sortedMsgs,
            unreadCount: msgs.filter(m => m.receiverId === user.id && !m.read).length
        };
    }).sort((a, b) => new Date(b.lastMessage.timestamp).getTime() - new Date(a.lastMessage.timestamp).getTime());
  }, [messages, user]);

  const filteredConversations = conversations.filter(c => 
      c.jobTitle.toLowerCase().includes(searchQuery.toLowerCase()) || 
      c.partnerName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const toggleExpand = async (conv: typeof conversations[0]) => {
      if (expandedId === conv.key) {
          setExpandedId(null);
          setActiveVoiceJobId(null);
      } else {
          setExpandedId(conv.key);
          setActiveVoiceJobId(conv.key);
          if (conv.unreadCount > 0) {
              await storageService.markConversationAsRead(user!.id, conv.partnerId, conv.jobId);
              // Optimistic update
              setMessages(prev => prev.map(m => {
                  if (m.jobId === conv.jobId && m.senderId === conv.partnerId && m.receiverId === user!.id) {
                      return { ...m, read: true };
                  }
                  return m;
              }));
          }
      }
  };

  const handleReply = async (conv: typeof conversations[0]) => {
      if (!replyText.trim() || !user) return;

      await storageService.sendMessage({
          jobId: conv.jobId,
          jobTitle: conv.jobTitle,
          senderId: user.id,
          senderName: user.name,
          receiverId: conv.partnerId,
          content: replyText
      });

      setReplyText('');
      refreshMessages();
  };

  const handleVoiceType = () => {
    if (isListening) return;
    setIsListening(true);
    
    const langMap: Record<string, string> = {
        'en': 'en-IN', 'hi': 'hi-IN', 'bn': 'bn-IN', 'mr': 'mr-IN'
    };
    const speechLang = langMap[language] || 'en-IN';

    speechService.startListening(
        (text) => {
            setReplyText(prev => prev + " " + text);
            setIsListening(false);
        },
        () => setIsListening(false),
        speechLang
    );
  };

  const handleReadMessage = (text: string) => {
      const langMap: Record<string, string> = {
            'en': 'en-IN', 'hi': 'hi-IN', 'bn': 'bn-IN', 'mr': 'mr-IN'
        };
      speechService.speak(text, langMap[language] || 'en-IN');
  };

  return (
    <Layout>
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold text-gray-800 dark:text-white">{t.messages}</h2>
      </div>

      <div className="relative mb-6">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <Search size={18} className="text-gray-400" />
        </div>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search..."
          className="w-full pl-10 p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:text-white transition-shadow shadow-sm"
        />
      </div>

      <div className="space-y-4">
        {loading ? (
             <div className="flex justify-center py-10"><Loader2 className="animate-spin text-blue-600" size={32} /></div>
        ) : filteredConversations.length === 0 ? (
          <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700">
            <p className="text-gray-500 dark:text-gray-400">{searchQuery ? 'No conversations found' : t.noMessages}</p>
          </div>
        ) : (
          filteredConversations.map(conv => {
            const isExpanded = expandedId === conv.key;
            
            return (
              <div key={conv.key} className={`bg-white dark:bg-gray-800 rounded-xl shadow-sm border transition-all duration-200 overflow-hidden ${isExpanded ? 'ring-2 ring-blue-100 dark:ring-blue-900 border-blue-200 dark:border-blue-800' : 'border-gray-100 dark:border-gray-700 hover:shadow-md'}`}>
                
                <div 
                  onClick={() => toggleExpand(conv)}
                  className="p-4 cursor-pointer flex items-center justify-between bg-white dark:bg-gray-800"
                >
                  <div className="flex items-center gap-3 overflow-hidden">
                    <div className="relative">
                        <div className="bg-blue-100 dark:bg-blue-900/30 p-2.5 rounded-full shrink-0">
                            <UserCircle2 size={24} className="text-blue-600 dark:text-blue-400" />
                        </div>
                        {conv.unreadCount > 0 && (
                            <div className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold w-5 h-5 flex items-center justify-center rounded-full border-2 border-white dark:border-gray-800">
                                {conv.unreadCount}
                            </div>
                        )}
                    </div>
                    
                    <div className="min-w-0">
                        <div className="flex items-baseline gap-2">
                            <h3 className="font-bold text-gray-800 dark:text-white truncate">{conv.partnerName}</h3>
                            <span className="text-xs text-gray-400 whitespace-nowrap">{new Date(conv.lastMessage.timestamp).toLocaleDateString()}</span>
                        </div>
                        <p className="text-xs text-blue-600 dark:text-blue-400 font-medium truncate mb-0.5">{conv.jobTitle}</p>
                        <p className={`text-sm truncate ${conv.unreadCount > 0 ? 'font-semibold text-gray-900 dark:text-gray-100' : 'text-gray-500 dark:text-gray-400'}`}>
                            {conv.lastMessage.senderId === user?.id && <span className="text-gray-400 font-normal">You: </span>}
                            {conv.lastMessage.content}
                        </p>
                    </div>
                  </div>
                  
                  <div className="pl-2 text-gray-400">
                      {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                  </div>
                </div>

                {isExpanded && (
                    <div className="border-t border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50">
                        <div className="p-4 space-y-3 max-h-80 overflow-y-auto custom-scrollbar">
                            {conv.messages.map(msg => {
                                const isMe = msg.senderId === user?.id;
                                return (
                                    <div key={msg.id} className={`flex items-end gap-1 ${isMe ? 'justify-end' : 'justify-start'}`}>
                                        {!isMe && (
                                            <button 
                                              onClick={() => handleReadMessage(msg.content)}
                                              className="p-1 text-gray-400 hover:text-blue-500 mb-1"
                                            >
                                                <Volume2 size={12} />
                                            </button>
                                        )}
                                        <div className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm ${
                                            isMe 
                                            ? 'bg-blue-600 text-white rounded-br-none' 
                                            : 'bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200 border border-gray-200 dark:border-gray-600 rounded-bl-none shadow-sm'
                                        }`}>
                                            <p>{msg.content}</p>
                                            <p className={`text-[10px] mt-1 text-right ${isMe ? 'text-blue-100' : 'text-gray-400'}`}>
                                                {new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                                                {isMe && (
                                                    <span className="ml-1 opacity-70">
                                                        {msg.read ? '✓✓' : '✓'}
                                                    </span>
                                                )}
                                            </p>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                        
                        <div className="p-3 bg-white dark:bg-gray-800 border-t border-gray-100 dark:border-gray-700 flex gap-2">
                            <div className="relative flex-1">
                                <input
                                    type="text"
                                    value={replyText}
                                    onChange={(e) => setReplyText(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter' && !e.shiftKey) {
                                            e.preventDefault();
                                            handleReply(conv);
                                        }
                                    }}
                                    placeholder="Type message..."
                                    className="w-full bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-full px-4 py-2 pr-9 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                                <button 
                                    onClick={handleVoiceType}
                                    className={`absolute right-1.5 top-1.5 p-1 rounded-full ${isListening ? 'text-red-500 animate-pulse' : 'text-gray-400 hover:text-gray-600'}`}
                                >
                                    {isListening && activeVoiceJobId === conv.key ? <Loader2 size={16} className="animate-spin" /> : <Mic size={16} />}
                                </button>
                            </div>
                            <button 
                                onClick={() => handleReply(conv)}
                                disabled={!replyText.trim()}
                                className="bg-blue-600 text-white p-2.5 rounded-full hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                                <Send size={18} />
                            </button>
                        </div>
                    </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </Layout>
  );
};