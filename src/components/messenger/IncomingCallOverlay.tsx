import React from 'react';
import { Phone, Video, X } from 'lucide-react';
import { Avatar, AvatarFallback } from '../ui/avatar';

interface IncomingCallProps {
  callerName: string;
  isVideo: boolean;
  onAccept: () => void;
  onReject: () => void;
}

const IncomingCallOverlay: React.FC<IncomingCallProps> = ({ callerName, isVideo, onAccept, onReject }) => {
  return (
    <div className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-md flex flex-col items-center justify-center text-white animate-fade-in p-4">
      
      <div className="relative mb-8">
        {/* ✅ Updated Glow to Primary (Dark Blue) */}
        <div className="absolute inset-0 bg-primary blur-3xl opacity-30 rounded-full animate-pulse"></div>
        
        {/* ✅ Updated Ring to Primary */}
        <Avatar className="w-28 h-28 sm:w-32 sm:h-32 border-4 border-white/10 ring-4 ring-primary/50 relative z-10 shadow-2xl">
            <AvatarFallback className="text-4xl sm:text-5xl bg-gradient-to-br from-primary to-blue-950 text-white font-bold">
                {callerName ? callerName[0].toUpperCase() : 'U'}
            </AvatarFallback>
        </Avatar>
      </div>
      
      {/* Responsive text and truncation for long names */}
      <h2 className="text-2xl sm:text-3xl font-bold mb-2 text-center truncate w-full max-w-[80vw]">{callerName}</h2>
      <p className="text-gray-300 mb-12 sm:mb-16 flex items-center gap-2 text-sm sm:text-base">
        {isVideo ? <Video size={18} /> : <Phone size={18} />} 
        Incoming {isVideo ? 'Video' : 'Audio'} Call...
      </p>

      {/* ✅ Responsive gap and button sizes */}
      <div className="flex gap-10 sm:gap-20 items-center">
        <div className="flex flex-col items-center gap-3 group">
            <button onClick={onReject} className="w-16 h-16 sm:w-20 sm:h-20 bg-red-500 rounded-full flex items-center justify-center shadow-lg shadow-red-500/40 group-hover:scale-110 transition-transform active:scale-95">
                <X size={28} className="sm:w-9 sm:h-9" />
            </button>
            <span className="text-xs sm:text-sm font-medium opacity-80 group-hover:opacity-100 transition-opacity">Decline</span>
        </div>

        <div className="flex flex-col items-center gap-3 group">
            <button onClick={onAccept} className="w-16 h-16 sm:w-20 sm:h-20 bg-green-500 rounded-full flex items-center justify-center shadow-lg shadow-green-500/40 group-hover:scale-110 transition-transform animate-bounce">
                {isVideo ? <Video size={24} className="sm:w-8 sm:h-8" /> : <Phone size={24} className="sm:w-8 sm:h-8" />}
            </button>
            <span className="text-xs sm:text-sm font-medium opacity-80 group-hover:opacity-100 transition-opacity">Accept</span>
        </div>
      </div>
    </div>
  );
};

export default IncomingCallOverlay;
