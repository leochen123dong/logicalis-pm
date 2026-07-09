import { Module } from '@nestjs/common';
import { DocumentsController } from './documents.controller.js';
import { DocumentsService } from './documents.service.js';
import { AuthModule } from '../../common/auth/auth.module.js';
import { RbacModule } from '../../common/rbac/rbac.module.js';
import { JobsModule } from '../../jobs/jobs.module.js';

@Module({
  imports: [AuthModule, RbacModule, JobsModule],
  controllers: [DocumentsController],
  providers: [DocumentsService],
  exports: [DocumentsService],
})
export class DocumentsModule {}