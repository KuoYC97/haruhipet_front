import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EditGridComponent } from './edit-grid';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { of } from 'rxjs';
import {
  CellClassParams,
  ColDef,
  GridApi,
  ITooltipParams,
  RowClassParams,
  ModuleRegistry,
  AllCommunityModule,
  RowDoubleClickedEvent,
  SelectionChangedEvent,
} from 'ag-grid-community';

// 註冊 AG Grid 社群版模組，避免單元測試環境出現警告
ModuleRegistry.registerModules([AllCommunityModule]);

interface GridRow {
  [key: string]: unknown;
  id?: string;
  name?: string;
}

describe('EditGridComponent', () => {
  let component: EditGridComponent<GridRow>;
  let fixture: ComponentFixture<EditGridComponent<GridRow>>;
  let mockMatDialog: { open: jest.Mock };
  let translateService: TranslateService;
  let formArray: FormArray;

  const dummyColDefs: ColDef[] = [
    { headerName: 'ID', field: 'id' },
    { headerName: '名稱', field: 'name' },
  ];

  beforeEach(async () => {
    mockMatDialog = {
      open: jest.fn(() => ({
        afterClosed: () => of(true),
      })),
    };

    formArray = new FormArray<FormGroup>([]);

    await TestBed.configureTestingModule({
      imports: [EditGridComponent, ReactiveFormsModule, TranslateModule.forRoot()],
      providers: [{ provide: MatDialog, useValue: mockMatDialog }],
    }).compileComponents();

    fixture = TestBed.createComponent(EditGridComponent);
    component = fixture.componentInstance;
    translateService = TestBed.inject(TranslateService);
    jest.spyOn(translateService, 'instant').mockImplementation((key) => key);

    // 設定 required input 屬性
    fixture.componentRef.setInput('colDefs', dummyColDefs);
    fixture.componentRef.setInput('mode', 'a'); // 編輯模式
    fixture.componentRef.setInput('formArray', formArray);
    fixture.componentRef.setInput(
      'createGroup',
      (data?: GridRow) =>
        new FormGroup({
          id: new FormControl(data?.id || ''),
          name: new FormControl(data?.name || ''),
        }),
    );
    fixture.componentRef.setInput('openDialog', () => of({ id: '99', name: '新明細' }));

    fixture.detectChanges();
  });

  it('應該成功建立元件', () => {
    expect(component).toBeTruthy();
  });

  describe('編輯操作與資料流測試', () => {
    it('當呼叫 onAdd 時，應成功透過彈窗回傳資料並推入一筆 FormGroup 至 FormArray', () => {
      expect(formArray.length).toBe(0);
      component.onAdd();
      fixture.detectChanges();
      expect(formArray.length).toBe(1);
      expect(formArray.at(0).value).toEqual({ id: '99', name: '新明細' });
    });

    it('當有選擇行並呼叫 onInsert 時，應在對應索引插入一筆 FormGroup', () => {
      // 預先塞入兩筆
      formArray.push(new FormGroup({ id: new FormControl('1'), name: new FormControl('甲') }));
      formArray.push(new FormGroup({ id: new FormControl('2'), name: new FormControl('乙') }));
      expect(formArray.length).toBe(2);

      // 設定選中 index = 1
      component.selectedIndex.set(1);

      // 重新設定彈窗返回結果
      fixture.componentRef.setInput('openDialog', () => of({ id: 'inserted', name: '插入明細' }));
      fixture.detectChanges();

      component.onInsert();
      fixture.detectChanges();

      expect(formArray.length).toBe(3);
      // 插入位置在 index = 1，所以 index = 1 應該是新插入的值
      expect(formArray.at(1).value).toEqual({ id: 'inserted', name: '插入明細' });
    });

    it('當無選取行呼叫 onInsert 時，應彈出確認提示 Dialog', () => {
      component.selectedIndex.set(-1); // 未選中
      component.onInsert();
      fixture.detectChanges();

      expect(mockMatDialog.open).toHaveBeenCalled();
      expect(translateService.instant).toHaveBeenCalledWith('edit-grid.please_select_row');
    });

    it('當有選擇行並呼叫 onDelete 時，應從 FormArray 中移去該筆資料', () => {
      formArray.push(new FormGroup({ id: new FormControl('1'), name: new FormControl('甲') }));
      expect(formArray.length).toBe(1);

      component.selectedIndex.set(0);
      component.onDelete();
      fixture.detectChanges();

      expect(formArray.length).toBe(0);
      expect(component.selectedIndex()).toBe(-1); // 刪除後選擇狀態應被重設
    });

    it('較早的訂閱者在 valueChanges 途中再 push 一列時，Grid 顯示最新的列，不被較早發出的舊值蓋回', () => {
      const fresh = new FormArray<FormGroup>([]);
      const row = (id: string) => new FormGroup({ id: new FormControl(id), name: new FormControl(id) });
      // 頁面在 ngOnInit 訂閱，早於 Grid 的 effect
      fresh.valueChanges.subscribe(() => {
        if (fresh.length === 1) fresh.push(row('auto'));
      });
      fixture.componentRef.setInput('formArray', fresh);
      fixture.detectChanges();

      fresh.push(row('1'));

      expect(component.gridData().map((r) => r.id)).toEqual(['1', 'auto']);
    });
  });

  describe('排序後的列索引對應', () => {
    beforeEach(() => {
      formArray.push(new FormGroup({ id: new FormControl('1'), name: new FormControl('甲') }));
      formArray.push(new FormGroup({ id: new FormControl('2'), name: new FormControl('乙') }));
      formArray.push(new FormGroup({ id: new FormControl('3'), name: new FormControl('丙') }));
    });

    it('選取行時，selectedIndex 應為該列在 FormArray 的原始位置，而非畫面上的列序', () => {
      // 排序後畫面第 0 列，實為 FormArray 第 2 筆
      const event = {
        api: { getSelectedNodes: () => [{ rowIndex: 0, sourceRowIndex: 2 }] },
      } as unknown as SelectionChangedEvent<GridRow>;

      component.onSelectionChanged(event);

      expect(component.selectedIndex()).toBe(2);
    });

    it('雙擊行時，應更新 FormArray 的原始位置，而非畫面上的列序', () => {
      fixture.componentRef.setInput('openDialog', () => of({ id: '3', name: '丙改' }));
      fixture.detectChanges();

      const event = {
        rowIndex: 0,
        node: { sourceRowIndex: 2 },
        data: { id: '3', name: '丙' },
      } as unknown as RowDoubleClickedEvent<GridRow>;

      component.onRowDoubleClicked(event);

      expect(formArray.at(2).value).toEqual({ id: '3', name: '丙改' });
      expect(formArray.at(0).value).toEqual({ id: '1', name: '甲' });
    });
  });

  describe('刪除前檢查 beforeDelete', () => {
    beforeEach(() => {
      formArray.push(new FormGroup({ id: new FormControl('1'), name: new FormControl('甲') }));
      formArray.push(new FormGroup({ id: new FormControl('2'), name: new FormControl('乙') }));
      component.selectedIndex.set(1);
    });

    it('檢查函式回傳訊息時，不刪除該列，並以不含取消鈕的提示框顯示訊息', () => {
      fixture.componentRef.setInput('beforeDelete', () => '此列使用中，無法刪除');
      fixture.detectChanges();

      component.onDelete();

      expect(formArray.length).toBe(2);
      expect(mockMatDialog.open).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ data: { message: '此列使用中，無法刪除', showCancel: false } }),
      );
    });

    it('檢查函式回傳 null 時，照常刪除', () => {
      fixture.componentRef.setInput('beforeDelete', () => null);
      fixture.detectChanges();

      component.onDelete();

      expect(formArray.length).toBe(1);
      expect(formArray.at(0).value).toEqual({ id: '1', name: '甲' });
      expect(component.selectedIndex()).toBe(-1);
    });

    it('檢查函式應收到被選取列的資料', () => {
      const check = jest.fn(() => null);
      fixture.componentRef.setInput('beforeDelete', check);
      fixture.detectChanges();

      component.onDelete();

      expect(check).toHaveBeenCalledWith({ id: '2', name: '乙' });
    });
  });

  describe('後端欄位驗證錯誤標記（server 錯誤）', () => {
    beforeEach(() => {
      formArray.push(new FormGroup({ id: new FormControl('1'), name: new FormControl('甲') }));
      formArray.push(new FormGroup({ id: new FormControl('2'), name: new FormControl('乙') }));
    });

    /** AG Grid 呼叫 cellClassRules／tooltipValueGetter 時帶入的參數（只取用到的欄位） */
    function cellParams(sourceRowIndex: number, field: string) {
      return { node: { sourceRowIndex }, colDef: { field } } as unknown as CellClassParams<GridRow>;
    }

    function column(field: string): ColDef<GridRow> | undefined {
      return component.columnDefs().find((c) => c.field === field);
    }

    function hasErrorClass(sourceRowIndex: number, field: string): boolean {
      const rule = column(field)?.cellClassRules?.['k-cell-error'];
      return typeof rule === 'function' && rule(cellParams(sourceRowIndex, field));
    }

    function tooltipOf(sourceRowIndex: number, field: string): unknown {
      return column(field)?.tooltipValueGetter?.(
        cellParams(sourceRowIndex, field) as unknown as ITooltipParams<GridRow>,
      );
    }

    it('該格對應的控制項有 server 錯誤時，套用 k-cell-error；同列其他欄位與其他列不套用', () => {
      formArray.at(1).get('name')?.setErrors({ server: '名稱不可空白' });

      expect(hasErrorClass(1, 'name')).toBe(true);
      expect(hasErrorClass(1, 'id')).toBe(false);
      expect(hasErrorClass(0, 'name')).toBe(false);
    });

    it('滑鼠提示：有 server 錯誤的格子顯示錯誤訊息，沒有錯誤的格子不顯示', () => {
      formArray.at(1).get('name')?.setErrors({ server: '名稱不可空白' });

      expect(tooltipOf(1, 'name')).toBe('名稱不可空白');
      expect(tooltipOf(0, 'name')).toBeUndefined();
    });

    it('頁面欄位自帶 cellClassRules／tooltipValueGetter 時，與錯誤標記並存；有錯誤時提示以錯誤訊息優先', () => {
      fixture.componentRef.setInput('colDefs', [
        { field: 'id' },
        { field: 'name', cellClassRules: { 'page-rule': () => true }, tooltipValueGetter: () => '頁面提示' },
      ]);
      fixture.detectChanges();
      formArray.at(1).get('name')?.setErrors({ server: '名稱不可空白' });

      expect(column('name')?.cellClassRules?.['page-rule']).toBeDefined();
      expect(hasErrorClass(1, 'name')).toBe(true);
      expect(tooltipOf(1, 'name')).toBe('名稱不可空白');
      expect(tooltipOf(0, 'name')).toBe('頁面提示');
    });

    it('server 錯誤落在沒有對應欄位的控制項時，整列套用 k-row-error', () => {
      formArray.push(
        new FormGroup({ id: new FormControl('3'), name: new FormControl('丙'), pk: new FormControl('p3') }),
      );
      formArray.at(2).get('pk')?.setErrors({ server: '資料不存在' });
      const rule = component.rowClassRules['k-row-error'];
      const rowParams = (sourceRowIndex: number) =>
        ({ node: { sourceRowIndex } }) as unknown as RowClassParams<GridRow>;

      expect(typeof rule === 'function' && rule(rowParams(2))).toBe(true);
      expect(typeof rule === 'function' && rule(rowParams(1))).toBe(false);
    });

    it('列號為負（如 pinned 列）時不套用 k-row-error，不誤取 FormArray 最後一列', () => {
      formArray.at(1).get('name')?.setErrors({ server: '名稱不可空白' });
      const rule = component.rowClassRules['k-row-error'];

      expect(
        typeof rule === 'function' && rule({ node: { sourceRowIndex: -1 } } as unknown as RowClassParams<GridRow>),
      ).toBe(false);
    });

    it('換上新的 FormArray 後，第一次狀態變化若沒有錯誤，不重繪', () => {
      const fresh = new FormArray<FormGroup>([]);
      fixture.componentRef.setInput('formArray', fresh);
      fixture.detectChanges();
      const redrawRows = jest.fn();
      component.gridApi = { redrawRows } as unknown as GridApi<GridRow>;

      fresh.push(new FormGroup({ id: new FormControl('9'), name: new FormControl('新') }));

      expect(redrawRows).not.toHaveBeenCalled();
    });

    it('只有值改變、錯誤狀態沒變時，不額外強制重繪（rowData 更新已會重繪）', () => {
      const redrawRows = jest.fn();
      component.gridApi = { redrawRows } as unknown as GridApi<GridRow>;

      formArray.at(0).patchValue({ name: '甲改' });

      expect(redrawRows).not.toHaveBeenCalled();
    });

    it('FormArray 狀態改變（如被標上 server 錯誤）時，強制重繪儲存格，使標記即時出現', () => {
      const redrawRows = jest.fn();
      component.gridApi = { redrawRows } as unknown as GridApi<GridRow>;

      formArray.at(1).get('name')?.setErrors({ server: '名稱不可空白' });

      expect(redrawRows).toHaveBeenCalled();
    });

    it('雙擊該列以開窗修正並存回後，標記消失', () => {
      formArray.at(1).get('name')?.setErrors({ server: '名稱不可空白' });
      fixture.componentRef.setInput('openDialog', () => of({ id: '2', name: '乙改' }));
      fixture.detectChanges();

      component.onRowDoubleClicked({
        rowIndex: 1,
        node: { sourceRowIndex: 1 },
        data: { id: '2', name: '乙' },
      } as unknown as RowDoubleClickedEvent<GridRow>);

      expect(hasErrorClass(1, 'name')).toBe(false);
    });
  });
});
