import { ColDef } from 'ag-grid-community';
import { print } from 'graphql';
import { graphQlList, serverSortableColDefs } from './graphql-page';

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

describe('graphQlList', () => {
  /** print 對長參數列會換行並省略逗號，比對時忽略空白與逗號 */
  const norm = (text: string) => text.replace(/[\s,]/g, '');
  const squash = (query: ReturnType<typeof graphQlList>['query']) => norm(print(query));

  it('組出帶額外參數、filters、sort、page、size 與 total／items 的分頁查詢', () => {
    const config = graphQlList({
      field: 'admins',
      fields: 'pk account name status',
      sortable: ['name'],
      params: { keyword: 'String', includeInactive: 'Boolean! = false' },
    });

    expect(squash(config.query)).toBe(
      norm(
        'query Admins($keyword: String, $includeInactive: Boolean! = false, $filters: [ListFilter!], $sort: ListSort, $page: Int!, $size: Int!) { admins(keyword: $keyword, includeInactive: $includeInactive, filters: $filters, sort: $sort, page: $page, size: $size) { total items { pk account name status } } }',
      ),
    );
    expect(config.field).toBe('admins');
    expect(config.sortable).toEqual(['name']);
  });

  it('沒有額外參數時只帶 filters、sort、page、size', () => {
    const config = graphQlList({ field: 'svcorders', fields: 'pk', sortable: [] });

    expect(squash(config.query)).toBe(
      norm(
        'query Svcorders($filters: [ListFilter!], $sort: ListSort, $page: Int!, $size: Int!) { svcorders(filters: $filters, sort: $sort, page: $page, size: $size) { total items { pk } } }',
      ),
    );
  });

  it('filters 設為 false 時，不宣告也不傳 filters', () => {
    const config = graphQlList({
      field: 'codeItems',
      fields: 'pk',
      sortable: [],
      params: { codeId: 'String!' },
      filters: false,
    });

    expect(squash(config.query)).toBe(
      norm(
        'query CodeItems($codeId: String!, $sort: ListSort, $page: Int!, $size: Int!) { codeItems(codeId: $codeId, sort: $sort, page: $page, size: $size) { total items { pk } } }',
      ),
    );
  });

  it('巢狀欄位原樣放進 items', () => {
    const config = graphQlList({ field: 'pets', fields: 'pk member { pk name }', sortable: [] });
    expect(squash(config.query)).toContain(norm('items { pk member { pk name } }'));
  });
});
