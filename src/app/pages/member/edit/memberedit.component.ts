import { Component, OnInit, computed, inject } from '@angular/core';
import { ReactiveFormsModule, Validators, FormArray } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { MatRadioModule } from '@angular/material/radio';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatDialogModule } from '@angular/material/dialog';
import { EditBarComponent } from '../../../shared/edit/edit-bar/edit-bar';
import { FormFieldComponent } from '../../../shared/edit/forms/form-field/form-field';
import { LayoutComponent } from '../../../shared/layout/layout';
import { EditSuper } from '../../../core/super/edit/edit-super';
import { MemberEmrEntity, MemberEntity, memberFormGroup } from '../../../models/member.model';
import { InputDateComponent } from '../../../shared/edit/forms/inputs/input-date/input-date';
import { InputNumberComponent } from '../../../shared/edit/forms/inputs/input-number/input-number';
import { MatTabsModule } from '@angular/material/tabs';
import { EditGridComponent } from '../../../shared/edit/edit-grid/edit-grid';
import { EditDialogComponent } from '../../../shared/edit/edit-dialog/edit-dialog';
import { ColDef, ValueFormatterParams } from 'ag-grid-community';
import { Apollo } from 'apollo-angular';
import { graphQlList, graphQlPageFetcher, serverSortableColDefs } from '../../../core/services/graphql/graphql-page';
import { PetEntity } from '../../../models/pet.model';
import { SvcorderRow, formatDate, svcorderHistoryArgs, svcorderStatusLabel } from '../../../models/svcorder.model';
import { formatAmount } from '../../../shared/pipes/amount/amount';
import { QueryGridComponent } from '../../../shared/query/query-grid/query-grid';
import { InputTextareaComponent } from '../../../shared/edit/forms/inputs/input-textarea/input-textarea';

@Component({
  selector: 'app-memberedit',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatRadioModule,
    MatCheckboxModule,
    FormFieldComponent,
    MatSlideToggleModule,
    EditBarComponent,
    MatDialogModule,
    LayoutComponent,
    InputDateComponent,
    InputNumberComponent,
    InputTextareaComponent,
    MatTabsModule,
    EditGridComponent,
    EditDialogComponent,
    QueryGridComponent,
  ],
  templateUrl: './memberedit.component.html',
  styleUrl: './memberedit.component.scss',
})
export class MemberEditComponent extends EditSuper<MemberEntity> implements OnInit {
  form = memberFormGroup(this.fb);

  protected override statusSubject = '此會員';

  override dialogForm = this.fb.group({
    pk: [null],
    name: [null, Validators.required],
    mobilePhone: [null, Validators.required],
  });

  colDefs: ColDef[] = [
    { field: 'name', headerName: '聯絡人姓名' },
    { field: 'mobilePhone', headerName: '聯絡人手機' },
  ];

  private apollo = inject(Apollo);

  /** 唯讀頁籤查詢的會員；新增模式不查詢（C-5）。字串相同時不重新通知，切換檢視／編輯模式不會重查 */
  private historyPk = computed(() => (this.mode() === 'a' ? null : this.pk()));

  /** 毛孩列表（GraphQL `pets`）。參數規則見後端 repo `docs/contracts/api-conventions.md` §5「列表查詢」。 */
  private petListConfig = graphQlList({
    field: 'pets',
    fields: 'pk petId name status sex species { pk name } variety { pk name }',
    sortable: ['status', 'petId', 'name', 'species.name', 'variety.name', 'sex', 'member.name'],
    params: { keyword: 'String', includeInactive: 'Boolean! = false' },
  });

  /** 「毛孩」頁籤：本會員名下毛孩，含停用（C-8），預設依毛孩編號 */
  petFetcher = computed(() => {
    const pk = this.historyPk();
    return pk
      ? graphQlPageFetcher<PetEntity>(this.apollo, this.petListConfig, {
          includeInactive: true,
          filters: [{ field: 'memberUid', op: 'EQ', value: pk }],
        })
      : undefined;
  });

