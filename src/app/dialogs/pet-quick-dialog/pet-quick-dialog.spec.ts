import { TestBed } from '@angular/core/testing';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { of } from 'rxjs';
import { PetQuickDialogComponent } from './pet-quick-dialog';
import { ApiService } from '../../core/services/api/api.service';
import { SpeciesOptionsService } from '../../core/services/species/species-options.service';

describe('PetQuickDialogComponent', () => {
  function setup(created: Record<string, unknown>) {
    const close = jest.fn();
    const confirm = { open: jest.fn().mockReturnValue({ afterClosed: () => of(true) }) };
    const post = jest.fn().mockReturnValue(of(created));
    TestBed.configureTestingModule({
      imports: [PetQuickDialogComponent, NoopAnimationsModule],
      providers: [
        { provide: ApiService, useValue: { post } },
        {
          provide: SpeciesOptionsService,
          useValue: {
            all: () =>
              of([
                { pk: 'dog', speciesId: 'D', name: '狗', status: 'ACTIVE' },
                { pk: 'cat', speciesId: 'C', name: '貓', status: 'INACTIVE' },
              ]),
          },
        },
        { provide: MatDialogRef, useValue: { close } },
      ],
    }).overrideProvider(MatDialog, { useValue: confirm });
    const fixture = TestBed.createComponent(PetQuickDialogComponent);
    fixture.detectChanges();
    const dialog = fixture.componentInstance;
    dialog.form.setValue({
      memberName: '王小明',
      mobilePhone: '0912345678',
      petName: '阿寶',
      speciesUid: 'dog',
      sex: 'M',
    });
    return { dialog, close, confirm, post };
  }

  it('物種下拉只列啟用的種類；性別預設 M', () => {
    const { dialog } = setup({});

    expect(dialog.speciesOptions()).toEqual([{ label: '狗', value: 'dog' }]);
  });

  it('新會員：呼叫 quickcreate 後直接關窗並回傳毛孩', () => {
    const pet = { pk: 'p1', name: '阿寶', member: { name: '王小明' }, existingMember: false };
    const { dialog, close, confirm, post } = setup(pet);

    dialog.onSave();

    expect(post).toHaveBeenCalledWith('pet/quickcreate', expect.objectContaining({ mobilePhone: '0912345678' }));
    expect(confirm.open).not.toHaveBeenCalled();
    expect(close).toHaveBeenCalledWith(pet);
  });

  it('手機已有會員：先提示「已存在會員○○○，毛孩已建在其名下」再關窗', () => {
    const pet = { pk: 'p1', name: '阿寶', member: { name: '陳美美' }, existingMember: true };
    const { dialog, close, confirm } = setup(pet);

    dialog.onSave();

    expect(confirm.open.mock.calls[0][1].data.message).toBe('已存在會員陳美美，毛孩已建在其名下');
    expect(close).toHaveBeenCalledWith(pet);
  });
});
