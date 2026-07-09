import { z } from 'zod';

export const taskStatus = z.enum([
  'todo',
  'in_progress',
  'blocked',
  'review',
  'done',
  'cancelled',
]);
export type TaskStatus = z.infer<typeof taskStatus>;

export const taskPriority = z.enum(['low', 'normal', 'high', 'urgent']);
export type TaskPriority = z.infer<typeof taskPriority>;

export const createTaskSchema = z.object({
  projectId: z.string().min(1),
  milestoneId: z.string().optional(),
  parentTaskId: z.string().optional(),
  title: z.string().min(1).max(200),
  descriptionMd: z.string().max(5000).optional(),
  status: taskStatus.default('todo'),
  priority: taskPriority.default('normal'),
  assigneeUserId: z.string().optional(),
  dueDate: z.coerce.date().optional(),
  estimateHours: z.coerce.number().nonnegative().optional(),
});
export type CreateTaskDto = z.infer<typeof createTaskSchema>;

export const updateTaskSchema = createTaskSchema.partial().omit({ projectId: true });
export type UpdateTaskDto = z.infer<typeof updateTaskSchema>;

export const listTasksQuerySchema = z.object({
  projectId: z.string().optional(),
  milestoneId: z.string().optional(),
  assigneeUserId: z.string().optional(),
  status: taskStatus.optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(200).default(20),
});
export type ListTasksQuery = z.infer<typeof listTasksQuerySchema>;
