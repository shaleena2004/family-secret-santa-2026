import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';

// Configure test environment variables before importing app
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-key-that-is-sufficiently-long-2026';
process.env.JWT_EXPIRES_IN = '1h';
process.env.CLIENT_URL = 'http://localhost:5173';
process.env.ADMIN_BOOTSTRAP_SECRET = 'test-bootstrap-secret-2026-xyz';

const { createApp } = await import('../src/app.js');
const { User } = await import('../src/models/User.js');
const { Event } = await import('../src/models/Event.js');
const { Assignment } = await import('../src/models/Assignment.js');
const { RevokedToken } = await import('../src/models/RevokedToken.js');
const { getOrCreateActiveEvent } = await import('../src/services/eventService.js');

let replSet;
let app;

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({
    replSet: { count: 1, storageEngine: 'wiredTiger' },
  });
  await mongoose.connect(replSet.getUri(), { dbName: 'family_secret_santa_2026_integration_test' });
  await Promise.all([
    User.init(),
    Event.init(),
    Assignment.init(),
    RevokedToken.init(),
  ]);
  app = createApp();
}, 60000);

afterAll(async () => {
  await mongoose.disconnect();
  if (replSet) {
    await replSet.stop();
  }
});

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Event.deleteMany({}),
    Assignment.deleteMany({}),
    RevokedToken.deleteMany({}),
  ]);
  await getOrCreateActiveEvent();
});

async function bootstrapOrganizer(overrides = {}) {
  const payload = {
    full_name: 'Family Organizer',
    username: 'organizer01',
    password: 'OrganizerPassword!26',
    participant_type: 'adult',
    ...overrides,
  };
  return request(app)
    .post('/api/auth/bootstrap-admin')
    .set('x-bootstrap-secret', process.env.ADMIN_BOOTSTRAP_SECRET)
    .send(payload);
}

async function loginAs(username, password) {
  return request(app).post('/api/auth/login').send({ username, password });
}

async function createFamilyMembers(adminToken, count = 32) {
  const created = [];
  for (let i = 1; i <= count; i += 1) {
    const isChild = i > 23;
    const res = await request(app)
      .post('/api/admin/participants')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        full_name: isChild ? `Child Member ${i}` : `Adult Member ${i}`,
        username: `member${String(i).padStart(2, '0')}`,
        password: `SecretPass!${i}26`,
        participant_type: isChild ? 'child' : 'adult',
        role: 'member',
      });
    expect(res.status).toBe(201);
    created.push({
      id: res.body.participant.id,
      fullName: res.body.participant.full_name,
      username: res.body.participant.username,
      password: `SecretPass!${i}26`,
      isChild,
    });
  }
  return created;
}