  petColDefs = serverSortableColDefs<PetEntity>(
    [
      {
        field: 'status',
        headerName: '狀態',
        valueFormatter: (p: ValueFormatterParams<PetEntity, string>) => (p.value === 'ACTIVE' ? '啟用' : '停用'),
      },
      { field: 'petId', headerName: '毛孩編號', sort: 'asc' },
      { field: 'name', headerName: '毛孩名稱' },
      { field: 'species.name', headerName: '物種' },
      { field: 'variety.name', headerName: '品種' },
      {
        field: 'sex',
        headerName: '性別',
        valueFormatter: (p: ValueFormatterParams<PetEntity, string>) =>
          p.value === 'M' ? '男生' : p.value === 'F' ? '女生' : (p.value ?? ''),
      },
    ],
    this.petListConfig.sortable,
  );

  /** 服務訂單列表（GraphQL `svcorders`）。參數規則見後端 repo `docs/contracts/api-conventions.md` §5「列表查詢」。 */
  private orderListConfig = graphQlList({
    field: 'svcorders',
    fields:
      'pk svcorderId orderDate status notifyTime totalAmount createTime isNew payMethod appointment { pk appointmentId } pet { pk name } member { pk name }',
    sortable: [
      'status',
      'orderDate',
      'createTime',
      'svcorderId',
      'totalAmount',
      'appointment.appointmentId',
      'pet.name',
    ],
  });

  /** 「消費紀錄」頁籤：本會員的訂單，不含取消（C-7），預設依服務日期由新到舊 */
  orderFetcher = computed(() => {
    const pk = this.historyPk();
    return pk
      ? graphQlPageFetcher<SvcorderRow>(this.apollo, this.orderListConfig, svcorderHistoryArgs('memberUid', pk))
      : undefined;
  });

  orderColDefs = serverSortableColDefs<SvcorderRow>(
    [
      {
        field: 'status',
        headerName: '狀態',
        valueFormatter: (p: ValueFormatterParams<SvcorderRow>) =>
          svcorderStatusLabel(p.data?.status, p.data?.notifyTime),
      },
      {
        field: 'orderDate',
        headerName: '服務日期',
        sort: 'desc',
        valueFormatter: (p: ValueFormatterParams<SvcorderRow, string>) => formatDate(p.value),
      },
      { field: 'svcorderId', headerName: '訂單編號' },
      { field: 'pet.name', headerName: '毛孩' },
      {
        field: 'totalAmount',
        headerName: '應收總額',
        type: 'rightAligned',
        valueFormatter: (p: ValueFormatterParams<SvcorderRow, number>) => formatAmount(p.value),
      },
    ],
    this.orderListConfig.sortable,
  );

  /** C-6：雙擊開啟毛孩編輯頁（檢視模式） */
  openPet(row: PetEntity) {
    if (row.pk) this.tabService.openEditTab(`/pet/${row.pk}`, `毛孩資料(${row.name})`);
  }

  /** C-6：雙擊開啟訂單編輯頁（檢視模式） */
  openOrder(row: SvcorderRow) {
    this.tabService.openEditTab(`/svcorder/${row.pk}`, `訂單查詢(${row.svcorderId})`);
  }

  get emrs(): FormArray {
    return this.form.get('emrs') as FormArray;
  }

  override onSave(): void {
    const identityNoErrors = this.form.get('identityNo')?.errors;
    if (identityNoErrors?.['minlength'] || identityNoErrors?.['maxlength']) {
      this.showConfirm('身分證字數不正確', false);
      return;
    }
    super.onSave();
  }

  protected override setFormData(res: MemberEntity) {
    this.emrs.clear();
    if (res && res.emrs) {
      res.emrs.forEach((item: MemberEmrEntity) => {
        this.emrs.push(
          this.fb.group({
            pk: [item.pk],
            name: [item.name, Validators.required],
            mobilePhone: [item.mobilePhone, Validators.required],
          }),
        );
      });
    }
    super.setFormData(res);
  }

  createEmrMemberGroup = (item: Partial<MemberEmrEntity> = {}) => {
    return this.fb.group({
      pk: [item.pk || null],
      name: [item.name || '', Validators.required],
      mobilePhone: [item.mobilePhone || '', Validators.required],
    });
  };
}
