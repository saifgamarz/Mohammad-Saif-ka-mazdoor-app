import React, { useEffect, useState } from 'react';
import { Layout } from '../../components/Layout';
import { JobCard } from '../../components/JobCard';
import { Map } from '../../components/Map';
import { useApp } from '../../context/AppContext';
import { storageService } from '../../services/storageService';
import { speechService } from '../../services/speechService';
import { Job, UserRole } from '../../types';
import { TRANSLATIONS } from '../../constants';
import { MapPin, Filter, List, Map as MapIcon, RefreshCw, Search, SlidersHorizontal, X, Mic, Loader2 } from 'lucide-react';

export const WorkerHome: React.FC = () => {
  const { user, language } = useApp();
  const [allJobs, setAllJobs] = useState<Job[]>([]);
  const [filteredJobs, setFilteredJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Filters
  const [activeCategory, setActiveCategory] = useState('All');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [minBudget, setMinBudget] = useState('');
  const [maxDistance, setMaxDistance] = useState(50); // Default 50km
  
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [userLocation, setUserLocation] = useState<{lat: number, lng: number} | undefined>(undefined);
  
  // Voice State
  const [isListening, setIsListening] = useState(false);

  const t = TRANSLATIONS[language];

  useEffect(() => {
    fetchJobs();
    
    // Initial location check
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (pos) => setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
            (err) => console.log(err)
        );
    }
  }, []);

  const fetchJobs = async () => {
      setLoading(true);
      const jobs = await storageService.getJobs();
      setAllJobs(jobs);
      setLoading(false);
  }

  // Apply Filters
  useEffect(() => {
    let result = [...allJobs];

    // 1. Category Filter
    if (activeCategory !== 'All') {
      const lowerCat = activeCategory.toLowerCase();
      const constructionKeywords = ['mason', 'painter', 'carpenter', 'construction'];
      result = result.filter(job => {
        const skillsString = job.skillsRequired.join(' ').toLowerCase();
        if (activeCategory === 'Construction') {
             return constructionKeywords.some(k => skillsString.includes(k) || job.title.toLowerCase().includes(k));
        }
        return skillsString.includes(lowerCat) || job.title.toLowerCase().includes(lowerCat);
      });
    }

    // 2. Keyword Filter
    if (keyword.trim()) {
      const k = keyword.toLowerCase();
      result = result.filter(j => 
        j.title.toLowerCase().includes(k) || 
        j.description.toLowerCase().includes(k)
      );
    }

    // 3. Min Budget
    if (minBudget) {
      result = result.filter(j => j.budget >= Number(minBudget));
    }

    // 4. Distance Filter (only if user location is known)
    if (userLocation) {
      result = result.filter(j => {
        const dist = getDistanceFromLatLonInKm(
          userLocation.lat, userLocation.lng,
          j.location.lat, j.location.lng
        );
        return dist <= maxDistance;
      });
    }

    setFilteredJobs(result);

  }, [activeCategory, keyword, minBudget, maxDistance, userLocation, allJobs]);

  const handleVoiceSearch = () => {
    if (isListening) return;
    setIsListening(true);
    
    const langMap: Record<string, string> = {
        'en': 'en-IN',
        'hi': 'hi-IN',
        'bn': 'bn-IN',
        'mr': 'mr-IN'
    };
    const speechLang = langMap[language] || 'en-IN';

    speechService.startListening(
        (text) => {
            setKeyword(text);
            setIsListening(false);
        },
        () => setIsListening(false),
        speechLang
    );
  };

  // Haversine Formula
  function getDistanceFromLatLonInKm(lat1: number, lon1: number, lat2: number, lon2: number) {
    var R = 6371; // Radius of the earth in km
    var dLat = deg2rad(lat2-lat1);  // deg2rad below
    var dLon = deg2rad(lon2-lon1); 
    var a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) * 
      Math.sin(dLon/2) * Math.sin(dLon/2)
      ; 
    var c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)); 
    var d = R * c; // Distance in km
    return d;
  }

  function deg2rad(deg: number) {
    return deg * (Math.PI/180)
  }

  useEffect(() => {
    let watchId: number;
    if (viewMode === 'map' && navigator.geolocation) {
       watchId = navigator.geolocation.watchPosition((pos) => {
           const newLoc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
           setUserLocation(newLoc);
       }, (err) => console.log(err), { enableHighAccuracy: true });
    }
    return () => {
        if (watchId) navigator.geolocation.clearWatch(watchId);
    };
  }, [viewMode]);

  const handleApply = async (jobId: string) => {
    if (!user) return;
    await storageService.applyToJob(jobId, user.id);
    alert("Applied successfully! Employer will contact you.");
    
    // Optimistic update
    const updateJob = (jobs: Job[]) => jobs.map(j => 
      j.id === jobId 
      ? { ...j, applicants: [...j.applicants, user.id] } 
      : j
    );
    setAllJobs(prev => updateJob(prev));
  };

  const handleMapCenterChange = (lat: number, lng: number) => {
      setUserLocation({ lat, lng });
  };

  const FilterButton = ({ label, value }: { label: string, value: string }) => (
      <button 
        onClick={() => setActiveCategory(value)}
        className={`flex items-center gap-1 px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors
            ${activeCategory === value 
                ? 'bg-blue-600 text-white shadow-md' 
                : 'bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600'
            }`}
      >
        {label}
      </button>
  );

  const resetFilters = () => {
      setActiveCategory('All');
      setKeyword('');
      setMinBudget('');
      setMaxDistance(50);
  };

  return (
    <Layout>
      <div className="mb-4">
        <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold text-gray-800 dark:text-white">{t.findWork}</h2>
            
            <div className="flex bg-white dark:bg-gray-800 rounded-lg p-1 border border-gray-200 dark:border-gray-700 shadow-sm">
                <button 
                    onClick={() => setViewMode('list')}
                    className={`p-2 rounded-md transition ${viewMode === 'list' ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-600' : 'text-gray-500'}`}
                >
                    <List size={20} />
                </button>
                <button 
                    onClick={() => setViewMode('map')}
                    className={`p-2 rounded-md transition ${viewMode === 'map' ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-600' : 'text-gray-500'}`}
                >
                    <MapIcon size={20} />
                </button>
            </div>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide mb-2">
             <FilterButton label="All Jobs" value="All" />
             <FilterButton label="Construction" value="Construction" />
             <FilterButton label="Cleaning" value="Cleaning" />
             <FilterButton label="Plumbing" value="Plumber" />
             <FilterButton label="Electrical" value="Electrician" />
        </div>

        <div className="relative mb-3">
             <Search size={16} className="absolute left-3 top-3 text-gray-400" />
             <input 
               type="text" 
               value={keyword}
               onChange={(e) => setKeyword(e.target.value)}
               placeholder={isListening ? t.listening : t.speakNow}
               className={`w-full pl-9 pr-12 p-2.5 text-sm border rounded-xl bg-white dark:bg-gray-800 dark:border-gray-700 dark:text-white shadow-sm transition-all ${isListening ? 'border-red-400 ring-2 ring-red-100' : ''}`}
             />
             
             <button 
                onClick={handleVoiceSearch}
                className={`absolute right-2 top-1.5 p-1.5 rounded-lg transition-all ${isListening ? 'bg-red-500 text-white animate-pulse' : 'text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700'}`}
             >
                {isListening ? <Loader2 size={18} className="animate-spin" /> : <Mic size={18} />}
             </button>
        </div>

        <button 
          onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
          className="flex items-center gap-2 text-sm text-blue-600 dark:text-blue-400 font-medium hover:underline"
        >
          <SlidersHorizontal size={16} /> 
          {showAdvancedFilters ? "Hide Filters" : "Advanced Filters"}
        </button>

        {showAdvancedFilters && (
          <div className="mt-3 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm space-y-4">
             <div>
                <label className="text-xs font-semibold text-gray-500 uppercase mb-1 block">Min Daily Rate (₹)</label>
                <input 
                  type="number" 
                  value={minBudget}
                  onChange={(e) => setMinBudget(e.target.value)}
                  placeholder="e.g. 500"
                  className="w-full p-2 text-sm border rounded-lg bg-gray-50 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                />
             </div>

             <div>
                <div className="flex justify-between mb-1">
                   <label className="text-xs font-semibold text-gray-500 uppercase">Max Distance</label>
                   <span className="text-xs font-bold text-blue-600">{maxDistance} km</span>
                </div>
                <input 
                  type="range" 
                  min="1" 
                  max="100" 
                  value={maxDistance}
                  onChange={(e) => setMaxDistance(Number(e.target.value))}
                  className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700"
                />
                {!userLocation && <p className="text-xs text-red-500 mt-1">Location permission needed</p>}
             </div>
          </div>
        )}
      </div>

      <div className="space-y-4">
        {loading ? (
             <div className="flex justify-center py-10"><Loader2 className="animate-spin text-blue-600" size={32} /></div>
        ) : filteredJobs.length === 0 ? (
          <div className="text-center py-10 bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
             <div className="mx-auto bg-gray-100 dark:bg-gray-700 p-3 rounded-full w-12 h-12 flex items-center justify-center mb-2">
                 <Filter size={20} className="text-gray-400 dark:text-gray-300" />
             </div>
            <p className="text-gray-500 dark:text-gray-400">No jobs found matching your filters.</p>
            <button onClick={resetFilters} className="text-blue-600 dark:text-blue-400 text-sm mt-2 font-medium hover:underline">Reset All</button>
          </div>
        ) : (
          viewMode === 'list' ? (
            filteredJobs.map(job => (
                <JobCard 
                    key={job.id} 
                    job={job} 
                    userRole={UserRole.WORKER}
                    currentUserId={user?.id}
                    currentUserName={user?.name}
                    onAction={handleApply}
                    actionLabel={job.applicants.includes(user?.id || '') ? "Applied" : t.apply}
                />
            ))
          ) : (
             <div className="relative h-[60vh] rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700 shadow-sm">
                <Map 
                    mode="view" 
                    jobs={filteredJobs} 
                    height="100%" 
                    initialLocation={userLocation}
                    onCenterChange={handleMapCenterChange}
                />
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-[400] bg-white dark:bg-gray-800 px-4 py-2 rounded-full shadow-lg text-xs font-bold text-blue-600 flex items-center gap-2">
                    <RefreshCw size={12} className="animate-spin" />
                    Searching area...
                </div>
             </div>
          )
        )}
      </div>
    </Layout>
  );
};