import { Routes } from '@angular/router';
import { loadRemoteModule } from '@angular-architects/native-federation';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./home/home').then(m => m.Home),
    pathMatch: 'full',
  },
  {
    path: 'header',
    loadComponent: () =>
      loadRemoteModule('reactMfe1', './HeaderElement')
        .then(() => import('./header-wrapper/header-wrapper'))
        .then(m => m.HeaderWrapper),
  },
  {
    path: 'dashboard',
    loadComponent: () =>
      loadRemoteModule('reactMfe2', './DashboardElement')
        .then(() => import('./dashboard-wrapper/dashboard-wrapper'))
        .then(m => m.DashboardWrapper),
  },
  { path: '**', redirectTo: '' },
];
