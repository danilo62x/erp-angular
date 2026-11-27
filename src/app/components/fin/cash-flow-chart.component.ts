import { ChangeDetectionStrategy, Component, Input, computed, inject, signal } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import type { ApexOptions } from 'apexcharts';
import { ApexChartComponent } from '@app/components/ui/apex-chart.component';
import { formatCompactCurrency, formatCurrency, formatMonth } from '@app/lib/format';
import type { CashFlowPoint } from '@app/data/types';

/** Projected cash-flow area chart: inflow, outflow and running balance. */
@Component({
  selector: 'app-cash-flow-chart',
  standalone: true,
  imports: [ApexChartComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-apex-chart type="area" [series]="series()" [options]="options()" [height]="height" />`,
})
export class CashFlowChartComponent {
  private transloco = inject(TranslocoService);
  private lang = signal(this.transloco.getActiveLang());

  @Input({ required: true }) set data(v: CashFlowPoint[]) {
    this._data.set(v);
  }
  @Input() height = 300;

  private _data = signal<CashFlowPoint[]>([]);

  constructor() {
    this.transloco.langChanges$.subscribe((l) => this.lang.set(l));
  }

  readonly series = computed<ApexOptions['series']>(() => {
    const t = (k: string) => this.transloco.translate(k);
    const data = this._data();
    return [
      { name: t('cashflow.inflow'), data: data.map((d) => Math.round(d.inflow)) },
      { name: t('cashflow.outflow'), data: data.map((d) => Math.round(d.outflow)) },
      { name: t('cashflow.balance'), data: data.map((d) => Math.round(d.balance)) },
    ];
  });

  readonly options = computed<ApexOptions>(() => {
    const lang = this.lang();
    const categories = this._data().map((d) => formatMonth(d.month, lang));
    return {
      chart: { type: 'area', stacked: false },
      colors: ['#12b76a', '#f04438', '#465fff'],
      fill: {
        type: 'gradient',
        gradient: { opacityFrom: 0.35, opacityTo: 0.02, shadeIntensity: 1, stops: [0, 90] },
      },
      stroke: { curve: 'smooth', width: [2, 2, 3] },
      xaxis: { categories },
      yaxis: { labels: { formatter: (v: number) => formatCompactCurrency(v, lang) } },
      tooltip: { y: { formatter: (v: number) => formatCurrency(v, lang) } },
      legend: { position: 'top', horizontalAlign: 'right' },
    };
  });
}
