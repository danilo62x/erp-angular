import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { usePageTitle } from '@app/core/page-title';
import { FinService } from '@app/core/services/fin.service';
import { dreSummary, resultByCostCenter } from '@app/data/query';
import { formatCurrency, formatNet, formatPercent } from '@app/lib/format';
import { PageHeaderComponent } from '@app/components/app/page-header.component';
import { KpiCardComponent } from '@app/components/fin/kpi-card.component';
import type { Crumb } from '@app/components/ui/breadcrumb.component';

const PERIODS = [0, 2, 5];

type RowType = 'receita' | 'despesa' | 'subtotal' | 'total';
interface DreRow {
  label: string;
  value: number;
  type: RowType;
  indent?: boolean;
}

@Component({
  selector: 'app-reports-page',
  standalone: true,
  imports: [FormsModule, TranslocoModule, PageHeaderComponent, KpiCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <app-page-header [title]="t('reports.title')" [subtitle]="t('reports.subtitle')" [crumbs]="crumbs()">
        <select
          [ngModel]="period()"
          (ngModelChange)="period.set(+$event)"
          class="focus-ring h-10 rounded-lg border border-themed bg-transparent px-3 text-sm text-body"
        >
          @for (p of periods; track p) {
            <option [value]="p">{{ t('reports.periods.' + p) }}</option>
          }
        </select>
      </app-page-header>

      <div class="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <app-kpi-card [title]="t('reports.revenueLiquid')" [value]="cur(dre().receitaLiquida)" icon="arrow-down-left" accent="success" />
        <app-kpi-card [title]="t('reports.grossProfit')" [value]="cur(dre().lucroBruto)" icon="trending-up" accent="brand" />
        <app-kpi-card [title]="t('reports.netResult')" [value]="netFmt(dre().resultadoLiquido)" icon="scale" [accent]="dre().resultadoLiquido >= 0 ? 'success' : 'error'" />
        <app-kpi-card [title]="t('reports.netMargin')" [value]="pct(dre().margemLiquida)" icon="percent" accent="info" />
      </div>

      <div class="grid gap-6 lg:grid-cols-5">
        <div class="surface-card rounded-2xl border p-6 shadow-theme-sm lg:col-span-3">
          <h3 class="mb-2 text-base font-semibold text-heading">{{ t('reports.dreTitle') }}</h3>
          <p class="mb-4 text-xs text-muted">{{ t('reports.competence') }}</p>
          @for (row of dreRows(); track row.label) {
            <div [class]="rowClass(row)">
              <span [class]="(row.indent ? 'pl-4 ' : '') + 'text-body'">{{ row.label }}</span>
              <span [class]="'tabular-nums ' + colorFor(row)">{{ displayFor(row) }}</span>
            </div>
          }
        </div>

        <div class="surface-card overflow-hidden rounded-2xl border shadow-theme-sm lg:col-span-2">
          <div class="border-b border-themed px-5 py-4">
            <h3 class="text-base font-semibold text-heading">{{ t('reports.byCostCenter') }}</h3>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-left text-sm">
              <thead>
                <tr class="border-b border-themed text-muted">
                  <th class="px-5 py-3 font-medium">{{ t('entryForm.costCenter') }}</th>
                  <th class="px-5 py-3 text-right font-medium">{{ t('cashflow.net') }}</th>
                </tr>
              </thead>
              <tbody>
                @for (row of cc(); track row.costCenter) {
                  <tr class="border-b border-themed last:border-0">
                    <td class="px-5 py-3 text-body">{{ t('costCenter.' + row.costCenter) }}</td>
                    <td [class]="'px-5 py-3 text-right font-medium tabular-nums ' + (row.net >= 0 ? 'text-success-600' : 'text-error-600')">
                      {{ netFmt(row.net) }}
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </ng-container>
  `,
})
export class ReportsPageComponent {
  private fin = inject(FinService);
  private transloco = inject(TranslocoService);
  private lang = signal(this.transloco.getActiveLang());

  protected readonly periods = PERIODS;
  readonly period = signal(0);

  readonly dre = computed(() => dreSummary(this.fin.entries(), this.period()));
  readonly cc = computed(() => {
    const period = this.period();
    return resultByCostCenter(
      this.fin.entries().filter((e) => {
        const d = new Date(e.dueDate);
        const cutoff = new Date();
        cutoff.setMonth(cutoff.getMonth() - period);
        cutoff.setDate(1);
        return d.getTime() >= cutoff.getTime();
      })
    );
  });

  readonly dreRows = computed<DreRow[]>(() => {
    const t = (k: string) => this.transloco.translate(k);
    const d = this.dre();
    return [
      { label: t('reports.lines.receitaBruta'), value: d.receitaBruta, type: 'receita' },
      { label: t('reports.lines.deducoes'), value: d.deducoes, type: 'despesa', indent: true },
      { label: t('reports.lines.receitaLiquida'), value: d.receitaLiquida, type: 'subtotal' },
      { label: t('reports.lines.custos'), value: d.custos, type: 'despesa', indent: true },
      { label: t('reports.lines.lucroBruto'), value: d.lucroBruto, type: 'subtotal' },
      { label: t('reports.lines.despesasOperacionais'), value: d.despesasOperacionais, type: 'despesa', indent: true },
      { label: t('reports.lines.resultadoOperacional'), value: d.resultadoOperacional, type: 'subtotal' },
      { label: t('reports.lines.receitasFinanceiras'), value: d.receitasFinanceiras, type: 'receita', indent: true },
      { label: t('reports.lines.despesasFinanceiras'), value: d.despesasFinanceiras, type: 'despesa', indent: true },
      { label: t('reports.lines.resultadoLiquido'), value: d.resultadoLiquido, type: 'total' },
    ];
  });

  readonly crumbs = computed<Crumb[]>(() => [
    { label: this.transloco.translate('appNav.dashboard'), href: '/app', icon: 'dashboard' },
    { label: this.transloco.translate('appNav.reports') },
  ]);

  constructor() {
    usePageTitle('appNav.reports');
    this.transloco.langChanges$.subscribe((l) => this.lang.set(l));
  }

  cur(v: number) {
    return formatCurrency(v, this.lang());
  }
  netFmt(v: number) {
    return formatNet(v, this.lang());
  }
  pct(v: number) {
    return formatPercent(v, this.lang());
  }

  rowClass(row: DreRow) {
    const isResult = row.type === 'subtotal' || row.type === 'total';
    return (
      'flex items-center justify-between py-2.5 ' +
      (row.type === 'total'
        ? 'border-t-2 border-themed text-base font-bold'
        : isResult
          ? 'border-t border-themed font-semibold'
          : '')
    );
  }

  colorFor(row: DreRow) {
    if (row.type === 'receita') return 'text-success-600 dark:text-success-500';
    if (row.type === 'despesa') return 'text-error-600 dark:text-error-500';
    return row.value >= 0 ? 'text-heading' : 'text-error-600 dark:text-error-500';
  }

  displayFor(row: DreRow) {
    if (row.type === 'despesa') return `(${this.cur(row.value)})`;
    if (row.type === 'subtotal' || row.type === 'total') return this.netFmt(row.value);
    return this.cur(row.value);
  }
}
