import { Routes } from '@angular/router';

import { Landing } from './features/landing/landing';
import { Login } from './features/auth/login/login';
import { Register } from './features/auth/register/register';
import { Dashboard } from './features/dashboard/dashboard';
import { TaskDetail } from './features/tasks/task-detail/task-detail';
import { MyAccount } from './features/account/my-account/my-account';
import { ServiceUnavailable } from './features/service-unavailable/service-unavailable';

import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';

export const routes: Routes = [
  {
    path: '',
    component: Landing,
  },

  {
    path: 'login',
    component: Login,
    canActivate: [guestGuard],
  },

  {
    path: 'register',
    component: Register,
    canActivate: [guestGuard],
  },

  {
    path: 'dashboard',
    component: Dashboard,
    canActivate: [authGuard],
  },

  {
    path: 'dashboard/tasks/:taskId',
    component: TaskDetail,
    canActivate: [authGuard],
  },

  {
    path: 'my-account',
    component: MyAccount,
    canActivate: [authGuard],
  },
  {
    path: 'service-indisponible',
    component: ServiceUnavailable,
  },
  {
    path: '**',
    redirectTo: '',
  },
];
