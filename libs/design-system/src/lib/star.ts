import { Directive, booleanAttribute, computed, input } from '@angular/core';

/** `<button dsStar [pressed]="isStarred">★/☆</button>` — the consumer owns click and glyph. */
@Directive({
  selector: 'button[dsStar]',
  host: { '[class]': 'classes()' },
})
export class Star {
  readonly pressed = input(false, { transform: booleanAttribute });

  protected readonly classes = computed(() =>
    `rounded-full p-1 text-lg leading-none ${this.pressed() ? 'text-amber-500' : 'text-slate-300 hover:text-slate-400'}`,
  );
}
