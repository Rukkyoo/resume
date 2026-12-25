import type { NextAuthOptions, Session } from 'next-auth';
import GoogleProvider from 'next-auth/providers/google';

const googleClientId =
  process.env.AUTH_GOOGLE_ID ||
  'placeholder_google_client_id';

const googleClientSecret =
  process.env.AUTH_GOOGLE_SECRET ||
  'placeholder_google_client_secret';

// No fallback on purpose: anyone who knows the secret can sign in as any user. Must match the lookup in proxy.ts.
const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: googleClientId,
      clientSecret: googleClientSecret,
    }),
  ],
  pages: {
    signIn: '/sign-in',
  },
  callbacks: {
    async session({ session, token }) {
      if (session.user && token.sub) {
        (session.user as any).id = token.sub;
      }
      return session;
    },
  },
  secret: secret,
};

// The id that saved records belong to, or null when nobody is signed in.
export function getSessionUserId(session: Session | null): string | null {
  const user = session?.user as { id?: string; email?: string | null } | undefined;
  return user?.id || user?.email || null;
}
