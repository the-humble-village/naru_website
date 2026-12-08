// AI-assisted: see AI-ATTRIBUTION.md
import type { Program, Question } from '@prisma/client';
import { beforeEach, describe, expect, it } from 'vitest';
import questionSetsRoutes from '@/routes/question-sets';
import questionsRoutes from '@/routes/questions';
import { mountRoutes, tokenFor } from '../http';
import { createTestProgram, createTestUser, testDb } from '../setup';

const sets = mountRoutes('/question-sets', questionSetsRoutes);
// Only to retire a question, so the retired-question tests go through the real route.
const questions = mountRoutes('/questions', questionsRoutes);

describe('Question Sets Routes', () => {
  let caseworkerToken: string;
  let adminToken: string;
  let nutrition: Program;
  let pregnancy: Program;
  let chickens: Question;
  let meals: Question;

  beforeEach(async () => {
    const caseworker = await createTestUser({
      login: 'cw',
      email: 'cw@example.com',
      role: 'CASEWORKER',
    });
    const admin = await createTestUser({ login: 'ad', email: 'ad@example.com', role: 'ADMIN' });

    caseworkerToken = tokenFor(caseworker);
    adminToken = tokenFor(admin);

    nutrition = await createTestProgram({
      name: 'Nutrition',
      kind: 'NUTRITION',
      subjectType: 'CHILD',
    });
    pregnancy = await createTestProgram({
      name: 'Pregnancy',
      kind: 'PREGNANCY',
      subjectType: 'MOTHER',
    });

    chickens = await testDb.question.create({
      data: { title: 'Chickens?', answerType: 'BOOL' },
    });
    meals = await testDb.question.create({
      data: { title: 'Meals per day?', answerType: 'NUMBER' },
    });
  });

  describe('POST /question-sets', () => {
    it('creates a set and orders items by the array order', async () => {
      const res = await sets.post(
        '/question-sets',
        { name: 'Household', programId: nutrition.id, questionIds: [meals.id, chickens.id] },
        adminToken,
      );

      expect(res.status).toBe(201);
      const body = await res.json();

      expect(body.name).toBe('Household');
      expect(body.programId).toBe(nutrition.id);
      expect(body.items.map((i: { questionId: unknown }) => i.questionId)).toEqual([
        meals.id,
        chickens.id,
      ]);
      expect(body.items.map((i: { sortOrder: unknown }) => i.sortOrder)).toEqual([0, 1]);
      expect(body.items[0]).toMatchObject({
        questionTitle: 'Meals per day?',
        answerType: 'NUMBER',
      });
    });

    it('creates a shared set with no program', async () => {
      const res = await sets.post('/question-sets', { name: 'Common' }, adminToken);
      expect(res.status).toBe(201);
      expect((await res.json()).programId).toBeNull();
    });

    it('refuses a caseworker', async () => {
      const res = await sets.post('/question-sets', { name: 'Household' }, caseworkerToken);
      expect(res.status).toBe(403);
    });

    it('404s on an unknown program', async () => {
      const res = await sets.post('/question-sets', { name: 'X', programId: 999999 }, adminToken);
      expect(res.status).toBe(404);
    });

    it('404s on an unknown question', async () => {
      const res = await sets.post(
        '/question-sets',
        { name: 'X', questionIds: [999999] },
        adminToken,
      );
      expect(res.status).toBe(404);
    });

    it('rejects the same question twice', async () => {
      const res = await sets.post(
        '/question-sets',
        { name: 'X', questionIds: [chickens.id, chickens.id] },
        adminToken,
      );

      expect(res.status).toBe(400);
      expect((await res.json()).error).toMatch(/Duplicate question id/);
    });
  });

  describe('GET /question-sets', () => {
    beforeEach(async () => {
      await sets.post(
        '/question-sets',
        { name: 'Nutrition only', programId: nutrition.id },
        adminToken,
      );
      await sets.post(
        '/question-sets',
        { name: 'Pregnancy only', programId: pregnancy.id },
        adminToken,
      );
      await sets.post('/question-sets', { name: 'Shared' }, adminToken);
    });

    it('lists everything by default', async () => {
      const res = await sets.get('/question-sets', caseworkerToken);
      expect(await res.json()).toHaveLength(3);
    });

    it('matches programId exactly without includeShared', async () => {
      const res = await sets.get(`/question-sets?programId=${nutrition.id}`, caseworkerToken);
      expect((await res.json()).map((s: { name: unknown }) => s.name)).toEqual(['Nutrition only']);
    });

    it('ORs in the shared sets with includeShared', async () => {
      const res = await sets.get(
        `/question-sets?programId=${nutrition.id}&includeShared=true`,
        caseworkerToken,
      );

      expect((await res.json()).map((s: { name: unknown }) => s.name)).toEqual([
        'Nutrition only',
        'Shared',
      ]);
    });
  });

  describe('PUT /question-sets/:id', () => {
    let setId: number;

    beforeEach(async () => {
      const created = await sets.post(
        '/question-sets',
        { name: 'Household', programId: nutrition.id, questionIds: [chickens.id, meals.id] },
        adminToken,
      );
      setId = (await created.json()).id;
    });

    it('leaves membership alone when questionIds is absent', async () => {
      const res = await sets.put(`/question-sets/${setId}`, { name: 'Renamed' }, adminToken);
      const body = await res.json();

      expect(body.name).toBe('Renamed');
      expect(body.items).toHaveLength(2);
    });

    it('replaces membership wholesale when questionIds is present', async () => {
      const res = await sets.put(
        `/question-sets/${setId}`,
        { questionIds: [meals.id] },
        adminToken,
      );
      const body = await res.json();

      expect(body.items.map((i: { questionId: unknown }) => i.questionId)).toEqual([meals.id]);
      expect(await testDb.questionSetItem.count()).toBe(1);
    });

    it('reorders by resending the list', async () => {
      const res = await sets.put(
        `/question-sets/${setId}`,
        { questionIds: [meals.id, chickens.id] },
        adminToken,
      );

      expect((await res.json()).items.map((i: { questionId: unknown }) => i.questionId)).toEqual([
        meals.id,
        chickens.id,
      ]);
    });

    it('empties the set with an empty array', async () => {
      const res = await sets.put(`/question-sets/${setId}`, { questionIds: [] }, adminToken);
      expect((await res.json()).items).toEqual([]);
    });

    it('404s on an unknown set', async () => {
      const res = await sets.put('/question-sets/999999', { name: 'x' }, adminToken);
      expect(res.status).toBe(404);
    });
  });

  describe('retired questions', () => {
    it('drops a soft-deleted question from the set it belongs to', async () => {
      const created = await sets.post(
        '/question-sets',
        { name: 'Household', questionIds: [chickens.id, meals.id] },
        adminToken,
      );
      const setId = (await created.json()).id;

      await questions.delete(`/questions/${chickens.id}`, adminToken);

      // The item row survives, so historical answers stay readable, but a new
      // visit form must not offer the retired question.
      expect(await testDb.questionSetItem.count({ where: { setId } })).toBe(2);

      const res = await sets.get(`/question-sets/${setId}`, caseworkerToken);
      expect((await res.json()).items.map((i: { questionId: unknown }) => i.questionId)).toEqual([
        meals.id,
      ]);
    });

    it('keeps a retired question in the set when membership is rewritten', async () => {
      const created = await sets.post(
        '/question-sets',
        { name: 'Household', questionIds: [chickens.id, meals.id] },
        adminToken,
      );
      const setId = (await created.json()).id;

      await questions.delete(`/questions/${chickens.id}`, adminToken);

      // The admin screen only ever sees the un-retired members, so saving a
      // reorder sends them back without the retired one. That must not evict it.
      const res = await sets.put(
        `/question-sets/${setId}`,
        { questionIds: [meals.id] },
        adminToken,
      );

      expect(res.status).toBe(200);
      expect((await res.json()).items.map((i: { questionId: unknown }) => i.questionId)).toEqual([
        meals.id,
      ]);

      const rows = await testDb.questionSetItem.findMany({ where: { setId } });
      expect(rows.map((r: { questionId: unknown }) => r.questionId).sort()).toEqual(
        [chickens.id, meals.id].sort(),
      );
    });
  });

  describe('DELETE /question-sets/:id', () => {
    it('soft deletes and hides from the list', async () => {
      const created = await sets.post('/question-sets', { name: 'Household' }, adminToken);
      const setId = (await created.json()).id;

      expect((await sets.delete(`/question-sets/${setId}`, adminToken)).status).toBe(200);
      expect(await (await sets.get('/question-sets', adminToken)).json()).toEqual([]);
    });

    it('refuses a caseworker', async () => {
      const created = await sets.post('/question-sets', { name: 'Household' }, adminToken);
      const setId = (await created.json()).id;

      expect((await sets.delete(`/question-sets/${setId}`, caseworkerToken)).status).toBe(403);
    });
  });
});

describe('Question set soft-delete filtering', () => {
  it('404s a fetch of a soft-deleted set', async () => {
    const admin = await createTestUser({ login: 'ad2', email: 'ad2@example.com', role: 'ADMIN' });
    const token = tokenFor(admin);

    const created = await sets.post('/question-sets', { name: 'Gone' }, token);
    const setId = (await created.json()).id;

    await sets.delete(`/question-sets/${setId}`, token);

    expect((await sets.get(`/question-sets/${setId}`, token)).status).toBe(404);
    expect((await sets.put(`/question-sets/${setId}`, { name: 'x' }, token)).status).toBe(404);
  });
});
