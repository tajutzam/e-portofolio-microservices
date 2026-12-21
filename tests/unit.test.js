const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

// Resolve project_service root both on host (../project_service) and inside Docker (/app)
const projectServiceRoot = fs.existsSync(path.resolve(__dirname, '../project_service/src/services/projects.service.js'))
  ? path.resolve(__dirname, '../project_service')
  : path.resolve('/app');

const jwt = require(require.resolve('jsonwebtoken', { paths: [projectServiceRoot, __dirname] }));

// Generate an ephemeral RS256 keypair for isolated JWT unit tests
const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

const tmpKeyDir = fs.mkdtempSync(path.join(os.tmpdir(), 'e-portofolio-ut-'));
const tmpPubKeyPath = path.join(tmpKeyDir, 'jwt-public.pem');
fs.writeFileSync(tmpPubKeyPath, publicKey, 'utf8');
process.env.JWT_PUBLIC_KEY_PATH = tmpPubKeyPath;

// Mock Prisma client in require.cache before loading project_service modules
const mockPrisma = {
  user: {
    findUnique: async () => null,
  },
  project: {
    create: async ({ data }) => ({ id: 'proj-1', ...data }),
    findFirst: async () => null,
    findMany: async () => [],
    count: async () => 0,
    updateMany: async () => ({ count: 0 }),
    deleteMany: async () => ({ count: 0 }),
  },
  task: {
    findFirst: async () => null,
    create: async ({ data }) => ({ id: 'task-1', ...data }),
    update: async ({ where, data }) => ({ id: where.id, ...data }),
    deleteMany: async () => ({ count: 0 }),
  },
  roadmap: {
    findFirst: async () => null,
  },
};

const dbModulePath = path.join(projectServiceRoot, 'src/config/db.js');
require.cache[dbModulePath] = {
  id: dbModulePath,
  filename: dbModulePath,
  loaded: true,
  exports: mockPrisma,
};

const { authenticate } = require(path.join(projectServiceRoot, 'src/middlewares/auth.middleware.js'));
const projectsService = require(path.join(projectServiceRoot, 'src/services/projects.service.js'));
const projectsController = require(path.join(projectServiceRoot, 'src/controllers/projects.controller.js'));

function createMockRes() {
  return {
    statusCode: 200,
    body: undefined,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
    send(payload) {
      this.body = payload;
      return this;
    },
  };
}

function createMockReq({ headers = {}, body = {}, params = {}, query = {}, auth = undefined } = {}) {
  const normalized = Object.fromEntries(
    Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]),
  );
  return {
    body,
    params,
    query,
    auth,
    get(name) {
      return normalized[name.toLowerCase()];
    },
  };
}

function signToken(payload, options = {}) {
  return jwt.sign(payload, privateKey, {
    algorithm: 'RS256',
    issuer: 'e-portofolio-auth',
    audience: 'e-portofolio-api',
    expiresIn: '15m',
    ...options,
  });
}

after(() => {
  fs.rmSync(tmpKeyDir, { recursive: true, force: true });
});

