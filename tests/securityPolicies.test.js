import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const projectRoot = path.resolve(import.meta.dirname, '..');

function readProjectFile(relPath) {
  return fs.readFileSync(path.join(projectRoot, relPath), 'utf8');
}

describe('Express + MongoDB Security Architecture Verification', () => {
  const userModel = readProjectFile('backend/src/models/User.js');
  const assignmentModel = readProjectFile('backend/src/models/Assignment.js');
  const memberController = readProjectFile('backend/src/controllers/memberController.js');
  const memberService = readProjectFile('backend/src/services/memberService.js');
  const drawService = readProjectFile('backend/src/services/drawService.js');
  const adminRoutes = readProjectFile('backend/src/routes/adminRoutes.js');
  const adminService = readProjectFile('backend/src/services/adminService.js');
  const authRoutes = readProjectFile('backend/src/routes/authRoutes.js');
  const rateLimitMiddleware = readProjectFile('backend/src/middleware/rateLimitMiddleware.js');

  it('enforces Mongoose constraints preventing self-gifts and duplicate givers/recipients', () => {
    expect(assignmentModel).toContain('assignmentSchema.index({ eventId: 1, giverId: 1 }, { unique: true })');
    expect(assignmentModel).toContain('assignmentSchema.index({ eventId: 1, recipientId: 1 }, { unique: true })');
    expect(assignmentModel).toContain("this.giverId.toString() === this.recipientId.toString()");
  });

  it('hides passwordHash by default in User model and enforces unique username', () => {
    expect(userModel).toContain('passwordHash:');
    expect(userModel).toContain('select: false');
    expect(userModel).toContain('unique: true');
  });

  it('uses MongoDB transactions for atomic draw generation and one-time reveal', () => {
    expect(drawService).toContain('mongoose.startSession()');
    expect(drawService).toContain('withTransaction');
    expect(drawService).toMatch(/drawStatus:\s*\{?\s*(\$in:\s*\[\s*)?'pending'/);
    expect(memberService).toContain('mongoose.startSession()');
    expect(memberService).toContain('withTransaction');
    expect(memberService).toContain('revealedAt: null');
  });

  it('ensures reveal endpoint derives giverId strictly from authenticated JWT user', () => {
    expect(memberController).toContain('revealMyAssignment(req.user._id)');
    expect(memberController).not.toContain('req.body');
    expect(memberController).not.toContain('req.params');
  });

  it('enforces strict admin authorization and never exposes assignments list or recipients to admin', () => {
    expect(adminRoutes).toContain('router.use(authenticate, requireAdmin)');
    expect(adminRoutes).not.toMatch(/\/assignments/);
    expect(adminService).toMatch(/select\(\s*['"]giverId revealedAt -_id['"]/);
    expect(adminService).toContain("role: 'member'");
    expect(drawService).toContain("role: 'member'");
    expect(adminService).not.toContain('recipientId');
    expect(adminService).not.toContain('recipient_name');
    expect(drawService).not.toContain('recipient_id');
    expect(drawService).not.toContain('recipient_name');
  });

  it('disallows public registration and enforces rate limiting', () => {
    expect(authRoutes).not.toMatch(/register|signup/i);
    expect(rateLimitMiddleware).toContain('loginLimiter');
    expect(rateLimitMiddleware).toContain('revealLimiter');
    expect(rateLimitMiddleware).toContain('drawLimiter');
  });

  it('never exposes Supabase, MongoDB credentials, or JWT secrets in frontend source', () => {
    const srcFiles = [];
    const walk = (dir) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (entry.name.endsWith('.js') || entry.name.endsWith('.jsx')) srcFiles.push(full);
      }
    };
    walk(path.join(projectRoot, 'src'));

    for (const file of srcFiles) {
      const content = fs.readFileSync(file, 'utf8');
      expect(content.toLowerCase()).not.toContain('supabase');
      expect(content).not.toContain('MONGODB_URI');
      expect(content).not.toContain('JWT_SECRET');
      expect(content).not.toContain('ADMIN_BOOTSTRAP_SECRET');
    }
  });
});
