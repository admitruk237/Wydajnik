import { NotFoundException } from '@nestjs/common';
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
      create: overrides.bonusCreate ?? jest.fn((v) => v),
      save: overrides.bonusSave ?? jest.fn(),
    };
    const service = new ContractSettingsService(
      settingsRepo as any,
      bonusRepo as any,
    );
    return { service, settingsRepo, bonusRepo };
  }

  it('throws NotFoundException when contract settings are missing', async () => {
    const { service } = buildService({ findOne: jest.fn().mockResolvedValue(null) });
    await expect(service.getForUser('u1')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('only updates fields present in the DTO', async () => {
    const existing = { id: 's1', grossRate: 10, nightBonusRate: 2 };
    const save = jest.fn().mockImplementation((s) => s);
    const { service } = buildService({
      findOne: jest.fn().mockResolvedValue(existing),
      save,
    });

    await service.update('u1', { grossRate: 25 });

    expect(save).toHaveBeenCalledWith(
      expect.objectContaining({ grossRate: 25, nightBonusRate: 2 }),
    );
  });

  it('adds a bonus scoped to the user contract settings', async () => {
    const existing = { id: 's1' };
    const bonusSave = jest.fn().mockResolvedValue({ id: 'b1', name: 'X', amount: 100 });
    const bonusCreate = jest.fn((v) => v);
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

    await expect(service.removeBonus('u1', 'nonexistent')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(bonusFindOne).toHaveBeenCalledWith({
      where: { id: 'nonexistent', contractSettings: { id: 's1' } },
    });
  });
});
