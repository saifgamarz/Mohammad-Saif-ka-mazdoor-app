import React from 'react';
import { useApp } from '../context/AppContext';
import { TRANSLATIONS } from '../constants';
import { LogOut, Home, User as UserIcon, Briefcase, MessageSquare } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { UserRole } from '../types';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, logout, language } = useApp();
  const t = TRANSLATIONS[language];
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col max-w-md mx-auto shadow-2xl overflow-hidden border-x border-gray-200 dark:border-gray-800 transition-colors duration-200">
      {/* Top Bar */}
      <header className="bg-blue-600 dark:bg-blue-800 text-white p-4 flex justify-between items-center sticky top-0 z-50 shadow-md">
        <h1 className="text-xl font-bold">Mazdooron Ka Dost</h1>
        <div className="flex items-center gap-3">
           <button onClick={logout} className="p-2 hover:bg-blue-700 dark:hover:bg-blue-700 rounded-full">
            <LogOut size={20} />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto pb-20 p-4 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100">
        {children}
      </main>

      {/* Bottom Nav */}
      <nav className="bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 fixed bottom-0 w-full max-w-md flex justify-around py-3 pb-safe z-50 transition-colors duration-200">
        <Link 
          to={user?.role === UserRole.WORKER ? "/worker-home" : "/employer-home"} 
          className={`flex flex-col items-center gap-1 ${isActive('/worker-home') || isActive('/employer-home') ? 'text-blue-600 dark:text-blue-400' : 'text-gray-500 dark:text-gray-400'}`}
        >
          <Home size={24} />
          <span className="text-xs">{t.dashboard}</span>
        </Link>
        
        {user?.role === UserRole.EMPLOYER && (
           <Link 
           to="/post-job" 
           className={`flex flex-col items-center gap-1 ${isActive('/post-job') ? 'text-blue-600 dark:text-blue-400' : 'text-gray-500 dark:text-gray-400'}`}
         >
           <div className="bg-blue-600 dark:bg-blue-500 text-white p-3 rounded-full -mt-8 shadow-lg border-4 border-white dark:border-gray-800">
             <Briefcase size={24} />
           </div>
           <span className="text-xs font-semibold">{t.postJob}</span>
         </Link>
        )}

        {user?.role === UserRole.WORKER && (
           <Link 
           to="/my-jobs" 
           className={`flex flex-col items-center gap-1 ${isActive('/my-jobs') ? 'text-blue-600 dark:text-blue-400' : 'text-gray-500 dark:text-gray-400'}`}
         >
           <Briefcase size={24} />
           <span className="text-xs">{t.myJobs}</span>
         </Link>
        )}

        <Link 
          to="/messages" 
          className={`flex flex-col items-center gap-1 ${isActive('/messages') ? 'text-blue-600 dark:text-blue-400' : 'text-gray-500 dark:text-gray-400'}`}
        >
          <MessageSquare size={24} />
          <span className="text-xs">{t.messages}</span>
        </Link>

        <Link 
          to="/profile" 
          className={`flex flex-col items-center gap-1 ${isActive('/profile') ? 'text-blue-600 dark:text-blue-400' : 'text-gray-500 dark:text-gray-400'}`}
        >
          <UserIcon size={24} />
          <span className="text-xs">{t.profile}</span>
        </Link>
      </nav>
    </div>
  );
};