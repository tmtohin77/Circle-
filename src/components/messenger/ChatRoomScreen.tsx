import React, { useEffect, useState, useRef } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { 
  ArrowLeft, Send, Phone, Video, Loader2, Image as ImageIcon, Smile, X, Mic, StopCircle, 
  Trash2, Pin, MoreVertical, Check, CheckCheck, Reply, Copy, Download
} from 'lucide-react';
import EmojiPicker from 'emoji-picker-react';
import { formatDistanceToNow } from 'date-fns';
import { Button } from '../ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import GroupCall from './GroupCall';

const playSound = (type: 'message' | 'sent') => {
  const file = type === 'message' 
    ? 'https://assets.mixkit.co/active_storage/sfx/2354/2354-preview.mp3'
    : 'https://assets.mixkit.co/active_storage/sfx/2358/2358-preview.mp3';
  const audio = new Audio(file);
  audio.volume = 0.5;
  audio.play().catch(() => {});
};

interface ChatRoomProps {
  receiver: any;
  onBack: () => void;
  onViewProfile?: (userId: string) => void;
  onStartCall?: (isVideo: boolean) => void;
}

const ChatRoomScreen: React.FC<ChatRoomProps> = ({ receiver, onBack, onViewProfile, onStartCall }) => {
  const { user, onlineUsers } = useAuth();
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);
  const isGroup = receiver.type === 'group';
  const isActive = !isGroup && onlineUsers.has(receiver.id);

  // Group Call States
  const [isGroupCallActive, setIsGroupCallActive] = useState(false);
  const [activeCallersCount, setActiveCallersCount] = useState(0);

  const [showEmoji, setShowEmoji] = useState(false);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [replyingTo, setReplyingTo] = useState<any | null>(null);
  const [viewImage, setViewImage] = useState<string | null>(null);

  const [isRecording, setIsRecording] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<any>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleClickOutside = () => setActiveMenuId(null);
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  // ✅ Fixed Presence Logic for Group Call Button
  useEffect(() => {
    if (!isGroup) return;

    const channelName = `group_call:${receiver.id}`;
    const callChannel = supabase.channel(channelName);

    callChannel
        .on('presence', { event: 'sync' }, () => {
            const state = callChannel.presenceState();
            const count = Object.keys(state).length;
            setActiveCallersCount(count);
        })
        .subscribe();

    return () => {
        supabase.removeChannel(callChannel);
    };
  }, [receiver.id, isGroup]);

  useEffect(() => {
    fetchHistory();
    markAsSeen();

    const chatChannel = supabase.channel(`chat:${receiver.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, (payload) => {
        if (payload.eventType === 'DELETE') {
            setMessages(prev => prev.filter(m => m.id !== payload.old.id));
        } else if (payload.eventType === 'UPDATE') {
            setMessages(prev => prev.map(m => m.id === payload.new.id ? payload.new : m));
        } else if (payload.eventType === 'INSERT') {
            const newMsg = payload.new;
            let isMatch = false;
            if (isGroup) isMatch = newMsg.group_id === receiver.id;
            else isMatch = (newMsg.sender_id === receiver.id && newMsg.receiver_id === user?.id) || (newMsg.sender_id === user?.id && newMsg.receiver_id === receiver.id);
            
            if (isMatch) {
                setMessages(prev => {
                    if (prev.some(m => m.id === newMsg.id)) return prev;
                    return [...prev, newMsg].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
                });
                if (newMsg.sender_id !== user?.id) {
                    playSound('message');
                    markAsSeen();
                }
                scrollToBottom();
            }
        }
      })
      .subscribe();

    return () => { 
        supabase.removeChannel(chatChannel); 
    };
  }, [receiver.id, isGroup, user?.id]);

  const fetchHistory = async () => {
    let msgQuery = supabase.from('messages').select('*');
    if (isGroup) msgQuery = msgQuery.eq('group_id', receiver.id);
    else msgQuery = msgQuery.or(`and(sender_id.eq.${user?.id},receiver_id.eq.${receiver.id}),and(sender_id.eq.${receiver.id},receiver_id.eq.${user?.id})`);
    
    const { data: msgs } = await msgQuery;
    const combined = [...(msgs || [])].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    setMessages(combined);
    scrollToBottom();
  };

  const markAsSeen = async () => {
    if (isGroup) return;
    await supabase.from('messages').update({ status: 'seen' }).eq('receiver_id', user?.id).eq('sender_id', receiver.id).eq('status', 'sent');
  };

  const handleSendMessage = async (e?: React.FormEvent, type: string = 'text', customContent?: string, fileBlob?: Blob) => {
    e?.preventDefault();
    let finalContent = customContent || newMessage;
    if (replyingTo && type === 'text') finalContent = `> Replying to: ${replyingTo.content || 'Media'}\n\n${finalContent}`;
    if (!finalContent.trim() && !selectedImage && !fileBlob) return;
    setSending(true);
    let uploadedUrl = null;
    try {
        const fileToUpload = fileBlob || selectedImage;
        if (fileToUpload) {
            let ext = 'webm';
            if (fileToUpload instanceof File) ext = fileToUpload.name.split('.').pop() || 'png';
            const fileName = `chat_${Date.now()}_${Math.random()}.${ext}`;
            const { error: upErr } = await supabase.storage.from('post_images').upload(fileName, fileToUpload);
            if (upErr) throw upErr;
            const { data } = supabase.storage.from('post_images').getPublicUrl(fileName);
            uploadedUrl = data.publicUrl;
        }
        const msgData = {
            sender_id: user?.id,
            receiver_id: isGroup ? null : receiver.id,
            group_id: isGroup ? receiver.id : null,
            content: (selectedImage ? 'Sent a photo' : finalContent) || 'Sent a file',
            type: selectedImage ? 'image' : type,
            image_url: uploadedUrl || (selectedImage ? imagePreview : null),
            status: 'sent',
            created_at: new Date().toISOString()
        };
        setNewMessage(''); setSelectedImage(null); setImagePreview(null); setShowEmoji(false); setReplyingTo(null);
        playSound('sent');
        await supabase.from('messages').insert(msgData);
    } catch (err) { console.error(err); alert("Failed to send."); } 
    finally { setSending(false); }
  };

  const toggleRecording = async () => {
    if (isRecording) {
        if (mediaRecorder) {
            mediaRecorder.stop();
            setIsRecording(false);
            clearInterval(timerRef.current);
            setRecordingDuration(0);
            mediaRecorder.stream.getTracks().forEach(t => t.stop());
        }
    } else {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const recorder = new MediaRecorder(stream);
            audioChunksRef.current = [];
            recorder.ondataavailable = e => { if(e.data.size > 0) audioChunksRef.current.push(e.data); };
            recorder.onstop = () => {
                const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
                if (audioChunksRef.current.length > 0) handleSendMessage(undefined, 'audio', 'Voice message', blob);
            };
            recorder.start();
            setMediaRecorder(recorder);
            setIsRecording(true);
            timerRef.current = setInterval(() => { setRecordingDuration(prev => prev + 1); }, 1000);
        } catch(e) { alert("Microphone blocked."); }
    }
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
        setSelectedImage(e.target.files[0]);
        setImagePreview(URL.createObjectURL(e.target.files[0]));
    }
  };

  const scrollToBottom = () => setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);

  const handleUnsend = async (msgId: string) => {
    if(window.confirm("Delete this message for everyone?")) {
        await supabase.from('messages').delete().eq('id', msgId);
        setActiveMenuId(null);
    }
  };

  const handlePin = async (msg: any) => {
    await supabase.from('messages').update({ is_pinned: !msg.is_pinned }).eq('id', msg.id);
    setActiveMenuId(null);
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setActiveMenuId(null);
  };

  const handleReply = (msg: any) => {
    setReplyingTo(msg);
    setActiveMenuId(null);
    fileInputRef.current?.focus();
  };

  const renderMessageContent = (msg: any, isMe: boolean, idx: number) => {
    if (msg.type?.startsWith('call_')) {
      return (
        <div className="flex justify-center my-4 w-full">
          <div className="flex items-center gap-2 bg-gray-100 dark:bg-gray-800 px-4 py-1.5 rounded-full text-xs text-muted-foreground border border-border/50">
            {msg.type === 'call_video' ? <Video size={14} /> : <Phone size={14} />}
            <span>{msg.content}</span>
            <span className="opacity-60">• {formatDistanceToNow(new Date(msg.created_at), { addSuffix: true })}</span>
          </div>
        </div>
      );
    }

    const menuPositionClass = idx < 2 ? "top-8 origin-top" : "bottom-8 origin-bottom";

    return (
        <div className={`flex ${isMe ? 'justify-end' : 'justify-start'} mb-2 group w-full relative items-end gap-1 sm:gap-2 px-1 sm:px-2`}>
            {!isMe && <Avatar className="w-6 h-6 mb-1 border border-border shrink-0"><AvatarImage src={receiver.avatar}/><AvatarFallback>{receiver.name[0]}</AvatarFallback></Avatar>}
            
            <div className={`relative max-w-[80%] sm:max-w-[75%] rounded-2xl p-1 overflow-hidden shadow-sm transition-all ${isMe ? 'bg-primary text-primary-foreground rounded-br-sm' : 'bg-white dark:bg-gray-800 border border-border/40 text-foreground rounded-bl-sm'}`}>
                {msg.is_pinned && <div className="absolute top-1 right-1 z-10"><Pin size={10} className="fill-current rotate-45" /></div>}
                
                {msg.image_url && msg.type === 'image' && (
                    <img 
                        src={msg.image_url} 
                        className="w-full h-auto rounded-xl object-cover max-h-60 min-w-[150px] cursor-pointer hover:opacity-95" 
                        loading="lazy"
                        onClick={() => setViewImage(msg.image_url)}
                    />
                )}
                
                {msg.type === 'audio' && (<div className="px-2 sm:px-3 py-2 flex items-center gap-2 min-w-[200px] w-full max-w-[250px]"><audio controls src={msg.image_url} className="h-8 w-full" /></div>)}
                {msg.content && msg.type !== 'image' && msg.type !== 'audio' && (<div className="px-3 py-2 text-[14px] sm:text-[15px] break-words whitespace-pre-wrap leading-relaxed">{msg.content}</div>)}
                
                <div className={`flex justify-end items-center gap-1 px-2 pb-1 text-[10px] ${isMe ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>
                    <span>{new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    {isMe && !isGroup && (msg.status === 'seen' ? <CheckCheck size={12} strokeWidth={3} /> : <Check size={12} />)}
                </div>
            </div>

            <div className={`opacity-0 group-hover:opacity-100 transition-opacity self-center shrink-0`}>
                 <button onClick={(e) => { e.stopPropagation(); setActiveMenuId(activeMenuId === msg.id ? null : msg.id); }} className="p-1 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 text-muted-foreground">
                    <MoreVertical size={16} />
                 </button>
            </div>
            
            {activeMenuId === msg.id && (
                <div 
                    onClick={(e) => e.stopPropagation()}
                    className={`absolute ${menuPositionClass} ${isMe ? 'right-4' : 'left-10'} bg-white/95 dark:bg-gray-800/95 backdrop-blur-md shadow-2xl rounded-xl py-1 w-48 border border-border z-50 animate-in zoom-in-95`}
                >
                    <div className="flex flex-col text-sm font-medium text-foreground">
                        <button onClick={() => handleReply(msg)} className="flex items-center gap-3 px-4 py-2.5 hover:bg-gray-100 dark:hover:bg-gray-700/50 w-full text-left transition-colors">
                            <Reply size={16} /> Reply
                        </button>
                        <button onClick={() => handleCopy(msg.content)} className="flex items-center gap-3 px-4 py-2.5 hover:bg-gray-100 dark:hover:bg-gray-700/50 w-full text-left transition-colors">
                            <Copy size={16} /> Copy
                        </button>
                        <button onClick={() => handlePin(msg)} className="flex items-center gap-3 px-4 py-2.5 hover:bg-gray-100 dark:hover:bg-gray-700/50 w-full text-left transition-colors">
                            <Pin size={16} /> {msg.is_pinned ? 'Unpin' : 'Pin'}
                        </button>
                        {isMe && (
                            <button onClick={() => handleUnsend(msg.id)} className="flex items-center gap-3 px-4 py-2.5 hover:bg-red-50 dark:hover:bg-red-900/20 text-red-500 w-full text-left transition-colors border-t border-border/50 mt-1">
                                <Trash2 size={16} /> Delete
                            </button>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
  };

  if (isGroupCallActive && isGroup) {
    return <GroupCall groupId={receiver.id} onLeave={() => setIsGroupCallActive(false)} />;
  }

  const isCallOngoing = activeCallersCount > 0;

  return (
    <div className="flex flex-col h-screen bg-[#EFE7DD] dark:bg-gray-950 fixed inset-0 z-[60] transition-colors font-sans max-w-screen-2xl mx-auto border-x border-border/10">
      {/* Header */}
      <div className="bg-white dark:bg-gray-900 px-1 sm:px-2 py-2 flex items-center justify-between shadow-sm border-b border-border/10 shrink-0 z-20 w-full">
        <div className="flex items-center gap-1 min-w-0 flex-1">
            <Button variant="ghost" size="icon" onClick={onBack} className="rounded-full text-foreground shrink-0"><ArrowLeft size={22} /></Button>
            <div className="flex items-center gap-2 sm:gap-3 cursor-pointer ml-0 sm:ml-1 min-w-0" onClick={() => !isGroup && onViewProfile && onViewProfile(receiver.id)}>
                <div className="relative shrink-0">
                    <Avatar className={`h-9 w-9 sm:h-10 sm:w-10 border border-border/20 ${isGroup ? 'rounded-xl' : ''}`}>
                        <AvatarImage src={receiver.avatar} className="object-cover" />
                        <AvatarFallback>{receiver.name[0]}</AvatarFallback>
                    </Avatar>
                    {!isGroup && isActive && <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 border-2 border-white dark:border-gray-900 rounded-full"></div>}
                </div>
                <div className="min-w-0 pr-1">
                    <h3 className="font-semibold text-sm sm:text-base text-foreground leading-tight truncate">{receiver.name}</h3>
                    {isGroup ? (
                        <span className="text-[10px] sm:text-xs text-muted-foreground flex items-center gap-1 truncate">
                            {isCallOngoing ? <span className="text-red-500 font-bold animate-pulse flex items-center gap-1">● Live ({activeCallersCount})</span> : 'tap for info'}
                        </span>
                    ) : (
                        <span className={`text-[10px] sm:text-xs truncate ${isActive ? 'text-green-600 font-medium' : 'text-muted-foreground'}`}>{isActive ? 'Online' : 'Offline'}</span>
                    )}
                </div>
            </div>
        </div>
        
        {/* Call Buttons - shrink-0 added so they don't get pushed out */}
        <div className="flex items-center gap-1 pr-1 text-primary shrink-0">
            {isGroup ? (
                <Button 
                    variant={isCallOngoing ? "default" : "ghost"} 
                    size={isCallOngoing ? "sm" : "icon"} 
                    onClick={() => setIsGroupCallActive(true)} 
                    className={`rounded-full transition-all ${isCallOngoing ? 'bg-green-600 hover:bg-green-700 text-white animate-pulse px-3 sm:px-4' : ''}`}
                >
                    {isCallOngoing ? (
                        <span className="flex items-center gap-1 sm:gap-2 font-bold text-xs sm:text-sm">Join <Video size={16} /></span>
                    ) : (
                        <Video size={22} />
                    )}
                </Button>
            ) : (
                <>
                    <Button variant="ghost" size="icon" onClick={() => onStartCall && onStartCall(false)} className="rounded-full shrink-0"><Phone size={20} className="sm:w-6 sm:h-6"/></Button>
                    <Button variant="ghost" size="icon" onClick={() => onStartCall && onStartCall(true)} className="rounded-full shrink-0"><Video size={22} className="sm:w-6 sm:h-6"/></Button>
                </>
            )}
        </div>
      </div>

      {/* Messages Area */}
      <div 
        className="flex-1 overflow-y-auto p-2 sm:p-4 bg-[url('https://user-images.githubusercontent.com/15075759/28719144-86dc0f70-73b1-11e7-911d-60d70fcded21.png')] dark:bg-none bg-repeat bg-center w-full"
        onClick={() => {setShowEmoji(false); setActiveMenuId(null);}}
      >
        <div className="space-y-1 max-w-4xl mx-auto">
            {messages.map((msg, idx) => <React.Fragment key={idx}>{renderMessageContent(msg, msg.sender_id === user?.id, idx)}</React.Fragment>)}
            <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input Area - THIS IS WHERE THE MAIN FIX IS */}
      <div className="p-1 sm:p-2 bg-gray-50 dark:bg-gray-900 border-t border-border/20 shrink-0 relative flex flex-col gap-2 w-full max-w-4xl mx-auto">
        {replyingTo && (
            <div className="mx-2 p-2 bg-white dark:bg-gray-800 rounded-lg border-l-4 border-primary shadow-sm flex justify-between items-center animate-slide-up">
                <div className="flex-1 overflow-hidden min-w-0">
                    <p className="text-xs font-bold text-primary mb-0.5">Replying to message</p>
                    <p className="text-sm text-foreground truncate">{replyingTo.content || 'Attachment'}</p>
                </div>
                <button onClick={() => setReplyingTo(null)} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full shrink-0">
                    <X size={16} />
                </button>
            </div>
        )}

        {imagePreview && (
            <div className="absolute bottom-20 left-2 sm:left-4 bg-white dark:bg-gray-800 p-2 rounded-xl shadow-lg border border-border z-10 animate-slide-up">
                <img src={imagePreview} className="h-20 sm:h-24 w-auto rounded-lg object-cover" />
                <button onClick={() => {setSelectedImage(null); setImagePreview(null);}} className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 shadow-md hover:bg-red-600 transition"><X size={12}/></button>
            </div>
        )}
        
        {showEmoji && <div className="absolute bottom-16 sm:bottom-20 left-1 sm:left-2 z-50 shadow-xl rounded-2xl overflow-hidden animate-fade-in"><EmojiPicker onEmojiClick={(e) => setNewMessage(prev => prev + e.emoji)} height={300} width={280} /></div>}

        <div className="flex items-end gap-1 sm:gap-2 w-full px-1">
            {/* min-w-0 added to flex-1 container so it doesn't push the send button out */}
            <div className="flex-1 min-w-0 bg-white dark:bg-gray-800 rounded-[24px] border border-border/10 shadow-sm flex items-center px-1 py-1">
                <Button type="button" variant="ghost" size="icon" onClick={() => setShowEmoji(!showEmoji)} className="text-gray-500 hover:text-yellow-500 rounded-full h-9 w-9 sm:h-10 sm:w-10 shrink-0">
                    <Smile size={20} className="sm:w-6 sm:h-6" />
                </Button>
                
                <input 
                    value={newMessage} 
                    onChange={(e) => setNewMessage(e.target.value)} 
                    placeholder={isRecording ? `Recording... ${Math.floor(recordingDuration / 60)}:${(recordingDuration % 60).toString().padStart(2, '0')}` : "Message"} 
                    className={`flex-1 min-w-0 bg-transparent px-1 sm:px-2 py-2 sm:py-3 focus:outline-none text-[14px] sm:text-[15px] text-foreground placeholder:text-muted-foreground ${isRecording ? 'text-red-500 font-bold animate-pulse' : ''}`} 
                    disabled={isRecording}
                    onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) handleSendMessage(e); }}
                />

                <Button type="button" variant="ghost" size="icon" onClick={() => fileInputRef.current?.click()} className="text-gray-500 hover:text-green-500 rounded-full h-9 w-9 sm:h-10 sm:w-10 shrink-0 -mr-1">
                    <ImageIcon size={20} strokeWidth={2} className="sm:w-6 sm:h-6" />
                </Button>
                <input type="file" ref={fileInputRef} hidden accept="image/*" onChange={handleImageSelect} />
            </div>

            {/* shrink-0 added to the Send/Mic button wrapper so it always stays on screen */}
            <div className="pb-0.5 sm:pb-1 shrink-0">
                {newMessage.trim() || selectedImage ? (
                    <Button onClick={handleSendMessage} disabled={sending} className="rounded-full w-10 h-10 sm:w-11 sm:h-11 p-0 bg-primary hover:bg-primary/90 text-primary-foreground shadow-md transition-all active:scale-95 flex items-center justify-center">
                        {sending ? <Loader2 size={18} className="animate-spin"/> : <Send size={18} className="ml-0.5 sm:w-5 sm:h-5"/>}
                    </Button>
                ) : (
                    <Button 
                        type="button" 
                        onClick={toggleRecording} 
                        className={`rounded-full w-10 h-10 sm:w-11 sm:h-11 p-0 shadow-md transition-all duration-300 flex items-center justify-center ${isRecording ? 'bg-red-500 scale-110 animate-pulse ring-4 ring-red-200' : 'bg-primary hover:bg-primary/90 text-primary-foreground'}`}
                    >
                        {isRecording ? <StopCircle size={18} className="text-white sm:w-5 sm:h-5"/> : <Mic size={18} className="text-white sm:w-5 sm:h-5"/>}
                    </Button>
                )}
            </div>
        </div>
      </div>

      {/* Full Screen Image Viewer */}
      {viewImage && (
        <div className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center animate-fade-in" onClick={() => setViewImage(null)}>
            <img src={viewImage} className="max-w-full max-h-full object-contain" />
            <button className="absolute top-4 right-4 text-white p-2 bg-white/10 rounded-full hover:bg-white/20">
                <X size={24} />
            </button>
            <a href={viewImage} download target="_blank" onClick={(e) => e.stopPropagation()} className="absolute bottom-8 right-8 text-white p-3 bg-white/10 rounded-full hover:bg-white/20 backdrop-blur-md">
                <Download size={24} />
            </a>
        </div>
      )}
    </div>
  );
};

export default ChatRoomScreen;
