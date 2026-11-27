import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoModule } from '@jsverse/transloco';
import { usePageTitle } from '@app/core/page-title';
import { IconComponent } from '@app/components/ui/icon-base.component';

const PLANS = ['starter', 'business', 'enterprise'];
const FEATURES_BY_PLAN: Record<string, string[]> = {
  starter: ['f1', 'f2', 'f3'],
  business: ['f1', 'f2', 'f3', 'f4', 'f5'],
  enterprise: ['f1', 'f2', 'f3', 'f4', 'f5', 'f6'],
};

@Component({
  selector: 'app-pricing-page',
  standalone: true,
  imports: [RouterLink, TranslocoModule, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8" *transloco="let t">
      <div class="mx-auto max-w-2xl text-center">
        <h1 class="text-title-md font-bold text-heading">{{ t('pricing.title') }}</h1>
        <p class="mt-4 text-muted">{{ t('pricing.subtitle') }}</p>
      </div>
      <div class="mt-14 grid gap-6 lg:grid-cols-3">
        @for (p of plans; track p; let i = $index) {
          <div [class]="'relative rounded-2xl border p-8 ' + (i === 1 ? 'border-brand-500 shadow-theme-lg' : 'border-themed surface-card')">
            @if (i === 1) {
              <span class="absolute -top-3 left-8 rounded-full bg-brand-500 px-3 py-0.5 text-xs font-medium text-white">{{ t('pricing.popular') }}</span>
            }
            <h3 class="text-lg font-bold text-heading">{{ t('pricing.plans.' + p + '.name') }}</h3>
            <p class="mt-3 text-4xl font-bold text-heading">{{ t('pricing.plans.' + p + '.price') }}</p>
            <p class="mt-1 text-sm text-muted">{{ t('pricing.plans.' + p + '.period') }}</p>
            <ul class="mt-6 space-y-3">
              @for (f of featuresByPlan[p]; track f) {
                <li class="flex items-center gap-2 text-sm text-body">
                  <app-icon name="check-circle" [size]="16" class="text-success-500" />
                  {{ t('pricing.features.' + f) }}
                </li>
              }
            </ul>
            <a
              routerLink="/registro"
              [class]="'mt-8 flex h-11 items-center justify-center rounded-lg text-sm font-medium transition ' + (i === 1 ? 'bg-brand-500 text-white hover:bg-brand-600' : 'border border-themed text-body hover:bg-gray-50 dark:hover:bg-gray-800')"
            >
              {{ t('pricing.choose') }}
            </a>
          </div>
        }
      </div>
    </div>
  `,
})
export class PricingPageComponent {
  protected readonly plans = PLANS;
  protected readonly featuresByPlan = FEATURES_BY_PLAN;
  constructor() {
    usePageTitle('nav.pricing');
  }
}
