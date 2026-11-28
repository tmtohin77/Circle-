import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { ArrowLeft, Save, Lock, User, Loader2 } from 'lucide-react';

// ✅ onNavigate prop যোগ করা হয়েছে
const SettingsScreen: React.FC<{ onBack: () => void; onNavigate: (view: string) => void }> = ({ onBack, onNavigate }) => {
  const { user, logout } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleUpdate = async () => {
    setLoading(true);
    try {
      // 1. Update Profile Name
      if (name !== user?.name) {
        await supabase.from('users').update({ name }).eq('id', user?.id);
      }

      // 2. Update Password (if provided)
      if (password) {
        await supabase.auth.updateUser({ password: password });
      }

      alert("Settings updated successfully!");
      if (password) {
        alert("Password changed. Please login again.");
        logout();
      }
    } catch (error) {
      console.error(error);
      alert("Failed to update settings.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 animate-fade-in pb-10">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 p-4 shadow-sm flex items-center gap-3 sticky top-0 z-10 border-b dark:border-gray-700">
        <button onClick={onBack} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full dark:text-white transition-colors">
            <ArrowLeft size={22}/>
        </button>
        <h1 className="text-xl font-bold dark:text-white">Settings & Privacy</h1>
      </div>

      <div className="p-4 space-y-6 max-w-md mx-auto w-full">
        {/* Personal Details */}
        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border dark:border-gray-700">
          <h3 className="font-bold text-gray-700 dark:text-gray-300 mb-4 flex items-center gap-2">
            <User size={18} className="text-primary"/> Personal Details
          </h3>
          
          <div className="space-y-4">
            <div>
              <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Email</label>
              <p className="text-gray-900 dark:text-white font-medium mt-1">{user?.email}</p>
            </div>
            
            <div>
              <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Full Name</label>
              <input 
                value={name} 
                onChange={(e) => setName(e.target.value)} 
                className="w-full mt-1.5 p-3 bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white rounded-xl border border-transparent focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
              />
            </div>
          </div>
        </div>

        {/* Security */}
        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border dark:border-gray-700">
          <h3 className="font-bold text-gray-700 dark:text-gray-300 mb-4 flex items-center gap-2">
            <Lock size={18} className="text-primary"/> Security
          </h3>
          
          <div>
            <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">New Password</label>
            <input 
              type="password"
              value={password} 
              onChange={(e) => setPassword(e.target.value)} 
              placeholder="Enter new password to change"
              className="w-full mt-1.5 p-3 bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white rounded-xl border border-transparent focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all placeholder:text-gray-400 dark:placeholder:text-gray-500"
            />
          </div>
        </div>

        {/* Save Button */}
        <button 
            onClick={handleUpdate} 
            disabled={loading} 
            className="w-full py-4 bg-primary hover:bg-primary/90 text-primary-foreground font-bold rounded-xl shadow-lg shadow-primary/20 active:scale-95 transition-all flex justify-center items-center gap-2"
        >
          {loading ? <Loader2 className="animate-spin"/> : <><Save size={20}/> Save Changes</>}
        </button>

        {/* ✅ Terms & Privacy Links Updated */}
        <div className="text-center pt-8 pb-4">
            <p className="text-xs text-gray-400 dark:text-gray-500 leading-relaxed">
                By using <span className="font-bold text-foreground">Circle</span>, you agree to our <br/>
                <button onClick={() => onNavigate('terms')} className="text-primary cursor-pointer hover:underline font-bold mt-2">Terms of Service</button> 
                {" "}and{" "} 
                <button onClick={() => onNavigate('privacy')} className="text-primary cursor-pointer hover:underline font-bold mt-2">Privacy Policy</button>.
            </p>
        </div>
      </div>
    </div>
  );
};

export default SettingsScreen;
