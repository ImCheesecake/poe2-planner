import { cn } from 'cn'
import type { Change } from '@/domain/numbers'

const TONES = { better: 'text-better', worse: 'text-worse' }
/** Green and red only where PoB2 says which way is better. */
export const toneClass = (tone: Change['tone']) => tone && TONES[tone]

export const ChangeText = ({ change, className }: { change: Change; className?: string }) => (
  <span className={cn(toneClass(change.tone), className)}>{change.text}</span>
)
