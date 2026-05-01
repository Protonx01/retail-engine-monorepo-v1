import { Injectable, NotFoundException } from '@nestjs/common';
import { CustomersRepository } from './customers.repository.js';
import { CreateCustomerDto } from './dto/create-customer.dto.js';
import { UpdateCustomerDto } from './dto/update-customer.dto.js';
import { AuditService } from '../../audit/audit.service.js';

@Injectable()
export class CustomersService {
  constructor(
    private readonly customersRepository: CustomersRepository,
    private readonly auditService: AuditService,
  ) {}

  async create(createCustomerDto: CreateCustomerDto, currentUserId: bigint) {
    const customer = await this.customersRepository.create({
      ...createCustomerDto,
      createdBy: currentUserId,
    });

    await this.auditService.log({
      userId: currentUserId,
      action: 'CREATE_CUSTOMER',
      module: 'CUSTOMERS',
      entityType: 'Customer',
      entityId: customer.id,
      newValue: { ...customer, id: customer.id.toString(), createdBy: customer.createdBy.toString(), creditLimit: customer.creditLimit.toString() },
    });

    return customer;
  }

  async findAll() {
    return this.customersRepository.findAll();
  }

  async findOne(id: bigint) {
    const customer = await this.customersRepository.findById(id);
    if (!customer) throw new NotFoundException(`Customer with ID ${id} not found`);
    return customer;
  }

  async update(id: bigint, updateCustomerDto: UpdateCustomerDto, currentUserId: bigint) {
    const oldCustomer = await this.findOne(id);
    const updatedCustomer = await this.customersRepository.update(id, updateCustomerDto);

    await this.auditService.log({
      userId: currentUserId,
      action: 'UPDATE_CUSTOMER',
      module: 'CUSTOMERS',
      entityType: 'Customer',
      entityId: updatedCustomer.id,
      oldValue: { ...oldCustomer, id: oldCustomer.id.toString(), createdBy: oldCustomer.createdBy.toString(), creditLimit: oldCustomer.creditLimit.toString() },
      newValue: { ...updatedCustomer, id: updatedCustomer.id.toString(), createdBy: updatedCustomer.createdBy.toString(), creditLimit: updatedCustomer.creditLimit.toString() },
    });

    return updatedCustomer;
  }

  async remove(id: bigint, currentUserId: bigint) {
    const customer = await this.findOne(id);
    await this.customersRepository.softDelete(id);

    await this.auditService.log({
      userId: currentUserId,
      action: 'DEACTIVATE_CUSTOMER',
      module: 'CUSTOMERS',
      entityType: 'Customer',
      entityId: id,
      oldValue: { ...customer, id: customer.id.toString(), createdBy: customer.createdBy.toString(), creditLimit: customer.creditLimit.toString() },
    });

    return { message: 'Customer deactivated successfully' };
  }
}