describe('Unit Test (UT-01 s/d UT-03)', () => {
  describe('UT-01: Validasi autentikasi JWT', () => {
    beforeEach(() => {
      mockPrisma.user.findUnique = async ({ where }) => {
        if (where.id === 'user-uuid-1') {
          return { id: 'user-uuid-1', tokenVersion: 0 };
        }
        return null;
      };
    });

    it('memverifikasi token valid dan menghasilkan identitas pengguna (req.auth.sub) yang sesuai', async () => {
      const token = signToken({ tv: 0 }, { subject: 'user-uuid-1' });
      const req = createMockReq({ headers: { authorization: `Bearer ${token}` } });
      const res = createMockRes();
      let nextCalled = false;
      let nextErr = null;

      await authenticate(req, res, (err) => {
        nextCalled = true;
        nextErr = err || null;
      });

      assert.equal(nextCalled, true);
      assert.equal(nextErr, null);
      assert.deepEqual(req.auth, { sub: 'user-uuid-1', tv: 0 });
    });

    it('menolak token kedaluwarsa dengan status 401', async () => {
      const expiredToken = signToken({ tv: 0 }, { subject: 'user-uuid-1', expiresIn: -10 });
      const req = createMockReq({ headers: { authorization: `Bearer ${expiredToken}` } });
      const res = createMockRes();
      let nextCalled = false;

      await authenticate(req, res, () => {
        nextCalled = true;
      });

      assert.equal(nextCalled, false);
      assert.equal(res.statusCode, 401);
      assert.equal(res.body.success, false);
      assert.equal(req.auth, undefined);
    });

    it('menolak token dengan payload yang dimanipulasi dengan status 401', async () => {
      const validToken = signToken({ tv: 0 }, { subject: 'user-uuid-1' });
      const [headerB64, payloadB64, signatureB64] = validToken.split('.');
      const tamperedPayload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
      tamperedPayload.sub = 'victim-user-uuid-2';
      const tamperedPayloadB64 = Buffer.from(JSON.stringify(tamperedPayload)).toString('base64url');
      const tamperedToken = `${headerB64}.${tamperedPayloadB64}.${signatureB64}`;

      const req = createMockReq({ headers: { authorization: `Bearer ${tamperedToken}` } });
      const res = createMockRes();
      let nextCalled = false;

      await authenticate(req, res, () => {
        nextCalled = true;
      });

      assert.equal(nextCalled, false);
      assert.equal(res.statusCode, 401);
      assert.equal(res.body.success, false);
      assert.equal(req.auth, undefined);
    });

    it('menolak token dengan tokenVersion usang (revoked) dengan status 401', async () => {
      mockPrisma.user.findUnique = async () => ({ id: 'user-uuid-1', tokenVersion: 2 });
      const staleToken = signToken({ tv: 0 }, { subject: 'user-uuid-1' });
      const req = createMockReq({ headers: { authorization: `Bearer ${staleToken}` } });
      const res = createMockRes();
      let nextCalled = false;

      await authenticate(req, res, () => {
        nextCalled = true;
      });

      assert.equal(nextCalled, false);
      assert.equal(res.statusCode, 401);
      assert.equal(res.body.success, false);
    });
  });

  describe('UT-02: Validasi pengelolaan status tugas', () => {
    it('memperbarui status tugas dari todo (Not Started) -> in_progress (On Progress) -> done (Completed) dan mencatat completedAt saat done', async () => {
      const taskRecord = {
        id: 'task-uuid-1',
        projectId: 'proj-uuid-1',
        title: 'Implementasi API',
        status: 'todo',
        completedAt: null,
      };

      mockPrisma.task.findFirst = async ({ where }) => {
        if (where.id === taskRecord.id && where.project?.userId === 'user-uuid-1') {
          return { id: taskRecord.id, projectId: taskRecord.projectId, status: taskRecord.status };
        }
        return null;
      };

      mockPrisma.task.update = async ({ where, data }) => {
        assert.equal(where.id, taskRecord.id);
        Object.assign(taskRecord, data);
        return { ...taskRecord };
      };

      // Step 1: Not Started (todo) -> On Progress (in_progress)
      const inProgress = await projectsService.updateTask('task-uuid-1', 'user-uuid-1', { status: 'in_progress' });
      assert.equal(inProgress.status, 'in_progress');
      assert.equal(inProgress.completedAt, null);

      // Step 2: On Progress (in_progress) -> Completed (done)
      const beforeComplete = new Date();
      const completed = await projectsService.updateTask('task-uuid-1', 'user-uuid-1', { status: 'done' });
      const afterComplete = new Date();

      assert.equal(completed.status, 'done');
      assert.ok(completed.completedAt instanceof Date, 'completedAt harus berupa instance Date saat status done');
      assert.ok(
        completed.completedAt >= beforeComplete && completed.completedAt <= afterComplete,
        'completedAt harus berada pada rentang waktu penyelesaian',
      );
    });

    it('menolak status tugas yang tidak valid pada controller dengan status 400', async () => {
      const req = createMockReq({
        params: { id: 'task-uuid-1' },
        auth: { sub: 'user-uuid-1' },
        body: { status: 'invalid_status' },
      });
      const res = createMockRes();

      await projectsController.updateTask(req, res, (err) => {
        if (err) throw err;
      });

      assert.equal(res.statusCode, 400);
      assert.equal(res.body.success, false);
    });
  });

  describe('UT-03: Validasi kepemilikan dan relasi data proyek', () => {
    it('menghubungkan proyek baru dengan userId dari req.auth.sub dan mengabaikan userId/user_id dari body', async () => {
      let capturedCreateData = null;
      mockPrisma.project.create = async ({ data }) => {
        capturedCreateData = data;
        return { id: 'proj-created-1', ...data };
      };

      const req = createMockReq({
        auth: { sub: 'owner-user-uuid' },
        body: {
          name: 'E-Portofolio App',
          description: 'Proyek portofolio pribadi',
          visibility: 'private',
          userId: 'attacker-spoofed-id',
          user_id: 'attacker-spoofed-id',
        },
      });
      const res = createMockRes();

      await projectsController.create(req, res, (err) => {
        if (err) throw err;
      });

      assert.equal(res.statusCode, 201);
      assert.equal(res.body.success, true);
      assert.equal(capturedCreateData.userId, 'owner-user-uuid');
      assert.equal(capturedCreateData.user_id, undefined);
      assert.equal(res.body.data.userId, 'owner-user-uuid');
      assert.equal(res.body.data.name, 'E-Portofolio App');
    });
  });
});
