import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, Language, UserRole } from '../types';
import { storageService } from '../services/storageService';

interface AppContextType {
  user: User | null;
  language: Language;
  darkMode: boolean;
  setLanguage: (lang: Language) => void;
  toggleTheme: () => void;
  login: (email: string, password: string, role: UserRole) => Promise<void>;
  logout: () => void;
  updateUserProfile: (user: User) => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [language, setLanguage] = useState<Language>(Language.ENGLISH);
  const [darkMode, setDarkMode] = useState<boolean>(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      try {
        // Check for existing session in localStorage
        const sessionUser = await storageService.getSessionUser();
        if (sessionUser) {
          setUser(sessionUser);
        }
      } catch (error) {
        console.error("Auth init error:", error);
      } finally {
        setLoading(false);
      }
    };

    initAuth();

    // Check for saved theme preference
    const savedTheme = localStorage.getItem('mazdoor_theme');
    if (savedTheme === 'dark') {
      setDarkMode(true);
      document.documentElement.classList.add('dark');
    }
  }, []);

  const login = async (email: string, password: string, role: UserRole) => {
    const loggedInUser = await storageService.loginOrRegister(email, password, role);
    setUser(loggedInUser);
  };

  const logout = async () => {
    await storageService.logout();
    setUser(null);
  };

  const updateUserProfile = async (updatedUser: User) => {
    await storageService.updateUser(updatedUser);
    setUser(updatedUser);
  };

  const toggleTheme = () => {
    setDarkMode(prev => {
      const newMode = !prev;
      if (newMode) {
        document.documentElement.classList.add('dark');
        localStorage.setItem('mazdoor_theme', 'dark');
      } else {
        document.documentElement.classList.remove('dark');
        localStorage.setItem('mazdoor_theme', 'light');
      }
      return newMode;
    });
  };

  return (
    <AppContext.Provider value={{ user, language, darkMode, setLanguage, toggleTheme, login, logout, updateUserProfile }}>
      {!loading && children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp must be used within AppProvider");
  return context;
};