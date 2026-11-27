import React, { useEffect, useState } from 'react';
import { X, Heart, MessageCircle, UserPlus, Loader2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { formatDistanceToNow } from 'date-fns';

interface NotificationsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate?: (type: 'profile' | 'post', id: string) => void;
}

const NotificationsModal: React.FC<NotificationsModalProps> = ({ isOpen, onClose, onNavigate }) => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen && user) fetchNotifications();
  }, [isOpen, user]);

  const fetchNotifications = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('notifications')
      .select('*, sender:sender_id(name, avatar)')
      .eq('user_id', user?.id)
      .order('created_at', { ascending: false });
    
    if (!error && data) {
      // ✅ ৭ দিনের লজিক: সাধারণ নোটিফিকেশন ৭ দিন পর ফিল্টার হয়ে যাবে, 
      // কিন্তু ফ্রেন্ড রিকোয়েস্ট যতদিন Accept/Delete না হবে ততদিন থাকবে।
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      
      const filteredData = data.filter(n => {
        if (n.type === 'friend_request') return true; // ফ্রেন্ড রিকোয়েস্ট সবসময় দেখাবে
        return new Date(n.created_at) >= sevenDaysAgo; // বাকিগুলো ৭ দিন পর হাইড হবে
      });

      setNotifications(filteredData);
    }
    setLoading(false);
  };

  const handleAcceptRequest = async (senderId: string, notifId: string) => {
    await supabase.from('friendships').update({ status: 'accepted' }).eq('requester_id', senderId).eq('receiver_id', user?.id);
    await supabase.from('notifications').delete().eq('id', notifId);
    setNotifications(prev => prev.filter(n => n.id !== notifId));
    alert("Friend request accepted!");
  };

  const handleDeleteRequest = async (senderId: string, notifId: string) => {
    await supabase.from('friendships').delete().eq('requester_id', senderId).eq('receiver_id', user?.id);
    await supabase.from('notifications').delete().eq('id', notifId);
    setNotifications(prev => prev.filter(n => n.id !== notifId));
  };

  const handleNotificationClick = (n: any) => {
    if (n.type === 'friend_request') return;
    onClose();
    if (onNavigate) {
        onNavigate('profile', n.sender_id);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex justify-end bg-black/20 backdrop-blur-sm animate-fade-in">
      <div className="bg-white dark:bg-gray-800 w-full sm:w-[400px] h-full shadow-2xl flex flex-col transition-colors">
        <div className="p-4 border-b dark:border-gray-700 flex justify-between items-center bg-white dark:bg-gray-800 sticky top-0 z-10">
          <h2 className="text-xl font-bold dark:text-white">Notifications</h2>
          <button onClick={onClose}><X className="dark:text-white"/></button>
        </div>

        <div className="flex-1 overflow-y-auto p-2">
          {loading ? <div className="flex justify-center mt-10"><Loader2 className="animate-spin text-primary"/></div> : 
           notifications.length === 0 ? <div className="text-center mt-20 text-gray-500">No notifications.</div> : 
           notifications.map((n) => (
              <div key={n.id} onClick={() => handleNotificationClick(n)} className="flex flex-col gap-2 p-3 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-xl transition-colors mb-1 cursor-pointer">
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <img src={n.sender?.avatar} className="w-12 h-12 rounded-full border object-cover" />
                    {/* ✅ Updated icon background colors */}
                    <div className={`absolute -bottom-1 -right-1 p-1 rounded-full border-2 border-white dark:border-gray-800 text-white ${n.type === 'like' ? 'bg-red-500' : n.type === 'comment' ? 'bg-blue-500' : 'bg-primary'}`}>
                      {n.type === 'like' ? <Heart size={10} fill="white"/> : n.type === 'comment' ? <MessageCircle size={10} fill="white"/> : <UserPlus size={10}/>}
                    </div>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-gray-800 dark:text-gray-200">
                      <span className="font-bold">{n.sender?.name}</span> {n.type === 'like' ? 'liked your post' : n.type === 'friend_request' ? 'sent you a request' : 'commented'}
                    </p>
                    <span className="text-xs text-gray-400">{formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}</span>
                  </div>
                </div>
                {/* Action Buttons for Request */}
                {n.type === 'friend_request' && (
                  <div className="flex gap-2 ml-14">
                    {/* ✅ Updated buttons to primary theme color */}
                    <button onClick={(e) => {e.stopPropagation(); handleAcceptRequest(n.sender_id, n.id)}} className="flex-1 bg-primary text-primary-foreground py-1.5 rounded-lg text-sm font-bold hover:bg-primary/90 transition-colors shadow-sm">Confirm</button>
                    <button onClick={(e) => {e.stopPropagation(); handleDeleteRequest(n.sender_id, n.id)}} className="flex-1 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200 py-1.5 rounded-lg text-sm font-bold hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors shadow-sm">Delete</button>
                  </div>
                )}
              </div>
           ))}
        </div>
      </div>
    </div>
  );
};

export default NotificationsModal;
