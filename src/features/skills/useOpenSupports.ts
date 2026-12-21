import { openPlace } from '@/features/options/open-place'

/** The supports of a skill, measured on that skill. */
export const useOpenSupports = () => (skill: string, socket?: string) =>
  openPlace({ kind: 'supports', skill, socket })
