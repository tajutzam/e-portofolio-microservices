const prisma = require('../config/db');

function progressSummary(tasks = []) {
  const taskCount = tasks.length;
  const completedTaskCount = tasks.filter((task) => task.status === 'done').length;
  return {
    taskCount,
    completedTaskCount,
    progress: taskCount ? Math.round((completedTaskCount / taskCount) * 100) : 0,
  };
}

function withRoadmapProgress(roadmap, includeTasks = true) {
  const { tasks = [], ...data } = roadmap;
  return { ...data, ...progressSummary(tasks), ...(includeTasks ? { tasks } : {}) };
}

function withProjectProgress(project, includeTasks = true) {
  const { tasks = [], roadmaps = [], _count, ...data } = project;
  return {
    ...data,
    ...progressSummary(tasks),
    roadmapCount: roadmaps.length,
    ...(includeTasks ? { tasks } : {}),
    roadmaps: roadmaps.map((roadmap) => withRoadmapProgress(roadmap, includeTasks)),
  };
}

function withTaskCompletion(data, currentStatus) {
  if (data.status === 'done' && data.completedAt == null) data.completedAt = new Date();
  else if (data.status && data.status !== 'done' && data.completedAt === undefined) data.completedAt = null;
  else if (data.status === undefined && currentStatus === 'done' && data.completedAt === null) data.completedAt = null;
  return data;
}

const roadmapListInclude = { tasks: { select: { status: true } } };

async function list(userId, { skip, take, status, visibility } = {}) {
  const projects = await prisma.project.findMany({
    where: { userId, ...(status ? { status } : {}), ...(visibility ? { visibility } : {}) },
    skip,
    take,
    orderBy: { createdAt: 'desc' },
    include: {
      _count: { select: { tasks: true, roadmaps: true } },
      tasks: { select: { status: true } },
      roadmaps: { orderBy: [{ position: 'asc' }, { createdAt: 'asc' }], include: roadmapListInclude },
    },
  });
  return projects.map((project) => withProjectProgress(project, false));
}

async function count(userId, where = {}) {
  return prisma.project.count({ where: { userId, ...where } });
}

async function findById(id, userId) {
  const project = await prisma.project.findFirst({
    where: { id, userId },
    include: {
      tasks: { orderBy: { createdAt: 'desc' } },
      roadmaps: { orderBy: [{ position: 'asc' }, { createdAt: 'asc' }], include: { tasks: { orderBy: { createdAt: 'asc' } } } },
    },
  });
  return project ? withProjectProgress(project) : null;
}

async function create(data) {
  return prisma.project.create({ data });
}

async function update(id, userId, data) {
  const result = await prisma.project.updateMany({ where: { id, userId }, data });
  return result.count ? findById(id, userId) : null;
}

async function remove(id, userId) {
  return prisma.project.deleteMany({ where: { id, userId } });
}

async function listTasks(projectId, userId) {
  const project = await prisma.project.findFirst({ where: { id: projectId, userId }, select: { id: true } });
  if (!project) return null;
  return prisma.task.findMany({ where: { projectId }, orderBy: { createdAt: 'desc' } });
}

async function createTask(projectId, userId, data) {
  const project = await prisma.project.findFirst({ where: { id: projectId, userId }, select: { id: true } });
  if (!project) return null;
  if (data.roadmapId) {
    const roadmap = await prisma.roadmap.findFirst({ where: { id: data.roadmapId, projectId }, select: { id: true } });
    if (!roadmap) return null;
  }
  return prisma.task.create({ data: withTaskCompletion({ ...data, projectId }) });
}

async function findTask(id, userId) {
  return prisma.task.findFirst({ where: { id, project: { userId } } });
}

async function updateTask(id, userId, data) {
  const task = await prisma.task.findFirst({ where: { id, project: { userId } }, select: { id: true, projectId: true, status: true } });
  if (!task) return null;
  if (data.roadmapId) {
    const roadmap = await prisma.roadmap.findFirst({ where: { id: data.roadmapId, projectId: task.projectId }, select: { id: true } });
    if (!roadmap) return null;
  }
  return prisma.task.update({ where: { id }, data: withTaskCompletion(data, task.status) });
}

async function removeTask(id, userId) {
  return prisma.task.deleteMany({ where: { id, project: { userId } } });
}

async function listRoadmaps(projectId, userId) {
  const project = await prisma.project.findFirst({ where: { id: projectId, userId }, select: { id: true } });
  if (!project) return null;
  const roadmaps = await prisma.roadmap.findMany({
    where: { projectId },
    orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
    include: { tasks: { orderBy: { createdAt: 'asc' } } },
  });
  return roadmaps.map((roadmap) => withRoadmapProgress(roadmap));
}

async function createRoadmap(projectId, userId, data) {
  const project = await prisma.project.findFirst({ where: { id: projectId, userId }, select: { id: true } });
  if (!project) return null;
  let position = data.position;
  if (position === undefined) {
    const current = await prisma.roadmap.aggregate({ where: { projectId }, _max: { position: true } });
    position = (current._max.position ?? -1) + 1;
  }
  const roadmap = await prisma.roadmap.create({ data: { ...data, position, projectId }, include: { tasks: true } });
  return withRoadmapProgress(roadmap);
}

async function updateRoadmap(projectId, roadmapId, userId, data) {
  const result = await prisma.roadmap.updateMany({ where: { id: roadmapId, projectId, project: { userId } }, data });
  if (!result.count) return null;
  const roadmap = await prisma.roadmap.findFirst({
    where: { id: roadmapId, projectId },
    include: { tasks: { orderBy: { createdAt: 'asc' } } },
  });
  return withRoadmapProgress(roadmap);
}

async function removeRoadmap(projectId, roadmapId, userId) {
  return prisma.roadmap.deleteMany({ where: { id: roadmapId, projectId, project: { userId } } });
}

async function listRoadmapTasks(projectId, roadmapId, userId) {
  const roadmap = await prisma.roadmap.findFirst({ where: { id: roadmapId, projectId, project: { userId } }, select: { id: true } });
  if (!roadmap) return null;
  return prisma.task.findMany({ where: { roadmapId }, orderBy: { createdAt: 'asc' } });
}

async function createRoadmapTask(projectId, roadmapId, userId, data) {
  const roadmap = await prisma.roadmap.findFirst({ where: { id: roadmapId, projectId, project: { userId } }, select: { id: true } });
  if (!roadmap) return null;
  const task = await prisma.task.create({ data: withTaskCompletion({ ...data, projectId, roadmapId }) });
  return task;
}

async function listDocuments(projectId, userId) {
  const project = await prisma.project.findFirst({ where: { id: projectId, userId }, select: { id: true } });
  if (!project) return null;
  return prisma.projectDocument.findMany({ where: { projectId }, orderBy: { createdAt: 'desc' } });
}

async function createDocument(projectId, userId, data) {
  const project = await prisma.project.findFirst({ where: { id: projectId, userId }, select: { id: true } });
  if (!project) return null;
  return prisma.projectDocument.create({ data: { ...data, projectId } });
}

async function removeDocument(id, userId) {
  return prisma.projectDocument.deleteMany({ where: { id, project: { userId } } });
}

module.exports = {
  list, count, findById, create, update, remove,
  listTasks, createTask, findTask, updateTask, removeTask,
  listRoadmaps, createRoadmap, updateRoadmap, removeRoadmap, listRoadmapTasks, createRoadmapTask,
  listDocuments, createDocument, removeDocument,
};
