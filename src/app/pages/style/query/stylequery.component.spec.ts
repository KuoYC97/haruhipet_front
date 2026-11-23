import { ComponentFixture, TestBed } from '@angular/core/testing';
import { print } from 'graphql';
import { StyleQueryComponent } from './stylequery.component';
import { ActivatedRoute, Router } from '@angular/router';
import { of } from 'rxjs';
import { TabService } from '../../../core/services/tab/tab.service';
import { ApolloTestingController, ApolloTestingModule } from 'apollo-angular/testing';
import { TranslateModule } from '@ngx-translate/core';

describe('StyleQueryComponent', () => {
  let component: StyleQueryComponent;
  let fixture: ComponentFixture<StyleQueryComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StyleQueryComponent, TranslateModule.forRoot(), ApolloTestingModule],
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
            url: '/style/query',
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

    fixture = TestBed.createComponent(StyleQueryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('應該成功建立', () => {
    expect(component).toBeTruthy();
  });

  it('Grid 欄位依規格書 D-1：狀態、適用種類、排序、部位名稱、選取方式', () => {
    expect(component.colDefs.map((c) => c.field)).toEqual(['status', 'species.name', 'seq', 'name', 'isMulti']);
  });

  it('查詢含停用，不帶排序時由後端套用預設排序（適用種類、再依排序值）', () => {
    expect(component.colDefs.filter((c) => c.sort)).toEqual([]);

    const apollo = TestBed.inject(ApolloTestingController);
    component.pageFetcher()?.({ page: 0, size: 100, sort: null }).subscribe();
    const op = apollo.expectOne(component['listConfig'].query);
    expect(op.operation.variables).toEqual({ includeInactive: true, page: 0, size: 100, sort: null });
    op.flush({ data: { styles: { __typename: 'StylePage', total: 0, items: [] } } });
    apollo.verify();
  });

  it('選取方式格式化：Y→複選、N→單選', () => {
    const col = component.colDefs.find((c) => c.field === 'isMulti');
    const format = col?.valueFormatter as (p: { value: string }) => string;

    expect(format({ value: 'Y' })).toBe('複選');
    expect(format({ value: 'N' })).toBe('單選');
  });

  it('查詢宣告並傳入該模組的參數，並取回 styles 的欄位', () => {
    // print 對長參數列會換行並省略逗號，比對時忽略空白與逗號
    const text = print(component['listConfig'].query).replace(/[\s,]/g, '');

    expect(text).toContain(
      '$keyword:String$includeInactive:Boolean!=false$filters:[ListFilter!]$sort:ListSort$page:Int!$size:Int!',
    );
    expect(text).toContain(
      'styles(keyword:$keywordincludeInactive:$includeInactivefilters:$filterssort:$sortpage:$pagesize:$size)',
    );
    expect(text).toContain('items{pkspeciesUidnameisMultiseqstatusspecies{pkname}}');
  });
});
