const { describe, it, after } = require('node:test');
const assert = require('node:assert/strict');

const BASE_URL = process.env.API_BASE_URL || 'http://localhost:3000/api/v1';

async function api(path, { method = 'GET', token, body } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await response.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  return { status: response.status, json, text };
}

describe('Integration Test (INT-01 s/d INT-03)', () => {
  const suffix = `${Date.now()}_${Math.floor(Math.random() * 10000)}`;
  const testUser = {
    username: `intuser_${suffix}`.slice(0, 30),
    email: `int_${suffix}@example.com`,
    password: 'StrongPassword123!',
    dateOfBirth: '2000-05-15',
  };

  let authToken = null;
  let userId = null;
  const createdProjectIds = [];

  after(async () => {
    if (!authToken) return;
    for (const projectId of createdProjectIds) {
      await api(`/projects/${projectId}`, { method: 'DELETE', token: authToken }).catch(() => {});
    }
  });

  it('INT-01: Registrasi dan login di Auth Service', async () => {
    // 1. Register user baru
    const reg = await api('/auth/register', {
      method: 'POST',
      body: testUser,
    });

    assert.equal(reg.status, 201, `Register gagal: ${reg.text}`);
    assert.equal(reg.json.success, true);
    assert.ok(reg.json.data.token, 'Register harus mengembalikan JWT token');
    assert.equal(reg.json.data.tokenType, 'Bearer');
    assert.equal(reg.json.data.user.email, testUser.email.toLowerCase());
    assert.equal(reg.json.data.user.username, testUser.username);

    userId = reg.json.data.user.id;
    assert.ok(userId, 'User ID harus ada');

    // 2. Login dengan kredensial yang baru didaftarkan
    const login = await api('/auth/login', {
      method: 'POST',
      body: { email: testUser.email, password: testUser.password },
    });

    assert.equal(login.status, 200, `Login gagal: ${login.text}`);
    assert.equal(login.json.success, true);
    assert.ok(login.json.data.token, 'Login harus mengembalikan JWT token');
    assert.equal(login.json.data.tokenType, 'Bearer');
    assert.equal(login.json.data.user.id, userId);

    authToken = login.json.data.token;

    // 3. Verifikasi token hasil login dapat mengakses /auth/me
    const me = await api('/auth/me', { token: authToken });
    assert.equal(me.status, 200);
    assert.equal(me.json.success, true);
    assert.equal(me.json.data.id, userId);
  });

  it('INT-02: Request lewat Gateway ke Project Service (dengan token valid vs tanpa token)', async () => {
    assert.ok(authToken, 'Token dari INT-01 diperlukan');

    // 1. POST /projects dengan token valid -> 201, tersimpan dengan userId dari token
    const withToken = await api('/projects', {
      method: 'POST',
      token: authToken,
      body: {
        name: `Project Gateway ${suffix}`,
        description: 'Pengujian request melalui API Gateway',
        visibility: 'private',
      },
    });

    assert.equal(withToken.status, 201, `POST /projects dengan token gagal: ${withToken.text}`);
    assert.equal(withToken.json.success, true);
    assert.equal(withToken.json.data.userId, userId);
    assert.equal(withToken.json.data.name, `Project Gateway ${suffix}`);
    createdProjectIds.push(withToken.json.data.id);

    const beforeCountRes = await api('/projects', { token: authToken });
    assert.equal(beforeCountRes.status, 200);
    const totalBefore = beforeCountRes.json.meta.total;

    // 2. POST /projects tanpa token -> 401 dan tidak ada baris baru
    const withoutToken = await api('/projects', {
      method: 'POST',
      body: {
        name: `Unauthorized Project ${suffix}`,
      },
    });

    assert.equal(withoutToken.status, 401);
    assert.equal(withoutToken.json.success, false);

    const afterCountRes = await api('/projects', { token: authToken });
    assert.equal(afterCountRes.status, 200);
    assert.equal(afterCountRes.json.meta.total, totalBefore, 'Tidak boleh ada proyek baru yang tersimpan');
  });

  it('INT-03: Hapus proyek menghapus task-nya (cascade delete)', async () => {
    assert.ok(authToken, 'Token dari INT-01 diperlukan');

    // 1. Buat proyek
    const projRes = await api('/projects', {
      method: 'POST',
      token: authToken,
      body: { name: `Project Cascade ${suffix}` },
    });
    assert.equal(projRes.status, 201);
    const projectId = projRes.json.data.id;

    // 2. Buat dua task di dalam proyek tersebut
    const task1Res = await api(`/projects/${projectId}/tasks`, {
      method: 'POST',
      token: authToken,
      body: { title: 'Task 1 Cascade' },
    });
    const task2Res = await api(`/projects/${projectId}/tasks`, {
      method: 'POST',
      token: authToken,
      body: { title: 'Task 2 Cascade' },
    });

    assert.equal(task1Res.status, 201);
    assert.equal(task2Res.status, 201);
    const task1Id = task1Res.json.data.id;
    const task2Id = task2Res.json.data.id;

    // 3. Hapus proyek -> 204
    const delRes = await api(`/projects/${projectId}`, {
      method: 'DELETE',
      token: authToken,
    });
    assert.equal(delRes.status, 204);

    // 4. Pastikan proyek dan kedua task sudah hilang (404)
    const checkProject = await api(`/projects/${projectId}`, { token: authToken });
    const checkTask1 = await api(`/tasks/${task1Id}`, { token: authToken });
    const checkTask2 = await api(`/tasks/${task2Id}`, { token: authToken });

    assert.equal(checkProject.status, 404, 'Proyek harus sudah terhapus');
    assert.equal(checkTask1.status, 404, 'Task 1 harus ikut terhapus secara cascade');
    assert.equal(checkTask2.status, 404, 'Task 2 harus ikut terhapus secara cascade');
  });
});
