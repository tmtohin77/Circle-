import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { Button } from '../components/ui/button';

const PrivacyScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 pb-20 animate-fade-in">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 p-4 shadow-sm flex items-center gap-3 sticky top-0 z-10 border-b dark:border-gray-700">
        <Button variant="ghost" size="icon" onClick={onBack} className="rounded-full">
            <ArrowLeft size={22} className="dark:text-white"/>
        </Button>
        <h1 className="text-xl font-bold dark:text-white">Privacy Policy</h1>
      </div>

      {/* Content */}
      <div className="max-w-3xl mx-auto p-6 md:p-8 space-y-6 text-gray-700 dark:text-gray-300">
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-foreground">1. Information We Collect</h2>
          <ul className="list-disc pl-5 space-y-2 text-sm leading-relaxed">
            <li><strong>Account Info:</strong> Name, email, age, gender, and profile pictures.</li>
            <li><strong>Content:</strong> Posts, comments, stories, and messages you create.</li>
            <li><strong>Technical Data:</strong> IP address and device info for security and performance.</li>
          </ul>
        </div>

        <div className="space-y-4">
          <h2 className="text-xl font-bold text-foreground">2. How We Use Your Data</h2>
          <ul className="list-disc pl-5 space-y-2 text-sm leading-relaxed">
            <li>To authenticate you and keep your account secure.</li>
            <li>To show you your friends' posts, messages, and stories.</li>
            <li>To maintain app functionality and fix technical issues.</li>
          </ul>
        </div>

        <div className="space-y-4">
          <h2 className="text-xl font-bold text-foreground">3. Third-Party Services</h2>
          <p className="text-sm leading-relaxed">We do not sell your data. We use trusted third-party services to run the app:</p>
          <ul className="list-disc pl-5 space-y-2 text-sm leading-relaxed">
            <li><strong>Supabase:</strong> For database, authentication, and media storage.</li>
            <li><strong>Vercel:</strong> For hosting the application.</li>
            <li><strong>WebRTC/PeerJS:</strong> For voice and video calling.</li>
          </ul>
        </div>

        <div className="space-y-4">
          <h2 className="text-xl font-bold text-foreground">4. Data Security & Retention</h2>
          <ul className="list-disc pl-5 space-y-2 text-sm leading-relaxed">
            <li>We use industry-standard encryption to protect your data.</li>
            <li>Stories are automatically deleted after 24 hours.</li>
            <li>If you delete your account, your data (posts, messages, photos) will be permanently removed.</li>
          </ul>
        </div>

        <div className="space-y-4">
          <h2 className="text-xl font-bold text-foreground">5. Your Rights</h2>
          <p className="text-sm leading-relaxed">You have the right to edit your profile, delete your content, or permanently delete your account at any time through the Settings menu.</p>
        </div>

        <div className="pt-8 text-center text-xs text-muted-foreground">
          Last updated: November 2026
        </div>
      </div>
    </div>
  );
};

export default PrivacyScreen;
