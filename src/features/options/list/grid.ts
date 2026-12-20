import { cva } from 'class-variance-authority'

/** A row of a list. With room for it, the text and the other stats get a column of their own. */
export const rowGrid = cva(
  'grid w-full items-center gap-x-2.5 gap-y-px px-1.5 py-[5px] text-left max-md:gap-x-1.5 max-md:px-0.5 max-md:py-1.5',
  {
    variants: {
      look: {
        plain: '',
        supports: '',
        points:
          'grid-cols-[36px_minmax(0,1fr)_46px_66px_66px] max-md:grid-cols-[34px_minmax(0,1fr)_42px_54px_54px]',
        gear: '@min-[860px]:grid-cols-[36px_minmax(160px,220px)_minmax(0,1fr)_repeat(9,58px)_minmax(90px,170px)] @min-[860px]:gap-x-2',
      },
      isSet: {
        true: 'grid-cols-[auto_minmax(0,1fr)_70px_78px] max-md:grid-cols-[minmax(0,1fr)_56px_72px] @min-[860px]:grid-cols-[auto_minmax(170px,1.3fr)_minmax(0,1fr)_80px_80px_minmax(200px,320px)] @min-[860px]:gap-x-3.5',
        false: '',
      },
    },
    compoundVariants: [
      {
        look: ['plain', 'supports', 'gear'],
        isSet: false,
        className:
          'grid-cols-[36px_minmax(0,1fr)_70px_78px] max-md:grid-cols-[34px_minmax(0,1fr)_56px_72px]',
      },
      {
        look: ['plain', 'supports'],
        isSet: false,
        className:
          '@min-[860px]:grid-cols-[36px_minmax(170px,240px)_minmax(0,1fr)_80px_80px_minmax(200px,320px)] @min-[860px]:gap-x-3.5',
      },
    ],
    defaultVariants: { isSet: false },
  }
)
