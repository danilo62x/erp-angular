import { ChangeDetectionStrategy, Component, Input, computed, inject, signal } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import type { ApexOptions } from 'apexcharts';
import { ApexChartComponent } from '@app/components/ui/apex-chart.component';
import { formatCurrency } from '@app/lib/format';
import type { CategorySlice } from '@app/data/types';

const PALETTE = ['#465fff', '#f04438', '#f79009', '#12b76a', '#0ba5ec', '#7592ff', '#fdb022', '#9cb9ff'];

/** Expenses-by-category donut. */
@Component({
  selector: 'app-category-donut',
  standalone: true,
  imports: [ApexChartComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-apex-chart type="donut" [series]="series()" [options]="options()" [height]="height" />`,
})
export class CategoryDonutComponent {
  private transloco = inject(TranslocoService);
  private lang = signal(this.transloco.getActiveLang());

  @Input({ required: true }) set data(v: CategorySlice[]) {
    this._data.set(v);
  }
  @Input() height = 300;

  private _data = signal<CategorySlice[]>([]);

  constructor() {
    this.transloco.langChanges$.subscribe((l) => this.lang.set(l));
  }

  readonly series = computed<ApexOptions['series']>(() => this._data().map((d) => Math.round(d.amount)));

  readonly options = computed<ApexOptions>(() => {
    const lang = this.lang();
    return {
      chart: { type: 'donut' },
      labels: this._data().map((d) => d.name),
      colors: PALETTE,
      legend: { position: 'bottom' },
      stroke: { width: 0 },
      plotOptions: {
        pie: {
          donut: {
            size: '68%',
            labels: {
              show: true,
              total: {
                show: true,
                formatter: (w: any) =>
                  formatCurrency(
                    w.globals.seriesTotals.reduce((a: number, b: number) => a + b, 0),
                    lang
                  ),
              },
            },
          },
        },
      },
      dataLabels: { enabled: false },
      tooltip: { y: { formatter: (v: number) => formatCurrency(v, lang) } },
    };
  });
}
