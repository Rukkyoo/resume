import { getDatabase } from '@/lib/mongodb';
import { ResumeDocument } from '@/models/Resume';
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

export async function updateResumeJobDescription(
  id: string,
  userId: string,
  jobDescription: string
): Promise<boolean> {
  if (!ObjectId.isValid(id)) return false;
  const collection = await getResumesCollection();
  const result = await collection.updateOne(
    { _id: new ObjectId(id), userId },
    { $set: { jobDescription, updatedAt: new Date() } }
  );
  return result.matchedCount === 1;
}

// Stores the AI rewrite and returns the updated record, or null if it no longer exists.
export async function saveTailoredResume(
  id: string,
  userId: string,
  tailoredContent: string,
  tailoredChanges: string[]
): Promise<ResumeDocument | null> {
  if (!ObjectId.isValid(id)) return null;
  const collection = await getResumesCollection();
  return collection.findOneAndUpdate(
    { _id: new ObjectId(id), userId },
    { $set: { tailoredContent, tailoredChanges, status: 'tailored', updatedAt: new Date() } },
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
