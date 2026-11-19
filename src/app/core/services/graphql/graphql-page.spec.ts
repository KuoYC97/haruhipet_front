import { ColDef } from 'ag-grid-community';
import { serverSortableColDefs } from './graphql-page';

describe('serverSortableColDefs', () => {
  const sortable = ['name', 'member.name'];

  it('不在對照表的欄位設為不可排序，在對照表的欄位原樣保留', () => {
    const name: ColDef = { field: 'name', sort: 'asc' };
    const member: ColDef = { field: 'member.name' };
    const birthday: ColDef = { field: 'birthday' };

    const result = serverSortableColDefs([name, member, birthday], sortable);

    expect(result[0]).toBe(name);
    expect(result[1]).toBe(member);
    expect(result[2]).toEqual({ field: 'birthday', sortable: false });
  });

  it('有 colId 時以 colId 對照', () => {
    const result = serverSortableColDefs([{ colId: 'name', valueGetter: () => 'x' }], sortable);
    expect(result[0].sortable).toBeUndefined();
  });

  it('沒有 field 也沒有 colId 的欄位不可排序', () => {
    expect(serverSortableColDefs([{ headerName: '操作' }], sortable)[0].sortable).toBe(false);
  });
});
