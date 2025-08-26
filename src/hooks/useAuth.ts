import { useState, useEffect, createContext, useContext } from 'react';
import { User, UserRole } from '../types';
import { storage } from '../lib/storage';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, role: UserRole) => Promise<void>;
  signOut: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};


export const useAuthProvider = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check for existing user session
    const currentUser = storage.getCurrentUser();
    setUser(currentUser);
    setLoading(false);
  }, []);

  const signIn = async (email: string, password: string) => {
    const foundUser = storage.findUser(email, password);
    
    if (!foundUser) {
      throw new Error('Invalid email or password');
    }

    const userSession: User = {
      id: foundUser.id,
      email: foundUser.email,
      role: foundUser.role,
      created_at: foundUser.created_at
    };

    setUser(userSession);
    storage.setCurrentUser(userSession);
  };

  const signUp = async (email: string, password: string, role: UserRole) => {
    // Check if user already exists
    if (storage.userExists(email)) {
      throw new Error('User with this email already exists');
    }

    // Generate farmer ID if user is a farmer
    const farmerId = role === 'farmer' ? storage.generateFarmerId() : undefined;
    const distributorId = role === 'distributor' ? storage.generateDistributorId() : undefined;

    const newUser = {
      id: Math.random().toString(36).substr(2, 9),
      email,
      password,
      role,
      created_at: new Date().toISOString(),
      farmer_id: farmerId,
      distributor_id: distributorId
    };

    storage.addUser(newUser);

    const userSession: User = {
      id: newUser.id,
      email: newUser.email,
      role: newUser.role,
      created_at: newUser.created_at,
      farmer_id: newUser.farmer_id,
      distributor_id: newUser.distributor_id
    };

    setUser(userSession);
    storage.setCurrentUser(userSession);
  };

  const signOut = async () => {
    setUser(null);
    storage.clearCurrentUser();
  };

  return {
    user,
    loading,
    signIn,
    signUp,
    signOut
  };
};