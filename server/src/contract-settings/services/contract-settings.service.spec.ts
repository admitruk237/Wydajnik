import { NotFoundException } from '@nestjs/common';
import type { Repository } from 'typeorm';
import { mockOf } from '../../common/testing/mock-of';
import type { ContractSettings } from '../entities/contract-settings.entity';
import type { CustomBonus } from '../entities/custom-bonus.entity';
import { ContractSettingsService } from './contract-settings.service';

describe('ContractSettingsService', () => {
  function buildService(overrides: {
    findOne?: jest.Mock;
    save?: jest.Mock;
    bonusFindOne?: jest.Mock;
    bonusRemove?: jest.Mock;
    bonusCreate?: jest.Mock;
    bonusSave?: jest.Mock;
  }) {
    const settingsRepo = {
      findOne: overrides.findOne ?? jest.fn(),
      save: overrides.save ?? jest.fn(),
    };
    const bonusRepo = {
      findOne: overrides.bonusFindOne ?? jest.fn(),
      remove: overrides.bonusRemove ?? jest.fn(),
      create: overrides.bonusCreate ?? jest.fn((bonus: CustomBonus) => bonus),
      save: overrides.bonusSave ?? jest.fn(),
    };
    const service = new ContractSettingsService(
      mockOf<Repository<ContractSettings>>(settingsRepo),
      mockOf<Repository<CustomBonus>>(bonusRepo),
    );
    return { service, settingsRepo, bonusRepo };
  }

  it('creates and returns default contract settings when none exist for the user', async () => {
    const save = jest.fn((settings: ContractSettings) => settings);
    const { service } = buildService({
      findOne: jest.fn().mockResolvedValue(null),
      save,
    });

    const result = await service.getForUser('u1');

    expect(save).toHaveBeenCalled();
    expect(result.monthlySalary).toBe(0);
    expect(result.minimumWage).toBe(4806);
    expect(result.isUnder26).toBe(false);
    expect(result.ppkEnabled).toBe(false);
    expect(result.elevatedTaxCosts).toBe(false);
    expect(result.akordThresholds).toHaveLength(9);
    expect(result.customBonuses).toEqual([]);
    expect(save).toHaveBeenCalledWith(expect.objectContaining({ user: { id: 'u1' } }));
  });

  it('only updates fields present in the DTO', async () => {
    const existing = { id: 's1', monthlySalary: 5000, minimumWage: 4806 };
    const save = jest.fn((settings: ContractSettings) => settings);
    const { service } = buildService({
      findOne: jest.fn().mockResolvedValue(existing),
      save,
    });

    await service.update('u1', { monthlySalary: 5500 });

    expect(save).toHaveBeenCalledWith(expect.objectContaining({ monthlySalary: 5500, minimumWage: 4806 }));
  });

  it('adds a bonus scoped to the user contract settings', async () => {
    const existing = { id: 's1' };
    const bonusSave = jest.fn().mockResolvedValue({ id: 'b1', name: 'X', amount: 100 });
    const bonusCreate = jest.fn((bonus: CustomBonus) => bonus);
    const { service } = buildService({
      findOne: jest.fn().mockResolvedValue(existing),
      bonusCreate,
      bonusSave,
    });

    await service.addBonus('u1', { name: 'X', amount: 100 });

    expect(bonusCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        contractSettings: { id: 's1' },
        name: 'X',
        amount: 100,
      }),
    );
    expect(bonusSave).toHaveBeenCalled();
  });

  it('throws NotFoundException when removing a bonus that does not belong to the user', async () => {
    const existing = { id: 's1' };
    const bonusFindOne = jest.fn().mockResolvedValue(null);
    const { service } = buildService({
      findOne: jest.fn().mockResolvedValue(existing),
      bonusFindOne,
    });

    await expect(service.removeBonus('u1', 'nonexistent')).rejects.toBeInstanceOf(NotFoundException);
    expect(bonusFindOne).toHaveBeenCalledWith({
      where: { id: 'nonexistent', contractSettings: { id: 's1' } },
    });
  });
});
