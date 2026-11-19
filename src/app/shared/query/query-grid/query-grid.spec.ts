import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GRID_BLOCK_SIZE, GridPageFetcher, PAGE_SIZE_OPTIONS, QueryGridComponent } from './query-grid';
import { of, throwError } from 'rxjs';
import { By } from '@angular/platform-browser';
import { AgGridAngular } from 'ag-grid-angular';
import {
  ColDef,
  ModuleRegistry,
  AllCommunityModule,
  IGetRowsParams,
  RowClickedEvent,
  RowDoubleClickedEvent,
} from 'ag-grid-community';

// 註冊 AG Grid 社群版模組，避免單元測試環境出現警告
ModuleRegistry.registerModules([AllCommunityModule]);

describe('QueryGridComponent', () => {
  let component: QueryGridComponent;
  let fixture: ComponentFixture<QueryGridComponent>;

  const dummyRowData = [
    { id: 1, name: '張三', age: 28 },
    { id: 2, name: '李四', age: 30 },
  ];

  const dummyColDefs: ColDef[] = [
    { headerName: 'ID', field: 'id' },
    { headerName: '姓名', field: 'name' },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [QueryGridComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(QueryGridComponent);
    component = fixture.componentInstance;

    fixture.componentRef.setInput('rowData', dummyRowData);
    fixture.componentRef.setInput('colDefs', dummyColDefs);
    fixture.detectChanges();
  });

  it('應該成功建立元件', () => {
    expect(component).toBeTruthy();
  });

  it('應正確綁定 rowData 與 colDefs 屬性', () => {
    expect(component.rowData()).toEqual(dummyRowData);
    expect(component.colDefs()).toEqual(dummyColDefs);
  });

  describe('表格互動與行事件 (Row Events)', () => {
    it('當觸發 onRowClicked 時，應發送 rowClicked 的 Output 事件，並帶上對應的資料', () => {
      const spyOnChange = jest.fn();
      component.rowClicked.subscribe(spyOnChange);

      const rowData = { id: 1, name: '張三' };
      component.onRowClicked({ data: rowData } as RowClickedEvent);

      expect(spyOnChange).toHaveBeenCalledWith(rowData);
    });

    it('當觸發 onRowDoubleClicked 時，應發送 rowDoubleClicked 的 Output 事件，並帶上對應的資料', () => {
      const spyOnChange = jest.fn();
      component.rowDoubleClicked.subscribe(spyOnChange);

      const rowData = { id: 2, name: '李四' };
      component.onRowDoubleClicked({ data: rowData } as RowDoubleClickedEvent);

      expect(spyOnChange).toHaveBeenCalledWith(rowData);
    });
  });

  describe('伺服器端分頁（pageFetcher）', () => {
    const getRowsParams = (startRow: number, endRow: number, sortModel: IGetRowsParams['sortModel'] = []) =>
      ({
        startRow,
        endRow,
        sortModel,
        filterModel: {},
        context: undefined,
        successCallback: jest.fn(),
        failCallback: jest.fn(),
      }) as unknown as IGetRowsParams;

    it('沒有 pageFetcher 時不建立 datasource（前端分頁）', () => {
      expect(component.datasource()).toBeUndefined();
    });

    it('依 AG Grid 要求的區段換算頁碼、筆數與排序，把結果與總筆數交回表格', () => {
      const fetcher = jest.fn((): ReturnType<GridPageFetcher<unknown>> => of({ items: dummyRowData, total: 250 }));
      fixture.componentRef.setInput('pageFetcher', fetcher);

      const params = getRowsParams(200, 300, [{ colId: 'name', sort: 'desc' }]);
      component.datasource()?.getRows(params);

      expect(fetcher).toHaveBeenCalledWith({ page: 2, size: 100, sort: { colId: 'name', direction: 'desc' } });
      expect(params.successCallback).toHaveBeenCalledWith(dummyRowData, 250);
    });

    it('未排序時 sort 為 null', () => {
      const fetcher = jest.fn((): ReturnType<GridPageFetcher<unknown>> => of({ items: [], total: 0 }));
      fixture.componentRef.setInput('pageFetcher', fetcher);

      component.datasource()?.getRows(getRowsParams(0, 100));

      expect(fetcher).toHaveBeenCalledWith({ page: 0, size: 100, sort: null });
    });

    it('取資料失敗時以空結果結束載入，表格不停在載入中', () => {
      fixture.componentRef.setInput('pageFetcher', () => throwError(() => new Error('boom')));
      jest.spyOn(console, 'error').mockImplementation();

      const params = getRowsParams(0, 100);
      component.datasource()?.getRows(params);

      expect(params.successCallback).toHaveBeenCalledWith([], 0);
      expect(params.failCallback).not.toHaveBeenCalled();
    });

    it('伺服器端分頁模式只允許單欄排序', () => {
      fixture.componentRef.setInput('pageFetcher', () => of({ items: [], total: 0 }));
      fixture.detectChanges();
      const grid = fixture.debugElement.query(By.directive(AgGridAngular)).componentInstance as AgGridAngular;
      expect(grid.suppressMultiSort).toBe(true);
    });

    it('換成新的 pageFetcher 時建立新的 datasource（表格重新載入）', () => {
      fixture.componentRef.setInput('pageFetcher', () => of({ items: [], total: 0 }));
      const first = component.datasource();
      fixture.componentRef.setInput('pageFetcher', () => of({ items: [], total: 0 }));
      expect(component.datasource()).not.toBe(first);
    });
  });

  /** 失敗時：後端 PetSvc.MAX_PAGE_SIZE、後端 repo docs/contracts/api-conventions.md §5 與本檔常數須同步修改 */
  describe('前後端每頁筆數契約（api-conventions.md §5：size 介於 1～100，改動須同步後端 PetSvc.MAX_PAGE_SIZE）', () => {
    const BACKEND_MAX_PAGE_SIZE = 100;

    it('伺服器端分頁每次要的筆數不超過後端上限', () => {
      expect(GRID_BLOCK_SIZE).toBeLessThanOrEqual(BACKEND_MAX_PAGE_SIZE);
    });

    it('每頁筆數選單的最大值不超過每次要的筆數', () => {
      expect(Math.max(...PAGE_SIZE_OPTIONS)).toBeLessThanOrEqual(GRID_BLOCK_SIZE);
    });
  });

  it('embedded 時改用頁籤內的主題', () => {
    const defaultTheme = component.theme();

    fixture.componentRef.setInput('embedded', true);

    expect(component.theme()).not.toBe(defaultTheme);
  });
});
