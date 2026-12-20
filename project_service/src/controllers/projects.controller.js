const { asyncHandler } = require('../middlewares/error.middleware');
const service = require('../services/projects.service');
const projectFields = ['name', 'description', 'status', 'priority', 'visibility', 'dueDate', 'completedAt', 'repoUrl', 'demoUrl', 'techStack'];
const taskFields = ['title', 'description', 'status', 'priority', 'dueDate', 'completedAt', 'roadmapId'];
const roadmapFields = ['title', 'description', 'position', 'targetDate'];
const enums = {
  status: ['planning', 'active', 'on_hold', 'completed'],
  priority: ['low', 'medium', 'high'],
  visibility: ['private', 'public'],
};
function pick(body, fields) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const data = {};
  for (const field of fields) if (Object.hasOwn(body, field)) data[field] = body[field];
  return Object.keys(data).length ? data : null;
}
function validate(data, required = [], kind = 'project') {
  if (!data) return 'Body wajib berisi field yang dapat diubah.';
  for (const field of required) if (typeof data[field] !== 'string' || !data[field].trim()) return `${field} wajib diisi.`;
  const allowedEnums = kind === 'task' ? { status: ['todo', 'in_progress', 'done'], priority: enums.priority } : enums;
  for (const [field, values] of Object.entries(allowedEnums)) if (data[field] !== undefined && !values.includes(data[field])) return `${field} tidak valid.`;
  for (const field of ['dueDate', 'completedAt', 'targetDate']) if (data[field] !== undefined && data[field] !== null && (typeof data[field] !== 'string' || Number.isNaN(Date.parse(data[field])))) return `${field} harus berupa tanggal ISO yang valid.`;
  for (const field of ['dueDate', 'completedAt', 'targetDate']) if (typeof data[field] === 'string') data[field] = new Date(data[field]);
  if (data.roadmapId !== undefined && data.roadmapId !== null && (typeof data.roadmapId !== 'string' || !data.roadmapId.trim() || data.roadmapId.length > 100)) return 'roadmapId tidak valid.';
  if (data.techStack !== undefined && (!Array.isArray(data.techStack) || data.techStack.length > 30 || data.techStack.some((x) => typeof x !== 'string' || !x.trim() || x.length > 80))) return 'techStack harus berupa array berisi maksimal 30 string (maksimal 80 karakter per item).';
  for (const field of ['name', 'title', 'description']) if (data[field] !== undefined && data[field] !== null && (typeof data[field] !== 'string' || data[field].length > (field === 'title' ? 200 : 10000))) return `${field} harus berupa teks maksimal ${field === 'title' ? 200 : 10000} karakter.`;
  if (data.position !== undefined && (!Number.isInteger(data.position) || data.position < 0 || data.position > 10000)) return 'position harus berupa bilangan bulat antara 0 dan 10000.';
  for (const field of ['repoUrl', 'demoUrl']) if (data[field] !== undefined && data[field] !== null && (typeof data[field] !== 'string' || !/^https?:\/\//i.test(data[field]))) return `${field} harus berupa URL HTTP(S).`;
  return null;
}

const list = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
  const filters = {};
  if (req.query.status && !enums.status.includes(req.query.status)) return res.status(400).json({ success: false, message: 'status tidak valid.' });
  if (req.query.visibility && !enums.visibility.includes(req.query.visibility)) return res.status(400).json({ success: false, message: 'visibility tidak valid.' });
  if (req.query.status) filters.status = req.query.status;
  if (req.query.visibility) filters.visibility = req.query.visibility;
  const [data, total] = await Promise.all([service.list(req.auth.sub, { skip: (page - 1) * limit, take: limit, ...filters }), service.count(req.auth.sub, filters)]);
  res.json({ success: true, data, meta: { page, limit, total } });
});
const getById = asyncHandler(async (req, res) => {
  const data = await service.findById(req.params.id, req.auth.sub);
  if (!data) return res.status(404).json({ success: false, message: 'Project tidak ditemukan.' });
  res.json({ success: true, data });
});
const create = asyncHandler(async (req, res) => {
  const data = pick(req.body, projectFields);
  const error = validate(data, ['name']);
  if (error) return res.status(400).json({ success: false, message: error });
  res.status(201).json({ success: true, data: await service.create({ ...data, userId: req.auth.sub }) });
});
const update = asyncHandler(async (req, res) => {
  const data = pick(req.body, projectFields);
  const error = validate(data);
  if (error) return res.status(400).json({ success: false, message: error });
  const item = await service.update(req.params.id, req.auth.sub, data);
  if (!item) return res.status(404).json({ success: false, message: 'Project tidak ditemukan.' });
  res.json({ success: true, data: item });
});
const remove = asyncHandler(async (req, res) => {
  const result = await service.remove(req.params.id, req.auth.sub);
  if (!result.count) return res.status(404).json({ success: false, message: 'Project tidak ditemukan.' });
  res.status(204).send();
});
const listTasks = asyncHandler(async (req, res) => {
  const data = await service.listTasks(req.params.projectId, req.auth.sub);
  if (!data) return res.status(404).json({ success: false, message: 'Project tidak ditemukan.' });
  res.json({ success: true, data });
});
const createTask = asyncHandler(async (req, res) => {
  const data = pick(req.body, taskFields);
  const error = validate(data, ['title'], 'task');
  if (error) return res.status(400).json({ success: false, message: error });
  const item = await service.createTask(req.params.projectId, req.auth.sub, data);
  if (!item) return res.status(404).json({ success: false, message: 'Project tidak ditemukan.' });
  res.status(201).json({ success: true, data: item });
});
const getTask = asyncHandler(async (req, res) => {
  const item = await service.findTask(req.params.id, req.auth.sub);
  if (!item) return res.status(404).json({ success: false, message: 'Task tidak ditemukan.' });
  res.json({ success: true, data: item });
});
const updateTask = asyncHandler(async (req, res) => {
  const data = pick(req.body, taskFields);
  const error = validate(data, [], 'task');
  if (error) return res.status(400).json({ success: false, message: error });
  const item = await service.updateTask(req.params.id, req.auth.sub, data);
  if (!item) return res.status(404).json({ success: false, message: 'Task tidak ditemukan.' });
  res.json({ success: true, data: item });
});
const removeTask = asyncHandler(async (req, res) => {
  const result = await service.removeTask(req.params.id, req.auth.sub);
  if (!result.count) return res.status(404).json({ success: false, message: 'Task tidak ditemukan.' });
  res.status(204).send();
});
const listRoadmaps = asyncHandler(async (req, res) => {
  const data = await service.listRoadmaps(req.params.projectId, req.auth.sub);
  if (!data) return res.status(404).json({ success: false, message: 'Project tidak ditemukan.' });
  res.json({ success: true, data });
});
const createRoadmap = asyncHandler(async (req, res) => {
  const data = pick(req.body, roadmapFields);
  const error = validate(data, ['title'], 'roadmap');
  if (error) return res.status(400).json({ success: false, message: error });
  const item = await service.createRoadmap(req.params.projectId, req.auth.sub, data);
  if (!item) return res.status(404).json({ success: false, message: 'Project tidak ditemukan.' });
  res.status(201).json({ success: true, data: item });
});
const updateRoadmap = asyncHandler(async (req, res) => {
  const data = pick(req.body, roadmapFields);
  const error = validate(data, [], 'roadmap');
  if (error) return res.status(400).json({ success: false, message: error });
  const item = await service.updateRoadmap(req.params.projectId, req.params.roadmapId, req.auth.sub, data);
  if (!item) return res.status(404).json({ success: false, message: 'Roadmap tidak ditemukan.' });
  res.json({ success: true, data: item });
});
const removeRoadmap = asyncHandler(async (req, res) => {
  const result = await service.removeRoadmap(req.params.projectId, req.params.roadmapId, req.auth.sub);
  if (!result.count) return res.status(404).json({ success: false, message: 'Roadmap tidak ditemukan.' });
  res.status(204).send();
});
const listRoadmapTasks = asyncHandler(async (req, res) => {
  const data = await service.listRoadmapTasks(req.params.projectId, req.params.roadmapId, req.auth.sub);
  if (!data) return res.status(404).json({ success: false, message: 'Roadmap tidak ditemukan.' });
  res.json({ success: true, data });
});
const createRoadmapTask = asyncHandler(async (req, res) => {
  const data = pick(req.body, taskFields.filter((field) => field !== 'roadmapId'));
  const error = validate(data, ['title'], 'task');
  if (error) return res.status(400).json({ success: false, message: error });
  const item = await service.createRoadmapTask(req.params.projectId, req.params.roadmapId, req.auth.sub, data);
  if (!item) return res.status(404).json({ success: false, message: 'Roadmap tidak ditemukan.' });
  res.status(201).json({ success: true, data: item });
});
const listDocuments = asyncHandler(async (req, res) => {
  const data = await service.listDocuments(req.params.projectId, req.auth.sub);
  if (!data) return res.status(404).json({ success: false, message: 'Project tidak ditemukan.' });
  res.json({ success: true, data });
});
const createDocument = asyncHandler(async (req, res) => {
  const { title, fileUrl, fileType } = req.body || {};
  if (typeof title !== 'string' || !title.trim() || typeof fileUrl !== 'string' || !/^https?:\/\//i.test(fileUrl.trim())) return res.status(400).json({ success: false, message: 'title dan fileUrl HTTP(S) wajib diisi.' });
  if (title.length > 200 || fileType !== undefined && fileType !== null && (typeof fileType !== 'string' || fileType.length > 100)) return res.status(400).json({ success: false, message: 'title maksimal 200 dan fileType maksimal 100 karakter.' });
  const data = await service.createDocument(req.params.projectId, req.auth.sub, { title: title.trim(), fileUrl: fileUrl.trim(), fileType: fileType || null });
  if (!data) return res.status(404).json({ success: false, message: 'Project tidak ditemukan.' });
  res.status(201).json({ success: true, data });
});
const removeDocument = asyncHandler(async (req, res) => {
  const result = await service.removeDocument(req.params.id, req.auth.sub);
  if (!result.count) return res.status(404).json({ success: false, message: 'Dokumen tidak ditemukan.' });
  res.status(204).send();
});
module.exports = {
  list, getById, create, update, remove,
  listTasks, createTask, getTask, updateTask, removeTask,
  listRoadmaps, createRoadmap, updateRoadmap, removeRoadmap, listRoadmapTasks, createRoadmapTask,
  listDocuments, createDocument, removeDocument,
};
