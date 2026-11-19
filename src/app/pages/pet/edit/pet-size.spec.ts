import { pickSize } from './pet-size';
import { SpeciesSizeEntity } from '../../../models/species.model';

describe('pickSize 體型判定', () => {
  const sizes: SpeciesSizeEntity[] = [
    { pk: 's', name: '小型', weightMin: 0, status: 'ACTIVE' },
    { pk: 'm', name: '中型', weightMin: 10, status: 'ACTIVE' },
  ];

  it('體重未填時不判定', () => {
    expect(pickSize(sizes, null)).toBeNull();
  });

  it('體重落在某一級時回傳該級', () => {
    expect(pickSize(sizes, 12)?.pk).toBe('m');
  });

  it('略過停用的體型', () => {
    const withInactive: SpeciesSizeEntity[] = [...sizes, { pk: 'l', name: '大型', weightMin: 20, status: 'INACTIVE' }];
    expect(pickSize(withInactive, 25)?.pk).toBe('m');
  });

  it('體重低於最小下限時歸最小一級', () => {
    const minFive: SpeciesSizeEntity[] = [
      { pk: 's', name: '小型', weightMin: 5, status: 'ACTIVE' },
      { pk: 'm', name: '中型', weightMin: 10, status: 'ACTIVE' },
    ];
    expect(pickSize(minFive, 3)?.pk).toBe('s');
  });

  it('沒有啟用的體型時不判定', () => {
    const allInactive: SpeciesSizeEntity[] = [{ pk: 's', name: '小型', weightMin: 0, status: 'INACTIVE' }];
    expect(pickSize(allInactive, 8)).toBeNull();
  });
});
