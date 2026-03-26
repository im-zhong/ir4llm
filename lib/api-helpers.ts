/**
 * API helpers to work around Turbopack @ alias resolution issues.
 * This file re-exports all the needed lib functions using dynamic imports.
 */

export async function getTaskService() {
  const services = await import("./services");
  return services.taskService;
}

export async function getTaskRepository() {
  const repositories = await import("./repositories");
  return repositories.taskRepository;
}

export async function getEventRepository() {
  const repositories = await import("./repositories");
  return repositories.eventRepository;
}

export async function getPlanRepository() {
  const repositories = await import("./repositories");
  return repositories.planRepository;
}

export async function getPlanningSessionRepository() {
  const repositories = await import("./repositories");
  return repositories.planningSessionRepository;
}

