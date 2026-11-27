import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import type { ApexOptions } from 'apexcharts';
import { usePageTitle } from '@app/core/page-title';
import { FinService } from '@app/core/services/fin.service';
import {
  cashFlowSeries,
  dueSoon,
  expensesByCategory,
  metrics,
  revenueVsExpense,
  sortByDueDesc,
} from '@app/data/query';
import { formatCompactCurrency, formatCurrency } from '@app/lib/format';
import type { Entry } from '@app/data/types';
import { PageHeaderComponent } from '@app/components/app/page-header.component';
import { KpiCardComponent } from '@app/components/fin/kpi-card.component';
import { CashFlowChartComponent } from '@app/components/fin/cash-flow-chart.component';
import { CategoryDonutComponent } from '@app/components/fin/category-donut.component';
import { EntryRowComponent } from '@app/components/fin/entry-row.component';
import { EntryDetailDrawerComponent } from '@app/components/fin/entry-detail-drawer.component';
import { EntryFormModalComponent } from '@app/components/fin/entry-form-modal.component';
import { ApexChartComponent } from '@app/components/ui/apex-chart.component';
import { EmptyStateComponent } from '@app/components/ui/empty-state.component';

@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  imports: [
    TranslocoModule,
    PageHeaderComponent,
    KpiCardComponent,
    CashFlowChartComponent,
    CategoryDonutComponent,
    EntryRowComponent,
    EntryDetailDrawerComponent,
    EntryFormModalComponent,
    ApexChartComponent,
    EmptyStateComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <app-page-header [title]="t('dashboard.title')" [subtitle]="t('dashboard.subtitle')">
        <button
          type="button"
          (click)="openCreate()"
          class="focus-ring inline-flex h-10 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
        >
          + {{ t('entryForm.newTitle') }}
        </button>
      </app-page-header>

      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <app-kpi-card [title]="t('dashboard.totalBalance')" [value]="cur(m().totalBalance)" icon="wallet" accent="brand" [hint]="t('dashboard.acrossAccounts', { n: fin.accounts().length })" />
        <app-kpi-card [title]="t('dashboard.receivable')" [value]="cur(m().receivableOpen)" icon="arrow-down-left" accent="success" [hint]="t('dashboard.openReceivable')" />
        <app-kpi-card [title]="t('dashboard.payable')" [value]="cur(m().payableOpen)" icon="arrow-up-right" accent="warning" [hint]="t('dashboard.openPayable')" />
        <app-kpi-card [title]="t('dashboard.overdue')" [value]="cur(m().overdue)" icon="alert-triangle" accent="error" [hint]="t('dashboard.needsAttention')" />
      </div>

      <div class="mt-6 grid gap-6 lg:grid-cols-3">
        <div class="surface-card rounded-2xl border p-5 shadow-theme-sm lg:col-span-2">
          <div class="mb-4 flex items-center justify-between">
            <h3 class="text-base font-semibold text-heading">{{ t('dashboard.cashflowTitle') }}</h3>
            <span [class]="'text-sm font-semibold ' + (m().monthResult >= 0 ? 'text-success-600' : 'text-error-600')">
              {{ t('dashboard.monthResult') }}: {{ cur(m().monthResult) }}
            </span>
          </div>
          <app-cash-flow-chart [data]="cashflow()" />
        </div>

        <div class="surface-card rounded-2xl border p-5 shadow-theme-sm">
          <h3 class="mb-4 text-base font-semibold text-heading">{{ t('dashboard.expensesByCategory') }}</h3>
          @if (byCat().length > 0) {
            <app-category-donut [data]="byCat()" [height]="320" />
          } @else {
            <app-empty-state icon="pie-chart" [title]="t('common.noResults')" />
          }
        </div>
      </div>

      <div class="mt-6 grid gap-6 lg:grid-cols-3">
        <div class="surface-card rounded-2xl border p-5 shadow-theme-sm lg:col-span-2">
          <h3 class="mb-4 text-base font-semibold text-heading">{{ t('dashboard.revenueVsExpense') }}</h3>
          <app-apex-chart type="bar" [series]="revExpSeries()" [options]="revExpOptions()" [height]="300" />
        </div>

        <div class="surface-card rounded-2xl border p-5 shadow-theme-sm">
          <h3 class="mb-3 text-base font-semibold text-heading">{{ t('dashboard.dueSoon') }}</h3>
          @if (due().length > 0) {
            <div class="space-y-1">
              @for (e of due(); track e.id) {
                <app-entry-row [entry]="e" [party]="partyOf(e)" (rowClick)="selected.set($event)" />
              }
            </div>
          } @else {
            <app-empty-state icon="check-circle" [title]="t('dashboard.allClear')" />
          }
        </div>
      </div>

      <div class="mt-6 surface-card rounded-2xl border p-5 shadow-theme-sm">
        <h3 class="mb-3 text-base font-semibold text-heading">{{ t('dashboard.recentEntries') }}</h3>
        <div class="grid gap-1 sm:grid-cols-2">
          @for (e of recent(); track e.id) {
            <app-entry-row [entry]="e" [party]="partyOf(e)" (rowClick)="selected.set($event)" />
          }
        </div>
      </div>

      <app-entry-detail-drawer [entryValue]="selected()" (closed)="selected.set(null)" (edit)="onEdit($event)" />
      <app-entry-form-modal [open]="formOpen()" [entry]="editing()" (closed)="formOpen.set(false)" />
    </ng-container>
  `,
})
export class DashboardPageComponent {
  protected fin = inject(FinService);
  private transloco = inject(TranslocoService);
  private lang = signal(this.transloco.getActiveLang());

  readonly selected = signal<Entry | null>(null);
  readonly editing = signal<Entry | null>(null);
  readonly formOpen = signal(false);

  readonly m = computed(() => metrics(this.fin.entries(), this.fin.accounts()));
  readonly cashflow = computed(() => cashFlowSeries(this.fin.entries(), this.fin.accounts()));
  readonly revExp = computed(() => revenueVsExpense(this.fin.entries()));
  readonly byCat = computed(() => expensesByCategory(this.fin.entries()));
  readonly due = computed(() => dueSoon(this.fin.entries(), 30).slice(0, 5));
  readonly recent = computed(() => sortByDueDesc(this.fin.entries()).slice(0, 5));

  readonly revExpSeries = computed<ApexOptions['series']>(() => {
    const t = (k: string) => this.transloco.translate(k);
    const revExp = this.revExp();
    return [
      { name: t('entryType.receita'), data: revExp.map((p) => Math.round(p.receita)) },
      { name: t('entryType.despesa'), data: revExp.map((p) => Math.round(p.despesa)) },
    ];
  });

  readonly revExpOptions = computed<ApexOptions>(() => {
    const lang = this.lang();
    return {
      chart: { type: 'bar', stacked: false },
      colors: ['#12b76a', '#f04438'],
      plotOptions: { bar: { columnWidth: '55%', borderRadius: 4 } },
      xaxis: {
        categories: this.revExp().map((p) =>
          new Intl.DateTimeFormat(lang, { month: 'short' }).format(new Date(p.month))
        ),
      },
      yaxis: { labels: { formatter: (v: number) => formatCompactCurrency(v, lang) } },
      tooltip: { y: { formatter: (v: number) => formatCurrency(v, lang) } },
      legend: { position: 'top', horizontalAlign: 'right' },
    };
  });

  constructor() {
    usePageTitle('appNav.dashboard');
    this.transloco.langChanges$.subscribe((l) => this.lang.set(l));
  }

  cur(v: number) {
    return formatCurrency(v, this.lang());
  }

  partyOf(e: Entry) {
    return this.fin.parties().find((p) => p.id === e.partyId);
  }

  openCreate() {
    this.editing.set(null);
    this.formOpen.set(true);
  }

  onEdit(e: Entry) {
    this.selected.set(null);
    this.editing.set(e);
    this.formOpen.set(true);
  }
}
