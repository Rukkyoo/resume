import { getDatabase } from '@/lib/mongodb';
import { ResumeDocument } from '@/models/Resume';
import type { ApplicationDetails } from '@/lib/applications';
import { ObjectId } from 'mongodb';
import type { ResumeDetail } from '@/components/dashboard/ResumeDetailModal';

export async function getResumesCollection() {
  const db = await getDatabase();
  return db.collection<ResumeDocument>('resumes');
}

export async function getResumesByUserId(userId: string): Promise<ResumeDocument[]> {
  const collection = await getResumesCollection();
  return collection.find({ userId }).sort({ updatedAt: -1 }).toArray();
}

export async function getResumeById(id: string, userId: string): Promise<ResumeDocument | null> {
  if (!ObjectId.isValid(id)) return null;
  const collection = await getResumesCollection();
  return collection.findOne({ _id: new ObjectId(id), userId });
}

export async function createResume(resumeData: Omit<ResumeDocument, '_id' | 'createdAt' | 'updatedAt'>): Promise<ResumeDocument> {
  const collection = await getResumesCollection();
  const now = new Date();
  const newResume: ResumeDocument = {
    ...resumeData,
    createdAt: now,
    updatedAt: now,
  };
  const result = await collection.insertOne(newResume);
  return { ...newResume, _id: result.insertedId };
}

export type ResumeUpdate = Partial<
  Pick<ResumeDocument, 'jobDescription' | 'tailoredContent' | 'tailoredChanges' | 'coverLetter' | 'status' | keyof ApplicationDetails>
>;

// Returns the updated record, or null if the user has no such resume.
export async function updateResume(
  id: string,
  userId: string,
  update: ResumeUpdate
): Promise<ResumeDocument | null> {
  if (!ObjectId.isValid(id)) return null;
  const collection = await getResumesCollection();
  return collection.findOneAndUpdate(
    { _id: new ObjectId(id), userId },
    { $set: { ...update, updatedAt: new Date() } },
    { returnDocument: 'after' }
  );
}

// Converts a stored record to the shape the dashboard displays. `date` is an ISO string.
export function toResumeDetail(doc: ResumeDocument): ResumeDetail {
  return {
    id: String(doc._id),
    title: doc.title,
    date: doc.createdAt.toISOString(),
    score: doc.atsScore ?? null,
    fileName: doc.fileName ?? '',
    resumeContent: doc.originalContent ?? '',
    jobDescription: doc.jobDescription ?? '',
    aiRecommendations: doc.recommendations ?? [],
    aiAnalysis: doc.analysis ?? '',
    tailoredContent: doc.tailoredContent,
    tailoredChanges: doc.tailoredChanges,
    coverLetter: doc.coverLetter,
    keywords: doc.keywords,
    company: doc.company,
    jobTitle: doc.jobTitle,
    jobUrl: doc.jobUrl,
    applicationStatus: doc.applicationStatus ?? 'saved',
    appliedOn: doc.appliedOn,
    notes: doc.notes,
    isVerified: true,
    isSaved: true,
  };
}

export async function deleteResume(id: string, userId: string): Promise<boolean> {
  if (!ObjectId.isValid(id)) return false;
  const collection = await getResumesCollection();
  const result = await collection.deleteOne({ _id: new ObjectId(id), userId });
  return result.deletedCount === 1;
}
