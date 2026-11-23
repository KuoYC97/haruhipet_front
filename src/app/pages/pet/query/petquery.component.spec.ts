import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Router, ActivatedRoute } from '@angular/router';
import { firstValueFrom, of } from 'rxjs';
import { print } from 'graphql';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { TranslateModule } from '@ngx-translate/core';
import { ModuleRegistry, AllCommunityModule, ValueFormatterParams } from 'ag-grid-community';

import { ApolloTestingController, ApolloTestingModule } from 'apollo-angular/testing';

import { PetQueryComponent } from './petquery.component';
import { TabService } from '../../../core/services/tab/tab.service';
import { PetEntity } from '../../../models/pet.model';
import { QueryBarComponent } from '../../../shared/query/query-bar/query-bar';
import { GridPageRequest, QueryGridComponent } from '../../../shared/query/query-grid/query-grid';

// 註冊 AG Grid 社群版模組，避免單元測試環境出現警告
ModuleRegistry.registerModules([AllCommunityModule]);

/** valueFormatter 只讀取 value，其餘欄位不影響結果，故只組出必要的部分 */
const formatterParams = (value: unknown) => ({ value }) as unknown as ValueFormatterParams<PetEntity, unknown>;

describe('PetQueryComponent', () => {
  let component: PetQueryComponent;
  let fixture: ComponentFixture<PetQueryComponent>;
  let apollo: ApolloTestingController;

  /** 以目前表格的取資料函式要一段資料，回傳送出的 GraphQL 變數 */
  const fetchPage = (request: GridPageRequest) => {
    component.pageFetcher()?.(request).subscribe();
    const op = apollo.expectOne(component['listConfig'].query);
    const variables = op.operation.variables;
    op.flush({ data: { pets: { __typename: 'PetPage', total: 0, items: [] } } });
    return { variables };
  };
  const firstPage: GridPageRequest = { page: 0, size: 100, sort: null };

  const format = (field: string, value: unknown) => {
    const formatter = component.colDefs.find((c) => c.field === field)?.valueFormatter;
    expect(typeof formatter).toBe('function');
    return typeof formatter === 'function' ? formatter(formatterParams(value)) : undefined;
  };

  beforeEach(async () => {
    const mockTabService = { openedTabs: jest.fn().mockReturnValue([]), addTab: jest.fn() };

    await TestBed.configureTestingModule({
      imports: [PetQueryComponent, NoopAnimationsModule, TranslateModule.forRoot(), ApolloTestingModule],
      providers: [
        { provide: TabService, useValue: mockTabService },
        { provide: Router, useValue: { url: '/pet/query?mode=q', navigate: jest.fn() } },
        { provide: ActivatedRoute, useValue: { params: of({}), queryParams: of({}) } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(PetQueryComponent);
    component = fixture.componentInstance;
    apollo = TestBed.inject(ApolloTestingController);
    fixture.detectChanges();
  });

  afterEach(() => apollo.verify());

  it('可建立並渲染查詢列與表格', () => {
    expect(component).toBeTruthy();
    expect(fixture.debugElement.query(By.directive(QueryBarComponent))).not.toBeNull();
    expect(fixture.debugElement.query(By.directive(QueryGridComponent))).not.toBeNull();
  });

  describe('colDefs', () => {
    it('status 欄位將 ACTIVE 轉為啟用，其餘轉為停用', () => {
      expect(format('status', 'ACTIVE')).toBe('啟用');
      expect(format('status', 'INACTIVE')).toBe('停用');
    });

    it('sex 欄位將 M／F 轉為男生／女生，其他值原樣回傳', () => {
      expect(format('sex', 'M')).toBe('男生');
      expect(format('sex', 'F')).toBe('女生');
      expect(format('sex', 'X')).toBe('X');
    });

    it('每個欄位都有後端排序對照，交給表格的欄位都可排序', () => {
      expect(component.gridColDefs.map((c) => c.sortable)).not.toContain(false);
      const grid = fixture.debugElement.query(By.directive(QueryGridComponent)).componentInstance as QueryGridComponent;
      expect(grid.colDefs()).toBe(component.gridColDefs);
    });

    it('只有 name 欄位預設升冪排序', () => {
      const sorted = component.colDefs.filter((c) => c.sort);
      expect(sorted.map((c) => c.field)).toEqual(['name']);
      expect(sorted[0].sort).toBe('asc');
    });
  });

  describe('模板接線', () => {
    it('初始化時建立取資料函式並交給表格（伺服器端分頁），預設不含停用、不帶關鍵字', () => {
      const grid = fixture.debugElement.query(By.directive(QueryGridComponent)).componentInstance as QueryGridComponent;
      expect(grid.pageFetcher()).toBe(component.pageFetcher());

      const { variables } = fetchPage(firstPage);
      expect(variables).toEqual({ keyword: null, includeInactive: false, page: 0, size: 100, sort: null });
    });

    it('查詢宣告並傳入 keyword、includeInactive、filters、sort、page、size，並取回 pets 的欄位', () => {
      // print 對長參數列會換行並省略逗號，比對時忽略空白與逗號
      const text = print(component['listConfig'].query).replace(/[\s,]/g, '');

      expect(text).toContain('$keyword:String');
      expect(text).toContain('$includeInactive:Boolean!=false');
      expect(text).toContain('$filters:[ListFilter!]$sort:ListSort$page:Int!$size:Int!');
      expect(text).toContain(
        'pets(keyword:$keywordincludeInactive:$includeInactivefilters:$filterssort:$sortpage:$pagesize:$size)',
      );
      expect(text).toContain(
        'items{pkpetIdnamestatussexspeciesUidvarietyUidmember{pkmemberIdname}species{pkspeciesIdname}variety{pknamefee}}',
      );
    });

    it('取資料函式回傳 items 與 total', async () => {
      const fetcher = component.pageFetcher();
      if (!fetcher) throw new Error('pageFetcher 應已建立');
      const page = firstValueFrom(fetcher(firstPage));
      apollo.expectOne(component['listConfig'].query).flush({
        data: {
          pets: {
            __typename: 'PetPage',
            total: 41,
            items: [
              {
                __typename: 'Pet',
                pk: 'p1',
                petId: 'P00001',
                name: '小白',
                status: 'ACTIVE',
                sex: 'M',
                speciesUid: 's1',
                varietyUid: null,
                member: { __typename: 'PetMember', pk: 'm1', memberId: 'M00001', name: '王小明' },
                species: { __typename: 'PetSpecies', pk: 's1', speciesId: 'S01', name: '狗' },
                variety: null,
              },
            ],
          },
        },
      });

      const result = await page;
      expect(result.total).toBe(41);
      expect(result.items.map((p) => p.pk)).toEqual(['p1']);
      expect(result.items[0].member.name).toBe('王小明');
    });

    it('表格的排序欄位直接送給後端，方向轉成 ASC／DESC', () => {
      const { variables } = fetchPage({ page: 2, size: 100, sort: { colId: 'member.name', direction: 'desc' } });
      expect(variables).toMatchObject({ page: 2, sort: { field: 'member.name', direction: 'DESC' } });
    });

    describe('關鍵字查詢', () => {
      const typeAndSubmit = (text: string) => {
        const input = fixture.nativeElement.querySelector('app-query-bar input[type="text"]') as HTMLInputElement;
        input.value = text;
        input.dispatchEvent(new Event('input'));
        input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
      };

      it('輸入關鍵字後送出，以去除前後空白的 keyword 查詢', () => {
        typeAndSubmit('  小白  ');
        expect(fetchPage(firstPage).variables).toMatchObject({ keyword: '小白' });
      });

      it('關鍵字只有空白時送出，keyword 為 null', () => {
        typeAndSubmit('   ');
        expect(fetchPage(firstPage).variables).toMatchObject({ keyword: null });
      });

      it('輸入關鍵字但未送出時，換頁仍沿用上次搜尋的條件', () => {
        component.keyword.set('小白');
        expect(fetchPage(firstPage).variables).toMatchObject({ keyword: null });
      });
    });

    it('查詢列同時顯示關鍵字框（無提示文字）與「顯示停用」勾選框', () => {
      const bar = fixture.nativeElement.querySelector('app-query-bar') as HTMLElement;
      const input = bar.querySelector('input[type="text"]') as HTMLInputElement | null;

      expect(input).toBeTruthy();
      expect(input?.hasAttribute('placeholder')).toBe(false);
      expect(bar.querySelector('mat-checkbox')).toBeTruthy();
    });

    it('查詢列 searchClick 觸發 fetchGridData', () => {
      const spy = jest.spyOn(component, 'fetchGridData');
      fixture.debugElement.query(By.directive(QueryBarComponent)).componentInstance.searchClick.emit();
      expect(spy).toHaveBeenCalledTimes(1);
    });

    it('查詢列 add 觸發 onAdd', () => {
      const spy = jest.spyOn(component, 'onAdd').mockImplementation();
      fixture.debugElement.query(By.directive(QueryBarComponent)).componentInstance.add.emit();
      expect(spy).toHaveBeenCalledTimes(1);
    });

    it('表格 rowDoubleClicked 以該列資料呼叫 onRowDoubleClicked', () => {
      const spy = jest.spyOn(component, 'onRowDoubleClicked').mockImplementation();
      const row = { pk: 'p1', name: '小白' } as PetEntity;
      fixture.debugElement.query(By.directive(QueryGridComponent)).componentInstance.rowDoubleClicked.emit(row);
      expect(spy).toHaveBeenCalledWith(row);
    });
  });

  describe('顯示停用', () => {
    it('勾選查詢列的「顯示停用」後立即重新查詢，includeInactive 為 true', () => {
      const before = component.pageFetcher();
      const input = fixture.nativeElement.querySelector(
        'app-query-bar mat-checkbox input[type="checkbox"]',
      ) as HTMLInputElement;
      input.click();
      fixture.detectChanges();

      expect(component.pageFetcher()).not.toBe(before);
      expect(fetchPage(firstPage).variables).toMatchObject({ includeInactive: true });
    });
  });
});
