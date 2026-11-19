import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SpeciesEditComponent } from './speciesedit.component';
import { ActivatedRoute, Router } from '@angular/router';
import { of } from 'rxjs';
import { ApiService } from '../../../core/services/api/api.service';
import { TabService } from '../../../core/services/tab/tab.service';
import { MatDialogModule } from '@angular/material/dialog';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { TranslateModule } from '@ngx-translate/core';
import { SpeciesEntity } from '../../../models/species.model';

const stored: SpeciesEntity = {
  pk: 'sp-d',
  speciesId: 'D',
  name: '狗',
  status: 'ACTIVE',
  sizes: [],
  varieties: [],
  coats: [],
  ver: 0,
};

describe('SpeciesEditComponent', () => {
  let fixture: ComponentFixture<SpeciesEditComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SpeciesEditComponent, MatDialogModule, NoopAnimationsModule, TranslateModule.forRoot()],
      providers: [
        {
          provide: ActivatedRoute,
          useValue: { params: of({ pk: 'sp-d' }), queryParams: of({ mode: 'm' }) },
        },
        { provide: Router, useValue: { url: '/species/sp-d', navigate: jest.fn() } },
        {
          provide: ApiService,
          useValue: {
            get: jest.fn().mockReturnValue(of(stored)),
            post: jest.fn().mockReturnValue(of({})),
            postText: jest.fn().mockReturnValue(of('')),
          },
        },
        {
          provide: TabService,
          useValue: {
            openedTabs: jest.fn().mockReturnValue([]),
            addTab: jest.fn(),
            updateTab: jest.fn(),
            closeTab: jest.fn(),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(SpeciesEditComponent);
    fixture.detectChanges();
  });

  it('編輯模式 (m) 下種類代碼可修改（species.md C-2）', () => {
    const input: HTMLInputElement | null = fixture.nativeElement.querySelector('input[formControlName="speciesId"]');

    expect(input?.value).toBe('D');
    expect(input?.readOnly).toBe(false);
  });

  describe('建議毛質下拉（species.md C-7、C-8）', () => {
    function withCoats() {
      const component = fixture.componentInstance;
      component.coats.push(component.createCoatGroup({ pk: 'coat-on', name: '短毛', status: 'ACTIVE' }));
      component.coats.push(component.createCoatGroup({ pk: 'coat-off', name: '捲毛', status: 'INACTIVE' }));
      component.coats.push(component.createCoatGroup({ name: '未存檔', status: 'ACTIVE' }));
      return component;
    }

    it('只列已存檔且啟用的毛質', () => {
      const component = withCoats();

      expect(component.coatOptions()).toEqual([{ label: '短毛', value: 'coat-on' }]);
    });

    it('編輯的品種原本設定的毛質已停用時，保留並標示（停用），不會顯示空白', () => {
      const component = withCoats();
      component['openVarietyDlgBase'] = jest.fn().mockReturnValue(of(null));

      component.openVarietyDlg({ pk: 'v1', name: '貴賓', coattypeUid: 'coat-off', status: 'ACTIVE' });

      expect(component.coatOptions()).toEqual([
        { label: '短毛', value: 'coat-on' },
        { label: '捲毛（停用）', value: 'coat-off' },
      ]);
    });

    it('新增品種時不列停用的毛質', () => {
      const component = withCoats();
      component['openVarietyDlgBase'] = jest.fn().mockReturnValue(of(null));

      component.openVarietyDlg();

      expect(component.coatOptions().map((o) => o.value)).toEqual(['coat-on']);
    });
  });
});
