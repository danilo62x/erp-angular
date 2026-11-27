import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { usePageTitle } from '@app/core/page-title';
import { FinService } from '@app/core/services/fin.service';
import { openTotal, overdueTotal, receivable } from '@app/data/query';
import { formatCurrency } from '@app/lib/format';
import { PageHeaderComponent } from '@app/components/app/page-header.component';
import { KpiCardComponent } from '@app/components/fin/kpi-card.component';
import { LedgerViewComponent } from '@app/components/fin/ledger-view.component';
import type { Crumb } from '@app/components/ui/breadcrumb.component';

@Component({
  selector: 'app-receivable-page',
  standalone: true,
  imports: [TranslocoModule, PageHeaderComponent, KpiCardComponent, LedgerViewComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <app-page-header [title]="t('receivable.title')" [subtitle]="t('receivable.subtitle')" [crumbs]="crumbs()" />
      <div class="mb-6 grid gap-4 sm:grid-cols-3">
        <app-kpi-card [title]="t('receivable.open')" [value]="cur(openTotalVal())" icon="arrow-down-left" accent="success" />
        <app-kpi-card [title]="t('receivable.overdue')" [value]="cur(overdueVal())" icon="alert-triangle" accent="error" />
        <app-kpi-card [title]="t('receivable.total')" [value]="cur(totalVal())" icon="clipboard-list" accent="brand" />
      </div>
      <app-ledger-view lockType="receita" />
    </ng-container>
  `,
})
export class ReceivablePageComponent {
  private fin = inject(FinService);
  private transloco = inject(TranslocoService);
  private lang = signal(this.transloco.getActiveLang());

  readonly ar = computed(() => receivable(this.fin.entries()));
  readonly openTotalVal = computed(() => openTotal(this.ar()));
  readonly overdueVal = computed(() => overdueTotal(this.ar()));
  readonly totalVal = computed(() => this.ar().reduce((s, e) => s + e.amount, 0));

  readonly crumbs = computed<Crumb[]>(() => [
    { label: this.transloco.translate('appNav.dashboard'), href: '/app', icon: 'dashboard' },
    { label: this.transloco.translate('appNav.receivable') },
  ]);

  constructor() {
    usePageTitle('appNav.receivable');
    this.transloco.langChanges$.subscribe((l) => this.lang.set(l));
  }

  cur(v: number) {
    return formatCurrency(v, this.lang());
  }
}
