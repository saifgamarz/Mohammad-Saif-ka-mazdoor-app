import React, { useState } from 'react';
import { Layout } from '../components/Layout';
import { useApp } from '../context/AppContext';
import { TRANSLATIONS, SKILL_OPTIONS } from '../constants';
import { UserRole, Language } from '../types';
import { speechService } from '../services/speechService';
import { 
  Star, Mail, MapPin, Edit2, Save, X, Settings, 
  Moon, Sun, Globe, HelpCircle, LogOut, ChevronRight, Briefcase, FileText, ToggleLeft, ToggleRight, Mic, Loader2
} from 'lucide-react';

export const Profile: React.FC = () => {
  const { user, language, setLanguage, logout, updateUserProfile, darkMode, toggleTheme } = useApp();
  const t = TRANSLATIONS[language];
  
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showLangMenu, setShowLangMenu] = useState(false);
  const [listeningField, setListeningField] = useState<string | null>(null);

  // Form State
  const [editName, setEditName] = useState(user?.name || '');
  const [editAddress, setEditAddress] = useState(user?.location?.address || '');
  const [editBio, setEditBio] = useState(user?.bio || '');
  const [editSkills, setEditSkills] = useState<string[]>(user?.skills || []);
  const [isAvailable, setIsAvailable] = useState(user?.isAvailable ?? true);

  if (!user) return null;

  const handleVoiceInput = (field: string, currentVal: string, setVal: (val: string) => void) => {
    if (listeningField) return;

    setListeningField(field);
    
    const langMap: Record<string, string> = {
        'en': 'en-IN', 'hi': 'hi-IN', 'bn': 'bn-IN', 'mr': 'mr-IN'
    };
    const speechLang = langMap[language] || 'en-IN';

    speechService.startListening(
        (text) => {
            // Append with space if existing value
            const newVal = currentVal ? `${currentVal} ${text}` : text;
            setVal(newVal);
            setListeningField(null);
        },
        () => setListeningField(null),
        speechLang
    );
  };

  const handleSave = async () => {
    setLoading(true);
    await updateUserProfile({
      ...user,
      name: editName,
      location: user.location ? { ...user.location, address: editAddress } : undefined,
      bio: editBio,
      skills: editSkills,
      isAvailable: isAvailable
    });
    setLoading(false);
    setIsEditing(false);
  };

  const toggleAvailability = async () => {
      const newState = !isAvailable;
      setIsAvailable(newState);
      await updateUserProfile({ ...user, isAvailable: newState });
  };

  const toggleSkill = (skill: string) => {
    if (editSkills.includes(skill)) {
      setEditSkills(editSkills.filter(s => s !== skill));
    } else {
      setEditSkills([...editSkills, skill]);
    }
  };

  const languages = [
    { code: Language.ENGLISH, label: "English" },
    { code: Language.HINDI, label: "हिंदी" },
    { code: Language.BENGALI, label: "বাংলা" },
    { code: Language.MARATHI, label: "मराठी" },
  ];

  return (
    <Layout>
      {/* Header Section */}
      <div className="relative mb-16">
        <div className="h-32 bg-gradient-to-r from-blue-600 to-indigo-700 dark:from-blue-800 dark:to-indigo-900 rounded-b-[2.5rem] shadow-lg"></div>
        
        {/* Profile Card Overlay */}
        <div className="absolute -bottom-12 left-1/2 transform -translate-x-1/2 flex flex-col items-center w-full">
           <div className="relative">
             <div className="w-28 h-28 bg-white dark:bg-gray-800 rounded-full p-1 shadow-xl">
               <div className="w-full h-full bg-gray-200 dark:bg-gray-700 rounded-full flex items-center justify-center text-4xl font-bold text-gray-500 dark:text-gray-400 uppercase select-none">
                 {user.name.charAt(0)}
               </div>
             </div>
           </div>
        </div>
      </div>

      <div className="px-4 text-center mt-4">
        {!isEditing ? (
          <>
            <h2 className="text-2xl font-bold text-gray-800 dark:text-white">{user.name}</h2>
            <div className="flex items-center justify-center gap-2 mt-1">
                <p className="text-gray-500 dark:text-gray-400 font-medium capitalize flex items-center justify-center gap-1">
                {user.role === UserRole.WORKER ? <Briefcase size={14} /> : null}
                {user.role === UserRole.WORKER ? 'Worker' : 'Employer'}
                </p>
                {/* Availability Badge */}
                {user.role === UserRole.WORKER && (
                    <span className={`text-[10px] px-2 py-0.5 rounded-full border ${user.isAvailable ? 'bg-green-50 text-green-600 border-green-200' : 'bg-gray-50 text-gray-500 border-gray-200'}`}>
                        {user.isAvailable ? 'Available' : 'Busy'}
                    </span>
                )}
            </div>
          </>
        ) : (
          <div className="mb-4 flex items-center justify-center gap-2">
             <input 
               type="text" 
               value={editName} 
               onChange={(e) => setEditName(e.target.value)}
               className="text-center text-xl font-bold border-b-2 border-blue-500 focus:outline-none w-full max-w-xs bg-transparent dark:text-white pb-1"
               placeholder={t.name}
             />
             <button 
                onClick={() => handleVoiceInput('name', editName, setEditName)}
                className={`p-1.5 rounded-full ${listeningField === 'name' ? 'text-red-500 bg-red-50 animate-pulse' : 'text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'}`}
             >
                {listeningField === 'name' ? <Loader2 size={16} className="animate-spin" /> : <Mic size={16} />}
             </button>
          </div>
        )}
      </div>

      {/* Stats Row */}
      <div className="flex justify-center gap-4 mt-6 mb-8">
         <div className="bg-white dark:bg-gray-800 p-3 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 min-w-[100px] text-center">
            <div className="flex justify-center text-yellow-500 mb-1"><Star size={20} fill="currentColor" /></div>
            <span className="block font-bold text-gray-800 dark:text-gray-100 text-lg">{user.rating}</span>
            <span className="text-xs text-gray-400 uppercase tracking-wide">{t.rating}</span>
         </div>
         <div className="bg-white dark:bg-gray-800 p-3 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 min-w-[100px] text-center">
            <div className="flex justify-center text-blue-500 mb-1"><Briefcase size={20} /></div>
            <span className="block font-bold text-gray-800 dark:text-gray-100 text-lg">{user.reviews?.length || 0}</span>
            <span className="text-xs text-gray-400 uppercase tracking-wide">Reviews</span>
         </div>
      </div>

      {/* Main Info Section */}
      <div className="space-y-4 px-2">

        {/* Availability Toggle for Workers */}
        {user.role === UserRole.WORKER && (
             <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-4 flex justify-between items-center">
                <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${user.isAvailable ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-600'}`}>
                        <Briefcase size={20} />
                    </div>
                    <div>
                        <p className="font-bold text-gray-800 dark:text-white">Available for Work</p>
                        <p className="text-xs text-gray-500">Employers can see you on the map</p>
                    </div>
                </div>
                <button onClick={toggleAvailability} className="text-blue-600 dark:text-blue-400">
                    {user.isAvailable ? <ToggleRight size={40} className="fill-current" /> : <ToggleLeft size={40} className="text-gray-300 dark:text-gray-600" />}
                </button>
             </div>
        )}
        
        {/* Contact Info Card */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-5 transition-colors">
           <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-gray-800 dark:text-white text-lg">{t.profile}</h3>
              {!isEditing ? (
                <button onClick={() => setIsEditing(true)} className="text-blue-600 dark:text-blue-400 p-2 hover:bg-blue-50 dark:hover:bg-gray-700 rounded-full transition">
                  <Edit2 size={18} />
                </button>
              ) : (
                <div className="flex gap-2">
                   <button onClick={() => setIsEditing(false)} className="text-red-500 p-2 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-full">
                    <X size={18} />
                  </button>
                   <button onClick={handleSave} disabled={loading} className="text-green-600 p-2 hover:bg-green-50 dark:hover:bg-green-900/30 rounded-full">
                    {loading ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
                  </button>
                </div>
              )}
           </div>

           <div className="space-y-4">
              <div className="flex items-center gap-4">
                 <div className="bg-blue-50 dark:bg-blue-900/30 p-2.5 rounded-lg text-blue-600 dark:text-blue-400"><Mail size={20} /></div>
                 <div className="flex-1">
                    <p className="text-xs text-gray-400 uppercase font-semibold">{t.emailPlaceholder}</p>
                    <p className="text-gray-800 dark:text-gray-200 font-medium break-all">{user.email}</p>
                 </div>
              </div>

              <div className="flex items-center gap-4">
                 <div className="bg-red-50 dark:bg-red-900/30 p-2.5 rounded-lg text-red-600 dark:text-red-400"><MapPin size={20} /></div>
                 <div className="flex-1 relative">
                    <p className="text-xs text-gray-400 uppercase font-semibold">{t.address}</p>
                    {!isEditing ? (
                      <p className="text-gray-800 dark:text-gray-200 font-medium">{user.location?.address}</p>
                    ) : (
                      <div className="relative">
                        <input 
                            type="text" 
                            value={editAddress}
                            onChange={(e) => setEditAddress(e.target.value)}
                            className="w-full border-b border-gray-300 dark:border-gray-600 focus:border-blue-500 outline-none py-1 pr-8 bg-transparent dark:text-white"
                        />
                        <button 
                            onClick={() => handleVoiceInput('address', editAddress, setEditAddress)}
                            className={`absolute right-0 bottom-1 p-1 rounded-full ${listeningField === 'address' ? 'text-red-500 animate-pulse' : 'text-gray-400 hover:text-gray-600'}`}
                        >
                            {listeningField === 'address' ? <Loader2 size={14} className="animate-spin" /> : <Mic size={14} />}
                        </button>
                      </div>
                    )}
                 </div>
              </div>

               {/* Bio Section */}
               <div className="flex items-start gap-4">
                 <div className="bg-purple-50 dark:bg-purple-900/30 p-2.5 rounded-lg text-purple-600 dark:text-purple-400"><FileText size={20} /></div>
                 <div className="flex-1">
                    <p className="text-xs text-gray-400 uppercase font-semibold">About Me</p>
                    {!isEditing ? (
                      <p className="text-gray-800 dark:text-gray-200 font-medium text-sm">
                        {user.bio || "No bio added yet."}
                      </p>
                    ) : (
                      <textarea
                        value={editBio}
                        onChange={(e) => setEditBio(e.target.value)}
                        rows={2}
                        className="w-full border border-gray-300 dark:border-gray-600 rounded p-2 text-sm focus:border-blue-500 outline-none bg-transparent dark:text-white mt-1"
                        placeholder="Tell about your experience..."
                      />
                    )}
                 </div>
              </div>

              {/* Skills Section (Workers Only) */}
              {user.role === UserRole.WORKER && (
                <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-700">
                  <p className="text-xs text-gray-400 uppercase font-semibold mb-3">{t.skills}</p>
                  
                  {!isEditing ? (
                    <div className="flex flex-wrap gap-2">
                      {user.skills && user.skills.length > 0 ? (
                        user.skills.map(skill => (
                          <span key={skill} className="bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 px-3 py-1 rounded-full text-sm font-medium">
                            {skill}
                          </span>
                        ))
                      ) : (
                        <span className="text-gray-400 italic text-sm">No skills added</span>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {SKILL_OPTIONS.map(skill => (
                        <button
                          key={skill}
                          onClick={() => toggleSkill(skill)}
                          className={`px-3 py-1 rounded-full text-xs font-medium border transition ${
                            editSkills.includes(skill)
                              ? 'bg-blue-600 text-white border-blue-600'
                              : 'bg-white dark:bg-gray-700 text-gray-600 dark:text-gray-300 border-gray-300 dark:border-gray-600'
                          }`}
                        >
                          {skill}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
           </div>
        </div>

        {/* Reviews Section */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-5 transition-colors">
            <h3 className="font-bold text-gray-800 dark:text-white text-lg mb-4">Reviews</h3>
            {user.reviews && user.reviews.length > 0 ? (
                <div className="space-y-4">
                    {user.reviews.map(review => (
                        <div key={review.id} className="border-b border-gray-100 dark:border-gray-700 pb-3 last:border-0 last:pb-0">
                            <div className="flex justify-between items-start">
                                <span className="font-semibold text-sm text-gray-800 dark:text-gray-200">{review.reviewerName}</span>
                                <div className="flex text-yellow-500 text-xs">
                                    {[...Array(5)].map((_, i) => (
                                        <Star key={i} size={12} fill={i < review.rating ? "currentColor" : "none"} />
                                    ))}
                                </div>
                            </div>
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{review.comment}</p>
                            <p className="text-[10px] text-gray-400 mt-1">{new Date(review.createdAt).toLocaleDateString()}</p>
                        </div>
                    ))}
                </div>
            ) : (
                <p className="text-sm text-gray-500 italic">No reviews yet.</p>
            )}
        </div>

        {/* Settings Section */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-5 transition-colors">
           <h3 className="font-bold text-gray-800 dark:text-white text-lg mb-4 flex items-center gap-2">
             <Settings size={20} className="text-gray-400" />
             {t.settings}
           </h3>

           <div className="space-y-1">
             {/* Dark Mode Toggle */}
             <div className="flex items-center justify-between p-3 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-xl transition cursor-pointer" onClick={toggleTheme}>
                <div className="flex items-center gap-3">
                   <div className={`p-2 rounded-lg ${darkMode ? 'bg-purple-100 text-purple-600 dark:bg-purple-900 dark:text-purple-300' : 'bg-orange-100 text-orange-600'}`}>
                      {darkMode ? <Moon size={18} /> : <Sun size={18} />}
                   </div>
                   <span className="font-medium text-gray-700 dark:text-gray-200">{t.darkMode}</span>
                </div>
                <div className={`w-12 h-6 rounded-full p-1 transition-colors duration-300 ${darkMode ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-600'}`}>
                   <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-300 ${darkMode ? 'translate-x-6' : 'translate-x-0'}`}></div>
                </div>
             </div>

             {/* Language Dropdown */}
             <div className="relative">
                <div className="flex items-center justify-between p-3 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-xl transition cursor-pointer" 
                    onClick={() => setShowLangMenu(!showLangMenu)}>
                    <div className="flex items-center gap-3">
                    <div className="bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 p-2 rounded-lg">
                        <Globe size={18} />
                    </div>
                    <span className="font-medium text-gray-700 dark:text-gray-200">{t.language}</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 px-3 py-1 rounded-lg">
                           {languages.find(l => l.code === language)?.label || 'English'}
                        </span>
                        <ChevronRight size={18} className={`text-gray-400 transition-transform ${showLangMenu ? 'rotate-90' : ''}`} />
                    </div>
                </div>

                {/* Dropdown Menu */}
                {showLangMenu && (
                    <div className="mt-1 bg-gray-50 dark:bg-gray-900 rounded-xl overflow-hidden border border-gray-100 dark:border-gray-700 animate-in slide-in-from-top-2">
                        {languages.map(lang => (
                            <div 
                                key={lang.code}
                                onClick={() => { setLanguage(lang.code); setShowLangMenu(false); }}
                                className={`p-3 text-sm font-medium cursor-pointer flex justify-between items-center ${language === lang.code ? 'bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'}`}
                            >
                                {lang.label}
                                {language === lang.code && <div className="w-2 h-2 rounded-full bg-blue-600"></div>}
                            </div>
                        ))}
                    </div>
                )}
             </div>

             {/* Help */}
             <div className="flex items-center justify-between p-3 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-xl transition cursor-pointer">
                <div className="flex items-center gap-3">
                   <div className="bg-pink-100 dark:bg-pink-900/30 text-pink-600 dark:text-pink-400 p-2 rounded-lg">
                      <HelpCircle size={18} />
                   </div>
                   <span className="font-medium text-gray-700 dark:text-gray-200">{t.helpSupport}</span>
                </div>
                <ChevronRight size={18} className="text-gray-400" />
             </div>
           </div>
        </div>

        {/* Logout Button */}
        <button 
          onClick={logout}
          className="w-full bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 py-4 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-red-100 dark:hover:bg-red-900/40 transition mb-6"
        >
          <LogOut size={20} />
          {t.logout}
        </button>
      </div>
    </Layout>
  );
};