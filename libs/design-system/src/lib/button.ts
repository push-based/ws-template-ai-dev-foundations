import { Directive, booleanAttribute, computed, input } from '@angular/core';

const VARIANTS = {
  primary: 'bg-slate-900 text-white',
  brand: 'bg-red-600 text-white',
  secondary: 'border border-slate-300 hover:bg-slate-50',
  danger: 'text-red-600 hover:bg-red-50',
};

/** `<button dsButton variant="brand" compact>` */
@Directive({
  selector: 'button[dsButton]',
  host: { '[class]': 'classes()' },
})
export class Button {
  readonly variant = input<keyof typeof VARIANTS>('primary');
  readonly compact = input(false, { transform: booleanAttribute });

  protected readonly classes = computed(
    () =>
      `rounded-md disabled:opacity-40 ${VARIANTS[this.variant()]} ` +
      (this.compact() ? 'px-2 py-1 text-xs' : 'px-4 py-1.5 text-sm'),
  );
}
