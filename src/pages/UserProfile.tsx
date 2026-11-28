import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { ArrowLeft, MessageCircle, UserPlus, UserCheck, Lock } from 'lucide-react';
import PostCard from '../components/ui/PostCard';
import { Button } from '../components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '../components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../components/ui/dialog';
import { Loader2 } from 'lucide-react';

const UserProfile: React.FC<{ userId: string, onBack: () => void, onMessage: (u: any) => void }> = ({ userId, onBack, onMessage }) => {
  const { user } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [posts, setPosts] = useState<any[]>([]);
  const [friendStatus, setFriendStatus] = useState<'none' | 'pending' | 'accepted' | 'sent'>('none');
  const [loading, setLoading] = useState(true);
  const [friendCount, setFriendCount] = useState(0);
  const [showUnfriendModal, setShowUnfriendModal] = useState(false);

  useEffect(() => {
    fetchData();
  }, [userId]);

  const fetchData = async () => {
    const { data: userData } = await supabase.from('users').select('*').eq('id', userId).single();
    if (userData) setProfile(userData);

    const { data: sent } = await supabase.from('friendships').select('*').eq('requester_id', user?.id).eq('receiver_id', userId).maybeSingle();
    const { data: received } = await supabase.from('friendships').select('*').eq('requester_id', userId).eq('receiver_id', user?.id).maybeSingle();

    if (sent) setFriendStatus(sent.status === 'accepted' ? 'accepted' : 'sent');
    else if (received) setFriendStatus(received.status === 'accepted' ? 'accepted' : 'pending');
    else setFriendStatus('none');

    const { count } = await supabase.from('friendships').select('*', { count: 'exact', head: true })
        .or(`requester_id.eq.${userId},receiver_id.eq.${userId}`)
        .eq('status', 'accepted');
    setFriendCount(count || 0);

    if (sent?.status === 'accepted' || received?.status === 'accepted' || userId === user?.id) {
        const { data: postData } = await supabase.from('posts').select('*, users(*), original_post:original_post_id(*)').eq('user_id', userId).order('created_at', { ascending: false });
        if (postData) setPosts(postData);
    } else {
        setPosts([]);
    }
    setLoading(false);
  };

  const sendRequest = async () => {
    await supabase.from('friendships').insert({ requester_id: user?.id, receiver_id: userId, status: 'pending' });
    setFriendStatus('sent');
  };

  const handleUnfriend = async () => {
    await supabase.from('friendships').delete()
      .or(`and(requester_id.eq.${user?.id},receiver_id.eq.${userId}),and(requester_id.eq.${userId},receiver_id.eq.${user?.id})`);
    setFriendStatus('none');
    setPosts([]);
    setShowUnfriendModal(false);
  };

  const handleAccept = async () => {
    await supabase.from('friendships').update({ status: 'accepted' }).eq('requester_id', userId).eq('receiver_id', user?.id);
    setFriendStatus('accepted');
    fetchData();
  };

  if (loading) return <div className="flex justify-center mt-20"><Loader2 className="animate-spin text-primary w-8 h-8"/></div>;
  if (!profile) return <div className="text-center mt-20 text-muted-foreground">User not found.</div>;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 pb-20 animate-slide-up">
        {/* Cover & Header Section */}
        <div className="bg-white dark:bg-gray-800 shadow-sm relative w-full">
            
            {/* Cover Photo */}
            <div className="h-48 sm:h-64 md:h-72 lg:h-80 w-full bg-gray-300 dark:bg-gray-700 relative overflow-hidden group">
                {profile.cover_photo ? (
                    <img src={profile.cover_photo} className="w-full h-full object-cover object-center animate-fade-in" />
                ) : (
                    <div className="w-full h-full bg-gradient-to-r from-primary to-blue-950"></div>
                )}
                <Button variant="ghost" size="icon" onClick={onBack} className="absolute top-4 left-4 bg-black/20 backdrop-blur-md text-white rounded-full hover:bg-black/40 z-20">
                    <ArrowLeft size={20}/>
                </Button>
            </div>
            
            {/* ✅ Fixed Layout: Avatar Absolute & Text with Padding */}
            <div className="max-w-3xl mx-auto px-4 sm:px-6 w-full relative pb-6">
                
                {/* Avatar */}
                <div className="absolute -top-16 md:-top-20 left-1/2 md:left-6 transform -translate-x-1/2 md:translate-x-0 z-10">
                    <Avatar className="w-32 h-32 md:w-36 md:h-36 border-4 border-white dark:border-gray-800 shadow-xl bg-white dark:bg-gray-800">
                        <AvatarImage src={profile.avatar} className="object-cover" />
                        <AvatarFallback className="text-2xl">{profile.name[0]}</AvatarFallback>
                    </Avatar>
                </div>

                {/* Name & Action Buttons */}
                <div className="pt-20 md:pt-16 md:pl-44 flex flex-col md:flex-row items-center md:items-end justify-between gap-4">
                    <div className="text-center md:text-left">
                        <h1 className="text-2xl md:text-3xl font-bold text-foreground">{profile.name}</h1>
                        <p className="text-muted-foreground text-sm mt-1">@{profile.email.split('@')[0]}</p>
                    </div>

                    <div className="flex flex-wrap justify-center md:justify-end gap-2 mb-1">
                        {friendStatus === 'accepted' ? (
                            <>
                                <Button onClick={() => onMessage(profile)} className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground rounded-full px-6">
                                    <MessageCircle size={18} /> Message
                                </Button>
                                <Button variant="outline" size="icon" onClick={() => setShowUnfriendModal(true)} className="text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-full border-border/50">
                                    <UserCheck size={20} />
                                </Button>
                            </>
                        ) : friendStatus === 'sent' ? (
                            <Button disabled variant="secondary" className="gap-2 rounded-full px-6">
                                <UserPlus size={18}/> Request Sent
                            </Button>
                        ) : friendStatus === 'pending' ? (
                            <Button onClick={handleAccept} className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground rounded-full px-6">
                                <UserCheck size={18} /> Confirm Request
                            </Button>
                        ) : (
                            <Button onClick={sendRequest} className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground rounded-full px-6">
                                <UserPlus size={18} /> Add Friend
                            </Button>
                        )}
                    </div>
                </div>

                {/* Bio & Stats */}
                <div className="mt-4 md:pl-44 text-center md:text-left">
                    {profile.bio && <p className="text-sm text-foreground/80 mb-4 max-w-2xl mx-auto md:mx-0 leading-relaxed">{profile.bio}</p>}
                    <div className="inline-flex gap-2 px-4 py-1.5 bg-gray-100 dark:bg-gray-700/50 rounded-full text-sm font-medium text-foreground">
                        <span className="font-bold">{friendCount}</span> Friends
                    </div>
                </div>
            </div>
        </div>

        {/* Posts Section */}
        <div className="p-4 max-w-xl mx-auto space-y-4 w-full">
            {friendStatus !== 'accepted' && userId !== user?.id ? (
                <div className="flex flex-col items-center justify-center p-12 bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-dashed border-gray-300 dark:border-gray-700 text-center">
                    <div className="bg-primary/10 p-4 rounded-full mb-4">
                        <Lock size={32} className="text-primary" />
                    </div>
                    <h3 className="font-bold text-lg text-foreground">This account is private</h3>
                    <p className="text-muted-foreground text-sm mt-1">Add friend to see their posts and stories.</p>
                </div>
            ) : posts.length === 0 ? (
                <div className="text-center py-16 bg-white dark:bg-gray-800 rounded-2xl border border-dashed border-gray-300 dark:border-gray-700">
                    <p className="text-muted-foreground">No posts available.</p>
                </div>
            ) : (
                posts.map(post => <PostCard key={post.id} post={post} onCommentClick={()=>{}} />)
            )}
        </div>

        {/* Unfriend Modal */}
        <Dialog open={showUnfriendModal} onOpenChange={setShowUnfriendModal}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Unfriend {profile.name}?</DialogTitle>
                </DialogHeader>
                <p className="text-sm text-muted-foreground">Are you sure? You won't be able to message or see their posts anymore.</p>
                <DialogFooter className="gap-2 mt-4">
                    <Button variant="outline" onClick={() => setShowUnfriendModal(false)}>Cancel</Button>
                    <Button variant="destructive" onClick={handleUnfriend}>Unfriend</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    </div>
  );
};

export default UserProfile;
