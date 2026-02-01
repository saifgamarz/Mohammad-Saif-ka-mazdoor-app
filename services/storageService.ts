import { User, Job, JobStatus, UserRole, Message, Review } from '../types';

// Storage Keys
const KEYS = {
  USERS: 'mkd_users',
  JOBS: 'mkd_jobs',
  MESSAGES: 'mkd_messages',
  REVIEWS: 'mkd_reviews',
  CURRENT_USER: 'mkd_current_user_id'
};

// Helper to simulate network delay
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Helper to get data
const get = <T>(key: string, defaultVal: T): T => {
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : defaultVal;
};

// Helper to set data
const set = (key: string, value: any) => {
  localStorage.setItem(key, JSON.stringify(value));
};

// Seed initial data if empty
const seedData = () => {
    if (!localStorage.getItem(KEYS.USERS)) {
        const dummyUsers: User[] = [
            {
                id: 'worker1',
                name: 'Ramu Kaka',
                email: 'ramu@worker.com',
                password: 'password',
                role: UserRole.WORKER,
                location: { lat: 28.6139, lng: 77.2090, address: "Connaught Place, Delhi" },
                rating: 4.8,
                joinedAt: new Date().toISOString(),
                skills: ['Painter', 'Cleaner'],
                isAvailable: true,
                bio: '10 years experience in house painting.'
            },
            {
                id: 'employer1',
                name: 'Vikram Seth',
                email: 'vikram@employer.com',
                password: 'password',
                role: UserRole.EMPLOYER,
                location: { lat: 28.5355, lng: 77.3910, address: "Noida Sector 18" },
                rating: 5.0,
                joinedAt: new Date().toISOString()
            }
        ];
        set(KEYS.USERS, dummyUsers);
    }
    
    if (!localStorage.getItem(KEYS.JOBS)) {
        const dummyJobs: Job[] = [
            {
                id: 'job1',
                employerId: 'employer1',
                employerName: 'Vikram Seth',
                title: 'House Painting Needed',
                description: 'Need 2 rooms painted. White wash and distemper.',
                budget: 800,
                location: { lat: 28.5355, lng: 77.3910, address: "Noida Sector 18" },
                skillsRequired: ['Painter'],
                status: JobStatus.OPEN,
                createdAt: new Date().toISOString(),
                applicants: []
            }
        ];
        set(KEYS.JOBS, dummyJobs);
    }
};

// Run seed
seedData();

