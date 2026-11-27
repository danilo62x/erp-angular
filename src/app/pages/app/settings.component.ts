import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { usePageTitle } from '@app/core/page-title';
import { AuthService } from '@app/core/services/auth.service';
import { UiService } from '@app/core/services/ui.service';
import { FinService } from '@app/core/services/fin.service';
import { PageHeaderComponent } from '@app/components/app/page-header.component';
import { TabsComponent, type TabItem } from '@app/components/ui/tabs.component';
import { BadgeComponent } from '@app/components/ui/badge.component';
import { IconComponent } from '@app/components/ui/icon-base.component';
import type { Crumb } from '@app/components/ui/breadcrumb.component';

const NOTIF_ITEMS = ['overdueAlert', 'dueSoonAlert', 'newInvoice', 'monthlyReport', 'reconcileReminder'];

@Component({
  selector: 'app-settings-page',
  standalone: true,
  imports: [FormsModule, TranslocoModule, PageHeaderComponent, TabsComponent, BadgeComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <app-page-header [title]="t('settings.title')" [subtitle]="t('settings.subtitle')" [crumbs]="crumbs()" />
      <div class="surface-card rounded-2xl border p-5 shadow-theme-sm md:p-6">
        <app-tabs [tabs]="tabs()" [value]="tab()" (onChange)="tab.set($event)">
          @switch (tab()) {
            @case (0) {
              <!-- Profile -->
              <form class="max-w-lg space-y-4" (ngSubmit)="saveProfile()">
                <div>
                  <label class="mb-2 block text-sm font-medium text-heading">{{ t('auth.name') }}</label>
                  <input [(ngModel)]="name" name="name" [class]="inputClass" />
                </div>
                <div>
                  <label class="mb-2 block text-sm font-medium text-heading">{{ t('auth.email') }}</label>
                  <input type="email" [(ngModel)]="email" name="email" [class]="inputClass" />
                </div>
                <div>
                  <label class="mb-2 block text-sm font-medium text-heading">{{ t('settings.role') }}</label>
                  <input [value]="auth.user()?.role ?? ''" disabled [class]="inputClass + ' opacity-60'" />
                </div>
                <button type="submit" class="focus-ring rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-brand-600">
                  {{ t('common.save') }}
                </button>
              </form>
            }
            @case (1) {
              <!-- Company -->
              <div class="space-y-6">
                <div class="max-w-lg space-y-4">
                  <div>
                    <label class="mb-2 block text-sm font-medium text-heading">{{ t('settings.companyName') }}</label>
                    <input [value]="auth.user()?.company ?? ''" [class]="inputClass" />
                  </div>
                  <div>
                    <label class="mb-2 block text-sm font-medium text-heading">{{ t('settings.cnpj') }}</label>
                    <input value="12.345.678/0001-90" [class]="inputClass" />
                  </div>
                </div>
                <div>
                  <h4 class="mb-3 text-sm font-semibold text-heading">{{ t('settings.bankAccounts') }}</h4>
                  <div class="grid gap-3 sm:grid-cols-2">
                    @for (a of fin.accounts(); track a.id) {
                      <div class="surface-card flex items-center gap-3 rounded-xl border p-4">
                        <span class="flex h-10 w-10 items-center justify-center rounded-xl text-white" [style.background-color]="a.color">
                          <app-icon name="bank" [size]="18" />
                        </span>
                        <div>
                          <p class="text-sm font-medium text-heading">{{ a.name }}</p>
                          <p class="text-xs text-muted">{{ a.bank }} · {{ a.number }}</p>
                        </div>
                      </div>
                    }
                  </div>
                </div>
              </div>
            }
            @case (2) {
              <!-- Chart of accounts -->
              <div class="surface-card overflow-hidden rounded-xl border">
                <table class="w-full text-left text-sm">
                  <thead>
                    <tr class="border-b border-themed text-muted">
                      <th class="px-5 py-3 font-medium">{{ t('entryForm.category') }}</th>
                      <th class="px-5 py-3 font-medium">{{ t('entryForm.type') }}</th>
                      <th class="px-5 py-3 font-medium">{{ t('settings.group') }}</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (c of fin.categories(); track c.id) {
                      <tr class="border-b border-themed last:border-0">
                        <td class="px-5 py-3 font-medium text-heading">{{ c.name }}</td>
                        <td class="px-5 py-3">
                          <app-badge [color]="c.type === 'receita' ? 'success' : 'error'">{{ 'entryType.' + c.type | transloco }}</app-badge>
                        </td>
                        <td class="px-5 py-3 text-muted">{{ 'category.' + c.group | transloco }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
            @case (3) {
              <!-- Notifications -->
              <div class="max-w-xl space-y-2">
                @for (key of notifItems; track key) {
                  <label class="surface-card flex cursor-pointer items-center justify-between rounded-xl border p-4">
                    <div>
                      <p class="text-sm font-medium text-heading">{{ t('settings.notif.' + key + '.title') }}</p>
                      <p class="text-xs text-muted">{{ t('settings.notif.' + key + '.desc') }}</p>
                    </div>
                    <input
                      type="checkbox"
                      [checked]="enabled()[key]"
                      (change)="toggleNotif(key)"
                      class="h-5 w-5 rounded border-themed accent-brand-500"
                    />
                  </label>
                }
              </div>
            }
          }
        </app-tabs>
      </div>
    </ng-container>
  `,
})
export class SettingsPageComponent {
  protected auth = inject(AuthService);
  protected fin = inject(FinService);
  private ui = inject(UiService);
  private transloco = inject(TranslocoService);

  protected readonly inputClass = 'h-11 w-full rounded-lg border border-themed bg-transparent px-3.5 text-sm text-body focus-ring';
  protected readonly notifItems = NOTIF_ITEMS;

  readonly tab = signal(0);
  protected name = this.auth.user()?.name ?? '';
  protected email = this.auth.user()?.email ?? '';

  readonly enabled = signal<Record<string, boolean>>({
    overdueAlert: true,
    dueSoonAlert: true,
    newInvoice: false,
    monthlyReport: true,
    reconcileReminder: false,
  });

  readonly tabs = computed<TabItem[]>(() => {
    const t = (k: string) => this.transloco.translate(k);
    return [
      { label: t('settings.tabs.profile'), icon: 'user' },
      { label: t('settings.tabs.company'), icon: 'building' },
      { label: t('settings.tabs.chart'), icon: 'list-checks' },
      { label: t('settings.tabs.notifications'), icon: 'bell' },
    ];
  });

  readonly crumbs = computed<Crumb[]>(() => [
    { label: this.transloco.translate('appNav.dashboard'), href: '/app', icon: 'dashboard' },
    { label: this.transloco.translate('appNav.settings') },
  ]);

  constructor() {
    usePageTitle('appNav.settings');
  }

  saveProfile() {
    this.auth.updateProfile({ name: this.name, email: this.email });
    this.ui.notifySuccess(this.transloco.translate('settings.saved'));
  }

  toggleNotif(key: string) {
    this.enabled.update((s) => ({ ...s, [key]: !s[key] }));
  }
}
