import { Injectable, NotFoundException } from '@nestjs/common';
import { LocationsRepository } from './locations.repository.js';
import { CreateLocationDto } from './dto/create-location.dto.js';
import { UpdateLocationDto } from './dto/update-location.dto.js';
import { AuditService } from '../../audit/audit.service.js';

@Injectable()
export class LocationsService {
  constructor(
    private readonly locationsRepository: LocationsRepository,
    private readonly auditService: AuditService,
  ) {}

  async create(createLocationDto: CreateLocationDto, currentUserId: bigint) {
    const location = await this.locationsRepository.create({
      ...createLocationDto,
      createdBy: currentUserId,
    });

    await this.auditService.log({
      userId: currentUserId,
      action: 'CREATE_LOCATION',
      module: 'LOCATIONS',
      entityType: 'Location',
      entityId: location.id,
      newValue: { ...location, id: location.id.toString(), createdBy: location.createdBy.toString() },
    });

    return location;
  }

  async findAll(userLocationId: string | null) {
    const where = userLocationId ? { id: BigInt(userLocationId) } : {};
    return this.locationsRepository.findAll(where);
  }

  async findOne(id: bigint, userLocationId: string | null) {
    if (userLocationId && id !== BigInt(userLocationId)) {
      throw new NotFoundException(`Location with ID ${id} not found`);
    }

    const location = await this.locationsRepository.findById(id);

    if (!location) {
      throw new NotFoundException(`Location with ID ${id} not found`);
    }

    return location;
  }

  async update(id: bigint, updateLocationDto: UpdateLocationDto, currentUserId: bigint) {
    const oldLocation = await this.findOne(id, null);

    const updatedLocation = await this.locationsRepository.update(id, updateLocationDto);

    await this.auditService.log({
      userId: currentUserId,
      action: 'UPDATE_LOCATION',
      module: 'LOCATIONS',
      entityType: 'Location',
      entityId: updatedLocation.id,
      oldValue: { ...oldLocation, id: oldLocation.id.toString(), createdBy: oldLocation.createdBy.toString() },
      newValue: { ...updatedLocation, id: updatedLocation.id.toString(), createdBy: updatedLocation.createdBy.toString() },
    });

    return updatedLocation;
  }

  async remove(id: bigint, currentUserId: bigint) {
    const location = await this.findOne(id, null);

    await this.locationsRepository.softDelete(id);

    await this.auditService.log({
      userId: currentUserId,
      action: 'DEACTIVATE_LOCATION',
      module: 'LOCATIONS',
      entityType: 'Location',
      entityId: id,
      oldValue: { ...location, id: location.id.toString(), createdBy: location.createdBy.toString() },
    });

    return { message: 'Location deactivated successfully' };
  }
}
