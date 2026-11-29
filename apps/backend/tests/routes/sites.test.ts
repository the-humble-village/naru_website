// AI-assisted: see AI-ATTRIBUTION.md
import { beforeEach, describe, expect, it } from 'vitest';
import sitesRoutes from '@/routes/sites';
import { mountRoutes, tokenFor } from '../http';
import { createTestUser, testDb } from '../setup';

const client = mountRoutes('/sites', sitesRoutes);

describe('Site Routes', () => {
  let adminToken: string;

  beforeEach(async () => {
    const admin = await createTestUser({
      login: 'admin',
      email: 'admin@example.com',
      role: 'ADMIN',
    });
    adminToken = tokenFor(admin);
  });

  describe('POST /sites', () => {
    it('creates a site from a title and ignores location fields', async () => {
      // Sites no longer carry a location; an older client sending one is not an error.
      const res = await client.post(
        '/sites',
        { title: 'Xela', lat: 14.8, lng: -91.5, boundary: [[14.6, -90.5]] },
        adminToken,
      );

      expect(res.status).toBe(201);
      const body = await res.json();
      expect(body.title).toBe('Xela');
      expect(body).not.toHaveProperty('lat');
      expect(body).not.toHaveProperty('lng');
      expect(body).not.toHaveProperty('boundary');
    });
  });

  describe('PUT /sites/:id', () => {
    it('renames the site', async () => {
      const site = await testDb.site.create({ data: { title: 'Xela' } });

      const res = await client.put(`/sites/${site.id}`, { title: 'Quetzaltenango' }, adminToken);

      expect(res.status).toBe(200);
      expect((await res.json()).title).toBe('Quetzaltenango');

      const after = await client.get(`/sites/${site.id}`, adminToken);
      expect((await after.json()).title).toBe('Quetzaltenango');
    });
  });
});
