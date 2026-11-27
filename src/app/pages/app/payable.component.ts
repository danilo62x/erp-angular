import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { usePageTitle } from '@app/core/page-title';
import { FinService } from '@app/core/services/fin.service';
import { openTotal, overdueTotal, payable } from '@app/data/query';
import { formatCurrency } from '@app/lib/format';
import { PageHeaderComponent } from '@app/components/app/page-header.component';
import { KpiCardComponent } from '@app/components/fin/kpi-card.component';
import { LedgerViewComponent } from '@app/components/fin/ledger-view.component';
import type { Crumb } from '@app/components/ui/breadcrumb.component';

@Component({
  selector: 'app-payable-page',
  standalone: true,
  imports: [TranslocoModule, PageHeaderComponent, KpiCardComponent, LedgerViewComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <app-page-header [title]="t('payable.title')" [subtitle]="t('payable.subtitle')" [crumbs]="crumbs()" />
      <div class="mb-6 grid gap-4 sm:grid-cols-3">
        <app-kpi-card [title]="t('payable.open')" [value]="cur(openTotalVal())" icon="arrow-up-right" accent="warning" />
        <app-kpi-card [title]="t('payable.overdue')" [value]="cur(overdueVal())" icon="alert-triangle" accent="error" />
        <app-kpi-card [title]="t('payable.total')" [value]="cur(totalVal())" icon="clipboard-list" accent="brand" />
      </div>
      <app-ledger-view lockType="despesa" />
    </ng-container>
  `,
})
export class PayablePageComponent {
  private fin = inject(FinService);
  private transloco = inject(TranslocoService);
  private lang = signal(this.transloco.getActiveLang());

  readonly ap = computed(() => payable(this.fin.entries()));
  readonly openTotalVal = computed(() => openTotal(this.ap()));
  readonly overdueVal = computed(() => overdueTotal(this.ap()));
  readonly totalVal = computed(() => this.ap().reduce((s, e) => s + e.amount, 0));

  readonly crumbs = computed<Crumb[]>(() => [
    { label: this.transloco.translate('appNav.dashboard'), href: '/app', icon: 'dashboard' },
    { label: this.transloco.translate('appNav.payable') },
  ]);

  constructor() {
    usePageTitle('appNav.payable');
    this.transloco.langChanges$.subscribe((l) => this.lang.set(l));
  }

  cur(v: number) {
    return formatCurrency(v, this.lang());
  }
}
