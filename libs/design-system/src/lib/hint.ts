import { Directive, computed, input } from '@angular/core';

/** Small helper or validation text under a form control. */
@Directive({
  selector: '[dsHint]',
  host: { '[class]': 'classes()' },
})
export class Hint {
  readonly tone = input<'muted' | 'error'>('muted');

  protected readonly classes = computed(
    () => `block text-xs ${this.tone() === 'error' ? 'text-red-600' : 'text-slate-400'}`,
  );
}
