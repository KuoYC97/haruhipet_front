import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ExtrasvcQueryComponent } from './extrasvcquery.component';
import { ActivatedRoute, Router } from '@angular/router';
import { of } from 'rxjs';
import { TabService } from '../../../core/services/tab/tab.service';
import { ApolloTestingController, ApolloTestingModule } from 'apollo-angular/testing';
import { EXTRASVCS_QUERY } from '../../../models/extrasvc.graphql';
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

    const op = apollo.expectOne(EXTRASVCS_QUERY);
    expect(op.operation.variables).toEqual({
      includeInactive: true,
      page: 0,
      size: 100,
      sort: { field: 'species.name', direction: 'ASC' },
    });
    op.flush({ data: { extrasvcs: { __typename: 'ExtrasvcPage', total: 0, items: [] } } });
    apollo.verify();
  });
});
