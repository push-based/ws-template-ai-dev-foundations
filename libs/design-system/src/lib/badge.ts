import { Directive, computed, input } from '@angular/core';

const VARIANTS = {
  pill: 'rounded-full bg-slate-100 px-2 py-0.5 text-slate-600',
  tag: 'rounded bg-slate-50 px-1.5 py-0.5 text-slate-500',
  label: 'uppercase tracking-wide text-slate-400',
};

@Directive({
  selector: '[dsBadge]',
  host: { '[class]': 'classes()' },
})
export class Badge {
  readonly variant = input<keyof typeof VARIANTS>('pill');

  protected readonly classes = computed(() => `text-xs ${VARIANTS[this.variant()]}`);
}
