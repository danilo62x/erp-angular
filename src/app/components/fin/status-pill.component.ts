import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { TranslocoModule } from '@jsverse/transloco';
import { BadgeComponent } from '@app/components/ui/badge.component';
import type { EntryStatus } from '@app/data/types';

const MAP: Record<EntryStatus, { color: 'success' | 'warning' | 'error'; icon: string }> = {
  pago: { color: 'success', icon: 'check' },
  pendente: { color: 'warning', icon: 'clock' },
  vencido: { color: 'error', icon: 'alert-triangle' },
};

@Component({
  selector: 'app-status-pill',
  standalone: true,
  imports: [TranslocoModule, BadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-badge [color]="cfg.color" [icon]="cfg.icon">{{ 'status.' + status | transloco }}</app-badge>
  `,
})
export class StatusPillComponent {
  @Input({ required: true }) status!: EntryStatus;

  get cfg() {
    return MAP[this.status];
  }
}
