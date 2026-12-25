import { ObjectId } from 'mongodb';

export interface ResumeRecommendation {
  id: string;
  category: string;
  text: string;
  type: 'strength' | 'improvement' | 'keyword';
}

export interface ResumeDocument {
  _id?: ObjectId;
  userId: string;
  title: string;
  fileName?: string;
  targetRole?: string;
  originalContent?: string;
  jobDescription?: string;
  tailoredContent?: string;
  tailoredChanges?: string[];
  atsScore?: number;
  analysis?: string;
  recommendations?: ResumeRecommendation[];
  skills?: string[];
  status: 'draft' | 'analyzed' | 'tailored';
  createdAt: Date;
  updatedAt: Date;
}
