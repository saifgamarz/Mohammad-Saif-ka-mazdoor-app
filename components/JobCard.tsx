import React, { useState } from 'react';
import { Job, JobStatus, UserRole } from '../types';
import { MapPin, IndianRupee, Briefcase, MessageCircle, Send, Volume2, Mic, Loader2 } from 'lucide-react';
import { storageService } from '../services/storageService';
import { speechService } from '../services/speechService';
import { useApp } from '../context/AppContext';

interface JobCardProps {
  job: Job;
  userRole: UserRole;
  onAction: (jobId: string) => void;
  actionLabel: string;
  currentUserId?: string;
  currentUserName?: string;
}

export const JobCard: React.FC<JobCardProps> = ({ job, userRole, onAction, actionLabel, currentUserId, currentUserName }) => {
  const { language } = useApp();
  const [showMsgInput, setShowMsgInput] = useState(false);
  const [message, setMessage] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);

  const statusColor = {
    [JobStatus.OPEN]: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
    [JobStatus.IN_PROGRESS]: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
    [JobStatus.COMPLETED]: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200',
    [JobStatus.CANCELLED]: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
  };

  const handleSendMessage = async () => {
    if (!message.trim() || !currentUserId || !currentUserName) return;
    
    await storageService.sendMessage({
      jobId: job.id,
      jobTitle: job.title,
      senderId: currentUserId,
      senderName: currentUserName,
      receiverId: job.employerId,
      content: message
    });
    
    alert("Message sent!");
    setMessage('');
    setShowMsgInput(false);
  };

  const handleReadAloud = () => {
    if (isPlaying) {
        speechService.stopSpeaking();
        setIsPlaying(false);
    } else {
        const textToRead = `${job.title}. Budget ${job.budget} rupees. ${job.description}`;
        // Map app language to speech language
        const langMap: Record<string, string> = {
            'en': 'en-IN', 'hi': 'hi-IN', 'bn': 'bn-IN', 'mr': 'mr-IN'
        };
        const speechLang = langMap[language] || 'en-IN';
        
        speechService.speak(textToRead, speechLang);
        setIsPlaying(true);
        // Reset playing state after estimated time (rough approximation) or just let user toggle
        setTimeout(() => setIsPlaying(false), 5000); 
    }
  };

  const handleVoiceType = () => {
    if (isListening) return;
    setIsListening(true);
    
    const langMap: Record<string, string> = {
        'en': 'en-IN', 'hi': 'hi-IN', 'bn': 'bn-IN', 'mr': 'mr-IN'
    };
    const speechLang = langMap[language] || 'en-IN';

    speechService.startListening(
        (text) => {
            setMessage(prev => prev + " " + text);
            setIsListening(false);
        },
        () => setIsListening(false),
        speechLang
    );
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 mb-4 transition hover:shadow-md overflow-hidden">
      {/* Optional Image */}
      {job.imageLink && (
        <div className="h-40 w-full overflow-hidden">
          <img 
            src={job.imageLink} 
            alt={job.title} 
            className="w-full h-full object-cover"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = 'none';
            }}
          />
        </div>
      )}

      <div className="p-4">
        <div className="flex justify-between items-start mb-2">
          <h3 className="font-bold text-lg text-gray-800 dark:text-white flex-1">{job.title}</h3>
          
          <div className="flex items-center gap-2">
             <button 
                onClick={handleReadAloud}
                className={`p-1.5 rounded-full transition-colors ${isPlaying ? 'bg-blue-100 text-blue-600 animate-pulse' : 'bg-gray-100 text-gray-500 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300'}`}
                title="Read Aloud"
             >
                 <Volume2 size={16} />
             </button>
             <span className={`text-xs px-2 py-1 rounded-full font-medium ${statusColor[job.status]}`}>
               {job.status.replace('_', ' ')}
             </span>
          </div>
        </div>
        
        <p className="text-gray-600 dark:text-gray-300 text-sm mb-3 line-clamp-2">{job.description}</p>
        
        <div className="space-y-2 mb-4">
          <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
            <MapPin size={16} className="mr-2 text-blue-500 dark:text-blue-400" />
            {job.location.address}
          </div>
          <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
            <IndianRupee size={16} className="mr-2 text-green-500 dark:text-green-400" />
            ₹{job.budget} / day
          </div>
          <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
            <Briefcase size={16} className="mr-2 text-purple-500 dark:text-purple-400" />
            {job.skillsRequired.join(', ')}
          </div>
        </div>

        {/* Message Input Area */}
        {showMsgInput && (
          <div className="mb-4 flex gap-2">
            <div className="relative flex-1">
                <input 
                type="text" 
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write message..."
                className="w-full border dark:border-gray-600 rounded-lg px-3 py-2 pr-9 text-sm focus:outline-none focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                />
                <button 
                    onClick={handleVoiceType}
                    className={`absolute right-1.5 top-1.5 p-1 rounded-md ${isListening ? 'text-red-500 animate-pulse' : 'text-gray-400 hover:text-gray-600'}`}
                >
                    {isListening ? <Loader2 size={14} className="animate-spin" /> : <Mic size={14} />}
                </button>
            </div>
            <button 
              onClick={handleSendMessage}
              className="bg-blue-600 text-white p-2 rounded-lg hover:bg-blue-700"
            >
              <Send size={16} />
            </button>
          </div>
        )}

        <div className="flex gap-2">
          <button 
            onClick={() => onAction(job.id)}
            className={`flex-1 py-2.5 rounded-lg font-medium text-sm transition-colors ${
              job.status !== JobStatus.OPEN && userRole === UserRole.WORKER
                ? 'bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-400 cursor-not-allowed'
                : 'bg-blue-600 dark:bg-blue-600 text-white hover:bg-blue-700 dark:hover:bg-blue-500'
            }`}
            disabled={job.status !== JobStatus.OPEN && userRole === UserRole.WORKER}
          >
            {actionLabel}
          </button>

          {/* Message Button for Workers */}
          {userRole === UserRole.WORKER && (
            <button 
              onClick={() => setShowMsgInput(!showMsgInput)}
              className="bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 p-2.5 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600"
            >
              <MessageCircle size={20} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};