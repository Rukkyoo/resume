import { createHash } from 'crypto';
import { NextResponse } from 'next/server';
import { getDatabase } from '@/lib/mongodb';

interface UsageDocument {
  _id: string;
  count: number;
  expiresAt: Date;
}

function limitFromEnv(name: string, fallback: number): number {
  const value = Number(process.env[name]);
  return Number.isInteger(value) && value >= 0 && process.env[name] ? value : fallback;
}

// Used only while the database is unreachable, so guests keep a limit on this server.
const memoryCounts = new Map<string, number>();
let memoryDay = '';

async function addUsage(key: string, day: string, amount: 1 | -1): Promise<number> {
  try {
    const collection = (await getDatabase()).collection<UsageDocument>('ai_usage');
    // MongoDB deletes each counter after its day is over. Creating an existing index does nothing.
    await collection.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
    const increment = () =>
      collection.findOneAndUpdate(
        { _id: key },
        {
          $inc: { count: amount },
          $setOnInsert: { expiresAt: new Date(Date.parse(day) + 2 * 86_400_000) },
        },
        { upsert: true, returnDocument: 'after' }
      );
    // Two simultaneous first requests can both try to insert; the loser succeeds on a second try.
    const usage = await increment().catch((error) => {
      if (error?.code === 11000) return increment();
      throw error;
    });
    return usage?.count ?? amount;
  } catch (error) {
    console.error('[rateLimit] Database unavailable, counting in memory:', error);
    if (memoryDay !== day) {
      memoryCounts.clear();
      memoryDay = day;
    }
    const count = (memoryCounts.get(key) ?? 0) + amount;
    memoryCounts.set(key, count);
    return count;
  }
}

// Counts one AI request per account or guest IP per UTC day; returns a 429 when used up, else `refund` for AI failures.
export async function countAiRequest(
  request: Request,
  userId: string | null
): Promise<{ blocked: NextResponse } | { blocked: null; refund: () => Promise<void> }> {
  const limit = userId
    ? limitFromEnv('AI_DAILY_LIMIT_USER', 10)
    : limitFromEnv('AI_DAILY_LIMIT_GUEST', 3);
  const day = new Date().toISOString().slice(0, 10);
  // Vercel sets x-forwarded-for itself; on other hosts the proxy must overwrite it, or guests can fake it.
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';
  const who = userId
    ? `user:${userId}`
    : `guest:${createHash('sha256').update(`${process.env.AUTH_SECRET ?? ''}${ip}`).digest('hex')}`;
  const key = `${day}:${who}`;

  if ((await addUsage(key, day, 1)) > limit) {
    const secondsLeft = Math.ceil((Date.parse(day) + 86_400_000 - Date.now()) / 1000);
    const error = userId
      ? `You have used all ${limit} of today's AI requests. Please come back tomorrow.`
      : `You have used all ${limit} of today's free AI requests. Sign in to get more, or come back tomorrow.`;
    return {
      blocked: NextResponse.json(
        { error },
        { status: 429, headers: { 'Retry-After': String(secondsLeft) } }
      ),
    };
  }

  return {
    blocked: null,
    refund: async () => {
      await addUsage(key, day, -1);
    },
  };
}
