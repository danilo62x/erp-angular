import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslocoModule } from '@jsverse/transloco';
import { usePageTitle } from '@app/core/page-title';
import { IconComponent } from '@app/components/ui/icon-base.component';

const ITEMS = [
  { icon: 'arrow-up-right', key: 'payable' },
  { icon: 'arrow-down-left', key: 'receivable' },
  { icon: 'trending-up', key: 'cashflow' },
  { icon: 'clipboard-list', key: 'entries' },
  { icon: 'receipt', key: 'invoices' },
  { icon: 'pie-chart', key: 'dre' },
  { icon: 'bank', key: 'reconcile' },
  { icon: 'list-checks', key: 'chart' },
  { icon: 'shield-check', key: 'security' },
];

@Component({
  selector: 'app-features-page',
  standalone: true,
  imports: [TranslocoModule, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8" *transloco="let t">
      <div class="mx-auto max-w-2xl text-center">
        <h1 class="text-title-md font-bold text-heading">{{ t('features.title') }}</h1>
        <p class="mt-4 text-muted">{{ t('features.subtitle') }}</p>
      </div>
      <div class="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        @for (f of items; track f.key) {
          <div class="surface-card rounded-2xl border p-6 shadow-theme-sm">
            <span class="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/15">
              <app-icon [name]="f.icon" [size]="24" />
            </span>
            <h3 class="mt-5 text-lg font-semibold text-heading">{{ t('features.items.' + f.key + '.title') }}</h3>
            <p class="mt-2 text-sm text-muted">{{ t('features.items.' + f.key + '.desc') }}</p>
          </div>
        }
      </div>
    </div>
  `,
})
export class FeaturesPageComponent {
  protected readonly items = ITEMS;
  constructor() {
    usePageTitle('nav.features');
  }
}
