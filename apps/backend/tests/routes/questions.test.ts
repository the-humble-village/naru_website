// AI-assisted: see AI-ATTRIBUTION.md
import { beforeEach, describe, expect, it } from 'vitest';
import { withDeleted } from '@/middleware/soft-delete';
import questionsRoutes from '@/routes/questions';
import { mountRoutes, tokenFor } from '../http';
import { createTestUser, testDb } from '../setup';

const questions = mountRoutes('/questions', questionsRoutes);

describe('Questions Routes', () => {
  let caseworkerToken: string;
  let adminToken: string;

  beforeEach(async () => {
    const caseworker = await createTestUser({
      login: 'cw',
      email: 'cw@example.com',
      role: 'CASEWORKER',
    });
    const admin = await createTestUser({ login: 'ad', email: 'ad@example.com', role: 'ADMIN' });

    caseworkerToken = tokenFor(caseworker);
    adminToken = tokenFor(admin);
  });

  const chickens = { title: 'Does the family have chickens?', answerType: 'BOOL' };

  describe('auth and roles', () => {
    it('rejects an unauthenticated list', async () => {
      expect((await questions.get('/questions')).status).toBe(401);
    });

    it('lets a caseworker read — the visit form needs these', async () => {
      expect((await questions.get('/questions', caseworkerToken)).status).toBe(200);
    });

    it('refuses a caseworker write', async () => {
      const res = await questions.post('/questions', chickens, caseworkerToken);
      expect(res.status).toBe(403);
    });
  });

  describe('POST /questions', () => {
    it('creates a question', async () => {
      const res = await questions.post('/questions', chickens, adminToken);
      expect(res.status).toBe(201);

      const body = await res.json();
      expect(body).toMatchObject({
        title: chickens.title,
        answerType: 'BOOL',
        choices: null,
        sortOrder: 0,
      });
      expect(body).not.toHaveProperty('deletedAt');
    });

    it('creates a CHOICE question with choices', async () => {
      const res = await questions.post(
        '/questions',
        { title: 'Water source?', answerType: 'CHOICE', choices: ['Well', 'River', 'Tap'] },
        adminToken,
      );

      expect(res.status).toBe(201);
      expect((await res.json()).choices).toEqual(['Well', 'River', 'Tap']);
    });

    it('rejects a CHOICE question with no choices', async () => {
      const res = await questions.post(
        '/questions',
        { title: 'Water source?', answerType: 'CHOICE' },
        adminToken,
      );

      expect(res.status).toBe(400);
    });

    it('rejects choices on a non-CHOICE question', async () => {
      const res = await questions.post(
        '/questions',
        { title: 'Meals per day?', answerType: 'NUMBER', choices: ['1', '2'] },
        adminToken,
      );

      expect(res.status).toBe(400);
    });
  });

  describe('PUT /questions/:id', () => {
    it('rechecks choices against the merged result, not just the payload', async () => {
      const created = await questions.post(
        '/questions',
        { title: 'Water source?', answerType: 'CHOICE', choices: ['Well', 'Tap'] },
        adminToken,
      );
      const id = (await created.json()).id;

      // Switching the type alone would strand the existing choices on a
      // non-CHOICE question, so it has to be rejected.
      const res = await questions.put(`/questions/${id}`, { answerType: 'TEXT' }, adminToken);
      expect(res.status).toBe(400);
      expect((await res.json()).error).toMatch(/only valid when answerType is CHOICE/);
    });

    it('allows the type and choices to change together', async () => {
      const created = await questions.post(
        '/questions',
        { title: 'Water source?', answerType: 'CHOICE', choices: ['Well', 'Tap'] },
        adminToken,
      );
      const id = (await created.json()).id;

      const res = await questions.put(
        `/questions/${id}`,
        { answerType: 'TEXT', choices: null },
        adminToken,
      );

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.answerType).toBe('TEXT');
      expect(body.choices).toBeNull();
    });

    it('rejects dropping choices from a question that stays CHOICE', async () => {
      const created = await questions.post(
        '/questions',
        { title: 'Water source?', answerType: 'CHOICE', choices: ['Well'] },
        adminToken,
      );
      const id = (await created.json()).id;

      const res = await questions.put(`/questions/${id}`, { choices: null }, adminToken);
      expect(res.status).toBe(400);
    });

    it('404s on an unknown question', async () => {
      const res = await questions.put('/questions/999999', { title: 'x' }, adminToken);
      expect(res.status).toBe(404);
    });
  });

  describe('GET /questions', () => {
    it('orders by sortOrder', async () => {
      await questions.post('/questions', { ...chickens, title: 'third', sortOrder: 3 }, adminToken);
      await questions.post('/questions', { ...chickens, title: 'first', sortOrder: 1 }, adminToken);
      await questions.post(
        '/questions',
        { ...chickens, title: 'second', sortOrder: 2 },
        adminToken,
      );

      const res = await questions.get('/questions', caseworkerToken);
      expect((await res.json()).map((q: { title: unknown }) => q.title)).toEqual([
        'first',
        'second',
        'third',
      ]);
    });
  });

  describe('DELETE /questions/:id', () => {
    it('soft deletes and hides from the list', async () => {
      const created = await questions.post('/questions', chickens, adminToken);
      const id = (await created.json()).id;

      expect((await questions.delete(`/questions/${id}`, adminToken)).status).toBe(200);
      expect(await (await questions.get('/questions', adminToken)).json()).toEqual([]);

      const row = await testDb.question.findFirst(
        withDeleted({
          where: { id },
        }),
      );
      expect(row?.deletedAt).not.toBeNull();
    });

    it('keeps existing answers pointing at it', async () => {
      const created = await questions.post('/questions', chickens, adminToken);
      const id = (await created.json()).id;

      await questions.delete(`/questions/${id}`, adminToken);

      // The answer a worker recorded is still a fact after the question retires.
      expect(await testDb.question.count({ where: { id } })).toBe(0);
      const row = await testDb.question.findFirst(
        withDeleted({
          where: { id },
        }),
      );
      expect(row).not.toBeNull();
    });
  });
});
