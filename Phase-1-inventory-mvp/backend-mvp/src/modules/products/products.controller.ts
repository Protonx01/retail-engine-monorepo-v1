import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { ProductsService } from './products.service.js';
import { CreateProductDto } from './dto/create-product.dto.js';
import { UpdateProductDto } from './dto/update-product.dto.js';
import { Roles, CurrentUser } from '../../common/decorators/index.js';
import { Role } from '../../common/types/roles.enum.js';
import { BigIntValidationPipe } from '../../common/pipes/bigint-validation.pipe.js';
import type { JwtPayload } from '../../common/types/jwt-payload.type.js';

@Controller('products')
@Roles(Role.SUPER_ADMIN, Role.ADMIN)
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Post()
  create(@Body() createProductDto: CreateProductDto, @CurrentUser() user: JwtPayload) {
    return this.productsService.create(createProductDto, BigInt(user.sub));
  }

  @Get()
  @Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.MANAGER, Role.CASHIER)
  findAll(@CurrentUser() user: JwtPayload) {
    return this.productsService.findAll(user.role);
  }

  @Get(':id')
  @Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.MANAGER, Role.CASHIER)
  findOne(
    @Param('id', BigIntValidationPipe) id: bigint,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.productsService.findOne(id, user.role);
  }

  @Patch(':id')
  update(
    @Param('id', BigIntValidationPipe) id: bigint,
    @Body() updateProductDto: UpdateProductDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.productsService.update(id, updateProductDto, BigInt(user.sub));
  }

  @Delete(':id')
  remove(
    @Param('id', BigIntValidationPipe) id: bigint,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.productsService.remove(id, BigInt(user.sub));
  }
}
