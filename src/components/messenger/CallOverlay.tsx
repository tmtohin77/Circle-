import React, { useEffect, useRef, useState } from 'react';
import { PhoneOff, Mic, MicOff, Video, VideoOff } from 'lucide-react';
import { Avatar, AvatarFallback } from '../ui/avatar';

interface CallOverlayProps {
  stream: MediaStream | null;
  remoteStream: MediaStream | null;
  onEndCall: () => void;
  isVideo: boolean;
  callerName: string;
}

const CallOverlay: React.FC<CallOverlayProps> = ({ stream, remoteStream, onEndCall, isVideo, callerName }) => {
  const myVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);

  useEffect(() => {
    if (myVideoRef.current && stream) myVideoRef.current.srcObject = stream;
    if (remoteVideoRef.current && remoteStream) remoteVideoRef.current.srcObject = remoteStream;
  }, [stream, remoteStream]);

  const toggleMute = () => {
    if (stream) {
      stream.getAudioTracks().forEach(track => track.enabled = !track.enabled);
      setIsMuted(!isMuted);
    }
  };

  const toggleCamera = () => {
    if (stream) {
      stream.getVideoTracks().forEach(track => track.enabled = !track.enabled);
      setIsCameraOff(!isCameraOff);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-gray-900 flex flex-col animate-fade-in">
      {/* Remote Video (Full Screen) - Not Mirrored */}
      <div className="flex-1 relative overflow-hidden bg-black">
        {remoteStream ? (
          <video ref={remoteVideoRef} autoPlay playsInline className="w-full h-full object-cover" />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center flex-col gap-6 bg-gradient-to-b from-gray-800 to-gray-950">
            <div className="relative">
                {/* ✅ Updated to Primary Theme Ring and Background */}
                <Avatar className="w-32 h-32 border-4 border-white/10 ring-4 ring-primary/30 animate-pulse">
                    <AvatarFallback className="text-4xl bg-primary text-primary-foreground">{callerName[0]}</AvatarFallback>
                </Avatar>
            </div>
            <div className="text-center">
                <h2 className="text-2xl font-bold text-white mb-2">{callerName}</h2>
                <p className="text-blue-200 animate-pulse font-medium">Connecting...</p>
            </div>
          </div>
        )}

        {/* My Video (Small Overlay) - ✅ Responsive sizing and Mirrored */}
        {isVideo && (
          <div className="absolute top-3 right-3 sm:top-4 sm:right-4 w-28 h-40 sm:w-32 sm:h-48 bg-black/50 backdrop-blur-md rounded-2xl overflow-hidden shadow-2xl border border-white/20 transition-all hover:scale-105">
            <video 
                ref={myVideoRef} 
                autoPlay 
                playsInline 
                muted 
                className={`w-full h-full object-cover scale-x-[-1] ${isCameraOff ? 'hidden' : ''}`} 
            />
            {isCameraOff && <div className="w-full h-full flex items-center justify-center text-white text-xs bg-gray-800">Camera Off</div>}
          </div>
        )}
      </div>

      {/* Controls - ✅ Responsive padding and gap for small screens */}
      <div className="absolute bottom-6 sm:bottom-10 left-0 right-0 flex justify-center z-50 px-4">
        <div className="bg-black/40 backdrop-blur-xl px-4 sm:px-8 py-3 sm:py-4 rounded-full sm:rounded-3xl flex gap-4 sm:gap-6 border border-white/10 shadow-2xl items-center">
            <button onClick={toggleMute} className={`p-3 sm:p-4 rounded-full transition-all active:scale-95 ${isMuted ? 'bg-white text-black' : 'bg-gray-800/80 text-white hover:bg-gray-700'}`}>
              {isMuted ? <MicOff size={20} className="sm:w-6 sm:h-6" /> : <Mic size={20} className="sm:w-6 sm:h-6" />}
            </button>
            
            <button onClick={onEndCall} className="p-3 sm:p-4 bg-red-600 rounded-full text-white hover:bg-red-700 shadow-lg shadow-red-600/30 scale-110 active:scale-95 transition-all">
              <PhoneOff size={24} className="sm:w-7 sm:h-7" />
            </button>

            {isVideo && (
            <button onClick={toggleCamera} className={`p-3 sm:p-4 rounded-full transition-all active:scale-95 ${isCameraOff ? 'bg-white text-black' : 'bg-gray-800/80 text-white hover:bg-gray-700'}`}>
                {isCameraOff ? <VideoOff size={20} className="sm:w-6 sm:h-6" /> : <Video size={20} className="sm:w-6 sm:h-6" />}
            </button>
            )}
        </div>
      </div>
    </div>
  );
};

export default CallOverlay;
