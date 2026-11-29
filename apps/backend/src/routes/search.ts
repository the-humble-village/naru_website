import { zValidator } from '@hono/zod-validator';
import { SearchQuerySchema, type TokenPayload, type UserRead } from '@naru/shared';
import { Hono } from 'hono';
import { auth } from '../middleware/auth.js';
import * as searchService from '../services/search.service.js';

// Type for Hono context with user variable
type Variables = {
  user: UserRead;
  tokenPayload: TokenPayload;
};

const app = new Hono<{ Variables: Variables }>();

/**
 * GET /search?q=
 * Search across families, parents, children by name
 */
app.get('/', auth, zValidator('query', SearchQuerySchema), async (c) => {
  const { q } = c.req.valid('query');
  const user = c.get('user') as UserRead;

  const results = await searchService.searchByName(q, user);
  return c.json(results);
});

export default app;
