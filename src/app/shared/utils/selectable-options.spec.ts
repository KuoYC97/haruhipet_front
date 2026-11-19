import { selectableOptions } from './selectable-options';

describe('selectableOptions 下拉選項', () => {
  const coats = [
    { pk: 'a', name: '短毛', status: 'ACTIVE' },
    { pk: 'b', name: '長毛', status: 'ACTIVE' },
    { pk: 'c', name: '捲毛', status: 'INACTIVE' },
  ];

  it('只列啟用項目', () => {
    expect(selectableOptions(coats, null)).toEqual([
      { label: '短毛', value: 'a' },
      { label: '長毛', value: 'b' },
    ]);
  });

  it('目前已選的項目即使停用也要保留', () => {
    expect(selectableOptions(coats, 'c')).toEqual([
      { label: '短毛', value: 'a' },
      { label: '長毛', value: 'b' },
      { label: '捲毛', value: 'c' },
    ]);
  });
});
