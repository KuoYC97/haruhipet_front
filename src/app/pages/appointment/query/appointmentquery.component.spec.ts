import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { of } from 'rxjs';
import { AllCommunityModule, ModuleRegistry } from 'ag-grid-community';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { TranslateModule } from '@ngx-translate/core';
import { ApolloTestingController, ApolloTestingModule } from 'apollo-angular/testing';
import { AppointmentQueryComponent } from './appointmentquery.component';
import { TabService } from '../../../core/services/tab/tab.service';
import { print } from 'graphql';
import { todayString } from '../../../shared/utils/date';

ModuleRegistry.registerModules([AllCommunityModule]);

describe('AppointmentQueryComponent', () => {
  let apollo: ApolloTestingController;

  function setup() {
    TestBed.configureTestingModule({
      imports: [AppointmentQueryComponent, NoopAnimationsModule, TranslateModule.forRoot(), ApolloTestingModule],
      providers: [
        { provide: TabService, useValue: { openedTabs: jest.fn().mockReturnValue([]), addTab: jest.fn() } },
        { provide: Router, useValue: { url: '/appointment/query', navigate: jest.fn() } },
        { provide: ActivatedRoute, useValue: { params: of({}), queryParams: of({}) } },
      ],
    });
    apollo = TestBed.inject(ApolloTestingController);
    const fixture = TestBed.createComponent(AppointmentQueryComponent);
    fixture.detectChanges();
    return fixture;
  }

  /** 以目前表格的取資料函式要第 1 段資料（表格未指定排序），回傳送出的 GraphQL 變數 */
  function variablesOfFirstPage(component: AppointmentQueryComponent) {
    component.pageFetcher()?.({ page: 0, size: 100, sort: null }).subscribe();
    const op = apollo.expectOne(component['listConfig'].query);
    op.flush({ data: { appointments: { __typename: 'AppointmentPage', total: 0, items: [] } } });
    return op.operation.variables;
  }

  afterEach(() => apollo.verify());

  it('查詢宣告並傳入 filters、sort、page、size，並取回 appointments 的欄位', () => {
    const text = print(setup().componentInstance['listConfig'].query).replace(/[\s,]/g, '');

    expect(text).toContain('$filters:[ListFilter!]$sort:ListSort$page:Int!$size:Int!');
    expect(text).toContain('appointments(filters:$filterssort:$sortpage:$pagesize:$size)');
    expect(text).toContain('items{pkappointmentIdpetUidapptDateapptTimeestMinsvcPlacestatuspet{pkname');
  });

  it('預設以今天查詢預約，不指定排序（由後端依日期、時間排序）', () => {
    const fixture = setup();
    expect(variablesOfFirstPage(fixture.componentInstance)).toEqual({
      filters: [{ field: 'apptDate', op: 'EQ', value: todayString() }],
      page: 0,
      size: 100,
      sort: null,
    });
  });

  it('變更日期篩選後，以所選日期重新查詢', () => {
    const fixture = setup();
    const input = fixture.nativeElement.querySelector('input[type="date"]') as HTMLInputElement;
    input.value = '2026-11-06';
    input.dispatchEvent(new Event('change'));

    expect(fixture.componentInstance.apptDate()).toBe('2026-11-06');
    expect(variablesOfFirstPage(fixture.componentInstance)).toMatchObject({
      filters: [{ field: 'apptDate', op: 'EQ', value: '2026-11-06' }],
    });
  });

  it('按「全部」後，清空日期並以不帶篩選條件查詢', () => {
    const fixture = setup();
    const all = fixture.nativeElement.querySelector('[data-testid="query-all"]') as HTMLButtonElement;
    all.click();

    fixture.detectChanges();
    const dateInput = fixture.nativeElement.querySelector('input[type="date"]') as HTMLInputElement;
    expect(fixture.componentInstance.apptDate()).toBe('');
    expect(dateInput.value).toBe('');
    const variables = variablesOfFirstPage(fixture.componentInstance);
    expect(variables['filters']).toBeUndefined();
    expect(variables['sort']).toBeNull();
  });
});
