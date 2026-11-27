import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink, Router } from '@angular/router';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { usePageTitle } from '@app/core/page-title';
import { AuthService } from '@app/core/services/auth.service';
import { UiService } from '@app/core/services/ui.service';
import { IconComponent } from '@app/components/ui/icon-base.component';
import { AuthShellComponent } from '@app/components/layout/auth-shell.component';

@Component({
  selector: 'app-register-page',
  standalone: true,
  imports: [FormsModule, RouterLink, TranslocoModule, IconComponent, AuthShellComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-auth-shell *transloco="let t" [title]="t('auth.registerTitle')" [subtitle]="t('auth.registerSubtitle')">
      <form (ngSubmit)="handleSubmit()" class="space-y-5">
        <div>
          <label class="mb-2 block text-sm font-medium text-heading">{{ t('auth.name') }}</label>
          <div class="relative">
            <span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
              <app-icon name="building" [size]="18" />
            </span>
            <input required [(ngModel)]="name" name="name" [placeholder]="t('auth.namePh')" [class]="inputClass" />
          </div>
        </div>
        <div>
          <label class="mb-2 block text-sm font-medium text-heading">{{ t('auth.email') }}</label>
          <div class="relative">
            <span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
              <app-icon name="mail" [size]="18" />
            </span>
            <input required type="email" [(ngModel)]="email" name="email" placeholder="financeiro@empresa.com" [class]="inputClass" />
          </div>
        </div>
        <div>
          <label class="mb-2 block text-sm font-medium text-heading">{{ t('auth.password') }}</label>
          <div class="relative">
            <span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
              <app-icon name="lock" [size]="18" />
            </span>
            <input required type="password" [(ngModel)]="password" name="password" placeholder="••••••••" [class]="inputClass" />
          </div>
        </div>

        <button
          type="submit"
          [disabled]="loading()"
          class="flex h-11 w-full items-center justify-center rounded-lg bg-brand-500 text-sm font-medium text-white shadow-theme-xs transition hover:bg-brand-600 focus-ring disabled:opacity-60"
        >
          @if (loading()) {
            <span class="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white"></span>
          } @else {
            {{ t('auth.registerCta') }}
          }
        </button>
      </form>

      <ng-container authFooter>
        {{ t('auth.haveAccount') }}
        <a routerLink="/login" class="font-medium text-brand-500 hover:text-brand-600">{{ t('auth.loginCta') }}</a>
      </ng-container>
    </app-auth-shell>
  `,
})
export class RegisterPageComponent {
  private auth = inject(AuthService);
  private ui = inject(UiService);
  private router = inject(Router);
  private transloco = inject(TranslocoService);

  protected name = '';
  protected email = '';
  protected password = '';
  readonly loading = signal(false);

  protected readonly inputClass =
    'h-11 w-full rounded-lg border border-themed bg-gray-50 pl-10 pr-3 text-sm text-body outline-none focus:border-brand-300 focus-ring dark:bg-gray-900';

  constructor() {
    usePageTitle('auth.registerTitle');
  }

  async handleSubmit() {
    this.loading.set(true);
    const ok = await this.auth.register(this.name, this.email, this.password);
    this.loading.set(false);
    if (ok) {
      this.ui.notifySuccess(this.transloco.translate('auth.registerSuccess'));
      this.router.navigateByUrl('/app');
    }
  }
}
