/**
 * ZodValidationPipe — validates request bodies, params, query against
 * a Zod schema and replaces the value with the parsed (and coerced,
 * default-filled) output.
 *
 * Usage:
 *
 *   @Post()
 *   create(@Body(new ZodValidationPipe(createOpportunitySchema)) dto: CreateOpportunityDto) {
 *     return this.svc.create(dto);
 *   }
 *
 * Or globally for whole-DTO classes via nestjs-zod's ZodValidationPipe,
 * which we already wire in app.module.ts.
 */

import { BadRequestException, PipeTransform } from '@nestjs/common';
import { ZodSchema, ZodError } from 'zod';

export class ZodValidationPipe<T> implements PipeTransform<unknown, T> {
  constructor(private readonly schema: ZodSchema<T>) {}

  transform(value: unknown): T {
    const result = this.schema.safeParse(value);
    if (!result.success) {
      throw new BadRequestException({
        message: 'Validation failed',
        details: (result.error as ZodError).flatten(),
      });
    }
    return result.data;
  }
}