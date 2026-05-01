import { Test, TestingModule } from '@nestjs/testing';
import { SkuVariantsController } from './sku-variants.controller';

describe('SkuVariantsController', () => {
  let controller: SkuVariantsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [SkuVariantsController],
    }).compile();

    controller = module.get<SkuVariantsController>(SkuVariantsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
