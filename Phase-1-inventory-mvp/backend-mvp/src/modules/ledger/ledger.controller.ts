import { Controller, Get, Param, Query, ParseIntPipe, DefaultValuePipe } from '@nestjs/common';
import { LedgerService } from './ledger.service.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { Role } from '../../common/types/roles.enum.js';
import { BigIntValidationPipe } from '../../common/pipes/bigint-validation.pipe.js';

@Controller('ledger')
@Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.MANAGER)
export class LedgerController {
  constructor(private readonly ledgerService: LedgerService) {}

  @Get()
  async findAll(
    @Query('skip', new DefaultValuePipe(0), ParseIntPipe) skip: number,
    @Query('take', new DefaultValuePipe(50), ParseIntPipe) take: number,
    @Query('skuVariantId') skuVariantId?: string,
    @Query('locationId') locationId?: string,
    @Query('referenceType') referenceType?: string,
    @Query('referenceId') referenceId?: string,
    @CurrentUser('locationId') userLocationId?: bigint | null,
  ) {
    return this.ledgerService.findAll(
      skip,
      take,
      skuVariantId ? BigInt(skuVariantId) : undefined,
      locationId ? BigInt(locationId) : undefined,
      referenceType,
      referenceId ? BigInt(referenceId) : undefined,
      userLocationId,
    );
  }

  @Get(':id')
  async findOne(@Param('id', BigIntValidationPipe) id: bigint) {
    return this.ledgerService.findOne(id);
  }
}
