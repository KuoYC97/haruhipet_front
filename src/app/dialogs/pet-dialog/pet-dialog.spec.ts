import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { AllCommunityModule, ModuleRegistry } from 'ag-grid-community';
import { ApolloTestingController, ApolloTestingModule } from 'apollo-angular/testing';
import { PetDialogComponent } from './pet-dialog';
import { print } from 'graphql';

ModuleRegistry.registerModules([AllCommunityModule]);

describe('PetDialogComponent', () => {
  let apollo: ApolloTestingController;

  function setup() {
    TestBed.configureTestingModule({
      imports: [PetDialogComponent, NoopAnimationsModule, ApolloTestingModule],
      providers: [
        { provide: MatDialogRef, useValue: { close: jest.fn() } },
        { provide: MAT_DIALOG_DATA, useValue: null },
      ],
    });
    apollo = TestBed.inject(ApolloTestingController);
    const fixture = TestBed.createComponent(PetDialogComponent);
    fixture.detectChanges();
    return { fixture, dialog: fixture.componentInstance };
  }

  /** 以目前表格的取資料函式要第 1 段資料，回傳送出的 GraphQL 變數 */
  function variablesOfFirstPage(dialog: PetDialogComponent) {
    dialog.pageFetcher()?.({ page: 0, size: 100, sort: null }).subscribe();
    const op = apollo.expectOne(dialog['listConfig'].query);
    op.flush({ data: { pets: { __typename: 'PetPage', total: 0, items: [] } } });
    return op.operation.variables;
  }

  afterEach(() => apollo.verify());

  it('開窗即查詢：只列啟用的毛孩、不帶關鍵字', () => {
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

    input.value = '  陳美 ';
    input.dispatchEvent(new Event('input'));
    expect(dialog.pageFetcher()).toBe(before);

    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(dialog.pageFetcher()).not.toBe(before);
    expect(variablesOfFirstPage(dialog)).toMatchObject({ keyword: '陳美', includeInactive: false });
  });

  it('按搜尋按鈕以關鍵字查詢', () => {
    const { fixture, dialog } = setup();
    dialog.onKeywordChange('P00001');
    (fixture.nativeElement.querySelector('.search-btn') as HTMLButtonElement).click();
    expect(variablesOfFirstPage(dialog)).toMatchObject({ keyword: 'P00001' });
  });

  it('清除關鍵字後重新列出全部', () => {
    const { dialog } = setup();
    dialog.onKeywordChange('小黑');
    dialog.loadData();

    dialog.clearSearch();
    expect(dialog.keyword()).toBe('');
    expect(variablesOfFirstPage(dialog)).toMatchObject({ keyword: null });
  });

  it('查詢宣告並傳入 keyword、includeInactive、filters、sort、page、size，並取回 pets 的欄位', () => {
    const { dialog } = setup();
    const text = print(dialog['listConfig'].query).replace(/[\s,]/g, '');

    expect(text).toContain(
      '$keyword:String$includeInactive:Boolean!=false$filters:[ListFilter!]$sort:ListSort$page:Int!$size:Int!',
    );
    expect(text).toContain(
      'pets(keyword:$keywordincludeInactive:$includeInactivefilters:$filterssort:$sortpage:$pagesize:$size)',
    );
    expect(text).toContain(
      'items{pkpetIdnamestatussexspeciesUidvarietyUidmember{pkmemberIdname}species{pkspeciesIdname}variety{pknamefee}}',
    );
  });

  it('依表格排序欄位送出後端排序', () => {
    const { dialog } = setup();
    dialog
      .pageFetcher()?.({ page: 0, size: 100, sort: { colId: 'petId', direction: 'asc' } })
      .subscribe();
    const op = apollo.expectOne(dialog['listConfig'].query);
    expect(op.operation.variables['sort']).toEqual({ field: 'petId', direction: 'ASC' });
    op.flush({ data: { pets: { __typename: 'PetPage', total: 0, items: [] } } });
  });
});
