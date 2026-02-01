import React from 'react';
import { useApp } from '../context/AppContext';
import { Language, UserRole } from '../types';
import { TRANSLATIONS } from '../constants';
import { useNavigate } from 'react-router-dom';
import { HardHat, UserSquare2 } from 'lucide-react';

export const Welcome: React.FC = () => {
  const { setLanguage, language } = useApp();
  const navigate = useNavigate();
  const t = TRANSLATIONS[language];

  const handleRoleSelect = (role: UserRole) => {
    navigate(`/auth?role=${role}`);
  };

  const languages = [
      { code: Language.ENGLISH, label: "English" },
      { code: Language.HINDI, label: "हिंदी" },
      { code: Language.BENGALI, label: "বাংলা" },
      { code: Language.MARATHI, label: "मराठी" },
  ];

  return (
    <div className="min-h-screen bg-blue-600 flex flex-col items-center justify-center p-6 text-white max-w-md mx-auto">
      
      <div className="mb-10 text-center">
        <div className="bg-white/20 p-4 rounded-full inline-block mb-4 shadow-lg">
          <HardHat size={48} className="text-white" />
        </div>
        <h1 className="text-3xl font-bold mb-2">Mazdooron Ka Dost</h1>
        <p className="text-blue-100">Connecting Workers & Employers</p>
      </div>

      {/* Language Grid */}
      <div className="w-full max-w-xs mb-8">
          <p className="text-center text-blue-200 text-xs uppercase font-bold mb-2">Select Language / भाषा चुनें</p>
          <div className="grid grid-cols-2 gap-2">
            {languages.map((lang) => (
                <button
                    key={lang.code}
                    onClick={() => setLanguage(lang.code)}
                    className={`py-2 px-3 rounded-lg text-sm font-medium transition border ${
                        language === lang.code 
                        ? 'bg-white text-blue-900 border-white shadow-md' 
                        : 'bg-blue-700/50 text-blue-100 border-blue-500/30 hover:bg-blue-700'
                    }`}
                >
                    {lang.label}
                </button>
            ))}
          </div>
      </div>

      <h2 className="text-xl font-semibold mb-4">{t.selectRole}</h2>

      <div className="space-y-4 w-full max-w-xs">
        <button
          onClick={() => handleRoleSelect(UserRole.WORKER)}
          className="w-full bg-white text-blue-900 p-4 rounded-xl flex items-center gap-4 hover:bg-blue-50 transition shadow-lg transform active:scale-95"
        >
          <div className="bg-blue-100 p-3 rounded-full">
            <HardHat size={24} className="text-blue-600" />
          </div>
          <div className="text-left">
            <span className="block font-bold text-lg">Worker</span>
            <span className="text-sm text-gray-500">{t.imWorker}</span>
          </div>
        </button>

        <button
          onClick={() => handleRoleSelect(UserRole.EMPLOYER)}
          className="w-full bg-blue-800 text-white p-4 rounded-xl flex items-center gap-4 hover:bg-blue-900 transition border border-blue-700 shadow-lg transform active:scale-95"
        >
          <div className="bg-blue-700 p-3 rounded-full">
            <UserSquare2 size={24} className="text-blue-200" />
          </div>
          <div className="text-left">
             <span className="block font-bold text-lg">Employer</span>
             <span className="text-sm text-blue-200">{t.imEmployer}</span>
          </div>
        </button>
      </div>
    </div>
  );
};