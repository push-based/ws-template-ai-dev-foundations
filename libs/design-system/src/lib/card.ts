import { Directive, booleanAttribute, computed, input } from '@angular/core';

const PADDING = { sm: 'p-3', md: 'p-4', lg: 'p-6' };

/** White bordered surface. `interactive` adds the hover state for linked cards. */
@Directive({
  selector: '[dsCard]',
  host: { '[class]': 'classes()' },
})
export class Card {
  readonly padding = input<keyof typeof PADDING>('md');
  readonly interactive = input(false, { transform: booleanAttribute });

  protected readonly classes = computed(
    () =>
      `rounded-lg border border-slate-200 bg-white ${PADDING[this.padding()]}` +
      (this.interactive() ? ' block hover:border-slate-300' : ''),
  );
}
