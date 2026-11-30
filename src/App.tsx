import React, { useState, useEffect, useRef } from 'react';
import { supabase } from './lib/supabase';
import { AuthProvider, useAuth } from './context/AuthContext';
import LoginScreen from './components/auth/LoginScreen';
import RegisterScreen from './components/auth/RegisterScreen';
import HomeScreen from './pages/Home';
import ProfileScreen from './pages/Profile';
import UserProfile from './pages/UserProfile';
import MenuScreen from './components/menu/MenuScreen';
import SearchScreen from './components/shared/SearchScreen';
import SettingsScreen from './pages/SettingsScreen';
import FriendsScreen from './components/friends/FriendsScreen';
import ChatListScreen from './components/messenger/ChatListScreen';
import ChatRoomScreen from './components/messenger/ChatRoomScreen';
import CallOverlay from './components/messenger/CallOverlay';
import IncomingCallOverlay from './components/messenger/IncomingCallOverlay';
import TermsScreen from './pages/TermsScreen';
import PrivacyScreen from './pages/PrivacyScreen';
import { appLogo } from './data/mockData';
import { Home, Search, User, Menu, Users } from 'lucide-react';
import { playSound } from './lib/sounds';

const WelcomeScreen = ({ onLogin, onRegister }: any) => (
  <div className="min-h-screen bg-gradient-to-br from-primary to-blue-950 flex flex-col items-center justify-center p-6 text-white text-center animate-fade-in">
    <div className="w-24 h-24 mb-8 animate-bounce-slow shadow-2xl rounded-[2rem] overflow-hidden border border-white/20">
      <img src={appLogo} alt="Circle Logo" className="w-full h-full object-cover" />
    </div>
    <h1 className="text-4xl font-bold mb-2">Circle</h1>
    <div className="w-full max-w-xs space-y-4">
      <button onClick={onLogin} className="w-full py-4 bg-white text-primary font-bold rounded-xl shadow-lg active:scale-95 transition-all">Log In</button>
      <button onClick={onRegister} className="w-full py-4 bg-primary/30 backdrop-blur-md border border-white/30 font-bold rounded-xl active:scale-95 transition-all">Create Account</button>
    </div>
  </div>
);

