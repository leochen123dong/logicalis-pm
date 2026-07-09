/**
 * TasksModule — task CRUD scoped to projects / milestones.
 * Tasks are the leaf-level work items (assigned to a single user,
 * with a due date and status). Use the kanban-style list under
 * `/api/tasks?milestoneId=...` from the UI.
 */

import { Module } from '@nestjs/common';
import { TasksController } from './tasks.controller.js';
import { TasksService } from './tasks.service.js';
import { AuthModule } from '../../common/auth/auth.module.js';
import { RbacModule } from '../../common/rbac/rbac.module.js';

@Module({
  imports: [AuthModule, RbacModule],
  controllers: [TasksController],
  providers: [TasksService],
})
export class TasksModule {}