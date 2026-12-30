import { ObjectId } from 'mongodb';
import type { ApplicationDetails } from '@/lib/applications';
import type { JobKeyword } from '@/lib/keywords';

export interface ResumeRecommendation {
  id: string;
  category: string;
  text: string;
  type: 'strength' | 'improvement' | 'keyword';
}

export interface ResumeDocument extends Partial<ApplicationDetails> {
  _id?: ObjectId;
  userId: string;
  title: string;
  fileName?: string;
  targetRole?: string;
  originalContent?: string;
  jobDescription?: string;
  tailoredContent?: string;
  tailoredChanges?: string[];
  coverLetter?: string;
  keywords?: JobKeyword[];
  atsScore?: number;
  analysis?: string;
  recommendations?: ResumeRecommendation[];
  skills?: string[];
  // How far the resume has got; the job's own progress is `applicationStatus`.
  status: 'draft' | 'analyzed' | 'tailored';
  createdAt: Date;
  updatedAt: Date;
}
