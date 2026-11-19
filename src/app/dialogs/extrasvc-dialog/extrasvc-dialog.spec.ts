import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { AllCommunityModule, ModuleRegistry } from 'ag-grid-community';
import { ApolloTestingController, ApolloTestingModule } from 'apollo-angular/testing';
import { ExtrasvcDialogComponent } from './extrasvc-dialog';
import { EXTRASVCS_QUERY } from '../../models/extrasvc.graphql';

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
    const op = apollo.expectOne(EXTRASVCS_QUERY);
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
});
