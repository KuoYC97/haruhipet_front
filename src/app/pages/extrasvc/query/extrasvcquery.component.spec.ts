import { ComponentFixture, TestBed } from '@angular/core/testing';
import { print } from 'graphql';
import { ExtrasvcQueryComponent } from './extrasvcquery.component';
import { ActivatedRoute, Router } from '@angular/router';
import { of } from 'rxjs';
import { TabService } from '../../../core/services/tab/tab.service';
import { ApolloTestingController, ApolloTestingModule } from 'apollo-angular/testing';
import { TranslateModule } from '@ngx-translate/core';

describe('ExtrasvcQueryComponent', () => {
  let component: ExtrasvcQueryComponent;
  let fixture: ComponentFixture<ExtrasvcQueryComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ExtrasvcQueryComponent, TranslateModule.forRoot(), ApolloTestingModule],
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
            url: '/extrasvc/query',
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

    fixture = TestBed.createComponent(ExtrasvcQueryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('應該成功建立', () => {
    expect(component).toBeTruthy();
  });

  it('Grid 欄位依規格書 D-1：狀態、服務編號、服務名稱、適用種類', () => {
    expect(component.colDefs.map((c) => c.field)).toEqual(['status', 'extrasvcId', 'name', 'species.name']);
    expect(component.colDefs[1].sort).toBe('asc');
  });

  it('查詢含停用、不帶關鍵字，排序欄位直接送給後端', () => {
    const apollo = TestBed.inject(ApolloTestingController);
    component
      .pageFetcher()?.({ page: 0, size: 100, sort: { colId: 'species.name', direction: 'asc' } })
      .subscribe();

    const op = apollo.expectOne(component['listConfig'].query);
    expect(op.operation.variables).toEqual({
      includeInactive: true,
      page: 0,
      size: 100,
      sort: { field: 'species.name', direction: 'ASC' },
    });
    op.flush({ data: { extrasvcs: { __typename: 'ExtrasvcPage', total: 0, items: [] } } });
    apollo.verify();
  });

  it('查詢宣告並傳入該模組的參數，並取回 extrasvcs 的欄位', () => {
    // print 對長參數列會換行並省略逗號，比對時忽略空白與逗號
    const text = print(component['listConfig'].query).replace(/[\s,]/g, '');

    expect(text).toContain(
      '$keyword:String$includeInactive:Boolean!=false$filters:[ListFilter!]$sort:ListSort$page:Int!$size:Int!',
    );
    expect(text).toContain(
      'extrasvcs(keyword:$keywordincludeInactive:$includeInactivefilters:$filterssort:$sortpage:$pagesize:$size)',
    );
    expect(text).toContain('items{pkextrasvcIdnamespeciesUidstatusspecies{pkname}}');
  });
});
