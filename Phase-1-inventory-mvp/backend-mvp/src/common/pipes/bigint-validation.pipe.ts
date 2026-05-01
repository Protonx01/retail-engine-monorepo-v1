import {
  ArgumentMetadata,
  BadRequestException,
  Injectable,
  PipeTransform,
} from '@nestjs/common';

/**
 * Parses string IDs from URL params into BigInt.
 * IDs arrive as strings from HTTP — Prisma expects BigInt.
 */
@Injectable()
export class BigIntValidationPipe implements PipeTransform<string, bigint> {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  transform(value: string, _metadata: ArgumentMetadata): bigint {
    if (!/^\d+$/.test(value)) {
      throw new BadRequestException(
        `Invalid ID "${value}". ID must be a positive integer.`,
      );
    }

    try {
      return BigInt(value);
    } catch {
      throw new BadRequestException(
        `Invalid ID "${value}". Could not parse as BigInt.`,
      );
    }
  }
}
