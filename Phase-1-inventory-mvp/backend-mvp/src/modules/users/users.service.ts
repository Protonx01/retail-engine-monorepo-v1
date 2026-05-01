import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { UsersRepository } from './users.repository.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import * as bcrypt from 'bcrypt';
import { Prisma } from '@prisma/auth-client';
import { AuditService } from '../../audit/audit.service.js';

@Injectable()
export class UsersService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly auditService: AuditService,
  ) {}

  async create(createUserDto: CreateUserDto, currentUserId: bigint) {
    const { password, ...userData } = createUserDto;
    const passwordHash = await bcrypt.hash(password, 10);

    try {
      const user = await this.usersRepository.create({
        ...userData,
        passwordHash,
      });

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { passwordHash: _, ...safeUser } = user;

      await this.auditService.log({
        userId: currentUserId,
        action: 'CREATE_USER',
        module: 'USERS',
        entityType: 'User',
        entityId: user.id,
        newValue: { ...safeUser, id: safeUser.id.toString(), roleId: safeUser.roleId.toString(), locationId: safeUser.locationId?.toString() },
      });

      return safeUser;
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(`User with email ${createUserDto.email} already exists`);
      }
      throw error;
    }
  }

  async findAll() {
    const users = await this.usersRepository.findAll();

    return users.map((user) => {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { passwordHash, ...safeUser } = user;
      return safeUser;
    });
  }

  async findOne(id: bigint) {
    const user = await this.usersRepository.findById(id);

    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { passwordHash, ...safeUser } = user;
    return safeUser;
  }

  async findByEmail(email: string) {
    return this.usersRepository.findByEmail(email);
  }

  /** Update the last login timestamp for a user — called by AuthService */
  async updateLastLogin(id: bigint) {
    return this.usersRepository.updateLastLogin(id);
  }

  async update(id: bigint, updateUserDto: UpdateUserDto, currentUserId: bigint) {
    const oldUser = await this.findOne(id);

    const { password, ...updateData } = updateUserDto;

    const dataToUpdate: Prisma.UserUpdateInput = { ...updateData };

    if (password) {
      dataToUpdate.passwordHash = await bcrypt.hash(password, 10);
    }

    try {
      const updatedUser = await this.usersRepository.update(id, dataToUpdate);

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { passwordHash, ...safeUser } = updatedUser;

      await this.auditService.log({
        userId: currentUserId,
        action: 'UPDATE_USER',
        module: 'USERS',
        entityType: 'User',
        entityId: safeUser.id,
        oldValue: { ...oldUser, id: oldUser.id.toString(), roleId: oldUser.roleId.toString(), locationId: oldUser.locationId?.toString() },
        newValue: { ...safeUser, id: safeUser.id.toString(), roleId: safeUser.roleId.toString(), locationId: safeUser.locationId?.toString() },
      });

      return safeUser;
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(`User with email ${updateUserDto.email} already exists`);
      }
      throw error;
    }
  }

  async remove(id: bigint, currentUserId: bigint) {
    const oldUser = await this.findOne(id);

    await this.usersRepository.softDelete(id);

    await this.auditService.log({
      userId: currentUserId,
      action: 'DEACTIVATE_USER',
      module: 'USERS',
      entityType: 'User',
      entityId: id,
      oldValue: { ...oldUser, id: oldUser.id.toString(), roleId: oldUser.roleId.toString(), locationId: oldUser.locationId?.toString() },
    });

    return { message: 'User deactivated successfully' };
  }
}
