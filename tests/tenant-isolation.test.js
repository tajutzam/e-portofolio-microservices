const { describe, it, before, after } = require('node:test');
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

describe('Tenant Isolation Test (TI-01 s/d TI-03)', () => {
  const suffix = `${Date.now()}_${Math.floor(Math.random() * 10000)}`;
  let userA = null;
  let userB = null;
  const userAProjects = [];
  const userBProjects = [];

  before(async () => {
    const regA = await api('/auth/register', {
      method: 'POST',
      body: {
        username: `tenanta_${suffix}`.slice(0, 30),
        email: `tenanta_${suffix}@example.com`,
        password: 'TenantAPassword123!',
        dateOfBirth: '1999-01-10',
      },
    });
    assert.equal(regA.status, 201, `Register User A gagal: ${regA.text}`);
    userA = { ...regA.json.data.user, token: regA.json.data.token };

    const regB = await api('/auth/register', {
      method: 'POST',
      body: {
        username: `tenantb_${suffix}`.slice(0, 30),
        email: `tenantb_${suffix}@example.com`,
        password: 'TenantBPassword123!',
        dateOfBirth: '1999-02-20',
      },
    });
    assert.equal(regB.status, 201, `Register User B gagal: ${regB.text}`);
    userB = { ...regB.json.data.user, token: regB.json.data.token };
  });

  after(async () => {
    for (const id of userAProjects) {
      await api(`/projects/${id}`, { method: 'DELETE', token: userA?.token }).catch(() => {});
    }
    for (const id of userBProjects) {
      await api(`/projects/${id}`, { method: 'DELETE', token: userB?.token }).catch(() => {});
    }
  });

  it('TI-01: Akses data tenant lain lewat ID (GET, PATCH, DELETE menghasilkan 404 dan data A tidak berubah)', async () => {
    const originalName = `Private Project A ${suffix}`;
    const originalDesc = 'Rahasia milik User A';

    const created = await api('/projects', {
      method: 'POST',
      token: userA.token,
      body: {
        name: originalName,
        description: originalDesc,
        visibility: 'private',
      },
    });
    assert.equal(created.status, 201);
    const projectAId = created.json.data.id;
    userAProjects.push(projectAId);

    // User B mencoba membaca, mengubah, dan menghapus proyek privat milik User A
    const readByB = await api(`/projects/${projectAId}`, { token: userB.token });
    const updateByB = await api(`/projects/${projectAId}`, {
      method: 'PATCH',
      token: userB.token,
      body: { name: 'Hacked by B', description: 'Diubah B' },
    });
    const deleteByB = await api(`/projects/${projectAId}`, {
      method: 'DELETE',
      token: userB.token,
    });

    assert.equal(readByB.status, 404, 'GET oleh User B harus mengembalikan 404');
    assert.equal(updateByB.status, 404, 'PATCH oleh User B harus mengembalikan 404');
    assert.equal(deleteByB.status, 404, 'DELETE oleh User B harus mengembalikan 404');

    // Periksa kembali sebagai User A: data harus tetap utuh
    const checkByA = await api(`/projects/${projectAId}`, { token: userA.token });
    assert.equal(checkByA.status, 200);
    assert.equal(checkByA.json.data.name, originalName);
    assert.equal(checkByA.json.data.description, originalDesc);
    assert.equal(checkByA.json.data.userId, userA.id);
  });

  it('TI-02: Manipulasi user_id di body request diabaikan; data tetap milik User B dan tidak muncul di akun A', async () => {
    // 1. User B membuat proyek dengan menyisipkan user_id dan userId milik User A
    const createdByB = await api('/projects', {
      method: 'POST',
      token: userB.token,
      body: {
        name: `Spoof Attempt Project ${suffix}`,
        user_id: userA.id,
        userId: userA.id,
      },
    });
    assert.equal(createdByB.status, 201, `Create gagal: ${createdByB.text}`);
    const projectBId = createdByB.json.data.id;
    userBProjects.push(projectBId);
    assert.equal(createdByB.json.data.userId, userB.id, 'Proyek baru harus tetap atas nama User B');

    // 2. User B mengubah proyeknya dengan menyisipkan user_id dan userId milik User A
    const updatedByB = await api(`/projects/${projectBId}`, {
      method: 'PATCH',
      token: userB.token,
      body: {
        name: `Spoof Attempt Updated ${suffix}`,
        user_id: userA.id,
        userId: userA.id,
      },
    });
    assert.equal(updatedByB.status, 200, `Update gagal: ${updatedByB.text}`);
    assert.equal(updatedByB.json.data.userId, userB.id, 'Ownership proyek tidak boleh berpindah ke User A');

    // 3. Pastikan proyek tersebut tidak muncul di daftar proyek User A
    const listA = await api('/projects', { token: userA.token });
    assert.equal(listA.status, 200);
    const foundInA = listA.json.data.some((p) => p.id === projectBId);
    assert.equal(foundInA, false, 'Proyek milik B tidak boleh muncul di akun A');
  });

  it('TI-03: Guest / User B hanya melihat data publik milik User A (konten privat & task tidak ditampilkan)', async () => {
    // User A membuat 1 proyek publik + task, dan 1 proyek privat + task
    const pubProj = await api('/projects', {
      method: 'POST',
      token: userA.token,
      body: {
        name: `Public Portfolio Project ${suffix}`,
        description: 'Proyek publik untuk ditampilkan di portofolio',
        visibility: 'public',
      },
    });
    assert.equal(pubProj.status, 201);
    userAProjects.push(pubProj.json.data.id);

    const privProj = await api('/projects', {
      method: 'POST',
      token: userA.token,
      body: {
        name: `Secret Private Project ${suffix}`,
        description: 'Konten rahasia tidak boleh bocor',
        visibility: 'private',
      },
    });
    assert.equal(privProj.status, 201);
    userAProjects.push(privProj.json.data.id);

    // Tambahkan task di kedua proyek
    const pubTask = await api(`/projects/${pubProj.json.data.id}/tasks`, {
      method: 'POST',
      token: userA.token,
      body: { title: 'Internal Task on Public Project' },
    });
    const privTask = await api(`/projects/${privProj.json.data.id}/tasks`, {
      method: 'POST',
      token: userA.token,
      body: { title: 'Secret Task on Private Project' },
    });
    assert.equal(pubTask.status, 201);
    assert.equal(privTask.status, 201);

    // User B (dan guest tanpa token) membuka halaman publik milik User A
    const viewAsUserB = await api(`/portfolio/${userA.username}`, { token: userB.token });
    const viewAsGuest = await api(`/portfolio/${userA.username}`);

    for (const res of [viewAsUserB, viewAsGuest]) {
      assert.equal(res.status, 200, `Public portfolio gagal dibuka: ${res.text}`);
      assert.equal(res.json.success, true);

      const projects = res.json.data.projects;
      const hasPublic = projects.some((p) => p.id === pubProj.json.data.id);
      const hasPrivate = projects.some((p) => p.id === privProj.json.data.id);

      assert.equal(hasPublic, true, 'Proyek publik milik A harus terlihat');
      assert.equal(hasPrivate, false, 'Proyek privat milik A tidak boleh terlihat');

      // Pastikan task tidak ditampilkan pada response halaman publik
      for (const proj of projects) {
        assert.equal(proj.tasks, undefined, 'Task internal tidak boleh ditampilkan di halaman publik');
      }
      assert.equal(res.text.includes('Internal Task on Public Project'), false);
      assert.equal(res.text.includes('Secret Task on Private Project'), false);
    }
  });
});
