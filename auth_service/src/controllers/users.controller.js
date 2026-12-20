const { asyncHandler } = require('../middlewares/error.middleware');
const usersService = require('../services/users.service');

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function assertUuid(id) {
  if (!UUID_RE.test(id)) {
    const err = new Error('Invalid id format');
    err.statusCode = 400;
    throw err;
  }
}

// GET /users
const list = asyncHandler(async (req, res) => {
  const { userId, page = '1', limit = '20' } = req.query;
  const take = Math.min(parseInt(limit, 10) || 20, 100);
  const skip = (Math.max(parseInt(page, 10) || 1, 1) - 1) * take;

  const where = userId ? { userId } : {};
  const [items, total] = await Promise.all([
    usersService.list({ where, skip, take }),
    usersService.count({ where }),
  ]);

  res.json({
    success: true,
    data: items,
    meta: { page: parseInt(page, 10) || 1, limit: take, total },
  });
});

// GET /users/:id
const getById = asyncHandler(async (req, res) => {
  assertUuid(req.params.id);
  const item = await usersService.findById(req.params.id);
  if (!item) {
    const err = new Error('Record not found');
    err.statusCode = 404;
    throw err;
  }
  res.json({ success: true, data: item });
});

// POST /users
const create = asyncHandler(async (req, res) => {
  const item = await usersService.create(req.body);
  res.status(201).json({ success: true, data: item });
});

// PATCH /users/:id
const update = asyncHandler(async (req, res) => {
  assertUuid(req.params.id);
  const item = await usersService.update(req.params.id, req.body);
  res.json({ success: true, data: item });
});

// DELETE /users/:id
const remove = asyncHandler(async (req, res) => {
  assertUuid(req.params.id);
  await usersService.remove(req.params.id);
  res.status(204).send();
});

module.exports = { list, getById, create, update, remove };
