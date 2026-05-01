import { Test, TestingModule } from '@nestjs/testing';
import { SkuVariantsService } from './sku-variants.service';

describe('SkuVariantsService', () => {
  let service: SkuVariantsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [SkuVariantsService],
    }).compile();

    service = module.get<SkuVariantsService>(SkuVariantsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
