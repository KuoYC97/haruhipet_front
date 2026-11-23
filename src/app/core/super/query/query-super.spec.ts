import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, ActivatedRoute } from '@angular/router';
import { gql } from 'apollo-angular';
import { ApolloTestingController, ApolloTestingModule } from 'apollo-angular/testing';
import { QuerySuper } from './query-super';
import { GraphQlListConfig } from '../../services/graphql/graphql-page';
import { TabService } from '../../services/tab/tab.service';
import { ColDef } from 'ag-grid-community';

const TESTS_QUERY = gql`
  query Tests($keyword: String, $sort: ListSort, $page: Int!, $size: Int!) {
    tests(keyword: $keyword, sort: $sort, page: $page, size: $size) {
      total
      items {
        pk
        name
      }
    }
  }
`;
const TEST_LIST: GraphQlListConfig = { query: TESTS_QUERY, field: 'tests', sortable: ['name'] };

interface TestRow {
  pk?: string;
  id?: number;
  name?: string;
  label?: string;
}

@Component({
  template: '',
})
class DummyQueryComponent extends QuerySuper<TestRow> {
  colDefs: ColDef[] = [{ field: 'id' }, { field: 'name' }];
  protected listConfig = TEST_LIST;
  keyword = 'abc';
  protected searchArgs() {
    return { keyword: this.keyword };
  }
}

/** 顯示名稱不叫 name 的模組（如 menu 用 label）覆寫 titleField 的情境 */
@Component({
  template: '',
})
class DummyLabelQueryComponent extends QuerySuper<TestRow> {
  colDefs: ColDef[] = [{ field: 'id' }, { field: 'label' }];
  protected listConfig = TEST_LIST;
  protected searchArgs() {
    return {};
  }
  protected override titleField: keyof TestRow = 'label';
}

