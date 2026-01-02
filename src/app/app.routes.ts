import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full'
  },
  {
    path: 'login',
    loadComponent: () => import('./pages/login/login.component').then(m => m.LoginComponent)
  },
  {
    path: 'blog-posts',
    loadComponent: () => import('./pages/blog-post-list/blog-post-list.component').then(m => m.BlogPostListComponent),
    canActivate: [authGuard]
  },
  {
    path: 'blog-posts/:id',
    loadComponent: () => import('./pages/blog-detail/blog-detail.component').then(m => m.BlogDetailComponent),
    canActivate: [authGuard]
  }
];
