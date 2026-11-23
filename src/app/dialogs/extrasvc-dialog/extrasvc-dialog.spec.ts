import { TestBed } from '@angular/core/testing';
import { print } from 'graphql';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { AllCommunityModule, ModuleRegistry } from 'ag-grid-community';
import { ApolloTestingController, ApolloTestingModule } from 'apollo-angular/testing';
import { ExtrasvcDialogComponent } from './extrasvc-dialog';

ModuleRegistry.registerModules([AllCommunityModule]);

describe('ExtrasvcDialogComponent', () => {
  let apollo: ApolloTestingController;

  function setup(data: { speciesUid?: string } | null) {
    TestBed.configureTestingModule({
      imports: [ExtrasvcDialogComponent, NoopAnimationsModule, ApolloTestingModule],
      providers: [
        { provide: MatDialogRef, useValue: { close: jest.fn() } },
        { provide: MAT_DIALOG_DATA, useValue: data },
      ],
    });
    apollo = TestBed.inject(ApolloTestingController);
    const fixture = TestBed.createComponent(ExtrasvcDialogComponent);
    fixture.detectChanges();
    return { fixture, dialog: fixture.componentInstance };
  }

  /** 以目前表格的取資料函式要第 1 段資料，回傳送出的 GraphQL 變數 */
  function variablesOfFirstPage(dialog: ExtrasvcDialogComponent) {
    dialog.pageFetcher()?.({ page: 0, size: 100, sort: null }).subscribe();
    const op = apollo.expectOne(dialog['listConfig'].query);
    op.flush({ data: { extrasvcs: { __typename: 'ExtrasvcPage', total: 0, items: [] } } });
    return op.operation.variables;
  }

  afterEach(() => apollo.verify());

  it('只查同物種、啟用的加價服務，不帶關鍵字', () => {
    const { dialog } = setup({ speciesUid: 'dog' });
    expect(variablesOfFirstPage(dialog)).toEqual({
      includeInactive: false,
      filters: [{ field: 'speciesUid', op: 'EQ', value: 'dog' }],
      keyword: null,
      page: 0,
      size: 100,
      sort: null,
    });
  });

  it('按 Enter 以去除前後空白的關鍵字查詢，物種條件不變', () => {
    const { fixture, dialog } = setup({ speciesUid: 'dog' });
    const input = fixture.nativeElement.querySelector('.dlg-search input') as HTMLInputElement;
    input.value = ' 洗澡 ';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));

    expect(variablesOfFirstPage(dialog)).toMatchObject({
      keyword: '洗澡',
      filters: [{ field: 'speciesUid', op: 'EQ', value: 'dog' }],
    });
  });

  it('未傳物種時不查詢', () => {
    const { dialog } = setup({});
    expect(dialog.pageFetcher()).toBeUndefined();
  });

  it('查詢宣告並傳入該模組的參數，並取回 extrasvcs 的欄位', () => {
    const { dialog } = setup(null);
    // print 對長參數列會換行並省略逗號，比對時忽略空白與逗號
    const text = print(dialog['listConfig'].query).replace(/[\s,]/g, '');

    expect(text).toContain(
      '$keyword:String$includeInactive:Boolean!=false$filters:[ListFilter!]$sort:ListSort$page:Int!$size:Int!',
    );
    expect(text).toContain(
      'extrasvcs(keyword:$keywordincludeInactive:$includeInactivefilters:$filterssort:$sortpage:$pagesize:$size)',
    );
    expect(text).toContain('items{pkextrasvcIdnamespeciesUidstatusspecies{pkname}}');
  });
});
