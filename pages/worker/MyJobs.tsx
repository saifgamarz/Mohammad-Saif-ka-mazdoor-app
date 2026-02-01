import React, { useEffect, useState } from 'react';
import { Layout } from '../../components/Layout';
import { JobCard } from '../../components/JobCard';
import { useApp } from '../../context/AppContext';
import { storageService } from '../../services/storageService';
import { Job, UserRole, JobStatus } from '../../types';
import { TRANSLATIONS } from '../../constants';
import { ClipboardList, Clock, CheckCircle2, Briefcase, MessageSquareDashed, Star, X, Check, Loader2 } from 'lucide-react';

export const MyJobs: React.FC = () => {
  const { user, language } = useApp();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [ratingModal, setRatingModal] = useState<{ isOpen: boolean, jobId: string, employerId: string } | null>(null);
  const [ratingValue, setRatingValue] = useState(0);
  const [ratingComment, setRatingComment] = useState('');
  const t = TRANSLATIONS[language];

  useEffect(() => {
    if (user) {
      refreshJobs();
    }
  }, [user]);

  const refreshJobs = async () => {
    if (user) {
        setLoading(true);
        const myJobs = await storageService.getJobs({ workerId: user.id });
        setJobs(myJobs);
        setLoading(false);
    }
  }

  const submitRating = async () => {
      if (!ratingModal || !user) return;
      
      await storageService.addReview(ratingModal.employerId, ratingModal.jobId, {
          reviewerId: user.id,
          reviewerName: user.name,
          rating: ratingValue,
          comment: ratingComment
      });

      alert("Rating submitted!");
      setRatingModal(null);
      setRatingValue(0);
      setRatingComment('');
      refreshJobs();
  };

  const handleFollowUp = async (job: Job) => {
      if (!user) return;
      await storageService.sendMessage({
          jobId: job.id,
          jobTitle: job.title,
          senderId: user.id,
          senderName: user.name,
          receiverId: job.employerId,
          content: "Hi, I applied for your job earlier. Are you still hiring?"
      });
      alert("Follow-up message sent!");
  };

  const isOldApplication = (job: Job) => {
      const days = (new Date().getTime() - new Date(job.createdAt).getTime()) / (1000 * 3600 * 24);
      return days > 7;
  };

  const getStatusBadge = (job: Job) => {
    if (job.hiredWorkerId === user?.id) {
        if (job.status === JobStatus.COMPLETED) {
             return (
                <div className="flex items-center gap-1 text-green-600 bg-green-50 dark:bg-green-900/20 px-2 py-1 rounded text-xs font-bold border border-green-200 dark:border-green-800">
                    <CheckCircle2 size={12} />
                    COMPLETED
                </div>
             );
        }
        return (
            <div className="flex items-center gap-1 text-blue-600 bg-blue-50 dark:bg-blue-900/20 px-2 py-1 rounded text-xs font-bold border border-blue-200 dark:border-blue-800">
                <Briefcase size={12} />
                HIRED
            </div>
        );
    }
    if (job.status !== JobStatus.OPEN && job.hiredWorkerId !== user?.id) {
        return (
            <div className="text-gray-500 bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded text-xs font-bold">
                NOT SELECTED
            </div>
        );
    }
    return (
        <div className="flex items-center gap-1 text-yellow-600 bg-yellow-50 dark:bg-yellow-900/20 px-2 py-1 rounded text-xs font-bold border border-yellow-200 dark:border-yellow-800">
            <Clock size={12} />
            APPLIED
        </div>
    );
  };

  return (
    <Layout>
      <h2 className="text-xl font-bold mb-6 text-gray-800 dark:text-white flex items-center gap-2">
        <ClipboardList className="text-blue-600 dark:text-blue-400" />
        {t.myJobs}
      </h2>

      <div className="space-y-4">
        {loading ? (
             <div className="flex justify-center py-10"><Loader2 className="animate-spin text-blue-600" size={32} /></div>
        ) : jobs.length === 0 ? (
          <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700">
            <div className="bg-blue-50 dark:bg-blue-900/30 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <ClipboardList size={32} className="text-blue-400" />
            </div>
            <p className="text-gray-600 dark:text-gray-300 font-medium mb-1">No applications yet</p>
            <p className="text-gray-400 text-sm">Jobs you apply for will appear here.</p>
          </div>
        ) : (
          jobs.map(job => (
            <div key={job.id} className="relative bg-white dark:bg-gray-800 rounded-xl shadow-sm">
                 {/* Badge Overlay */}
                <div className="absolute top-4 right-4 z-10">
                    {getStatusBadge(job)}
                </div>
                
                <JobCard
                    job={job}
                    userRole={UserRole.WORKER}
                    onAction={() => {}} // Read-only view mainly
                    actionLabel={job.status === JobStatus.OPEN ? "Waiting..." : "Closed"}
                    currentUserId={user?.id}
                    currentUserName={user?.name}
                />

                {/* Additional Actions based on status */}
                <div className="px-4 pb-4 flex gap-2">
                    {job.status === JobStatus.OPEN && isOldApplication(job) && (
                        <button 
                            onClick={() => handleFollowUp(job)}
                            className="w-full flex items-center justify-center gap-2 bg-purple-50 text-purple-600 py-2 rounded-lg text-sm font-bold hover:bg-purple-100"
                        >
                            <MessageSquareDashed size={16} /> Follow Up
                        </button>
                    )}

                    {job.status === JobStatus.COMPLETED && job.hiredWorkerId === user?.id && (
                         job.workerRated ? (
                             <div className="w-full flex items-center justify-center gap-2 bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 py-2 rounded-lg text-sm font-bold cursor-default">
                                 <Check size={16} /> Rated
                             </div>
                         ) : (
                            <button 
                                onClick={() => setRatingModal({ isOpen: true, jobId: job.id, employerId: job.employerId })}
                                className="w-full flex items-center justify-center gap-2 bg-yellow-50 text-yellow-600 py-2 rounded-lg text-sm font-bold hover:bg-yellow-100"
                            >
                                <Star size={16} /> Rate Employer
                            </button>
                         )
                    )}
                </div>
            </div>
          ))
        )}
      </div>

       {ratingModal && (
          <div className="fixed inset-0 z-[100] bg-black/50 flex items-center justify-center p-4">
              <div className="bg-white dark:bg-gray-800 rounded-xl p-6 w-full max-w-sm shadow-2xl animate-in fade-in zoom-in duration-200">
                  <div className="flex justify-between items-center mb-4">
                      <h3 className="font-bold text-lg text-gray-900 dark:text-white">Rate Employer</h3>
                      <button onClick={() => setRatingModal(null)}><X size={20} className="text-gray-500" /></button>
                  </div>
                  
                  <div className="flex justify-center gap-2 mb-6">
                      {[1, 2, 3, 4, 5].map((star) => (
                          <button key={star} onClick={() => setRatingValue(star)}>
                              <Star 
                                size={32} 
                                className={`${star <= ratingValue ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300 dark:text-gray-600'}`} 
                              />
                          </button>
                      ))}
                  </div>

                  <textarea 
                    className="w-full border border-gray-200 dark:border-gray-700 rounded-lg p-3 text-sm mb-4 bg-gray-50 dark:bg-gray-900 dark:text-white"
                    rows={3}
                    placeholder="Describe your experience..."
                    value={ratingComment}
                    onChange={(e) => setRatingComment(e.target.value)}
                  />

                  <button 
                    disabled={ratingValue === 0}
                    onClick={submitRating}
                    className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700 disabled:bg-gray-300 dark:disabled:bg-gray-700"
                  >
                      Submit Review
                  </button>
              </div>
          </div>
      )}
    </Layout>
  );
}