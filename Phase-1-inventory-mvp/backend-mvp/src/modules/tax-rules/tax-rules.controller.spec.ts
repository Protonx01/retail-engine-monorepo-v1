import { Test, TestingModule } from '@nestjs/testing';
import { TaxRulesController } from './tax-rules.controller';

describe('TaxRulesController', () => {
  let controller: TaxRulesController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [TaxRulesController],
    }).compile();

    controller = module.get<TaxRulesController>(TaxRulesController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