describe('Family Secret Santa 2026 Backend Integration', () => {
  it('bootstraps the first admin once and permanently locks subsequent bootstrap calls', async () => {
    const unauthorized = await request(app)
      .post('/api/auth/bootstrap-admin')
      .set('x-bootstrap-secret', 'wrong-secret-value-here')
      .send({
        full_name: 'Hacker',
        username: 'hacker01',
        password: 'StrongPassword!26',
      });
    expect(unauthorized.status).toBe(401);

    const first = await bootstrapOrganizer();
    expect(first.status).toBe(201);
    expect(first.body.admin.role).toBe('admin');
    expect(first.body.admin.passwordHash).toBeUndefined();

    const second = await bootstrapOrganizer({ username: 'organizer02' });
    expect(second.status).toBe(409);
    expect(second.body.error.code).toBe('ADMIN_ALREADY_EXISTS');
  });

  it('enforces strict JWT identity, prevents session cross-contamination, and revokes token on logout', async () => {
    await bootstrapOrganizer();
    const adminLogin = await loginAs('organizer01', 'OrganizerPassword!26');
    const adminToken = adminLogin.body.token;

    const u1Res = await request(app)
      .post('/api/admin/participants')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        full_name: 'User One',
        username: 'user01',
        password: 'UserOnePass!26',
        participant_type: 'adult',
      });
    const u2Res = await request(app)
      .post('/api/admin/participants')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        full_name: 'User Two',
        username: 'user02',
        password: 'UserTwoPass!26',
        participant_type: 'adult',
      });

    const storedU1 = await User.findOne({ username: 'user01' }).select('+passwordHash');
    expect(storedU1.passwordHash).toMatch(/^\$2[aby]\$/);
    expect(storedU1.passwordHash).not.toBe('UserOnePass!26');

    const regRes = await request(app).post('/api/auth/register').send({
      username: 'stranger01',
      password: 'Password123!',
    });
    expect(regRes.status).toBe(404);

    const login1 = await loginAs('user01', 'UserOnePass!26');
    const login2 = await loginAs('user02', 'UserTwoPass!26');
    const token1 = login1.body.token;
    const token2 = login2.body.token;
    expect(token1).not.toBe(token2);

    const [me1a, me2a, me1b, me2b] = await Promise.all([
      request(app).get('/api/auth/me').set('Authorization', `Bearer ${token1}`),
      request(app).get('/api/auth/me').set('Authorization', `Bearer ${token2}`),
      request(app).get('/api/auth/me').set('Authorization', `Bearer ${token1}`),
      request(app).get('/api/auth/me').set('Authorization', `Bearer ${token2}`),
    ]);

    expect(me1a.headers['cache-control']).toContain('no-store');
    expect(me1a.body.profile.id).toBe(u1Res.body.participant.id);
    expect(me1b.body.profile.username).toBe('user01');
    expect(me2a.body.profile.id).toBe(u2Res.body.participant.id);
    expect(me2b.body.profile.username).toBe('user02');

    const invalidAuth = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalid.jwt.token');
    expect(invalidAuth.status).toBe(401);

    const logout1 = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${token1}`);
    expect(logout1.status).toBe(200);

    const afterLogout1 = await request(app)
      .get('/api/member/status')
      .set('Authorization', `Bearer ${token1}`);
    expect(afterLogout1.status).toBe(401);

    const stillActive2 = await request(app)
      .get('/api/member/status')
      .set('Authorization', `Bearer ${token2}`);
    expect(stillActive2.status).toBe(200);
    expect(stillActive2.body.profile.username).toBe('user02');
  });

  it('excludes admin from participant list, member routes, and Secret Santa draws', async () => {
    const bootRes = await bootstrapOrganizer();
    const adminId = bootRes.body.admin.id;
    const adminLogin = await loginAs('organizer01', 'OrganizerPassword!26');
    const adminToken = adminLogin.body.token;

    await createFamilyMembers(adminToken, 5);

    const listRes = await request(app)
      .get('/api/admin/participants')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.participants).toHaveLength(5);
    expect(listRes.body.participants.some((p) => p.id === adminId || p.role === 'admin')).toBe(
      false,
    );

    const adminMemberStatus = await request(app)
      .get('/api/member/status')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminMemberStatus.status).toBe(403);
    expect(adminMemberStatus.body.error.code).toBe('ADMIN_NOT_ELIGIBLE');

    const adminReveal = await request(app)
      .post('/api/member/reveal')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminReveal.status).toBe(403);
    expect(adminReveal.body.error.code).toBe('ADMIN_NOT_ELIGIBLE');
  });

  it('runs the 32-member draw (admin excluded), enforces atomic one-time draw & reveal, and protects admin secrecy', async () => {
    const bootRes = await bootstrapOrganizer();
    const adminId = bootRes.body.admin.id;
    const adminLogin = await loginAs('organizer01', 'OrganizerPassword!26');
    const adminToken = adminLogin.body.token;

    // Create 31 members first -> draw blocked until exactly 32 eligible members exist
    const first31 = await createFamilyMembers(adminToken, 31);
    const tooFewDraw = await request(app)
      .post('/api/admin/draw')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(tooFewDraw.status).toBe(400);
    expect(tooFewDraw.body.error.code).toBe('INSUFFICIENT_PARTICIPANTS');

    const member32Res = await request(app)
      .post('/api/admin/participants')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        full_name: 'Child Member 32',
        username: 'member32',
        password: 'SecretPass!3226',
        participant_type: 'child',
        role: 'member',
      });
    expect(member32Res.status).toBe(201);
    const all32Members = [
      ...first31,
      {
        id: member32Res.body.participant.id,
        fullName: member32Res.body.participant.full_name,
        username: member32Res.body.participant.username,
        password: 'SecretPass!3226',
        isChild: true,
      },
    ];

    const overCapacity = await request(app)
      .post('/api/admin/participants')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        full_name: 'Extra Member 33',
        username: 'member33',
        password: 'SecretPass!3326',
        participant_type: 'adult',
        role: 'member',
      });
    expect(overCapacity.status).toBe(409);
    expect(overCapacity.body.error.code).toBe('MEMBER_CAPACITY_REACHED');

    const summaryBefore = await request(app)
      .get('/api/admin/summary')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(summaryBefore.status).toBe(200);
    expect(summaryBefore.body.stats.family_members_count).toBe(32);
    expect(summaryBefore.body.stats.organizer_excluded).toBe(true);
    expect(summaryBefore.body.stats.total_draw_participants).toBe(32);
    expect(summaryBefore.body.stats.revealed_count).toBe(0);

    const drawRes = await request(app)
      .post('/api/admin/draw')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(drawRes.status).toBe(200);
    expect(drawRes.body.success).toBe(true);
    expect(drawRes.body.total_participants).toBe(32);
    expect(JSON.stringify(drawRes.body)).not.toContain('recipient');

    const assignments = await Assignment.find({});
    expect(assignments).toHaveLength(32);
    const giverSet = new Set();
    const recipientSet = new Set();
    for (const a of assignments) {
      expect(a.giverId.toString()).not.toBe(adminId);
      expect(a.recipientId.toString()).not.toBe(adminId);
      expect(a.giverId.toString()).not.toBe(a.recipientId.toString());
      giverSet.add(a.giverId.toString());
      recipientSet.add(a.recipientId.toString());
    }
    expect(giverSet.size).toBe(32);
    expect(recipientSet.size).toBe(32);

    const secondDrawRes = await request(app)
      .post('/api/admin/draw')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(secondDrawRes.status).toBe(409);
    expect(secondDrawRes.body.error.code).toBe('DRAW_ALREADY_COMPLETED');

    const adminReveal = await request(app)
      .post('/api/member/reveal')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminReveal.status).toBe(403);

    const revealedRecipients = new Set();
    for (const member of all32Members) {
      const mLogin = await loginAs(member.username, member.password);
      const mToken = mLogin.body.token;

      // Spoofing userId/giver_id in body never accesses another user's assignment
      const reveal = await request(app)
        .post('/api/member/reveal')
        .set('Authorization', `Bearer ${mToken}`)
        .send({ giver_id: adminId, userId: all32Members[0].id });
      expect(reveal.status).toBe(200);
      expect(reveal.body.recipient_name).not.toBe(member.fullName);
      expect(reveal.body.recipient_name).not.toBe('Family Organizer');
      revealedRecipients.add(reveal.body.recipient_name);

      const relogin = await loginAs(member.username, member.password);
      expect(relogin.body.profile.has_revealed).toBe(true);

      const secondReveal = await request(app)
        .post('/api/member/reveal')
        .set('Authorization', `Bearer ${relogin.body.token}`);
      expect(secondReveal.status).toBe(409);
    }

    expect(revealedRecipients.size).toBe(32);
    const summaryAfter = await request(app)
      .get('/api/admin/summary')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(summaryAfter.body.stats.revealed_count).toBe(32);
  }, 30000);

  it('prevents concurrent duplicate draws via atomic MongoDB transactions', async () => {
    await bootstrapOrganizer();
    const adminLogin = await loginAs('organizer01', 'OrganizerPassword!26');
    const adminToken = adminLogin.body.token;

    await createFamilyMembers(adminToken, 32);

    const [res1, res2] = await Promise.all([
      request(app).post('/api/admin/draw').set('Authorization', `Bearer ${adminToken}`),
      request(app).post('/api/admin/draw').set('Authorization', `Bearer ${adminToken}`),
    ]);

    const statuses = [res1.status, res2.status].sort((a, b) => a - b);
    expect(statuses).toEqual([200, 409]);

    const assignmentCount = await Assignment.countDocuments({});
    expect(assignmentCount).toBe(32);
  }, 30000);

  it('prevents disabled accounts from logging in, using existing tokens, or participating in draws', async () => {
    await bootstrapOrganizer();
    const adminLogin = await loginAs('organizer01', 'OrganizerPassword!26');
    const adminToken = adminLogin.body.token;

    const p1 = await request(app)
      .post('/api/admin/participants')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        full_name: 'Active Aunt',
        username: 'aunt01',
        password: 'AuntPassword!26',
        participant_type: 'adult',
      });

    const p2 = await request(app)
      .post('/api/admin/participants')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        full_name: 'Disabled Uncle',
        username: 'uncle01',
        password: 'UnclePassword!26',
        participant_type: 'adult',
      });

    const uncleLogin = await loginAs('uncle01', 'UnclePassword!26');
    const uncleToken = uncleLogin.body.token;
    expect(uncleLogin.status).toBe(200);

    const disableRes = await request(app)
      .patch(`/api/admin/participants/${p2.body.participant.id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ account_status: 'disabled' });
    expect(disableRes.status).toBe(200);

    const uncleStatus = await request(app)
      .get('/api/member/status')
      .set('Authorization', `Bearer ${uncleToken}`);
    expect(uncleStatus.status).toBe(403);
    expect(uncleStatus.body.error.code).toBe('ACCOUNT_DISABLED');

    const blockedLogin = await loginAs('uncle01', 'UnclePassword!26');
    expect(blockedLogin.status).toBe(403);

    const auntLogin = await loginAs('aunt01', 'AuntPassword!26');
    const oldAuntToken = auntLogin.body.token;

    await request(app)
      .post(`/api/admin/participants/${p1.body.participant.id}/reset-password`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ new_password: 'NewAuntPassword!26' });

    const oldTokenCheck = await request(app)
      .get('/api/member/status')
      .set('Authorization', `Bearer ${oldAuntToken}`);
    expect(oldTokenCheck.status).toBe(401);

    const newAuntLogin = await loginAs('aunt01', 'NewAuntPassword!26');
    expect(newAuntLogin.status).toBe(200);
  });

  it('enforces MongoDB schema and unique index constraints on Assignment model', async () => {
    const event = await getOrCreateActiveEvent();
    const u1 = await User.create({
      fullName: 'User One',
      username: 'userone01',
      passwordHash: '$2b$10$abcdefghijklmnopqrstuv',
    });
    const u2 = await User.create({
      fullName: 'User Two',
      username: 'usertwo02',
      passwordHash: '$2b$10$abcdefghijklmnopqrstuv',
    });

    await expect(
      Assignment.create({
        eventId: event._id,
        giverId: u1._id,
        recipientId: u1._id,
      }),
    ).rejects.toThrow();

    await Assignment.create({
      eventId: event._id,
      giverId: u1._id,
      recipientId: u2._id,
    });

    const u3 = await User.create({
      fullName: 'User Three',
      username: 'userthree03',
      passwordHash: '$2b$10$abcdefghijklmnopqrstuv',
    });
    await expect(
      Assignment.create({
        eventId: event._id,
        giverId: u3._id,
        recipientId: u2._id,
      }),
    ).rejects.toThrow();
  });

  it('enforces rate limiting on repeated login attempts', async () => {
    for (let i = 0; i < 15; i += 1) {
      const res = await loginAs('ratelimituser', 'WrongPass!2026');
      expect(res.status).toBe(401);
    }

    const blocked = await loginAs('ratelimituser', 'WrongPass!2026');
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe('RATE_LIMITED');
  });

  it('serves public /api/health without auth and handles CORS preflight headers cleanly', async () => {
    const health = await request(app).get('/api/health');
    expect(health.status).toBe(200);
    expect(health.body.ok).toBe(true);
    expect(health.body.database).toBe('connected');

    const preflight = await request(app)
      .options('/api/auth/login')
      .set('Origin', 'http://localhost:5173')
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'content-type,authorization,cache-control');
    expect(preflight.status).toBe(204);
    expect(preflight.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    expect(preflight.headers['access-control-allow-headers']).toMatch(/cache-control/i);
  });
});
