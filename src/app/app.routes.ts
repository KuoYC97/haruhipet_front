import { Routes } from '@angular/router';
import { LoginComponent } from './pages/login/login.component';
import { MainComponent } from './pages/main/main.component';
import { loginGuard } from './core/guards/login.guard';

export const routes: Routes = [
  { path: 'login', component: LoginComponent },
  {
    path: '',
    component: MainComponent,
    canActivate: [loginGuard],
    children: [
      { path: '', redirectTo: 'main', pathMatch: 'full' },
      {
        path: 'main',
        loadComponent: () => import('./pages/main/home/home.component').then((m) => m.HomeComponent),
      },
      {
        path: 'admin/query',
        loadComponent: () => import('./pages/admin/query/adminquery.component').then((m) => m.AdminQueryComponent),
      },
      {
        path: 'admin/:pk',
        loadComponent: () => import('./pages/admin/edit/adminedit.component').then((m) => m.AdminEditComponent),
      },
      {
        path: 'member/query',
        loadComponent: () => import('./pages/member/query/memberquery.component').then((m) => m.MemberQueryComponent),
      },
      {
        path: 'member/:pk',
        loadComponent: () => import('./pages/member/edit/memberedit.component').then((m) => m.MemberEditComponent),
      },
      {
        path: 'pet/query',
        loadComponent: () => import('./pages/pet/query/petquery.component').then((m) => m.PetQueryComponent),
      },
      {
        path: 'pet/:pk',
        loadComponent: () => import('./pages/pet/edit/petedit.component').then((m) => m.PetEditComponent),
      },
      {
        path: 'code/query',
        loadComponent: () => import('./pages/code/query/codequery.component').then((m) => m.CodeQueryComponent),
      },
      {
        path: 'code/:pk',
        loadComponent: () => import('./pages/code/edit/codeedit.component').then((m) => m.CodeEditComponent),
      },
      {
        path: 'species/query',
        loadComponent: () =>
          import('./pages/species/query/speciesquery.component').then((m) => m.SpeciesQueryComponent),
      },
      {
        path: 'species/:pk',
        loadComponent: () => import('./pages/species/edit/speciesedit.component').then((m) => m.SpeciesEditComponent),
      },
      {
        path: 'extrasvc/query',
        loadComponent: () =>
          import('./pages/extrasvc/query/extrasvcquery.component').then((m) => m.ExtrasvcQueryComponent),
      },
      {
        path: 'extrasvc/:pk',
        loadComponent: () =>
          import('./pages/extrasvc/edit/extrasvcedit.component').then((m) => m.ExtrasvcEditComponent),
      },
      {
        path: 'test/query',
        loadComponent: () => import('./pages/test/test.component').then((m) => m.TestComponent),
      },
      {
        path: 'basicsvc/query',
        loadComponent: () =>
          import('./pages/basicsvc/query/basicsvcquery.component').then((m) => m.BasicsvcQueryComponent),
      },
      {
        path: 'basicsvc/:pk',
        loadComponent: () =>
          import('./pages/basicsvc/edit/basicsvcedit.component').then((m) => m.BasicsvcEditComponent),
      },
      {
        path: 'homevisit/query',
        loadComponent: () =>
          import('./pages/homevisit/query/homevisitquery.component').then((m) => m.HomevisitQueryComponent),
      },
      {
        path: 'homevisit/:pk',
        loadComponent: () =>
          import('./pages/homevisit/edit/homevisitedit.component').then((m) => m.HomevisitEditComponent),
      },
      {
        path: 'menu/query',
        loadComponent: () => import('./pages/menu/query/menuquery.component').then((m) => m.MenuQueryComponent),
      },
      {
        path: 'menu/:pk',
        loadComponent: () => import('./pages/menu/edit/menuedit.component').then((m) => m.MenuEditComponent),
      },
      {
        path: 'style/query',
        loadComponent: () => import('./pages/style/query/stylequery.component').then((m) => m.StyleQueryComponent),
      },
      {
        path: 'style/:pk',
        loadComponent: () => import('./pages/style/edit/styleedit.component').then((m) => m.StyleEditComponent),
      },
      {
        path: 'appointment/query',
        loadComponent: () =>
          import('./pages/appointment/query/appointmentquery.component').then((m) => m.AppointmentQueryComponent),
      },
      {
        path: 'appointment/:pk',
        loadComponent: () =>
          import('./pages/appointment/edit/appointmentedit.component').then((m) => m.AppointmentEditComponent),
      },
      {
        path: 'svcorder/query',
        loadComponent: () =>
          import('./pages/svcorder/query/svcorderquery.component').then((m) => m.SvcorderQueryComponent),
      },
      {
        path: 'svcorder/:pk',
        loadComponent: () =>
          import('./pages/svcorder/edit/svcorderedit.component').then((m) => m.SvcorderEditComponent),
      },
    ],
  },
  { path: '**', redirectTo: 'login' },
];
