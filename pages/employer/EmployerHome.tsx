import React, { useEffect, useState } from 'react';
import { Layout } from '../../components/Layout';
import { useApp } from '../../context/AppContext';
import { storageService } from '../../services/storageService';
import { Job, JobStatus, UserRole, User } from '../../types';
import { TRANSLATIONS } from '../../constants';
import { Plus, Users, CheckCircle, Filter, RefreshCcw, Star, X, Mail, MapPin, Trash2, Edit, Save, Check, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';

export const EmployerHome: React.FC = () => {
  const { user, language } = useApp();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<string>('ALL');
  
  // Modals state
  const [ratingModal, setRatingModal] = useState<{ isOpen: boolean, jobId: string, workerId: string } | null>(null);
  const [viewApplicantsJobId, setViewApplicantsJobId] = useState<string | null>(null);
  const [applicants, setApplicants] = useState<User[]>([]);
  const [loadingApplicants, setLoadingApplicants] = useState(false);
  const [editJobModal, setEditJobModal] = useState<Job | null>(null);
  
  // Track which worker is being hired (for 2-step confirmation)
  const [confirmingWorkerId, setConfirmingWorkerId] = useState<string | null>(null);
  
  // Track which job is being completed (for 2-step confirmation)
  const [confirmingCompleteJobId, setConfirmingCompleteJobId] = useState<string | null>(null);

  // Track which job is being deleted (for 2-step confirmation)
  const [confirmingDeleteJobId, setConfirmingDeleteJobId] = useState<string | null>(null);

  // Rating form state
  const [ratingValue, setRatingValue] = useState(0);
  const [ratingComment, setRatingComment] = useState('');
  
  const t = TRANSLATIONS[language];

  useEffect(() => {
    if (user) {
      refreshJobs();
    }
  }, [user]);

  useEffect(() => {
    if (viewApplicantsJobId) {
        fetchApplicants(viewApplicantsJobId);
    }
  }, [viewApplicantsJobId]);

  const refreshJobs = async () => {
    if (user) {
        setLoading(true);
        const myJobs = await storageService.getJobs({ employerId: user.id });
        setJobs(myJobs);
        setLoading(false);
    }
  }

  const fetchApplicants = async (jobId: string) => {
      setLoadingApplicants(true);
      const job = jobs.find(j => j.id === jobId);
      if (job && job.applicants.length > 0) {
          const apps = await Promise.all(job.applicants.map(id => storageService.getWorkerById(id)));
          setApplicants(apps.filter(Boolean) as User[]);
      } else {
          setApplicants([]);
      }
      setLoadingApplicants(false);
  };

  const executeComplete = async (jobId: string) => {
      await storageService.completeJob(jobId);
      setConfirmingCompleteJobId(null);
      refreshJobs();
      setTimeout(() => alert("Job marked as completed!"), 100);
  };

  const handleRepost = async (jobId: string) => {
      const newJob = await storageService.repostJob(jobId);
      if (newJob) {
          alert("Job re-posted successfully!");
          refreshJobs();
      }
  };

  const executeHire = async (jobId: string, workerId: string) => {
      await storageService.hireWorker(jobId, workerId);
      
      setConfirmingWorkerId(null);
      setViewApplicantsJobId(null);
      
      refreshJobs();
      
      setTimeout(() => alert("Worker hired successfully!"), 100);
  };

  const executeDelete = async (jobId: string) => {
      await storageService.deleteJob(jobId);
      setConfirmingDeleteJobId(null);
      refreshJobs();
  };

  const saveJobEdit = async () => {
      if (editJobModal) {
          await storageService.updateJob(editJobModal);
          setEditJobModal(null);
          refreshJobs();
      }
  };

  const submitRating = async () => {
      if (!ratingModal || !user) return;
      
      await storageService.addReview(ratingModal.workerId, ratingModal.jobId, {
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

  const filteredJobs = jobs.filter(job => {
    if (activeFilter === 'ALL') return true;
    return job.status === activeFilter;
  });

  const FilterTab = ({ label, value }: { label: string, value: string }) => (
    <button
      onClick={() => setActiveFilter(value)}
      className={`px-4 py-2 rounded-full text-sm font-medium transition-all whitespace-nowrap
        ${activeFilter === value 
          ? 'bg-blue-600 text-white shadow-md' 
          : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-gray-50'
        }`}
    >
      {label}
    </button>
  );

  const isOldJob = (job: Job) => {
      const days = (new Date().getTime() - new Date(job.createdAt).getTime()) / (1000 * 3600 * 24);
      return days > 7;
  };

  const closeApplicantsModal = () => {
      setViewApplicantsJobId(null);
      setConfirmingWorkerId(null);
      setApplicants([]);
  };

  return (
    <Layout>
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold text-gray-800 dark:text-white">{t.myJobs}</h2>
        <Link to="/post-job" className="bg-blue-600 text-white p-2 rounded-full shadow-lg hover:bg-blue-700">
            <Plus size={24} />
        </Link>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-4 scrollbar-hide mb-2">
        <FilterTab label="All Jobs" value="ALL" />
        <FilterTab label="Open" value={JobStatus.OPEN} />
        <FilterTab label="In Progress" value={JobStatus.IN_PROGRESS} />
        <FilterTab label="Completed" value={JobStatus.COMPLETED} />
      </div>

      <div className="space-y-4">
        {loading ? (
             <div className="flex justify-center py-10"><Loader2 className="animate-spin text-blue-600" size={32} /></div>
        ) : filteredJobs.length === 0 ? (
          <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-xl border-2 border-dashed border-gray-200 dark:border-gray-700">
             <div className="bg-gray-100 dark:bg-gray-700 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <Filter size={32} className="text-gray-400 dark:text-gray-300" />
             </div>
            <p className="text-gray-500 dark:text-gray-400 mb-4">No jobs found in this category.</p>
            {activeFilter === 'ALL' && (
               <Link to="/post-job" className="text-blue-600 dark:text-blue-400 font-semibold hover:underline">{t.postJob}</Link>
            )}
          </div>
        ) : (
          filteredJobs.map(job => (
            <div key={job.id} className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 transition-colors relative">
               
               <div className="flex justify-between items-start mb-2">
                    <div className="flex-1 pr-2">
                        <h3 className="font-bold text-gray-800 dark:text-white">{job.title}</h3>
                    </div>
                    
                    <div className="flex items-center gap-2">
                         <span className={`text-xs px-2 py-1 rounded-full font-medium 
                            ${job.status === JobStatus.OPEN ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' : 
                              job.status === JobStatus.COMPLETED ? 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200' : 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'}`}>
                            {job.status.replace('_', ' ')}
                        </span>
                    </div>
               </div>

               {job.status === JobStatus.OPEN && (
                   <div className="flex justify-end gap-2 mb-2">
                       <button 
                           onClick={() => setEditJobModal(job)}
                           className="p-1.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition"
                           title="Edit Job"
                       >
                           <Edit size={16} />
                       </button>
                       <button 
                           onClick={() => {
                               if (confirmingDeleteJobId === job.id) {
                                   executeDelete(job.id);
                               } else {
                                   setConfirmingDeleteJobId(job.id);
                                   setTimeout(() => setConfirmingDeleteJobId(null), 3000); 
                               }
                           }}
                           className={`p-1.5 rounded-lg transition flex items-center gap-1 ${
                               confirmingDeleteJobId === job.id 
                               ? 'bg-red-500 text-white' 
                               : 'text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20'
                           }`}
                           title="Delete Job"
                       >
                           <Trash2 size={16} />
                           {confirmingDeleteJobId === job.id && <span className="text-xs font-bold">Sure?</span>}
                       </button>
                   </div>
               )}

               <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">Applicants: {job.applicants.length}</p>
               
               <div className="flex gap-2">
                   {job.status === JobStatus.OPEN && (
                       <>
                        <button 
                           onClick={() => setViewApplicantsJobId(job.id)}
                           className="flex-1 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 py-2 rounded-lg text-sm font-medium hover:bg-blue-100 dark:hover:bg-blue-900/50 flex justify-center items-center gap-2"
                        >
                           <Users size={16} /> View Applicants
                        </button>
                        {isOldJob(job) && (
                            <button 
                                onClick={() => handleRepost(job.id)}
                                className="flex-1 bg-orange-50 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 py-2 rounded-lg text-sm font-medium hover:bg-orange-100 dark:hover:bg-orange-900/50 flex justify-center items-center gap-2">
                                <RefreshCcw size={16} /> Re-post
                            </button>
                        )}
                       </>
                   )}

                   {job.status === JobStatus.IN_PROGRESS && (
                       <button 
                        onClick={() => {
                            if (confirmingCompleteJobId === job.id) {
                                executeComplete(job.id);
                            } else {
                                setConfirmingCompleteJobId(job.id);
                            }
                        }}
                        className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all flex justify-center items-center gap-2
                            ${confirmingCompleteJobId === job.id
                                ? 'bg-orange-500 text-white animate-pulse shadow-lg' 
                                : 'bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-300 hover:bg-green-100 dark:hover:bg-green-900/50'
                            }`}
                       >
                           {confirmingCompleteJobId === job.id ? (
                               <span className="font-bold">TAP TO CONFIRM</span>
                           ) : (
                               <>
                                <CheckCircle size={16} /> Mark Complete
                               </>
                           )}
                       </button>
                   )}

                   {job.status === JobStatus.COMPLETED && job.hiredWorkerId && (
                       job.employerRated ? (
                           <div className="flex-1 bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 py-2 rounded-lg text-sm font-bold flex justify-center items-center gap-2 cursor-default">
                               <Check size={16} /> Rated
                           </div>
                       ) : (
                           <button 
                            onClick={() => setRatingModal({ isOpen: true, jobId: job.id, workerId: job.hiredWorkerId! })}
                            className="flex-1 bg-yellow-50 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300 py-2 rounded-lg text-sm font-medium hover:bg-yellow-100 dark:hover:bg-yellow-900/50 flex justify-center items-center gap-2"
                           >
                               <Star size={16} /> Rate Worker
                           </button>
                       )
                   )}
               </div>
            </div>
          ))
        )}
      </div>

      {viewApplicantsJobId && (
        <div className="fixed inset-0 z-[100] bg-black/50 flex items-center justify-center p-4">
           <div className="bg-white dark:bg-gray-800 rounded-xl w-full max-w-md shadow-2xl animate-in fade-in zoom-in duration-200 flex flex-col max-h-[80vh]">
              <div className="p-4 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center">
                  <h3 className="font-bold text-lg text-gray-900 dark:text-white">Applicants</h3>
                  <button onClick={closeApplicantsModal}><X size={20} className="text-gray-500" /></button>
              </div>
              
              <div className="p-4 overflow-y-auto custom-scrollbar flex-1">
                  {loadingApplicants ? (
                      <div className="flex justify-center py-8"><Loader2 className="animate-spin text-blue-500" /></div>
                  ) : applicants.length === 0 ? (
                      <div className="text-center py-8 text-gray-500">
                          <Users size={48} className="mx-auto text-gray-300 mb-2" />
                          <p>No applicants yet.</p>
                      </div>
                  ) : (
                      <div className="space-y-3">
                          {applicants.map(worker => (
                              <div key={worker.id} className="bg-gray-50 dark:bg-gray-700/50 p-3 rounded-lg border border-gray-200 dark:border-gray-600">
                                  <div className="flex justify-between items-start mb-2">
                                      <div>
                                          <h4 className="font-bold text-gray-800 dark:text-white">{worker.name}</h4>
                                          <div className="flex items-center gap-1 text-xs text-yellow-500 font-medium">
                                              <Star size={12} fill="currentColor" /> {worker.rating}
                                          </div>
                                      </div>
                                      <button 
                                          type="button"
                                          onClick={(e) => {
                                              e.stopPropagation();
                                              if (confirmingWorkerId === worker.id) {
                                                  executeHire(viewApplicantsJobId, worker.id);
                                              } else {
                                                  setConfirmingWorkerId(worker.id);
                                              }
                                          }}
                                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all min-w-[70px] ${
                                              confirmingWorkerId === worker.id 
                                              ? 'bg-orange-500 text-white hover:bg-orange-600 animate-pulse'
                                              : 'bg-green-600 text-white hover:bg-green-700'
                                          }`}
                                      >
                                          {confirmingWorkerId === worker.id ? 'CONFIRM?' : 'HIRE'}
                                      </button>
                                  </div>
                                  
                                  <div className="grid grid-cols-2 gap-2 text-xs text-gray-600 dark:text-gray-300 mb-2">
                                      <div className="flex items-center gap-1">
                                          <Mail size={12} /> <span className="truncate max-w-[120px]">{worker.email}</span>
                                      </div>
                                      <div className="flex items-center gap-1">
                                          <MapPin size={12} /> {worker.location?.address.split(',')[0] || 'Unknown'}
                                      </div>
                                  </div>

                                  {worker.skills && (
                                      <div className="flex flex-wrap gap-1">
                                          {worker.skills.map(skill => (
                                              <span key={skill} className="bg-white dark:bg-gray-800 border dark:border-gray-600 px-1.5 py-0.5 rounded text-[10px] text-gray-500 dark:text-gray-400">
                                                  {skill}
                                              </span>
                                          ))}
                                      </div>
                                  )}
                              </div>
                          ))}
                      </div>
                  )}
              </div>
           </div>
        </div>
      )}

      {editJobModal && (
          <div className="fixed inset-0 z-[100] bg-black/50 flex items-center justify-center p-4">
              <div className="bg-white dark:bg-gray-800 rounded-xl p-6 w-full max-w-sm shadow-2xl animate-in fade-in zoom-in duration-200">
                  <div className="flex justify-between items-center mb-4">
                      <h3 className="font-bold text-lg text-gray-900 dark:text-white">Edit Job</h3>
                      <button onClick={() => setEditJobModal(null)}><X size={20} className="text-gray-500" /></button>
                  </div>

                  <div className="space-y-4">
                      <div>
                          <label className="block text-xs font-medium text-gray-500 uppercase mb-1">Title</label>
                          <input 
                              type="text" 
                              value={editJobModal.title}
                              onChange={(e) => setEditJobModal({...editJobModal, title: e.target.value})}
                              className="w-full p-2 border rounded-lg bg-gray-50 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                          />
                      </div>
                      <div>
                          <label className="block text-xs font-medium text-gray-500 uppercase mb-1">Budget (₹)</label>
                          <input 
                              type="number" 
                              value={editJobModal.budget}
                              onChange={(e) => setEditJobModal({...editJobModal, budget: Number(e.target.value)})}
                              className="w-full p-2 border rounded-lg bg-gray-50 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                          />
                      </div>
                      <div>
                          <label className="block text-xs font-medium text-gray-500 uppercase mb-1">Description</label>
                          <textarea 
                              value={editJobModal.description}
                              onChange={(e) => setEditJobModal({...editJobModal, description: e.target.value})}
                              rows={3}
                              className="w-full p-2 border rounded-lg bg-gray-50 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                          />
                      </div>
                      
                      <button 
                          onClick={saveJobEdit}
                          className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700 flex items-center justify-center gap-2"
                      >
                          <Save size={18} /> Save Changes
                      </button>
                  </div>
              </div>
          </div>
      )}

      {ratingModal && (
          <div className="fixed inset-0 z-[100] bg-black/50 flex items-center justify-center p-4">
              <div className="bg-white dark:bg-gray-800 rounded-xl p-6 w-full max-w-sm shadow-2xl animate-in fade-in zoom-in duration-200">
                  <div className="flex justify-between items-center mb-4">
                      <h3 className="font-bold text-lg text-gray-900 dark:text-white">Rate Worker</h3>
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
};