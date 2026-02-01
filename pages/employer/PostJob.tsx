import React, { useState } from 'react';
import { Layout } from '../../components/Layout';
import { useApp } from '../../context/AppContext';
import { storageService } from '../../services/storageService';
import { geminiService } from '../../services/geminiService';
import { speechService } from '../../services/speechService';
import { TRANSLATIONS, SKILL_OPTIONS } from '../../constants';
import { useNavigate } from 'react-router-dom';
import { Mic, Wand2, Loader2, MapPin, Image as ImageIcon, AlertTriangle, X } from 'lucide-react';
import { Map } from '../../components/Map';

export const PostJob: React.FC = () => {
  const { user, language } = useApp();
  const t = TRANSLATIONS[language];
  const navigate = useNavigate();

  const [aiPrompt, setAiPrompt] = useState('');
  const [loadingAi, setLoadingAi] = useState(false);
  const [loading, setLoading] = useState(false);
  const [aiWarning, setAiWarning] = useState<string | null>(null);
  const [showMap, setShowMap] = useState(false);
  const [listeningField, setListeningField] = useState<string | null>(null);
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    budget: '',
    skills: [] as string[],
    locationAddress: "Connaught Place, New Delhi", // Default
    locationCoords: { lat: 28.6139, lng: 77.2090 },
    imageLink: ''
  });

  const handleVoiceInput = (field: string, currentVal: string, setVal: (val: string) => void) => {
    if (listeningField) return; 

    setListeningField(field);
    
    const langMap: Record<string, string> = {
        'en': 'en-IN', 'hi': 'hi-IN', 'bn': 'bn-IN', 'mr': 'mr-IN'
    };
    const speechLang = langMap[language] || 'en-IN';

    speechService.startListening(
        (text) => {
            const newVal = currentVal ? `${currentVal} ${text}` : text;
            setVal(newVal);
            setListeningField(null);
        },
        () => setListeningField(null),
        speechLang
    );
  };

  const handleAiGenerate = async () => {
    if (!aiPrompt) return;
    setLoadingAi(true);
    setAiWarning(null);

    const result = await geminiService.parseJobDescription(aiPrompt);
    
    setFormData({
      ...formData,
      title: result.title,
      description: result.description,
      budget: result.budget.toString(),
      skills: result.skills
    });

    if (result.warning) {
      setAiWarning(result.warning);
    }
    
    setLoadingAi(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setLoading(true);

    await storageService.postJob({
      employerId: user.id,
      employerName: user.name,
      title: formData.title,
      description: formData.description,
      budget: Number(formData.budget),
      skillsRequired: formData.skills,
      location: { 
          lat: formData.locationCoords.lat, 
          lng: formData.locationCoords.lng, 
          address: formData.locationAddress 
      },
      imageLink: formData.imageLink || undefined
    });

    setLoading(false);
    navigate('/employer-home');
  };

  const handleLocationSelect = (lat: number, lng: number, address: string) => {
      setFormData(prev => ({
          ...prev,
          locationCoords: { lat, lng },
          locationAddress: address
      }));
  };

  return (
    <Layout>
      <h2 className="text-xl font-bold mb-4 text-gray-800 dark:text-white">{t.postJob}</h2>

      {/* AI Assistant Section */}
      <div className="bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20 p-4 rounded-xl mb-6 border border-blue-100 dark:border-blue-900 shadow-sm">
        <label className="block text-sm font-semibold text-purple-700 dark:text-purple-300 mb-2 flex items-center gap-2">
          <Wand2 size={16} /> {t.aiHelp}
        </label>
        <div className="relative">
          <textarea
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            className="w-full p-3 pr-20 rounded-lg border-blue-200 dark:border-blue-800 border text-sm focus:ring-purple-500 focus:border-purple-500 dark:bg-gray-800 dark:text-white"
            rows={3}
            placeholder={t.aiPrompt}
          />
          {/* Voice Input for AI Prompt */}
          <button 
            type="button"
            onClick={() => handleVoiceInput('aiPrompt', aiPrompt, setAiPrompt)}
            disabled={loadingAi || (listeningField !== null && listeningField !== 'aiPrompt')}
            className={`absolute bottom-2 right-12 p-2 rounded-full transition ${listeningField === 'aiPrompt' ? 'text-red-500 animate-pulse bg-red-50' : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-200'}`}
          >
            {listeningField === 'aiPrompt' ? <Loader2 size={16} className="animate-spin" /> : <Mic size={16} />}
          </button>

          <button 
            onClick={handleAiGenerate}
            disabled={loadingAi || !aiPrompt}
            className="absolute bottom-2 right-2 bg-purple-600 text-white p-2 rounded-full hover:bg-purple-700 disabled:bg-gray-300 dark:disabled:bg-gray-600 transition"
          >
            {loadingAi ? <Loader2 size={16} className="animate-spin" /> : <Wand2 size={16} />}
          </button>
        </div>
        
        {/* AI Warning Alert */}
        {aiWarning && (
          <div className="mt-3 bg-yellow-50 dark:bg-yellow-900/20 text-yellow-800 dark:text-yellow-200 text-sm p-3 rounded-lg flex items-start gap-2 border border-yellow-200 dark:border-yellow-900/50">
            <AlertTriangle size={16} className="mt-0.5 shrink-0 text-yellow-600 dark:text-yellow-400" />
            <p>{aiWarning}</p>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t.jobTitle}</label>
          <div className="relative">
            <input
                type="text"
                required
                value={formData.title}
                onChange={(e) => setFormData({...formData, title: e.target.value})}
                className="w-full p-3 pr-10 rounded-lg border-gray-300 dark:border-gray-600 border bg-white dark:bg-gray-800 dark:text-white"
            />
            <button 
                type="button"
                onClick={() => handleVoiceInput('title', formData.title, (v) => setFormData({...formData, title: v}))}
                className={`absolute right-2 top-2.5 p-1 rounded-lg transition ${listeningField === 'title' ? 'text-red-500 animate-pulse' : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-200'}`}
            >
                {listeningField === 'title' ? <Loader2 size={18} className="animate-spin" /> : <Mic size={18} />}
            </button>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t.jobDesc}</label>
          <div className="relative">
            <textarea
                required
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                className="w-full p-3 pr-10 rounded-lg border-gray-300 dark:border-gray-600 border bg-white dark:bg-gray-800 dark:text-white"
                rows={4}
            />
            <button 
                type="button"
                onClick={() => handleVoiceInput('description', formData.description, (v) => setFormData({...formData, description: v}))}
                className={`absolute right-2 top-2.5 p-1 rounded-lg transition ${listeningField === 'description' ? 'text-red-500 animate-pulse' : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-200'}`}
            >
                {listeningField === 'description' ? <Loader2 size={18} className="animate-spin" /> : <Mic size={18} />}
            </button>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t.budget}</label>
          <input
            type="number"
            required
            value={formData.budget}
            onChange={(e) => setFormData({...formData, budget: e.target.value})}
            className="w-full p-3 rounded-lg border-gray-300 dark:border-gray-600 border bg-white dark:bg-gray-800 dark:text-white"
          />
        </div>

        <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t.skills}</label>
            <div className="flex flex-wrap gap-2">
                {SKILL_OPTIONS.map(skill => (
                    <button
                        key={skill}
                        type="button"
                        onClick={() => {
                            const newSkills = formData.skills.includes(skill) 
                                ? formData.skills.filter(s => s !== skill)
                                : [...formData.skills, skill];
                            setFormData({...formData, skills: newSkills});
                        }}
                        className={`px-3 py-1 rounded-full text-xs font-medium border transition ${
                            formData.skills.includes(skill)
                                ? 'bg-blue-600 text-white border-blue-600'
                                : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border-gray-300 dark:border-gray-600'
                        }`}
                    >
                        {skill}
                    </button>
                ))}
            </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t.location}</label>
          
          <div className="space-y-3">
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <MapPin size={18} className="text-gray-400 dark:text-gray-500" />
                </div>
                <input
                    type="text"
                    required
                    value={formData.locationAddress}
                    onChange={(e) => setFormData({...formData, locationAddress: e.target.value})}
                    className="w-full pl-10 p-3 rounded-lg border-gray-300 dark:border-gray-600 border bg-white dark:bg-gray-800 dark:text-white"
                    placeholder="Enter address manually or pick on map"
                />
              </div>

              {!showMap ? (
                <button
                    type="button"
                    onClick={() => setShowMap(true)}
                    className="w-full py-2 border-2 border-dashed border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-lg text-sm font-bold flex items-center justify-center gap-2 hover:bg-blue-100 dark:hover:bg-blue-900/40 transition"
                >
                    <MapPin size={16} /> Pick Precise Location on Map
                </button>
              ) : (
                  <div className="relative h-72 w-full rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700 shadow-lg animate-in fade-in zoom-in duration-300">
                      <Map 
                        mode="picker" 
                        height="100%"
                        initialLocation={formData.locationCoords}
                        onLocationSelect={handleLocationSelect}
                        autoLocate={true}
                      />
                      <button 
                        type="button"
                        onClick={() => setShowMap(false)}
                        className="absolute top-2 left-2 z-[400] bg-white text-gray-600 p-1.5 rounded-md shadow-md hover:bg-gray-100"
                        title="Close Map"
                      >
                          <X size={16} />
                      </button>
                      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-[400] bg-black/60 text-white px-3 py-1 rounded-full text-xs backdrop-blur-sm">
                          Tap to select location
                      </div>
                  </div>
              )}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t.imageLink}</label>
          <div className="relative">
             <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <ImageIcon size={18} className="text-gray-400 dark:text-gray-500" />
             </div>
             <input
                type="url"
                value={formData.imageLink}
                onChange={(e) => setFormData({...formData, imageLink: e.target.value})}
                className="w-full pl-10 p-3 rounded-lg border-gray-300 dark:border-gray-600 border bg-white dark:bg-gray-800 dark:text-white"
                placeholder="https://i.ibb.co/..."
             />
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Example: Use imgbb.com to upload and paste link here.</p>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 bg-blue-600 text-white rounded-xl font-bold text-lg hover:bg-blue-700 shadow-lg mt-4 disabled:opacity-70 flex justify-center items-center"
        >
          {loading ? <Loader2 className="animate-spin" size={24} /> : t.postJob}
        </button>
      </form>
    </Layout>
  );
};