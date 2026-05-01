import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { RolesRepository } from './roles.repository.js';
import { CreateRoleDto } from './dto/create-role.dto.js';
import { UpdateRoleDto } from './dto/update-role.dto.js';
import { Prisma } from '@prisma/auth-client';
import { AuditService } from '../../audit/audit.service.js';

@Injectable()
export class RolesService {
  constructor(
    private readonly rolesRepository: RolesRepository,
    private readonly auditService: AuditService,
  ) {}

  async create(createRoleDto: CreateRoleDto, userId: bigint) {
    try {
      const role = await this.rolesRepository.create(createRoleDto);

      await this.auditService.log({
        userId,
        action: 'CREATE_ROLE',
        module: 'ROLES',
        entityType: 'Role',
        entityId: role.id,
        newValue: { ...role, id: role.id.toString() },
      });

      return role;
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(`Role with name ${createRoleDto.name} already exists`);
      }
      throw error;
    }
  }

  async findAll() {
    return this.rolesRepository.findAll();
  }

  async findOne(id: bigint) {
    const role = await this.rolesRepository.findById(id);

    if (!role) {
      throw new NotFoundException(`Role with ID ${id} not found`);
    }

    return role;
  }

  async update(id: bigint, updateRoleDto: UpdateRoleDto, userId: bigint) {
    const oldRole = await this.findOne(id);

    try {
      const updatedRole = await this.rolesRepository.update(id, updateRoleDto);

      await this.auditService.log({
        userId,
        action: 'UPDATE_ROLE',
        module: 'ROLES',
        entityType: 'Role',
        entityId: updatedRole.id,
        oldValue: { ...oldRole, id: oldRole.id.toString() },
        newValue: { ...updatedRole, id: updatedRole.id.toString() },
      });

      return updatedRole;
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(`Role with name ${updateRoleDto.name} already exists`);
      }
      throw error;
    }
  }

  async remove(id: bigint, userId: bigint) {
    const role = await this.findOne(id);

    const usersWithRole = await this.rolesRepository.countActiveUsersByRole(id);

    if (usersWithRole > 0) {
      throw new ConflictException(`Cannot delete role as it is assigned to ${usersWithRole} active users`);
    }

    await this.rolesRepository.delete(id);

    await this.auditService.log({
      userId,
      action: 'DELETE_ROLE',
      module: 'ROLES',
      entityType: 'Role',
      entityId: id,
      oldValue: { ...role, id: role.id.toString() },
    });

    return { message: 'Role deleted successfully' };
  }
}
