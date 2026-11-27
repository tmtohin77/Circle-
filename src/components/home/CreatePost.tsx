import React, { useState, useRef } from 'react';
import { Image, Send, Loader2, X, Video, Smile } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { Card, CardContent } from '../ui/card';
import { Button } from '../ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { Textarea } from '../ui/textarea';

interface CreatePostProps {
  onPostCreated: () => void;
}

const CreatePost: React.FC<CreatePostProps> = ({ onPostCreated }) => {
  const { user } = useAuth();
  const [content, setContent] = useState('');
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaType, setMediaType] = useState<'image' | 'video' | null>(null);
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const type = file.type.startsWith('video/') ? 'video' : 'image';
      setMediaFile(file);
      setMediaType(type);
    }
  };

  const handleSubmit = async () => {
    if (!content.trim() && !mediaFile) return;
    setLoading(true);

    try {
      let mediaUrl = null;
      if (mediaFile) {
        const fileExt = mediaFile.name.split('.').pop();
        const fileName = `${mediaType}_${Date.now()}_${Math.random()}.${fileExt}`;
        const { error: uploadError } = await supabase.storage.from('post_images').upload(fileName, mediaFile);
        
        if (uploadError) throw uploadError;
        
        const { data } = supabase.storage.from('post_images').getPublicUrl(fileName);
        mediaUrl = data.publicUrl;
      }

      const { error: dbError } = await supabase.from('posts').insert({
          user_id: user?.id,
          content: content,
          image_url: mediaUrl
        });

      if (dbError) throw dbError;

      setContent('');
      setMediaFile(null);
      setMediaType(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      onPostCreated();

    } catch (error) { console.error(error); alert('Failed to post. Check internet.'); } 
    finally { setLoading(false); }
  };

  return (
    <Card className="mb-6 border-none shadow-md bg-white dark:bg-gray-800 overflow-hidden">
      <CardContent className="p-3 sm:p-4">
        <div className="flex gap-2 sm:gap-4">
          {/* shrink-0 যোগ করা হয়েছে যাতে অ্যাভাটার চেপে না যায় */}
          <Avatar className="w-9 h-9 sm:w-10 sm:h-10 shrink-0">
            <AvatarImage src={user?.avatar} />
            <AvatarFallback>{user?.name?.substring(0, 2)}</AvatarFallback>
          </Avatar>
          
          {/* min-w-0 যোগ করা হয়েছে যাতে লেখা বের হয়ে না যায় */}
          <div className="flex-1 space-y-3 min-w-0">
            <Textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={`What's on your mind, ${user?.name}?`}
              className="bg-gray-50 dark:bg-gray-900 border-none resize-none focus-visible:ring-1 min-h-[60px] sm:min-h-[80px] text-sm sm:text-base"
            />
            
            {mediaFile && (
                <div className="relative rounded-xl overflow-hidden bg-gray-100 dark:bg-gray-900 border border-border/50">
                    {mediaType === 'video' ? (
                        <video src={URL.createObjectURL(mediaFile)} controls className="w-full max-h-60 object-contain" />
                    ) : (
                        <img src={URL.createObjectURL(mediaFile)} alt="Preview" className="w-full max-h-60 object-contain" />
                    )}
                    <button onClick={() => { setMediaFile(null); setMediaType(null); }} className="absolute top-2 right-2 bg-black/60 text-white p-1 rounded-full hover:bg-black/80 transition">
                        <X size={16} />
                    </button>
                </div>
            )}

            {/* flex-wrap ব্যবহার করা হয়েছে যাতে ছোট স্ক্রিনে বাটন নিচে নেমে যায়, তবে এখন লেখা হাইড করে দিয়েছি */}
            <div className="flex justify-between items-center pt-2 border-t border-gray-100 dark:border-gray-700 gap-1">
                
                {/* মোবাইলে শুধু আইকন দেখাবে, ডেক্সটপে লেখা সহ দেখাবে */}
                <div className="flex gap-1 sm:gap-2">
                    <Button variant="ghost" size="sm" onClick={() => fileInputRef.current?.click()} className="text-gray-500 hover:text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 px-2 sm:px-3">
                        <Image size={18} className="sm:mr-2" /> <span className="hidden sm:inline">Photo</span>
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => fileInputRef.current?.click()} className="text-gray-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 px-2 sm:px-3">
                        <Video size={18} className="sm:mr-2" /> <span className="hidden sm:inline">Video</span>
                    </Button>
                    <Button variant="ghost" size="sm" className="hidden sm:flex text-gray-500 hover:text-yellow-600 hover:bg-yellow-50 dark:hover:bg-yellow-900/20">
                        <Smile size={18} className="mr-2" /> Feeling
                    </Button>
                </div>

                <input type="file" ref={fileInputRef} onChange={handleFileSelect} className="hidden" accept="image/*,video/*" />

                {/* Post Button with Theme Color & shrink-0 */}
                <Button 
                    onClick={handleSubmit} 
                    disabled={loading || (!content && !mediaFile)} 
                    className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-full px-4 sm:px-6 shrink-0 h-9 sm:h-10 text-sm sm:text-base"
                >
                    {loading ? <Loader2 size={18} className="animate-spin" /> : <><Send size={16} className="sm:mr-2" /> <span className="hidden sm:inline">Post</span></>}
                </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default CreatePost;