const AppContent = () => {
  const { user, loading, peer } = useAuth();
  const [authView, setAuthView] = useState<'welcome' | 'login' | 'register'>('welcome');
  const [appView, setAppView] = useState<'home' | 'search' | 'profile' | 'menu' | 'chat' | 'friends' | 'settings' | 'terms' | 'privacy'>('home');
  const [selectedChatUser, setSelectedChatUser] = useState<any>(null);
  const [viewProfileId, setViewProfileId] = useState<string | null>(null);

  // Call States
  const [incomingCall, setIncomingCall] = useState<any>(null);
  const [activeCall, setActiveCall] = useState<any>(null);
  const [myStream, setMyStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [isVideoCall, setIsVideoCall] = useState(true);
  
  const callStartTime = useRef<number | null>(null);
  const currentCallerId = useRef<string | null>(null);
  const ringtoneRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (!peer) return;
    peer.on('call', (call) => {
      ringtoneRef.current = playSound('incoming');
      setIncomingCall({ call, callerId: call.peer, isVideo: call.metadata?.isVideo, callerName: call.metadata?.callerName || "Unknown" });
      currentCallerId.current = call.peer;
    });
    return () => { peer.off('call'); };
  }, [peer]);

  useEffect(() => {
    if (!user) return;
    const channel = supabase.channel('call_signaling')
      .on('broadcast', { event: 'hangup' }, ({ payload }) => {
        if (payload.to === user.id) endCallLogic(false);
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user]);

  const answerCall = async () => {
    if (ringtoneRef.current) { ringtoneRef.current.pause(); ringtoneRef.current = null; }
    if (!incomingCall) return;
    try {
      // ✅ Applied High-Quality Media Constraints
      const mediaConstraints = {
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: incomingCall.isVideo ? {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          frameRate: { ideal: 30 },
          facingMode: "user"
        } : false
      };

      const stream = await navigator.mediaDevices.getUserMedia(mediaConstraints);
      setMyStream(stream);
      setIsVideoCall(incomingCall.isVideo);
      incomingCall.call.answer(stream);
      callStartTime.current = Date.now();
      currentCallerId.current = incomingCall.callerId;
      incomingCall.call.on('stream', (remoteStream: MediaStream) => setRemoteStream(remoteStream));
      incomingCall.call.on('close', () => endCallLogic(false));
      incomingCall.call.on('error', () => endCallLogic(false));
      setActiveCall(incomingCall.call);
      setIncomingCall(null);
    } catch (err: any) { 
        console.error("Answer Call Error:", err); 
        if (err.name === 'NotFoundError') alert("No camera or microphone found on this device.");
        else if (err.name === 'NotAllowedError') alert("Permission denied. Please allow camera/mic access in settings.");
        else alert(`Failed to answer call: ${err.message}`);
        endCallLogic(true); 
    }
  };

  const startCall = async (receiverId: string, isVideo: boolean) => {
    if (!peer) return alert("Connecting to PeerJS server. Please wait a moment.");
    setIsVideoCall(isVideo);
    ringtoneRef.current = playSound('calling');
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error("Your browser does not support media devices.");
      
      // ✅ Applied High-Quality Media Constraints
      const mediaConstraints = {
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: isVideo ? {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          frameRate: { ideal: 30 },
          facingMode: "user"
        } : false
      };

      const stream = await navigator.mediaDevices.getUserMedia(mediaConstraints);
      setMyStream(stream);
      
      // ✅ Applied SDP Transform for Audio Boost
      const call = peer.call(receiverId, stream, { 
        metadata: { isVideo, callerName: user?.name },
        sdpTransform: (sdp) => {
          return sdp.replace(
            'a=fmtp:111 minptime=10;useinbandfec=1',
            'a=fmtp:111 minptime=10;useinbandfec=1;stereo=1;maxplaybackrate=48000;maxaveragebitrate=128000;sprop-stereo=1'
          );
        }
      });
      
      callStartTime.current = Date.now();
      currentCallerId.current = receiverId;
      call.on('stream', (remoteStream: MediaStream) => {
        if (ringtoneRef.current) { ringtoneRef.current.pause(); ringtoneRef.current = null; }
        setRemoteStream(remoteStream);
      });
      call.on('close', () => endCallLogic(false));
      call.on('error', () => endCallLogic(false));
      setActiveCall(call);
    } catch (err: any) { 
        console.error("Start Call Error:", err); 
        if (ringtoneRef.current) { ringtoneRef.current.pause(); ringtoneRef.current = null; }
        if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') alert("No camera or microphone found. Please check your device hardware.");
        else if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') alert("Camera/Mic permission denied. Please allow access in your browser settings.");
        else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') alert("Camera or Mic is already in use by another app (like WhatsApp or Zoom).");
        else alert(`Call Failed: ${err.message}`);
    }
  };

  const endCallLogic = async (notifyOtherUser = true) => {
    if (ringtoneRef.current) { ringtoneRef.current.pause(); ringtoneRef.current = null; }
    if (notifyOtherUser && currentCallerId.current) {
        await supabase.channel('call_signaling').send({ type: 'broadcast', event: 'hangup', payload: { to: currentCallerId.current } });
    }
    if (activeCall) activeCall.close();
    if (incomingCall && incomingCall.call) incomingCall.call.close();
    if (myStream) myStream.getTracks().forEach(track => { track.stop(); track.enabled = false; });
    setMyStream(null); setRemoteStream(null); setActiveCall(null); setIncomingCall(null);
    if (callStartTime.current && currentCallerId.current && user) {
        const duration = Math.floor((Date.now() - callStartTime.current) / 1000);
        let callType = 'missed';
        if (duration > 0) callType = isVideoCall ? 'video_ended' : 'audio_ended';
        await supabase.from('calls').insert({ caller_id: user.id, receiver_id: currentCallerId.current, type: callType, duration: duration });
        await supabase.from('messages').insert({
            sender_id: user.id, receiver_id: currentCallerId.current,
            content: callType === 'missed' ? 'Missed call' : `Call ended (${Math.floor(duration/60)}m ${duration%60}s)`,
            type: `call_${isVideoCall ? 'video' : 'audio'}`, created_at: new Date().toISOString()
        });
        callStartTime.current = null; currentCallerId.current = null;
    }
  };

  const handleViewProfile = (userId: string) => {
    if (userId === user?.id) setAppView('profile');
    else setViewProfileId(userId);
  };

  if (loading) return <div className="h-screen flex items-center justify-center dark:bg-gray-900"><div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div></div>;

  if (user) {
    if (incomingCall) return <IncomingCallOverlay callerName={incomingCall.callerName} isVideo={incomingCall.isVideo} onAccept={answerCall} onReject={() => { endCallLogic(true); }} />;
    if (activeCall) return <CallOverlay stream={myStream} remoteStream={remoteStream} onEndCall={() => endCallLogic(true)} isVideo={isVideoCall} callerName={selectedChatUser?.name || "User"} />;
    if (selectedChatUser) return <ChatRoomScreen receiver={selectedChatUser} onBack={() => setSelectedChatUser(null)} onViewProfile={(id) => { setSelectedChatUser(null); handleViewProfile(id); }} onStartCall={(video) => startCall(selectedChatUser.id, video)} />;
    if (viewProfileId) return <UserProfile userId={viewProfileId} onBack={() => setViewProfileId(null)} onMessage={(u) => { setViewProfileId(null); setSelectedChatUser(u); }} />;

    return (
      <div className="dark:bg-gray-900 min-h-screen transition-colors duration-300 font-sans">
        {appView === 'home' && <HomeScreen onOpenChat={() => setAppView('chat')} onViewProfile={handleViewProfile} />}
        {appView === 'profile' && <ProfileScreen onBack={() => setAppView('home')} />}
        {appView === 'menu' && <MenuScreen onNavigate={(view) => setAppView(view as any)} onViewProfile={() => setAppView('profile')} />}
        {appView === 'search' && <SearchScreen onViewProfile={handleViewProfile} />}
        {appView === 'friends' && <FriendsScreen onViewProfile={handleViewProfile} />}

        {appView === 'settings' && <SettingsScreen onBack={() => setAppView('menu')} />}
        {appView === 'terms' && <TermsScreen onBack={() => setAppView('menu')} />}
        {appView === 'privacy' && <PrivacyScreen onBack={() => setAppView('menu')} />}

        {appView === 'chat' && (
            <div className="relative h-screen bg-white dark:bg-gray-900">
                <div className="absolute top-4 left-4 z-20">
                    <button onClick={() => setAppView('home')} className="bg-gray-100 dark:bg-gray-800 dark:text-white p-2 rounded-full font-bold text-xs shadow-md hover:bg-gray-200 transition">Back</button>
                </div>
                <ChatListScreen onSelectUser={setSelectedChatUser} onBack={() => setAppView('home')} />
            </div>
        )}

        {appView !== 'chat' && appView !== 'terms' && appView !== 'privacy' && (
            <div className="fixed bottom-0 w-full z-50">
                <div className="fixed bottom-0 w-full bg-white dark:bg-gray-900 border-t border-gray-100 dark:border-gray-800 p-2 pb-3 flex justify-around shadow-lg">
                    <button onClick={() => setAppView('home')} className={`p-2 rounded-xl flex flex-col items-center gap-1 transition-colors ${appView === 'home' ? 'text-primary' : 'text-gray-400'}`}><Home size={24}/><span className="text-[10px] font-bold">Home</span></button>
                    <button onClick={() => setAppView('friends')} className={`p-2 rounded-xl flex flex-col items-center gap-1 transition-colors ${appView === 'friends' ? 'text-primary' : 'text-gray-400'}`}><Users size={24}/><span className="text-[10px] font-bold">Friends</span></button>
                    <button onClick={() => setAppView('search')} className={`p-2 rounded-xl flex flex-col items-center gap-1 transition-colors ${appView === 'search' ? 'text-primary' : 'text-gray-400'}`}><Search size={24}/><span className="text-[10px] font-bold">Search</span></button>
                    <button onClick={() => setAppView('profile')} className={`p-2 rounded-xl flex flex-col items-center gap-1 transition-colors ${appView === 'profile' ? 'text-primary' : 'text-gray-400'}`}><User size={24}/><span className="text-[10px] font-bold">Profile</span></button>
                    <button onClick={() => setAppView('menu')} className={`p-2 rounded-xl flex flex-col items-center gap-1 transition-colors ${appView === 'menu' ? 'text-primary' : 'text-gray-400'}`}><Menu size={24}/><span className="text-[10px] font-bold">Menu</span></button>
                </div>
            </div>
        )}
      </div>
    );
  }

  if (authView === 'login') return <LoginScreen onBack={() => setAuthView('welcome')} onRegisterClick={() => setAuthView('register')} />;
  if (authView === 'register') return <RegisterScreen onBack={() => setAuthView('welcome')} />;
  return <WelcomeScreen onLogin={() => setAuthView('login')} onRegister={() => setAuthView('register')} />;
};

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
