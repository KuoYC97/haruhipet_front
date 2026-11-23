import { ComponentFixture, TestBed } from '@angular/core/testing';
import { print } from 'graphql';
import { By } from '@angular/platform-browser';
import { Router, ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { TranslateModule } from '@ngx-translate/core';
import { ModuleRegistry, AllCommunityModule, ValueFormatterParams } from 'ag-grid-community';

import { CodeQueryComponent } from './codequery.component';
import { ApolloTestingController, ApolloTestingModule } from 'apollo-angular/testing';
import { TabService } from '../../../core/services/tab/tab.service';
import { CodeEntity, CodeStatus } from '../../../models/code.model';
import { QueryBarComponent } from '../../../shared/query/query-bar/query-bar';
import { QueryGridComponent } from '../../../shared/query/query-grid/query-grid';

// 註冊 AG Grid 社群版模組，避免單元測試環境出現警告
ModuleRegistry.registerModules([AllCommunityModule]);

/** valueFormatter 只讀取 value，其餘欄位不影響結果，故只組出必要的部分 */
const formatterParams = (value: CodeStatus) => ({ value }) as unknown as ValueFormatterParams<CodeEntity, CodeStatus>;

describe('CodeQueryComponent', () => {
  let component: CodeQueryComponent;
  let fixture: ComponentFixture<CodeQueryComponent>;
  let apollo: ApolloTestingController;
  let mockTabService: { openedTabs: jest.Mock; addTab: jest.Mock };
  let mockRouter: { url: string; navigate: jest.Mock };

  beforeEach(async () => {
    mockTabService = { openedTabs: jest.fn().mockReturnValue([]), addTab: jest.fn() };
    mockRouter = { url: '/code/query?mode=q', navigate: jest.fn() };

    await TestBed.configureTestingModule({
      imports: [CodeQueryComponent, NoopAnimationsModule, TranslateModule.forRoot(), ApolloTestingModule],
      providers: [
        { provide: TabService, useValue: mockTabService },
        { provide: Router, useValue: mockRouter },
        { provide: ActivatedRoute, useValue: { params: of({}), queryParams: of({}) } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CodeQueryComponent);
    component = fixture.componentInstance;
    apollo = TestBed.inject(ApolloTestingController);
    fixture.detectChanges();
  });

  /** 以目前表格的取資料函式要第 1 段資料，回傳送出的 GraphQL 變數 */
  const variablesOfFirstPage = () => {
    component.pageFetcher()?.({ page: 0, size: 100, sort: null }).subscribe();
    const op = apollo.expectOne(component['listConfig'].query);
    op.flush({ data: { codes: { __typename: 'CodePage', total: 0, items: [] } } });
    return op.operation.variables;
  };

  afterEach(() => apollo.verify());

  it('可建立並渲染 app-query-bar 與 app-query-grid', () => {
    expect(component).toBeTruthy();
    expect(fixture.debugElement.query(By.directive(QueryBarComponent))).toBeTruthy();
    expect(fixture.debugElement.query(By.directive(QueryGridComponent))).toBeTruthy();
  });

  it('status 欄位的 valueFormatter 將 ACTIVE／INACTIVE 轉為中文', () => {
    const statusCol = component.colDefs.find((c) => c.field === 'status');
    expect(typeof statusCol?.valueFormatter).toBe('function');

    const formatter = statusCol?.valueFormatter;
    if (typeof formatter === 'function') {
      expect(formatter(formatterParams('ACTIVE'))).toBe('啟用');
      expect(formatter(formatterParams('INACTIVE'))).toBe('停用');
    }
  });

  it('預設以 codeId 升冪排序', () => {
    const sorted = component.colDefs.filter((c) => c.sort);
    expect(sorted.map((c) => c.field)).toEqual(['codeId']);
    expect(sorted[0].sort).toBe('asc');
  });

  describe('顯示停用', () => {
    it('預設只查啟用', () => {
      expect(variablesOfFirstPage()).toEqual({ includeInactive: false, page: 0, size: 100, sort: null });
    });

    it('勾選查詢列的「顯示停用」後立即重新查詢，includeInactive 為 true', () => {
      const before = component.pageFetcher();
      const input = fixture.nativeElement.querySelector(
        'app-query-bar mat-checkbox input[type="checkbox"]',
      ) as HTMLInputElement;
      input.click();
      fixture.detectChanges();

      expect(component.pageFetcher()).not.toBe(before);
      expect(variablesOfFirstPage()).toMatchObject({ includeInactive: true });
    });
  });

  describe('模板與方法的接線', () => {
    it('初始化時建立取資料函式並交給表格（伺服器端分頁）', () => {
      const grid = fixture.debugElement.query(By.directive(QueryGridComponent)).componentInstance as QueryGridComponent;
      expect(grid.pageFetcher()).toBe(component.pageFetcher());
    });

    it('query-bar 的 searchClick 觸發重新查詢', () => {
      const before = component.pageFetcher();
      fixture.debugElement.query(By.directive(QueryBarComponent)).componentInstance.searchClick.emit();
      expect(component.pageFetcher()).not.toBe(before);
    });

    it('query-bar 的 add 觸發 onAdd：開新增分頁並導向 add', () => {
      fixture.debugElement.query(By.directive(QueryBarComponent)).componentInstance.add.emit();

      expect(mockTabService.addTab).toHaveBeenCalledWith(
        expect.objectContaining({ path: '/code/add', queryParams: { mode: 'a' }, type: 'edit' }),
      );
      expect(mockRouter.navigate).toHaveBeenCalledWith(
        ['../', 'add'],
        expect.objectContaining({ queryParams: { mode: 'a' } }),
      );
    });

    it('query-grid 的 rowDoubleClicked 觸發 onRowDoubleClicked：開檢視分頁並導向該 pk', () => {
      const row: CodeEntity = { pk: 'p1', codeId: 'A', name: '類別A', status: 'ACTIVE' };
      fixture.debugElement.query(By.directive(QueryGridComponent)).componentInstance.rowDoubleClicked.emit(row);

      expect(mockTabService.addTab).toHaveBeenCalledWith(
        expect.objectContaining({ path: '/code/p1', queryParams: { mode: 'b' }, type: 'edit' }),
      );
      expect(mockRouter.navigate).toHaveBeenCalledWith(
        ['../', 'p1'],
        expect.objectContaining({ queryParams: { mode: 'b' } }),
      );
    });

    it('列資料沒有 pk 時雙擊不開分頁也不導向', () => {
      component.onRowDoubleClicked({ codeId: 'A', name: 'A', status: 'ACTIVE' });
      expect(mockTabService.addTab).not.toHaveBeenCalled();
      expect(mockRouter.navigate).not.toHaveBeenCalled();
    });
  });

  it('查詢宣告並傳入該模組的參數，並取回 codes 的欄位', () => {
    // print 對長參數列會換行並省略逗號，比對時忽略空白與逗號
    const text = print(component['listConfig'].query).replace(/[\s,]/g, '');

    expect(text).toContain(
      '$keyword:String$includeInactive:Boolean!=false$filters:[ListFilter!]$sort:ListSort$page:Int!$size:Int!',
    );
    expect(text).toContain(
      'codes(keyword:$keywordincludeInactive:$includeInactivefilters:$filterssort:$sortpage:$pagesize:$size)',
    );
    expect(text).toContain('items{pkcodeIdnamestatus}');
  });
});
