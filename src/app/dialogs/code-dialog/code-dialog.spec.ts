import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { AllCommunityModule, ModuleRegistry } from 'ag-grid-community';
import { ApolloTestingController, ApolloTestingModule } from 'apollo-angular/testing';
import { CodeDialogComponent } from './code-dialog';
import { CODE_ITEMS_QUERY } from '../../models/code.graphql';

ModuleRegistry.registerModules([AllCommunityModule]);

describe('CodeDialogComponent', () => {
  let apollo: ApolloTestingController;

  function setup(data: { codeId?: string } | null) {
    TestBed.configureTestingModule({
      imports: [CodeDialogComponent, NoopAnimationsModule, ApolloTestingModule],
      providers: [
        { provide: MatDialogRef, useValue: { close: jest.fn() } },
        { provide: MAT_DIALOG_DATA, useValue: data },
      ],
    });
    apollo = TestBed.inject(ApolloTestingController);
    const fixture = TestBed.createComponent(CodeDialogComponent);
    fixture.detectChanges();
    return { fixture, dialog: fixture.componentInstance };
  }

  /** 以目前表格的取資料函式要第 1 段資料，回傳送出的 GraphQL 變數 */
  function variablesOfFirstPage(dialog: CodeDialogComponent) {
    dialog.pageFetcher()?.({ page: 0, size: 100, sort: null }).subscribe();
    const op = apollo.expectOne(CODE_ITEMS_QUERY);
    op.flush({ data: { codeItems: { __typename: 'CodeItemPage', total: 0, items: [] } } });
    return op.operation.variables;
  }

  afterEach(() => apollo.verify());

  it('有傳 codeId 時，查詢該類別的代碼明細，不帶關鍵字', () => {
    const { dialog } = setup({ codeId: 'D001' });
    expect(variablesOfFirstPage(dialog)).toEqual({ codeId: 'D001', keyword: null, page: 0, size: 100, sort: null });
  });

  it('沒傳 codeId 時不查詢（不帶預設類別）', () => {
    const { dialog } = setup({});
    expect(dialog.pageFetcher()).toBeUndefined();
  });

  it('按 Enter 以去除前後空白的關鍵字查詢，類別不變', () => {
    const { fixture, dialog } = setup({ codeId: 'D001' });
    const input = fixture.nativeElement.querySelector('.dlg-search input') as HTMLInputElement;
    input.value = ' 長 ';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));

    expect(variablesOfFirstPage(dialog)).toMatchObject({ codeId: 'D001', keyword: '長' });
  });
});
