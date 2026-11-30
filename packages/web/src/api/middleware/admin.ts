import { ORPCError } from '@orpc/server';
import { base } from '../__core/app';
import { auth, ownerEmail } from '../auth';

export const admin = base.use(async ({ context, next }) => {
  if (context.headers.get('sec-fetch-site') === 'cross-site') throw new ORPCError('FORBIDDEN');
  const origin = context.headers.get('origin');
  if (origin && !(await auth.$context).trustedOrigins.includes(origin)) throw new ORPCError('FORBIDDEN');
  const session = await auth.api.getSession({ headers: context.headers });
  if (!session) throw new ORPCError('UNAUTHORIZED');
  const { user } = session;
  if (user.role !== 'admin' || !user.emailVerified || user.email.toLowerCase() !== ownerEmail) throw new ORPCError('FORBIDDEN');
  return next({ context: { user } });
});
