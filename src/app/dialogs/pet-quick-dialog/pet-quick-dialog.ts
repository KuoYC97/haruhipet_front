import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { finalize, map, of, switchMap } from 'rxjs';
import { ApiService } from '../../core/services/api/api.service';
import { PetEntity } from '../../models/pet.model';
import { ConfirmDialogComponent } from '../../shared/edit/confirm-dialog/confirm-dialog';
import { FormFieldComponent } from '../../shared/edit/forms/form-field/form-field';
import { InputNumberComponent } from '../../shared/edit/forms/inputs/input-number/input-number';
import { InputRadioComponent, RadioOption } from '../../shared/edit/forms/inputs/input-radio/input-radio';
import { InputSelectComponent, SelectOption } from '../../shared/edit/forms/inputs/input-select/input-select';
import { SpeciesOptionsService } from '../../core/services/species/species-options.service';

/** `POST /pet/quickcreate` 回傳：新建的毛孩（含飼主），沿用既有會員時 existingMember 為 true */
export type QuickCreatedPet = PetEntity & { existingMember?: boolean };

/**
 * 毛孩快速建檔視窗 (Pet Quick Dialog Component)
 *
 * 新客人來電時一次建立會員與毛孩：填飼主姓名、手機、毛孩名稱、物種、性別，存檔呼叫 `POST /pet/quickcreate`。
 * 手機已有會員使用時後端沿用該會員（`existingMember: true`），本視窗提示「已存在會員○○○，毛孩已建在其名下」後關閉。
 * 存檔成功回傳新建的毛孩（含 `member`）；取消或右上角關閉回傳 `undefined`；存檔失敗留在視窗。
 *
 * 物種選項：GraphQL `speciesOptions` 過濾 `status='ACTIVE'`。
 *
 * @example
 * ```typescript
 * this.dialog
 *   .open(PetQuickDialogComponent, { width: '560px', panelClass: 'k-dialog-panel' })
 *   .afterClosed()
 *   .subscribe((pet?: QuickCreatedPet) => {
 *     if (pet) this.form.patchValue({ pet, petUid: pet.pk });
 *   });
 * ```
 */
@Component({
  selector: 'app-pet-quick-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    FormFieldComponent,
    InputNumberComponent,
    InputRadioComponent,
    InputSelectComponent,
  ],
  template: `
    <h2 mat-dialog-title>
      <span class="title-label">快速建檔</span>
      <button mat-icon-button (click)="onClose()" title="關閉"><mat-icon>close</mat-icon></button>
    </h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="dialog-content">
        <app-form-field title="飼主姓名" [width]="100" [titleWidth]="90" [required]="true">
          <input type="text" class="k-input" maxlength="20" formControlName="memberName" />
        </app-form-field>
        <app-form-field title="飼主手機" [width]="100" [titleWidth]="90" [required]="true">
          <app-input-number mode="tel" [maxLength]="10" formControlName="mobilePhone"></app-input-number>
        </app-form-field>
        <app-form-field title="毛孩名稱" [width]="100" [titleWidth]="90" [required]="true">
          <input type="text" class="k-input" maxlength="48" formControlName="petName" />
        </app-form-field>
        <app-form-field title="物種" [width]="100" [titleWidth]="90" [required]="true">
          <app-input-select [options]="speciesOptions()" formControlName="speciesUid"></app-input-select>
        </app-form-field>
        <app-form-field title="性別" [width]="100" [titleWidth]="90" [required]="true">
          <app-input-radio [options]="sexOptions" [itemWidth]="30" formControlName="sex"></app-input-radio>
        </app-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button (click)="onClose()">取消</button>
      <button mat-flat-button color="primary" [disabled]="form.invalid || isSubmitting()" (click)="onSave()">
        儲存
      </button>
    </mat-dialog-actions>
  `,
  styles: [
    `
      h2 {
        display: flex;
        align-items: center;
        justify-content: space-between;
        background-color: #e5e7eb;
        padding: 6px 8px 6px 24px;
        margin-bottom: 20px;

        .title-label {
          flex: 1;
        }
      }

      .dialog-content {
        display: flex;
        flex-wrap: wrap;
      }

      mat-dialog-actions {
        gap: 8px;

        button {
          width: 80px;
          border-radius: 12px;
        }
      }
    `,
  ],
})
export class PetQuickDialogComponent implements OnInit {
  private speciesSource = inject(SpeciesOptionsService);
  private dialogRef = inject(MatDialogRef<PetQuickDialogComponent>);
  private dialog = inject(MatDialog);
  private apiService = inject(ApiService);
  private destroyRef = inject(DestroyRef);

  form = inject(FormBuilder).group({
    memberName: [null as string | null, Validators.required],
    mobilePhone: [null as string | null, Validators.required],
    petName: [null as string | null, Validators.required],
    speciesUid: [null as string | null, Validators.required],
    sex: ['M', Validators.required],
  });

  sexOptions: RadioOption[] = [
    { label: '男生', value: 'M' },
    { label: '女生', value: 'F' },
  ];
  speciesOptions = signal<SelectOption[]>([]);
  isSubmitting = signal(false);

  ngOnInit(): void {
    this.speciesSource
      .all()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) =>
          this.speciesOptions.set(
            (res ?? []).filter((s) => s.status === 'ACTIVE').map((s) => ({ label: s.name, value: s.pk })),
          ),
        error: (err) => console.error('Species list error:', err),
      });
  }

  onSave(): void {
    if (this.form.invalid || this.isSubmitting()) return;
    this.isSubmitting.set(true);

    this.apiService
      .post<QuickCreatedPet>('pet/quickcreate', this.form.getRawValue())
      .pipe(
        switchMap((pet) => (pet.existingMember ? this.notifyExistingMember(pet) : of(pet))),
        finalize(() => this.isSubmitting.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (pet) => this.dialogRef.close(pet),
        error: (err) => console.error('Pet quick create error:', err),
      });
  }

  onClose(): void {
    this.dialogRef.close();
  }

  /** C-4：手機已有會員時提示毛孩建在該會員名下，關閉提示後再回傳 */
  private notifyExistingMember(pet: QuickCreatedPet) {
    const message = `已存在會員${pet.member?.name ?? ''}，毛孩已建在其名下`;
    const ref = this.dialog.open(ConfirmDialogComponent, { data: { message, showCancel: false } });
    return ref.afterClosed().pipe(map(() => pet));
  }
}
