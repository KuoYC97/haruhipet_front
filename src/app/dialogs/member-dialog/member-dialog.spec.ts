import { TestBed } from '@angular/core/testing';
import { print } from 'graphql';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { AllCommunityModule, ModuleRegistry } from 'ag-grid-community';
import { ApolloTestingController, ApolloTestingModule } from 'apollo-angular/testing';
import { MemberDialogComponent } from './member-dialog';

ModuleRegistry.registerModules([AllCommunityModule]);

describe('MemberDialogComponent', () => {
  let apollo: ApolloTestingController;

  function setup() {
    TestBed.configureTestingModule({
      imports: [MemberDialogComponent, NoopAnimationsModule, ApolloTestingModule],
      providers: [
        { provide: MatDialogRef, useValue: { close: jest.fn() } },
        { provide: MAT_DIALOG_DATA, useValue: null },
      ],
    });
    apollo = TestBed.inject(ApolloTestingController);
    const fixture = TestBed.createComponent(MemberDialogComponent);
    fixture.detectChanges();
    return { fixture, dialog: fixture.componentInstance };
  }

  /** 以目前表格的取資料函式要第 1 段資料，回傳送出的 GraphQL 變數 */
  function variablesOfFirstPage(dialog: MemberDialogComponent) {
    dialog.pageFetcher()?.({ page: 0, size: 100, sort: null }).subscribe();
    const op = apollo.expectOne(dialog['listConfig'].query);
    op.flush({ data: { members: { __typename: 'MemberPage', total: 0, items: [] } } });
    return op.operation.variables;
  }

  afterEach(() => apollo.verify());

  it('開窗即查詢：只列啟用的會員、不帶關鍵字', () => {
    const { dialog } = setup();
    expect(variablesOfFirstPage(dialog)).toEqual({
      includeInactive: false,
      keyword: null,
      page: 0,
      size: 100,
      sort: null,
    });
  });

  it('打字不會重新查詢，按 Enter 才以去除前後空白的關鍵字查詢', () => {
    const { fixture, dialog } = setup();
    const before = dialog.pageFetcher();
    const input = fixture.nativeElement.querySelector('.dlg-search input') as HTMLInputElement;

    input.value = '  0912 ';
    input.dispatchEvent(new Event('input'));
    expect(dialog.pageFetcher()).toBe(before);

    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(dialog.pageFetcher()).not.toBe(before);
    expect(variablesOfFirstPage(dialog)).toMatchObject({ keyword: '0912', includeInactive: false });
  });

  it('按搜尋按鈕以關鍵字查詢', () => {
    const { fixture, dialog } = setup();
    dialog.onKeywordChange('M00001');
    (fixture.nativeElement.querySelector('.search-btn') as HTMLButtonElement).click();
    expect(variablesOfFirstPage(dialog)).toMatchObject({ keyword: 'M00001' });
  });

  it('清除關鍵字後重新列出全部', () => {
    const { dialog } = setup();
    dialog.onKeywordChange('王小明');
    dialog.loadData();

    dialog.clearSearch();
    expect(dialog.keyword()).toBe('');
    expect(variablesOfFirstPage(dialog)).toMatchObject({ keyword: null });
  });

  it('依表格排序欄位送出後端排序', () => {
    const { dialog } = setup();
    dialog
      .pageFetcher()?.({ page: 0, size: 100, sort: { colId: 'memberId', direction: 'asc' } })
      .subscribe();
    const op = apollo.expectOne(dialog['listConfig'].query);
    expect(op.operation.variables['sort']).toEqual({ field: 'memberId', direction: 'ASC' });
    op.flush({ data: { members: { __typename: 'MemberPage', total: 0, items: [] } } });
  });

  it('查詢宣告並傳入該模組的參數，並取回 members 的欄位', () => {
    const { dialog } = setup();
    // print 對長參數列會換行並省略逗號，比對時忽略空白與逗號
    const text = print(dialog['listConfig'].query).replace(/[\s,]/g, '');

    expect(text).toContain(
      '$keyword:String$includeInactive:Boolean!=false$filters:[ListFilter!]$sort:ListSort$page:Int!$size:Int!',
    );
    expect(text).toContain(
      'members(keyword:$keywordincludeInactive:$includeInactivefilters:$filterssort:$sortpage:$pagesize:$size)',
    );
    expect(text).toContain('items{pkmemberIdnamemobilePhonephonestatus}');
  });
});
