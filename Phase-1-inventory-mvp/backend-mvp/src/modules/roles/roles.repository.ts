import { Injectable } from '@nestjs/common';
import { PrismaAuthService } from '../../database/prisma-auth.service.js';
import type { CreateRoleDto } from './dto/create-role.dto.js';
import type { UpdateRoleDto } from './dto/update-role.dto.js';

@Injectable()
export class RolesRepository {
  constructor(private readonly prisma: PrismaAuthService) {}

  async create(data: CreateRoleDto) {
    return this.prisma.role.create({ data });
  }

  async findAll() {
    return this.prisma.role.findMany({
      include: { permissions: true },
    });
  }

  async findById(id: bigint) {
    return this.prisma.role.findUnique({
      where: { id },
      include: { permissions: true },
    });
  }

  async update(id: bigint, data: UpdateRoleDto) {
    return this.prisma.role.update({
      where: { id },
      data,
    });
  }

  async delete(id: bigint) {
    return this.prisma.role.delete({ where: { id } });
  }

  async countActiveUsersByRole(roleId: bigint): Promise<number> {
    return this.prisma.user.count({
      where: { roleId, isActive: true },
    });
  }
}
