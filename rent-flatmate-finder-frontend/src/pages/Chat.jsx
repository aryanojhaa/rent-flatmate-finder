import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import io from 'socket.io-client';
import api from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { MessageSquare, Send, ArrowLeft, Home, User, Loader2, Sparkles } from 'lucide-react';

export const Chat = () => {
  const { matchId } = useParams();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [matchDetails, setMatchDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [socketConnected, setSocketConnected] = useState(false);
  const [partner, setPartner] = useState(null);

  const socketRef = useRef(null);
  const messagesEndRef = useRef(null);

  // Auto-scroll to bottom of chat window
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Fetch match details and message history
  useEffect(() => {
    const fetchChatDetails = async () => {
      try {
        // 1. Fetch interest details (listing details, owner, tenant)
        const detailsRes = await api.get(`/interests/${matchId}`);
        const details = detailsRes.data;
        setMatchDetails(details);

        // Determine partner (other user in chat)
        if (user.role === 'tenant') {
          setPartner(details.listingId?.ownerId || null);
        } else {
          setPartner(details.tenantId || null);
        }

        // 2. Fetch historical messages
        const messagesRes = await api.get(`/chats/${matchId}/messages`);
        setMessages(messagesRes.data);
      } catch (err) {
        showToast('Access Denied: Unaccepted match or forbidden access.', 'error');
        navigate('/');
      } finally {
        setLoading(false);
      }
    };

    fetchChatDetails();
  }, [matchId, user.role, navigate, showToast]);

  // Socket connection manager
  useEffect(() => {
    if (loading || !matchDetails) return;

    // Extract socket URL from VITE_API_URL or default to base port 5000
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
    const socketUrl = apiUrl.replace(/\/api$/, '');

    const token = localStorage.getItem('token');
    
    // Connect to Socket.io server
    socketRef.current = io(socketUrl, {
      auth: { token },
      transports: ['websocket'], // Ensure modern transport
    });

    // Handle connection successful
    socketRef.current.on('connect', () => {
      console.log('[Socket] Connected to server');
      setSocketConnected(true);

      // Join the private match room
      socketRef.current.emit('joinRoom', { matchId }, (response) => {
        if (response.status !== 'ok') {
          showToast(response.message || 'Failed to join chat room', 'error');
        }
      });
    });

    // Handle authentication error or connection failure
    socketRef.current.on('connect_error', (err) => {
      console.error('[Socket] Connection error:', err.message);
      showToast(`Chat connection error: ${err.message}`, 'error');
    });

    // Listen for incoming messages
    socketRef.current.on('newMessage', (message) => {
      // Append only if message isn't already present (prevents duplicates)
      setMessages((prev) => {
        if (prev.some((m) => m._id === message._id)) {
          return prev;
        }
        return [...prev, message];
      });
    });

    socketRef.current.on('disconnect', () => {
      console.log('[Socket] Disconnected from server');
      setSocketConnected(false);
    });

    // Cleanup socket on unmount
    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [loading, matchDetails, matchId, showToast]);

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    if (!socketRef.current || !socketConnected) {
      showToast('Chat is currently disconnected. Reconnecting...', 'warning');
      return;
    }

    // Emit message to room
    socketRef.current.emit('sendMessage', {
      matchId,
      content: inputText.trim()
    }, (response) => {
      if (response.status === 'ok') {
        // Clear text field
        setInputText('');
      } else {
        showToast(response.message || 'Failed to send message', 'error');
      }
    });
  };

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="relative w-12 h-12">
          <div className="absolute inset-0 rounded-full border-4 border-slate-850"></div>
          <div className="absolute inset-0 rounded-full border-4 border-blue-500 border-t-transparent animate-spin"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto h-[calc(100vh-8rem)] flex flex-col relative">
      <div className="absolute top-[20%] right-[10%] w-[300px] h-[300px] bg-blue-500/5 rounded-full blur-[90px] pointer-events-none"></div>

      {/* Chat header: Partner details and room listing info */}
      <div className="glass rounded-t-2xl p-4 border-b border-white/5 flex justify-between items-center bg-slate-900/40 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <Link
            to={user.role === 'owner' ? '/owner/dashboard' : '/tenant/matches'}
            className="p-2 text-slate-400 hover:text-white bg-slate-900/60 border border-slate-850 hover:bg-slate-800 rounded-xl transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h3 className="font-bold text-white flex items-center gap-2 text-base">
              <User className="w-4 h-4 text-blue-400" /> {partner?.name || 'Match Mate'}
            </h3>
            <span className="text-[10px] text-slate-450 flex items-center gap-1.5 capitalize mt-0.5">
              <span className={`w-2 h-2 rounded-full ${socketConnected ? 'bg-emerald-500 shadow-md shadow-emerald-500/25 animate-pulse' : 'bg-rose-500'}`}></span>
              {socketConnected ? 'Connected' : 'Offline'} • Role: {partner?.role || 'Unknown'}
            </span>
          </div>
        </div>

        {/* Listing reference */}
        {matchDetails?.listingId && (
          <div className="text-right hidden sm:block border-l border-slate-800/80 pl-4">
            <span className="text-xs text-slate-400 capitalize flex items-center gap-1 justify-end font-medium">
              <Home className="w-3.5 h-3.5 text-slate-500" /> {matchDetails.listingId.location}
            </span>
            <span className="text-[10px] text-blue-400 font-bold block mt-0.5">${matchDetails.listingId.rent}/mo</span>
          </div>
        )}
      </div>

      {/* Messages Scrollbox */}
      <div className="flex-grow bg-slate-900/20 border-x border-white/5 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center space-y-3 max-w-sm mx-auto opacity-75">
            <div className="w-12 h-12 rounded-full bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
              <Sparkles className="w-5 h-5 animate-pulse" />
            </div>
            <h4 className="text-sm font-bold text-white">Connection Established</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Your match was accepted by the owner! Say hi and start coordinating move-in details.
            </p>
          </div>
        ) : (
          messages.map((message) => {
            const isMe = message.senderId?._id === user.id || message.senderId === user.id;

            return (
              <div
                key={message._id}
                className={`flex ${isMe ? 'justify-end' : 'justify-start'} animate-fade-in`}
              >
                <div className="max-w-[70%] space-y-1">
                  <div
                    className={`p-3.5 rounded-2xl text-sm leading-relaxed shadow-md border ${
                      isMe
                        ? 'bg-blue-600 border-blue-500/30 text-white rounded-br-none'
                        : 'glass-card text-slate-100 rounded-bl-none'
                    }`}
                  >
                    {message.content}
                  </div>
                  <span className={`text-[9px] text-slate-500 block ${isMe ? 'text-right' : 'text-left'}`}>
                    {formatTime(message.timestamp)}
                  </span>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Message Typing Panel */}
      <form
        onSubmit={handleSendMessage}
        className="glass rounded-b-2xl p-4 border-t border-white/5 flex gap-3 items-center bg-slate-900/40"
      >
        <input
          type="text"
          className="flex-grow bg-slate-900/60 border border-slate-700/50 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors text-sm"
          placeholder="Type your message..."
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
        />
        <button
          type="submit"
          disabled={!inputText.trim() || !socketConnected}
          className="p-3 bg-blue-600 hover:bg-blue-500 disabled:bg-blue-800 disabled:text-slate-500 text-white rounded-xl shadow-lg shadow-blue-600/10 hover:shadow-blue-500/20 transition-all flexitems-center justify-center"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};
export default Chat;
