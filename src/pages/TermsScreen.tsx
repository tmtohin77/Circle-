import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { Button } from '../components/ui/button';

const TermsScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 pb-20 animate-fade-in">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 p-4 shadow-sm flex items-center gap-3 sticky top-0 z-10 border-b dark:border-gray-700">
        <Button variant="ghost" size="icon" onClick={onBack} className="rounded-full">
            <ArrowLeft size={22} className="dark:text-white"/>
        </Button>
        <h1 className="text-xl font-bold dark:text-white">Terms of Service</h1>
      </div>

      {/* Content */}
      <div className="max-w-3xl mx-auto p-6 md:p-8 space-y-6 text-gray-700 dark:text-gray-300">
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-foreground">1. Acceptance of Terms</h2>
          <p className="text-sm leading-relaxed">By accessing or using Circle, you agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use the application.</p>
        </div>

        <div className="space-y-4">
          <h2 className="text-xl font-bold text-foreground">2. Account & Security</h2>
          <ul className="list-disc pl-5 space-y-2 text-sm leading-relaxed">
            <li>You are responsible for maintaining the confidentiality of your password.</li>
            <li>You are entirely responsible for all activities that occur under your account.</li>
            <li>You must be at least 13 years old to use this service.</li>
          </ul>
        </div>

        <div className="space-y-4">
          <h2 className="text-xl font-bold text-foreground">3. Acceptable Use</h2>
          <p className="text-sm leading-relaxed">You agree <strong>NOT</strong> to:</p>
          <ul className="list-disc pl-5 space-y-2 text-sm leading-relaxed">
            <li>Post hate speech, offensive, obscene, or violent content.</li>
            <li>Share someone else's personal information without their consent.</li>
            <li>Create fake accounts, spam, or attempt to hack the application.</li>
            <li>Upload content that infringes on copyrights or intellectual property.</li>
          </ul>
        </div>

        <div className="space-y-4">
          <h2 className="text-xl font-bold text-foreground">4. Your Content</h2>
          <p className="text-sm leading-relaxed">You retain ownership of the photos and videos you upload. However, by posting content, you grant Circle a non-exclusive license to display and share it within the app's features.</p>
        </div>

        <div className="space-y-4">
          <h2 className="text-xl font-bold text-foreground">5. Termination</h2>
          <p className="text-sm leading-relaxed">You can delete your account at any time. We reserve the right to suspend or terminate your account if you violate these Terms.</p>
        </div>

        <div className="space-y-4">
          <h2 className="text-xl font-bold text-foreground">6. Limitation of Liability</h2>
          <p className="text-sm leading-relaxed">Circle is provided "as is" without warranties of any kind. We are not liable for any data loss, technical issues, or damages arising from your use of the app.</p>
        </div>
        
        <div className="pt-8 text-center text-xs text-muted-foreground">
          Last updated: November 2026
        </div>
      </div>
    </div>
  );
};

export default TermsScreen;
