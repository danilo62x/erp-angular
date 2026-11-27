import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoModule } from '@jsverse/transloco';
import { setLiteralTitle } from '@app/core/page-title';
import { IconComponent } from '@app/components/ui/icon-base.component';

@Component({
  selector: 'app-not-found-page',
  standalone: true,
  imports: [RouterLink, TranslocoModule, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="flex min-h-screen flex-col items-center justify-center px-4 text-center"
      style="background-color: var(--tx-body-bg)"
      *transloco="let t"
    >
      <span class="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-50 text-brand-500 dark:bg-brand-500/15">
        <app-icon name="alert-triangle" [size]="30" />
      </span>
      <h1 class="mt-6 text-title-md font-bold text-heading">404</h1>
      <p class="mt-2 max-w-md text-muted">{{ t('notFound.message') }}</p>
      <a
        routerLink="/"
        class="mt-8 inline-flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-6 text-sm font-medium text-white transition hover:bg-brand-600"
      >
        <app-icon name="home" [size]="18" /> {{ t('notFound.back') }}
      </a>
    </div>
  `,
})
export class NotFoundPageComponent {
  constructor() {
    setLiteralTitle('404');
  }
}
