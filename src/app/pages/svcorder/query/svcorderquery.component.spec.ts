import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { of } from 'rxjs';
import { AllCommunityModule, ModuleRegistry } from 'ag-grid-community';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { TranslateModule } from '@ngx-translate/core';
import { ApolloTestingController, ApolloTestingModule } from 'apollo-angular/testing';
import { SvcorderQueryComponent } from './svcorderquery.component';
import { TabService } from '../../../core/services/tab/tab.service';
import { print } from 'graphql';
import { todayString } from '../../../shared/utils/date';

ModuleRegistry.registerModules([AllCommunityModule]);

describe('SvcorderQueryComponent', () => {
  let apollo: ApolloTestingController;

  function setup(tab?: { path: string; backupdata?: unknown }) {
    TestBed.configureTestingModule({
      imports: [SvcorderQueryComponent, NoopAnimationsModule, TranslateModule.forRoot(), ApolloTestingModule],
      providers: [
        {
          provide: TabService,
          useValue: {
            openedTabs: jest.fn().mockReturnValue(tab ? [tab] : []),
            addTab: jest.fn(),
            updateTab: jest.fn(),
          },
        },
        { provide: Router, useValue: { url: '/svcorder/query', navigate: jest.fn() } },
        { provide: ActivatedRoute, useValue: { params: of({}), queryParams: of({}) } },
      ],
    });
    apollo = TestBed.inject(ApolloTestingController);
    const fixture = TestBed.createComponent(SvcorderQueryComponent);
    fixture.detectChanges();
    return fixture;
  }

  /** 以目前表格的取資料函式要第 1 段資料（依開單時間排序），回傳送出的 GraphQL 變數 */
  function variablesOfFirstPage(component: SvcorderQueryComponent) {
    component
      .pageFetcher()?.({ page: 0, size: 100, sort: { colId: 'createTime', direction: 'asc' } })
      .subscribe();
    const op = apollo.expectOne(component['listConfig'].query);
    op.flush({ data: { svcorders: { __typename: 'SvcorderPage', total: 0, items: [] } } });
    return op.operation.variables;
  }

  afterEach(() => apollo.verify());

  it('查詢宣告並傳入 filters、sort、page、size，並取回 svcorders 的欄位', () => {
    const text = print(setup().componentInstance['listConfig'].query).replace(/[\s,]/g, '');

    expect(text).toContain('$filters:[ListFilter!]$sort:ListSort$page:Int!$size:Int!');
    expect(text).toContain('svcorders(filters:$filterssort:$sortpage:$pagesize:$size)');
    expect(text).toContain(
      'items{pksvcorderIdorderDatestatusnotifyTimetotalAmountcreateTimeisNewpayMethodappointment{pkappointmentId}pet{pkname}member{pkname}}',
    );
  });

  it('預設以今天查詢訂單（含取消），依開單時間排序', () => {
    const fixture = setup();
    expect(variablesOfFirstPage(fixture.componentInstance)).toEqual({
      filters: [{ field: 'orderDate', op: 'EQ', value: todayString() }],
      page: 0,
      size: 100,
      sort: { field: 'createTime', direction: 'ASC' },
    });
  });

  it('變更日期篩選後，以所選日期重新查詢', () => {
    const fixture = setup();
    const input = fixture.nativeElement.querySelector('input[type="date"]') as HTMLInputElement;
    input.value = '2026-11-06';
    input.dispatchEvent(new Event('change'));

    expect(fixture.componentInstance.orderDate()).toBe('2026-11-06');
    expect(variablesOfFirstPage(fixture.componentInstance)).toMatchObject({
      filters: [{ field: 'orderDate', op: 'EQ', value: '2026-11-06' }],
    });
  });

  it('按「顯示全部」後，清空日期並以不帶篩選條件查詢（排序仍依開單時間）', () => {
    const fixture = setup();
    const all = fixture.nativeElement.querySelector('[data-testid="query-all"]') as HTMLButtonElement;
    all.click();

    fixture.detectChanges();
    const dateInput = fixture.nativeElement.querySelector('input[type="date"]') as HTMLInputElement;
    expect(fixture.componentInstance.orderDate()).toBe('');
    expect(dateInput.value).toBe('');
    const variables = variablesOfFirstPage(fixture.componentInstance);
    expect(variables['filters']).toBeUndefined();
    expect(variables['sort']).toEqual({ field: 'createTime', direction: 'ASC' });
  });

  it('頁籤保存了日期時，回到查詢頁沿用該日期（含「全部」的空字串）', () => {
    const fixture = setup({ path: '/svcorder/query', backupdata: { orderDate: '' } });

    expect(fixture.componentInstance.orderDate()).toBe('');
    expect(variablesOfFirstPage(fixture.componentInstance)['filters']).toBeUndefined();
  });

  it('查詢時把目前日期存進頁籤', () => {
    const fixture = setup({ path: '/svcorder/query' });
    const tabService = TestBed.inject(TabService) as unknown as { updateTab: jest.Mock };
    variablesOfFirstPage(fixture.componentInstance);

    expect(tabService.updateTab).toHaveBeenCalledWith('/svcorder/query', {
      backupdata: { orderDate: todayString() },
    });
  });
});
