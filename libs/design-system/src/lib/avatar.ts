import { Directive, computed, input } from '@angular/core';

const SIZES = { md: 48, lg: 56 };

@Directive({
  selector: 'img[dsAvatar]',
  host: {
    class: 'rounded-full object-cover',
    '[attr.width]': 'px()',
    '[attr.height]': 'px()',
    '[style.width.px]': 'px()',
    '[style.height.px]': 'px()',
  },
})
export class Avatar {
  readonly size = input<keyof typeof SIZES>('md');

  protected readonly px = computed(() => SIZES[this.size()]);
}
