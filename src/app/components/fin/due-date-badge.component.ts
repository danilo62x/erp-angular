import { ChangeDetectionStrategy, Component, Input, computed, inject, signal } from '@angular/core';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { daysUntil, formatDate } from '@app/lib/format';
import { IconComponent } from '@app/components/ui/icon-base.component';

/** Due date with overdue / due-soon highlighting. */
@Component({
  selector: 'app-due-date-badge',
  standalone: true,
  imports: [TranslocoModule, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span [class]="'inline-flex items-center gap-1.5 text-sm tabular-nums ' + color()" *transloco="let t">
      <app-icon name="calendar" [size]="14" />
      {{ formatted() }}
      @if (overdue()) {
        <span class="text-xs font-medium">({{ t('due.overdueBy', { days: absDays() }) }})</span>
      }
      @if (soon()) {
        <span class="text-xs font-medium">({{ t('due.inDays', { days: days() }) }})</span>
      }
    </span>
  `,
})
export class DueDateBadgeComponent {
  private transloco = inject(TranslocoService);
  private lang = signal(this.transloco.getActiveLang());

  /** ISO due date */
  @Input({ required: true }) set date(v: string) {
    this._date.set(v);
  }
  /** when already settled, render plain (no overdue highlight) */
  @Input() set paid(v: boolean) {
    this._paid.set(v);
  }

  private _date = signal('');
  private _paid = signal(false);

  constructor() {
    this.transloco.langChanges$.subscribe((l) => this.lang.set(l));
  }

  readonly days = computed(() => daysUntil(this._date()));
  readonly absDays = computed(() => Math.abs(this.days()));
  readonly overdue = computed(() => !this._paid() && this.days() < 0);
  readonly soon = computed(() => !this._paid() && this.days() >= 0 && this.days() <= 7);
  readonly formatted = computed(() => formatDate(this._date(), this.lang()));
  readonly color = computed(() =>
    this.overdue()
      ? 'text-error-600 dark:text-error-500'
      : this.soon()
        ? 'text-warning-600 dark:text-warning-500'
        : 'text-body'
  );
}
