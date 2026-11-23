import { ComponentFixture, TestBed } from '@angular/core/testing';
import { print } from 'graphql';
import { Router, ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { TranslateModule } from '@ngx-translate/core';
import { ModuleRegistry, AllCommunityModule, ValueFormatterParams } from 'ag-grid-community';

import { MenuQueryComponent, MenuRow } from './menuquery.component';
import { ApolloTestingController, ApolloTestingModule } from 'apollo-angular/testing';
import { TabService } from '../../../core/services/tab/tab.service';
import { MenuStatus } from '../../../models/menu.model';

// 註冊 AG Grid 社群版模組，避免單元測試環境出現警告
ModuleRegistry.registerModules([AllCommunityModule]);

/** valueFormatter 只讀取 value，其餘欄位不影響結果，故只組出必要的部分 */
const formatterParams = (value: unknown, data?: Partial<MenuRow>) =>
  ({ value, data }) as unknown as ValueFormatterParams<MenuRow, MenuStatus>;

describe('MenuQueryComponent', () => {
  let component: MenuQueryComponent;
  let fixture: ComponentFixture<MenuQueryComponent>;

  beforeEach(async () => {
    const mockTabService = { openedTabs: jest.fn().mockReturnValue([]), addTab: jest.fn() };

    await TestBed.configureTestingModule({
      imports: [MenuQueryComponent, NoopAnimationsModule, TranslateModule.forRoot(), ApolloTestingModule],
      providers: [
        { provide: TabService, useValue: mockTabService },
        { provide: Router, useValue: { url: '/menu/query?mode=q', navigate: jest.fn() } },
        { provide: ActivatedRoute, useValue: { params: of({}), queryParams: of({}) } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MenuQueryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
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

  it('上層節點顯示上層的名稱，第一層為空白', () => {
    const formatter = component.colDefs.find((c) => c.field === 'parentId')?.valueFormatter;
    expect(typeof formatter).toBe('function');
    if (typeof formatter === 'function') {
      expect(formatter(formatterParams('dir_member', { parent: { nodeId: 'dir_member', label: '客戶管理' } }))).toBe(
        '客戶管理',
      );
      expect(formatter(formatterParams(null))).toBe('');
    }
  });

  it('預設只查啟用、不帶排序（由後端套用上層節點、排序值的預設排序）', () => {
    expect(component.colDefs.filter((c) => c.sort)).toEqual([]);

    const apollo = TestBed.inject(ApolloTestingController);
    component.pageFetcher()?.({ page: 0, size: 100, sort: null }).subscribe();
    const op = apollo.expectOne(component['listConfig'].query);
    expect(op.operation.variables).toEqual({ includeInactive: false, page: 0, size: 100, sort: null });
    op.flush({ data: { menus: { __typename: 'MenuPage', total: 0, items: [] } } });
    apollo.verify();
  });

  it('勾選查詢列的「顯示停用」後立即重新查詢', () => {
    const before = component.pageFetcher();
    const input = fixture.nativeElement.querySelector(
      'app-query-bar mat-checkbox input[type="checkbox"]',
    ) as HTMLInputElement;
    input.click();
    fixture.detectChanges();

    expect(component.pageFetcher()).not.toBe(before);
    expect(component.includeInactive()).toBe(true);
  });

  it('查詢宣告並傳入該模組的參數，並取回 menus 的欄位', () => {
    // print 對長參數列會換行並省略逗號，比對時忽略空白與逗號
    const text = print(component['listConfig'].query).replace(/[\s,]/g, '');

    expect(text).toContain(
      '$keyword:String$includeInactive:Boolean!=false$filters:[ListFilter!]$sort:ListSort$page:Int!$size:Int!',
    );
    expect(text).toContain(
      'menus(keyword:$keywordincludeInactive:$includeInactivefilters:$filterssort:$sortpage:$pagesize:$size)',
    );
    expect(text).toContain('items{pknodeIdlabelparentIdpathseqstatusparent{pknodeIdlabel}}');
  });
});
