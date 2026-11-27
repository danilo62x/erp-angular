import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { usePageTitle } from '@app/core/page-title';
import { PageHeaderComponent } from '@app/components/app/page-header.component';
import { LedgerViewComponent } from '@app/components/fin/ledger-view.component';
import type { Crumb } from '@app/components/ui/breadcrumb.component';

@Component({
  selector: 'app-entries-page',
  standalone: true,
  imports: [TranslocoModule, PageHeaderComponent, LedgerViewComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <app-page-header [title]="t('entries.title')" [subtitle]="t('entries.subtitle')" [crumbs]="crumbs()" />
      <app-ledger-view />
    </ng-container>
  `,
})
export class EntriesPageComponent {
  private transloco = inject(TranslocoService);

  readonly crumbs = computed<Crumb[]>(() => [
    { label: this.transloco.translate('appNav.dashboard'), href: '/app', icon: 'dashboard' },
    { label: this.transloco.translate('appNav.entries') },
  ]);

  constructor() {
    usePageTitle('appNav.entries');
  }
}
