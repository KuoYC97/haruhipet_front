import { bootstrapApplication } from '@angular/platform-browser';
import { AppComponent } from './app/app.component';
import { appConfig } from './app/app.config';
import { AllCommunityModule, ModuleRegistry } from 'ag-grid-community';

bootstrapApplication(AppComponent, appConfig)
  .catch((err) => console.error(err));

ModuleRegistry.registerModules([AllCommunityModule]);