export const storageService = {
  // Auth & User
  loginOrRegister: async (email: string, password: string, role: UserRole): Promise<User> => {
    await delay(300);
    const users = get<User[]>(KEYS.USERS, []);
    
    // Try to login
    let user = users.find(u => u.email === email);
    
    if (user) {
        if (user.password && user.password !== password) {
            throw new Error("INCORRECT_PASSWORD");
        }
    } else {
        // Register new user
        user = {
            id: Date.now().toString(),
            name: email.split('@')[0],
            email,
            password,
            role,
            rating: 5.0,
            joinedAt: new Date().toISOString(),
            location: { lat: 28.6139, lng: 77.2090, address: "New Delhi" },
            skills: role === UserRole.WORKER ? ['Helper'] : [],
            isAvailable: true,
            bio: ''
        };
        users.push(user);
        set(KEYS.USERS, users);
    }
    
    localStorage.setItem(KEYS.CURRENT_USER, user.id);
    return user;
  },

  getCurrentUser: async (uid: string): Promise<User | null> => {
    const users = get<User[]>(KEYS.USERS, []);
    const user = users.find(u => u.id === uid) || null;
    
    if (user) {
        const reviews = get<any[]>(KEYS.REVIEWS, []);
        user.reviews = reviews.filter(r => r.targetUserId === uid);
    }
    return user;
  },

  getSessionUser: async (): Promise<User | null> => {
    const uid = localStorage.getItem(KEYS.CURRENT_USER);
    if (!uid) return null;
    return storageService.getCurrentUser(uid);
  },

  logout: async () => {
    localStorage.removeItem(KEYS.CURRENT_USER);
  },

  updateUser: async (updatedUser: User) => {
    await delay(200);
    const users = get<User[]>(KEYS.USERS, []);
    const index = users.findIndex(u => u.id === updatedUser.id);
    if (index !== -1) {
        users[index] = updatedUser;
        set(KEYS.USERS, users);
    }
  },

  getWorkerById: async (id: string): Promise<User | undefined> => {
    const users = get<User[]>(KEYS.USERS, []);
    return users.find(u => u.id === id);
  },

  // Jobs
  postJob: async (jobData: Omit<Job, 'id' | 'createdAt' | 'applicants' | 'status'>) => {
    await delay(300);
    const jobs = get<Job[]>(KEYS.JOBS, []);
    
    const newJob: Job = {
        id: Date.now().toString(),
        createdAt: new Date().toISOString(),
        status: JobStatus.OPEN,
        applicants: [],
        ...jobData
    };
    
    jobs.push(newJob);
    set(KEYS.JOBS, jobs);
    return newJob;
  },

  updateJob: async (updatedJob: Job) => {
    await delay(200);
    const jobs = get<Job[]>(KEYS.JOBS, []);
    const index = jobs.findIndex(j => j.id === updatedJob.id);
    if (index !== -1) {
        jobs[index] = updatedJob;
        set(KEYS.JOBS, jobs);
    }
  },

  deleteJob: async (jobId: string) => {
    await delay(200);
    let jobs = get<Job[]>(KEYS.JOBS, []);
    jobs = jobs.filter(j => j.id !== jobId);
    set(KEYS.JOBS, jobs);
  },

  repostJob: async (jobId: string) => {
    await delay(200);
    const jobs = get<Job[]>(KEYS.JOBS, []);
    const original = jobs.find(j => j.id === jobId);
    if (!original) return;

    const newJob: Job = {
        ...original,
        id: Date.now().toString(),
        createdAt: new Date().toISOString(),
        status: JobStatus.OPEN,
        applicants: [],
        hiredWorkerId: undefined,
        employerRated: false,
        workerRated: false
    };

    jobs.unshift(newJob);
    set(KEYS.JOBS, jobs);
    return newJob;
  },

  getJobs: async (filter?: { employerId?: string, workerId?: string }): Promise<Job[]> => {
    await delay(200);
    let jobs = get<Job[]>(KEYS.JOBS, []);
    
    jobs.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    if (filter?.employerId) {
        return jobs.filter(j => j.employerId === filter.employerId);
    }
    
    if (filter?.workerId) {
        return jobs.filter(j => j.applicants.includes(filter.workerId!));
    }

    return jobs.filter(j => j.status === JobStatus.OPEN);
  },

  applyToJob: async (jobId: string, workerId: string) => {
    await delay(200);
    const jobs = get<Job[]>(KEYS.JOBS, []);
    const job = jobs.find(j => j.id === jobId);
    if (job && !job.applicants.includes(workerId)) {
        job.applicants.push(workerId);
        set(KEYS.JOBS, jobs);
    }
  },

  hireWorker: async (jobId: string, workerId: string) => {
    await delay(200);
    const jobs = get<Job[]>(KEYS.JOBS, []);
    const job = jobs.find(j => j.id === jobId);
    if (job) {
        job.status = JobStatus.IN_PROGRESS;
        job.hiredWorkerId = workerId;
        set(KEYS.JOBS, jobs);
    }
  },

  completeJob: async (jobId: string) => {
    await delay(200);
    const jobs = get<Job[]>(KEYS.JOBS, []);
    const job = jobs.find(j => j.id === jobId);
    if (job) {
        job.status = JobStatus.COMPLETED;
        set(KEYS.JOBS, jobs);
    }
  },

  // Reviews & Rating
  addReview: async (targetUserId: string, jobId: string, review: Omit<Review, 'id' | 'createdAt' | 'jobId'>) => {
    await delay(200);
    
    const reviews = get<any[]>(KEYS.REVIEWS, []);
    const newReview = {
        id: Date.now().toString(),
        createdAt: new Date().toISOString(),
        jobId,
        targetUserId,
        ...review
    };
    reviews.push(newReview);
    set(KEYS.REVIEWS, reviews);

    const users = get<User[]>(KEYS.USERS, []);
    const userIndex = users.findIndex(u => u.id === targetUserId);
    if (userIndex !== -1) {
        const userReviews = reviews.filter(r => r.targetUserId === targetUserId);
        const total = userReviews.reduce((acc, r) => acc + r.rating, 0);
        users[userIndex].rating = parseFloat((total / userReviews.length).toFixed(1));
        set(KEYS.USERS, users);
    }

    const jobs = get<Job[]>(KEYS.JOBS, []);
    const job = jobs.find(j => j.id === jobId);
    if (job) {
        if (job.employerId === review.reviewerId) {
            job.employerRated = true;
        } else {
            job.workerRated = true;
        }
        set(KEYS.JOBS, jobs);
    }
  },

  // Messages
  sendMessage: async (msgData: Omit<Message, 'id' | 'timestamp' | 'read'>) => {
    await delay(100);
    const messages = get<Message[]>(KEYS.MESSAGES, []);
    const newMessage: Message = {
        id: Date.now().toString(),
        timestamp: new Date().toISOString(),
        read: false,
        ...msgData
    };
    messages.push(newMessage);
    set(KEYS.MESSAGES, messages);
  },

  getMessages: async (userId: string): Promise<Message[]> => {
    await delay(200);
    const messages = get<Message[]>(KEYS.MESSAGES, []);
    return messages
        .filter(m => m.senderId === userId || m.receiverId === userId)
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  },

  markConversationAsRead: async (userId: string, partnerId: string, jobId: string) => {
      const messages = get<Message[]>(KEYS.MESSAGES, []);
      let changed = false;
      messages.forEach(m => {
          if (m.receiverId === userId && m.senderId === partnerId && m.jobId === jobId && !m.read) {
              m.read = true;
              changed = true;
          }
      });
      if (changed) set(KEYS.MESSAGES, messages);
  }
};