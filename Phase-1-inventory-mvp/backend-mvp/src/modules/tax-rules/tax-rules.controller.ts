import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { TaxRulesService } from './tax-rules.service.js';
import { CreateTaxRuleDto } from './dto/create-tax-rule.dto.js';
import { UpdateTaxRuleDto } from './dto/update-tax-rule.dto.js';
import { Roles, CurrentUser } from '../../common/decorators/index.js';
import { Role } from '../../common/types/roles.enum.js';
import { BigIntValidationPipe } from '../../common/pipes/bigint-validation.pipe.js';
import type { JwtPayload } from '../../common/types/jwt-payload.type.js';

@Controller('tax-rules')
@Roles(Role.SUPER_ADMIN, Role.ADMIN)
export class TaxRulesController {
  constructor(private readonly taxRulesService: TaxRulesService) {}

  @Post()
  create(@Body() createTaxRuleDto: CreateTaxRuleDto, @CurrentUser() user: JwtPayload) {
    return this.taxRulesService.create(createTaxRuleDto, BigInt(user.sub));
  }

  @Get()
  @Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.MANAGER, Role.CASHIER)
  findAll() {
    return this.taxRulesService.findAll();
  }

  @Get(':id')
  @Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.MANAGER, Role.CASHIER)
  findOne(@Param('id', BigIntValidationPipe) id: bigint) {
    return this.taxRulesService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', BigIntValidationPipe) id: bigint,
    @Body() updateTaxRuleDto: UpdateTaxRuleDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.taxRulesService.update(id, updateTaxRuleDto, BigInt(user.sub));
  }

  @Delete(':id')
  remove(
    @Param('id', BigIntValidationPipe) id: bigint,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.taxRulesService.remove(id, BigInt(user.sub));
  }
}