describe('QuerySuper', () => {
  let component: DummyQueryComponent;
  let fixture: ComponentFixture<DummyQueryComponent>;
  let apollo: ApolloTestingController;
  let mockTabService: { openedTabs: jest.Mock; addTab: jest.Mock };
  let mockRouter: { url: string; navigate: jest.Mock };

  beforeEach(async () => {
    mockTabService = {
      openedTabs: jest.fn().mockReturnValue([{ path: '/test-base', label: 'Test Title' }]),
      addTab: jest.fn(),
    };

    mockRouter = {
      url: '/test-base?mode=q',
      navigate: jest.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [DummyQueryComponent, ApolloTestingModule],
      providers: [
        { provide: TabService, useValue: mockTabService },
        { provide: Router, useValue: mockRouter },
        { provide: ActivatedRoute, useValue: {} },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(DummyQueryComponent);
    component = fixture.componentInstance;
    apollo = TestBed.inject(ApolloTestingController);

    // 初始化元件，使 toSignal 生效
    fixture.detectChanges();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('應該成功建立 DummyQueryComponent (繼承 QuerySuper)', () => {
    expect(component).toBeTruthy();
    expect(component.colDefs.length).toBe(2);
  });

  describe('路由狀態解析 (basePath, url, currentTab)', () => {
    it('應正確解析 basePath 與 url', () => {
      expect(component.basePath()).toBe('test-base');
      expect(component.url()).toBe('/test-base');
    });

    it('currentTab 應正確比對 router.url 並回傳對應的 TabItem', () => {
      const tab = component.currentTab;
      expect(tab).toBeDefined();
      expect(tab?.label).toBe('Test Title');
    });
  });

  describe('fetchGridData()', () => {
    it('初始化即以 searchArgs() 建立取資料函式，換頁與排序帶進 GraphQL 變數', () => {
      component
        .pageFetcher()?.({ page: 1, size: 100, sort: { colId: 'name', direction: 'desc' } })
        .subscribe();

      const op = apollo.expectOne(TESTS_QUERY);
      expect(op.operation.variables).toEqual({
        keyword: 'abc',
        page: 1,
        size: 100,
        sort: { field: 'name', direction: 'DESC' },
      });
      op.flush({ data: { tests: { __typename: 'TestPage', total: 0, items: [] } } });
      apollo.verify();
    });

    it('按搜尋時以當下條件建立新的取資料函式', () => {
      const before = component.pageFetcher();
      component.keyword = 'xyz';

      component.fetchGridData();

      expect(component.pageFetcher()).not.toBe(before);
      component.pageFetcher()?.({ page: 0, size: 100, sort: null }).subscribe();
      expect(apollo.expectOne(TESTS_QUERY).operation.variables).toMatchObject({ keyword: 'xyz' });
    });

    it('不在 listConfig.sortable 的欄位不可排序', () => {
      expect(component.gridColDefs.map((c) => [c.field, c.sortable])).toEqual([
        ['id', false],
        ['name', undefined],
      ]);
    });
  });

  describe('onAdd()', () => {
    it('點擊新增時，應開啟帶有(新增)標題的 Tab，並 navigate 到 add 路徑', () => {
      component.onAdd();

      expect(mockTabService.addTab).toHaveBeenCalledWith(
        expect.objectContaining({
          label: 'Test Title(新增)',
          path: '/test-base/add',
          queryParams: { mode: 'a' },
          type: 'edit',
        }),
      );

      expect(mockRouter.navigate).toHaveBeenCalledWith(['../', 'add'], {
        relativeTo: TestBed.inject(ActivatedRoute),
        queryParams: { mode: 'a' },
      });
    });
  });

  describe('onRowDoubleClicked()', () => {
    it('雙擊資料行時，應開啟帶有該資料名稱的 Tab，並 navigate 到對應 pk 路徑', () => {
      const mockRowData = { pk: 'row-123', name: '王小明' };

      component.onRowDoubleClicked(mockRowData);

      expect(mockTabService.addTab).toHaveBeenCalledWith(
        expect.objectContaining({
          label: 'Test Title(王小明)',
          path: '/test-base/row-123',
          queryParams: { mode: 'b' },
          type: 'edit',
        }),
      );

      expect(mockRouter.navigate).toHaveBeenCalledWith(['../', 'row-123'], {
        relativeTo: TestBed.inject(ActivatedRoute),
        queryParams: { mode: 'b' },
      });
    });
  });

  describe('titleField 覆寫', () => {
    let labelComponent: DummyLabelQueryComponent;
    let labelFixture: ComponentFixture<DummyLabelQueryComponent>;

    beforeEach(async () => {
      TestBed.resetTestingModule();

      await TestBed.configureTestingModule({
        imports: [DummyLabelQueryComponent, ApolloTestingModule],
        providers: [
          { provide: TabService, useValue: mockTabService },
          { provide: Router, useValue: mockRouter },
          { provide: ActivatedRoute, useValue: {} },
        ],
      }).compileComponents();

      labelFixture = TestBed.createComponent(DummyLabelQueryComponent);
      labelComponent = labelFixture.componentInstance;
      labelFixture.detectChanges();
    });

    it('覆寫 titleField 後，雙擊資料行開啟的分頁標題改取該欄位而非 name', () => {
      const mockRowData = { pk: 'row-123', name: '不該用到的值', label: '選單管理' };

      labelComponent.onRowDoubleClicked(mockRowData);

      expect(mockTabService.addTab).toHaveBeenCalledWith(expect.objectContaining({ label: 'Test Title(選單管理)' }));
    });
  });
});

describe('QuerySuper 篩選條件跨頁籤保存', () => {
  @Component({ template: '' })
  class FilterQueryComponent extends QuerySuper<TestRow> {
    colDefs: ColDef[] = [{ field: 'name' }];
    protected listConfig = TEST_LIST;
    keyword = signal('');
    includeInactive = signal(false);
    protected searchArgs() {
      return { keyword: this.keyword(), includeInactive: this.includeInactive() };
    }
    protected override filterSignals() {
      return { keyword: this.keyword, includeInactive: this.includeInactive };
    }
  }

  function setup(backupdata?: unknown) {
    const updateTab = jest.fn();
    TestBed.configureTestingModule({
      imports: [FilterQueryComponent, ApolloTestingModule],
      providers: [
        {
          provide: TabService,
          useValue: {
            openedTabs: jest.fn().mockReturnValue([{ path: '/test-base', label: 't', backupdata }]),
            updateTab,
          },
        },
        { provide: Router, useValue: { url: '/test-base', navigate: jest.fn() } },
        { provide: ActivatedRoute, useValue: {} },
      ],
    });
    const fixture = TestBed.createComponent(FilterQueryComponent);
    fixture.detectChanges();
    return { component: fixture.componentInstance, updateTab };
  }

  it('頁籤有保存值時，初始化還原字串與布林篩選', () => {
    const { component } = setup({ keyword: '小花', includeInactive: true });

    expect(component.keyword()).toBe('小花');
    expect(component.includeInactive()).toBe(true);
  });

  it('保存值型別與 signal 不符時忽略，維持預設值', () => {
    const { component } = setup({ keyword: 123, includeInactive: 'true' });

    expect(component.keyword()).toBe('');
    expect(component.includeInactive()).toBe(false);
  });

  it('頁籤沒有保存值時維持預設值', () => {
    const { component } = setup();

    expect(component.keyword()).toBe('');
    expect(component.includeInactive()).toBe(false);
  });

  it('查詢時把目前篩選值存進頁籤', () => {
    const { component, updateTab } = setup();
    component.keyword.set('阿福');
    component.fetchGridData();

    expect(updateTab).toHaveBeenLastCalledWith('/test-base', {
      backupdata: { keyword: '阿福', includeInactive: false },
    });
  });
});
