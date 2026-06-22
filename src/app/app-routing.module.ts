import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { HashLocationStrategy, LocationStrategy } from '@angular/common';
import { AuthGuard } from './core/guards/auth.guard';
import { NoAuthGuard } from './core/guards/no-auth.guard';

const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'sign-in' },
  {
    path: 'sign-in',
    canActivate: [NoAuthGuard],
    loadChildren: () =>
      import('./features/sign-in/sign-in.module').then(m => m.SignInModule)
  },
  {
    path: 'dashboard',
    canActivate: [AuthGuard],
    loadChildren: () =>
      import('./features/dashboard/dashboard.module').then(m => m.DashboardModule)
  },
  { path: '**', redirectTo: 'sign-in' }
];

/**
 * HashLocationStrategy (routes after a `#`, e.g. `index.html#/dashboard`)
 * instead of the default PathLocationStrategy (`pushState`). The packaged
 * Electron build loads index.html straight off disk via a `file://` URL
 * with no server to fall back unknown paths to index.html, so every route
 * must resolve to that one physical file regardless of which route is
 * active. This works identically when served over plain HTTP for the web
 * build, so there's no need to branch behavior between the two targets.
 */
@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule],
  providers: [{ provide: LocationStrategy, useClass: HashLocationStrategy }]
})
export class AppRoutingModule {}
