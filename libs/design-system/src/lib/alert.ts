import { Directive, computed, input } from '@angular/core';

const TONES = {
  neutral: 'border-slate-200 bg-white text-slate-500',
  error: 'border-red-200 bg-red-50 text-red-700',
  success: 'border-green-200 bg-green-50 text-green-700',
};

/** Full-width message panel for loading, empty, error, and success states. */
@Directive({
  selector: '[dsAlert]',
  host: { '[class]': 'classes()' },
})
export class Alert {
  readonly tone = input<keyof typeof TONES>('neutral');

  protected readonly classes = computed(() => `block rounded-md border p-6 text-sm ${TONES[this.tone()]}`);
}
