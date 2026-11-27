import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { usePageTitle } from '@app/core/page-title';
import { FinService } from '@app/core/services/fin.service';
import { cashFlowSeries } from '@app/data/query';
import { formatCurrency, formatMonth, formatNet } from '@app/lib/format';
import { PageHeaderComponent } from '@app/components/app/page-header.component';
import { CashFlowChartComponent } from '@app/components/fin/cash-flow-chart.component';
import type { Crumb } from '@app/components/ui/breadcrumb.component';

@Component({
  selector: 'app-cash-flow-page',
  standalone: true,
  imports: [TranslocoModule, PageHeaderComponent, CashFlowChartComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <app-page-header [title]="t('cashflow.title')" [subtitle]="t('cashflow.subtitle')" [crumbs]="crumbs()" />

      <div class="surface-card mb-6 rounded-2xl border p-5 shadow-theme-sm">
        <h3 class="mb-4 text-base font-semibold text-heading">{{ t('cashflow.projection') }}</h3>
        <app-cash-flow-chart [data]="series()" [height]="340" />
      </div>

      <div class="surface-card overflow-hidden rounded-2xl border shadow-theme-sm">
        <div class="border-b border-themed px-5 py-4">
          <h3 class="text-base font-semibold text-heading">{{ t('cashflow.byPeriod') }}</h3>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left text-sm">
            <thead>
              <tr class="border-b border-themed text-muted">
                <th class="px-5 py-3 font-medium">{{ t('cashflow.period') }}</th>
                <th class="px-5 py-3 text-right font-medium">{{ t('cashflow.inflow') }}</th>
                <th class="px-5 py-3 text-right font-medium">{{ t('cashflow.outflow') }}</th>
                <th class="px-5 py-3 text-right font-medium">{{ t('cashflow.net') }}</th>
                <th class="px-5 py-3 text-right font-medium">{{ t('cashflow.balance') }}</th>
              </tr>
            </thead>
            <tbody>
              @for (p of series(); track p.month) {
                @let net = p.inflow - p.outflow;
                @let future = isFuture(p.month);
                <tr [class]="'border-b border-themed last:border-0 ' + (future ? 'opacity-70' : '')">
                  <td class="px-5 py-3 font-medium text-heading">
                    {{ month(p.month) }}
                    @if (future) { <span class="ml-2 text-xs text-muted">({{ t('cashflow.projected') }})</span> }
                  </td>
                  <td class="px-5 py-3 text-right tabular-nums text-success-600 dark:text-success-500">{{ cur(p.inflow) }}</td>
                  <td class="px-5 py-3 text-right tabular-nums text-error-600 dark:text-error-500">{{ cur(p.outflow) }}</td>
                  <td [class]="'px-5 py-3 text-right font-medium tabular-nums ' + (net >= 0 ? 'text-success-600' : 'text-error-600')">{{ netFmt(net) }}</td>
                  <td class="px-5 py-3 text-right font-semibold tabular-nums text-heading">{{ cur(p.balance) }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    </ng-container>
  `,
})
export class CashFlowPageComponent {
  private fin = inject(FinService);
  private transloco = inject(TranslocoService);
  private lang = signal(this.transloco.getActiveLang());
  private now = Date.now();

  readonly series = computed(() => cashFlowSeries(this.fin.entries(), this.fin.accounts(), 5, 3));

  readonly crumbs = computed<Crumb[]>(() => [
    { label: this.transloco.translate('appNav.dashboard'), href: '/app', icon: 'dashboard' },
    { label: this.transloco.translate('appNav.cashflow') },
  ]);

  constructor() {
    usePageTitle('appNav.cashflow');
    this.transloco.langChanges$.subscribe((l) => this.lang.set(l));
  }

  cur(v: number) {
    return formatCurrency(v, this.lang());
  }
  netFmt(v: number) {
    return formatNet(v, this.lang());
  }
  month(iso: string) {
    return formatMonth(iso, this.lang());
  }
  isFuture(iso: string) {
    return new Date(iso).getTime() > this.now;
  }
}
