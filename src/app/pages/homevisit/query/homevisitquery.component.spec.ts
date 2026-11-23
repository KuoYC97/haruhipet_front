import { ComponentFixture, TestBed } from '@angular/core/testing';
import { print } from 'graphql';
import { HomevisitQueryComponent } from './homevisitquery.component';
import { ActivatedRoute, Router } from '@angular/router';
import { of } from 'rxjs';
import { TabService } from '../../../core/services/tab/tab.service';
import { ApolloTestingController, ApolloTestingModule } from 'apollo-angular/testing';
import { TranslateModule } from '@ngx-translate/core';

describe('HomevisitQueryComponent', () => {
  let component: HomevisitQueryComponent;
  let fixture: ComponentFixture<HomevisitQueryComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HomevisitQueryComponent, TranslateModule.forRoot(), ApolloTestingModule],
      providers: [
        {
          provide: ActivatedRoute,
          useValue: {
            params: of({}),
            queryParams: of({}),
          },
        },
        {
          provide: Router,
          useValue: {
            url: '/homevisit/query',
            navigate: jest.fn(),
          },
        },
        {
          provide: TabService,
          useValue: {
            openedTabs: jest.fn().mockReturnValue([]),
            addTab: jest.fn(),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(HomevisitQueryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('應該成功建立', () => {
    expect(component).toBeTruthy();
  });

  it('Grid 欄位依規格書 D-1：狀態、距離下限、距離上限、單趟費用', () => {
    expect(component.colDefs.map((c) => c.field)).toEqual(['status', 'kmMin', 'kmMax', 'fee']);
    expect(component.colDefs[1].sort).toBe('asc');
  });

  it('查詢含停用、不帶關鍵字，排序欄位直接送給後端', () => {
    const apollo = TestBed.inject(ApolloTestingController);
    component
      .pageFetcher()?.({ page: 0, size: 100, sort: { colId: 'fee', direction: 'desc' } })
      .subscribe();

    const op = apollo.expectOne(component['listConfig'].query);
    expect(op.operation.variables).toEqual({
      includeInactive: true,
      page: 0,
      size: 100,
      sort: { field: 'fee', direction: 'DESC' },
    });
    op.flush({ data: { homevisits: { __typename: 'HomevisitPage', total: 0, items: [] } } });
    apollo.verify();
  });

  it('查詢宣告並傳入該模組的參數，並取回 homevisits 的欄位', () => {
    // print 對長參數列會換行並省略逗號，比對時忽略空白與逗號
    const text = print(component['listConfig'].query).replace(/[\s,]/g, '');

    expect(text).toContain('$includeInactive:Boolean!=false$filters:[ListFilter!]$sort:ListSort$page:Int!$size:Int!');
    expect(text).toContain(
      'homevisits(includeInactive:$includeInactivefilters:$filterssort:$sortpage:$pagesize:$size)',
    );
    expect(text).toContain('items{pkkmMinkmMaxfeestatus}');
  });
});
