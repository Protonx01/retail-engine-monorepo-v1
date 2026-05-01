import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { RolesService } from './roles.service.js';
import { CreateRoleDto } from './dto/create-role.dto.js';
import { UpdateRoleDto } from './dto/update-role.dto.js';
import { Roles, CurrentUser } from '../../common/decorators/index.js';
import { Role } from '../../common/types/roles.enum.js';
import { BigIntValidationPipe } from '../../common/pipes/bigint-validation.pipe.js';
import type { JwtPayload } from '../../common/types/jwt-payload.type.js';

@Controller('roles')
@Roles(Role.SUPER_ADMIN, Role.ADMIN)
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  @Post()
  create(@Body() createRoleDto: CreateRoleDto, @CurrentUser() user: JwtPayload) {
    return this.rolesService.create(createRoleDto, BigInt(user.sub));
  }

  @Get()
  findAll() {
    return this.rolesService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', BigIntValidationPipe) id: bigint) {
    return this.rolesService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', BigIntValidationPipe) id: bigint,
    @Body() updateRoleDto: UpdateRoleDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.rolesService.update(id, updateRoleDto, BigInt(user.sub));
  }

  @Delete(':id')
  @Roles(Role.SUPER_ADMIN)
  remove(
    @Param('id', BigIntValidationPipe) id: bigint,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.rolesService.remove(id, BigInt(user.sub));
  }
}
