import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { MatDialogModule } from '@angular/material/dialog';
import { EditBarComponent } from '../../../shared/edit/edit-bar/edit-bar';
import { FormFieldComponent } from '../../../shared/edit/forms/form-field/form-field';
import { InputNumberComponent } from '../../../shared/edit/forms/inputs/input-number/input-number';
import { LayoutComponent } from '../../../shared/layout/layout';
import { EditSuper } from '../../../core/super/edit/edit-super';
import { HomevisitEntity, homevisitFormGroup } from '../../../models/homevisit.model';

@Component({
  selector: 'app-homevisitedit',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    FormFieldComponent,
    EditBarComponent,
    InputNumberComponent,
    MatDialogModule,
    LayoutComponent,
  ],
  templateUrl: './homevisitedit.component.html',
  styleUrl: './homevisitedit.component.scss',
})
export class HomevisitEditComponent extends EditSuper<HomevisitEntity> {
  protected override titleField: keyof HomevisitEntity = 'kmMax';
  protected override statusSubject = '此費率';

  form = homevisitFormGroup(this.fb);
}
