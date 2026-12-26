import { createRequire } from 'node:module';
import { betterAuth } from 'better-auth';
import { APIError } from 'better-auth/api';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { runableManagedAuth } from '@runablehq/managed-auth/server';
import { db } from './database';

export const ownerEmail = process.env.ATELIER_ADMIN_EMAIL?.trim().toLowerCase();
const website = new URL(process.env.WEBSITE_URL?.trim() || 'https://atelierdelleverdure.it');
// The preview proxy forwards the browser Origin as this sandbox’s exact port origin.
function getPreviewOrigins() {
  if (process.env.NODE_ENV !== 'development') return [];
  let port: number;
  try {
    ({ website: port } = createRequire(import.meta.url)('../../../../__ports.cjs') as { website: number });
  } catch {
    // __ports.cjs only exists in the sandbox; bundled/serverless builds don't ship it.
    return [];
  }
  const sandbox = process.env.E2B_SANDBOX_ID ?? '';
  return [
    `http://localhost:${port}`, `http://127.0.0.1:${port}`,
    ...(/^[a-z0-9]+$/.test(sandbox) ? [`https://${port}-${sandbox}.e2b.app`] : []),
  ];
}
export const auth = betterAuth({
  basePath: '/api/auth',
  baseURL: website.origin,
  database: drizzleAdapter(db, { provider: 'sqlite' }),
  emailAndPassword: { enabled: true, disableSignUp: true, requireEmailVerification: true, minPasswordLength: 12 },
  socialProviders: process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
    ? { google: { clientId: process.env.GOOGLE_CLIENT_ID, clientSecret: process.env.GOOGLE_CLIENT_SECRET, prompt: 'select_account' } }
    : {},
  account: { accountLinking: { enabled: true, trustedProviders: ['google'] } },
  secret: process.env.BETTER_AUTH_SECRET,
  trustedOrigins: [website.origin, 'https://atelierdelleverdure.it', 'https://www.atelierdelleverdure.it', ...getPreviewOrigins()],
  advanced: { cookiePrefix: 'atelier', useSecureCookies: true },
  rateLimit: { enabled: true, customRules: { '/sign-in/email': { window: 60, max: 8 }, '/managed/exchange': { window: 60, max: 20 } } },
  user: { additionalFields: { role: { type: 'string', defaultValue: 'user', input: false } } },
  databaseHooks: { user: { create: { before: async (user) => {
    if (!user.emailVerified || user.email.toLowerCase() !== ownerEmail) throw new APIError('FORBIDDEN', { message:'Account non autorizzato.' });
    return { data:{ ...user, role:'admin' } };
  } } } },
  plugins: process.env.APPLICATION_ID && process.env.VITE_RUNABLE_AUTH_ISSUER
    ? [...runableManagedAuth({ applicationId: process.env.APPLICATION_ID, issuer: process.env.VITE_RUNABLE_AUTH_ISSUER })]
    : [],
});
