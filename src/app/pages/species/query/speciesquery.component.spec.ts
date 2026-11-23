import { ComponentFixture, TestBed } from '@angular/core/testing';
import { print } from 'graphql';
import { By } from '@angular/platform-browser';
import { Router, ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { TranslateModule } from '@ngx-translate/core';
import { ModuleRegistry, AllCommunityModule, ValueFormatterParams } from 'ag-grid-community';

import { SpeciesQueryComponent } from './speciesquery.component';
import { ApolloTestingController, ApolloTestingModule } from 'apollo-angular/testing';
import { TabService } from '../../../core/services/tab/tab.service';
import { SpeciesEntity, SpeciesStatus } from '../../../models/species.model';
import { QueryBarComponent } from '../../../shared/query/query-bar/query-bar';
import { QueryGridComponent } from '../../../shared/query/query-grid/query-grid';

// 註冊 AG Grid 社群版模組，避免單元測試環境出現警告
ModuleRegistry.registerModules([AllCommunityModule]);

/** valueFormatter 只讀取 value，其餘欄位不影響結果，故只組出必要的部分 */
const formatterParams = (value: SpeciesStatus) =>
  ({ value }) as unknown as ValueFormatterParams<SpeciesEntity, SpeciesStatus>;

describe('SpeciesQueryComponent', () => {
  let component: SpeciesQueryComponent;
  let fixture: ComponentFixture<SpeciesQueryComponent>;
  let apollo: ApolloTestingController;
  let mockTabService: { openedTabs: jest.Mock; addTab: jest.Mock; updateTab: jest.Mock };
  let mockRouter: { url: string; navigate: jest.Mock };

  const rows: SpeciesEntity[] = [{ pk: 'p1', speciesId: 'DOG', name: '狗', status: 'ACTIVE' }];

  beforeEach(async () => {
    mockTabService = {
      openedTabs: jest.fn().mockReturnValue([{ path: '/species/query', label: '種類查詢' }]),
      addTab: jest.fn(),
      updateTab: jest.fn(),
    };
    mockRouter = { url: '/species/query?mode=q', navigate: jest.fn() };

    await TestBed.configureTestingModule({
      imports: [SpeciesQueryComponent, NoopAnimationsModule, TranslateModule.forRoot(), ApolloTestingModule],
      providers: [
        { provide: TabService, useValue: mockTabService },
        { provide: Router, useValue: mockRouter },
        { provide: ActivatedRoute, useValue: { params: of({}), queryParams: of({}) } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(SpeciesQueryComponent);
    component = fixture.componentInstance;
    apollo = TestBed.inject(ApolloTestingController);
    fixture.detectChanges();
  });

  /** 以目前表格的取資料函式要第 1 段資料，回傳送出的 GraphQL 變數 */
  const variablesOfFirstPage = () => {
    component.pageFetcher()?.({ page: 0, size: 100, sort: null }).subscribe();
    const op = apollo.expectOne(component['listConfig'].query);
    op.flush({ data: { speciesPage: { __typename: 'SpeciesPage', total: 0, items: [] } } });
    return op.operation.variables;
  };

  afterEach(() => apollo.verify());

  it('應建立並渲染查詢列與表格', () => {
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

  it('初始化時建立取資料函式並交給表格（伺服器端分頁），預設只查啟用', () => {
    const grid = fixture.debugElement.query(By.directive(QueryGridComponent)).componentInstance as QueryGridComponent;
    expect(grid.pageFetcher()).toBe(component.pageFetcher());
    expect(variablesOfFirstPage()).toEqual({ includeInactive: false, page: 0, size: 100, sort: null });
  });

  it('查詢列的 searchClick 事件會重新建立取資料函式', () => {
    const before = component.pageFetcher();
    const bar = fixture.debugElement.query(By.directive(QueryBarComponent)).componentInstance as QueryBarComponent;

    bar.searchClick.emit();

    expect(component.pageFetcher()).not.toBe(before);
  });

  it('查詢列的 add 事件會呼叫 onAdd，開啟新增分頁並導向', () => {
    const spy = jest.spyOn(component, 'onAdd');
    const bar = fixture.debugElement.query(By.directive(QueryBarComponent)).componentInstance as QueryBarComponent;

    bar.add.emit();

    expect(spy).toHaveBeenCalledTimes(1);
    expect(mockTabService.addTab).toHaveBeenCalledWith(
      expect.objectContaining({ label: '種類查詢(新增)', path: '/species/add', queryParams: { mode: 'a' } }),
    );
    expect(mockRouter.navigate).toHaveBeenCalledWith(
      ['../', 'add'],
      expect.objectContaining({ queryParams: { mode: 'a' } }),
    );
  });

  it('表格的 rowDoubleClicked 事件會呼叫 onRowDoubleClicked，開啟檢視分頁', () => {
    const spy = jest.spyOn(component, 'onRowDoubleClicked');
    const grid = fixture.debugElement.query(By.directive(QueryGridComponent)).componentInstance as QueryGridComponent;

    grid.rowDoubleClicked.emit(rows[0]);

    expect(spy).toHaveBeenCalledWith(rows[0]);
    expect(mockTabService.addTab).toHaveBeenCalledWith(
      expect.objectContaining({ label: '種類查詢(狗)', path: '/species/p1', queryParams: { mode: 'b' } }),
    );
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

  it('查詢宣告並傳入該模組的參數，並取回 speciesPage 的欄位', () => {
    // print 對長參數列會換行並省略逗號，比對時忽略空白與逗號
    const text = print(component['listConfig'].query).replace(/[\s,]/g, '');

    expect(text).toContain(
      '$keyword:String$includeInactive:Boolean!=false$filters:[ListFilter!]$sort:ListSort$page:Int!$size:Int!',
    );
    expect(text).toContain(
      'speciesPage(keyword:$keywordincludeInactive:$includeInactivefilters:$filterssort:$sortpage:$pagesize:$size)',
    );
    expect(text).toContain('items{pkspeciesIdnamestatus}');
  });
});
