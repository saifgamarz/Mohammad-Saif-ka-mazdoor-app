export enum UserRole {
  WORKER = 'WORKER',
  EMPLOYER = 'EMPLOYER',
  ADMIN = 'ADMIN'
}

export enum JobStatus {
  OPEN = 'OPEN',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED'
}

export interface Review {
  id: string;
  jobId: string; // Link review to specific job
  reviewerId: string;
  reviewerName: string;
  rating: number; // 1-5
  comment: string;
  createdAt: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  password?: string;
  role: UserRole;
  location?: { lat: number; lng: number; address: string };
  rating: number;
  joinedAt: string;
  // Worker specific
  skills?: string[];
  dailyRate?: number;
  isAvailable?: boolean;
  bio?: string;
  reviews?: Review[]; // Array of received reviews
}

export interface Job {
  id: string;
  employerId: string;
  employerName: string;
  title: string;
  description: string;
  skillsRequired: string[];
  location: { lat: number; lng: number; address: string };
  budget: number;
  status: JobStatus;
  createdAt: string;
  applicants: string[]; // Worker IDs
  hiredWorkerId?: string;
  imageLink?: string; // Optional image URL
  employerRated?: boolean; // Has employer rated the worker for this job?
  workerRated?: boolean;   // Has worker rated the employer for this job?
}

export interface Message {
  id: string;
  jobId: string;
  jobTitle: string;
  senderId: string;
  senderName: string;
  receiverId: string;
  content: string;
  timestamp: string;
  read: boolean;
}

export interface Notification {
  id: string;
  userId: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export enum Language {
  ENGLISH = 'en',
  HINDI = 'hi',
  BENGALI = 'bn',
  MARATHI = 'mr'
}