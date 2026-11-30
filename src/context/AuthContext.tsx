import React, { createContext, useContext, useState, useEffect, useRef, type ReactNode } from 'react';
import { supabase } from '../lib/supabase';
import { avatars } from '../data/mockData';
import Peer from 'peerjs';

interface User {
  id: string;
  name: string;
  email: string;
  avatar: string;
  bio?: string;
  cover_photo?: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  onlineUsers: Set<string>;
  peer: Peer | null;
  login: (email: string, password: string) => Promise<{ error: any }>;
  register: (data: any) => Promise<{ error: any }>;
  verifyEmail: (email: string, token: string) => Promise<{ error: any }>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// ✅ Metered TURN Servers
const peerConfig = {
  config: {
    iceServers: [
      { urls: "stun:stun.relay.metered.ca:80" },
      {
        urls: "turn:global.relay.metered.ca:80",
        username: "9df2cf7d85724588404a5e47",
        credential: "x1/uFVE/ck/A3e4F",
      },
      {
        urls: "turn:global.relay.metered.ca:80?transport=tcp",
        username: "9df2cf7d85724588404a5e47",
        credential: "x1/uFVE/ck/A3e4F",
      },
      {
        urls: "turn:global.relay.metered.ca:443",
        username: "9df2cf7d85724588404a5e47",
        credential: "x1/uFVE/ck/A3e4F",
      },
      {
        urls: "turns:global.relay.metered.ca:443?transport=tcp",
        username: "9df2cf7d85724588404a5e47",
        credential: "x1/uFVE/ck/A3e4F",
      },
    ],
    iceCandidatePoolSize: 10,
  }
};

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [onlineUsers, setOnlineUsers] = useState<Set<string>>(new Set());
  const [peer, setPeer] = useState<Peer | null>(null);
  
  const presenceChannelRef = useRef<any>(null);
  const peerRetryCount = useRef<number>(0);

  useEffect(() => {
    const initAuth = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          await fetchProfile(session.user.id, session.user.email!);
          setupPresence(session.user.id);
        }
      } catch (err) {
        console.error("Auth Init Error:", err);
      } finally {
        setLoading(false);
      }
    };

    initAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        fetchProfile(session.user.id, session.user.email!);
        setupPresence(session.user.id);
      } else {
        setUser(null);
        setLoading(false);
        cleanupPresence();
      }
    });

    return () => {
        subscription.unsubscribe();
        cleanupPresence();
    };
  }, []);

  // ✅ PeerJS Init with Unique ID + Auto-Retry
  useEffect(() => {
    if (!user) return;

    let newPeer: Peer | null = null;

    const initPeer = () => {
      // ✅ ইউনিক Peer ID: user.id + timestamp (কনফ্লিক্ট এড়াতে)
      const uniquePeerId = `${user.id}-${Date.now()}`;
      newPeer = new Peer(uniquePeerId, peerConfig);
      
      newPeer.on('open', (id) => {
        console.log('✅ PeerJS connected with ID:', id);
        peerRetryCount.current = 0;
        setPeer(newPeer);
      });

      newPeer.on('error', (err) => {
        console.error('PeerJS Error:', err);
        
        if (err.type === 'unavailable-id') {
            console.warn('ID is taken. Retrying with new ID...');
            newPeer?.destroy();
            if (peerRetryCount.current < 3) {
                peerRetryCount.current += 1;
                setTimeout(initPeer, 2000); // ✅ ২ সেকেন্ড পর নতুন আইডি দিয়ে রিট্রাই
            }
        } else if (err.type === 'network') {
            console.warn('Network error. Reconnecting in 3s...');
            setTimeout(() => newPeer?.reconnect(), 3000);
        }
      });

      newPeer.on('disconnected', () => {
        console.log('PeerJS disconnected. Reconnecting...');
        newPeer?.reconnect();
      });
    };

    initPeer();

    return () => { 
        if (newPeer) newPeer.destroy(); 
        setPeer(null);
    };
  }, [user]);

  const cleanupPresence = () => {
      if (presenceChannelRef.current) {
          supabase.removeChannel(presenceChannelRef.current);
          presenceChannelRef.current = null;
      }
  };

  const setupPresence = (userId: string) => {
    cleanupPresence(); 
    const room = supabase.channel('online-users', {
      config: { presence: { key: userId } },
    });
    presenceChannelRef.current = room;
    room.on('presence', { event: 'sync' }, () => {
        const newState = room.presenceState();
        const onlineIds = new Set(Object.keys(newState));
        setOnlineUsers(onlineIds);
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await room.track({ online_at: new Date().toISOString() });
        }
      });
  };

  const fetchProfile = async (id: string, email: string) => {
    try {
      const { data } = await supabase.from('users').select('*').eq('id', id).single();
      if (data) {
        setUser(data);
      } else {
        setUser({ id, email, name: email.split('@')[0], avatar: avatars.men[0], bio: '', cover_photo: '' });
      }
    } catch (error) {
      console.error("Error fetching profile:", error);
      setUser({ id, email, name: email.split('@')[0], avatar: avatars.men[0] });
    }
  };

  const login = async (email: string, password: string) => {
    return await supabase.auth.signInWithPassword({ email, password });
  };

  const register = async (formData: any) => {
    return await supabase.auth.signUp({
      email: formData.contact,
      password: formData.password,
      options: { data: { name: formData.name, age: formData.age, gender: formData.gender } }
    });
  };

  const verifyEmail = async (email: string, token: string) => {
    const { data, error } = await supabase.auth.verifyOtp({ email, token, type: 'signup' });
    if (!error && data.session) {
        await fetchProfile(data.session.user.id, email);
    }
    return { error };
  };

  const logout = async () => {
    await supabase.auth.signOut();
    cleanupPresence();
    if (peer) peer.destroy();
    setOnlineUsers(new Set());
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, onlineUsers, peer, login, register, verifyEmail, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
