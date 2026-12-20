import { cn } from 'cn'
import type { Difference, StatKey } from '@/domain/stats'

const TONES = { better: 'text-better', worse: 'text-worse' }
export const toneClass = (tone: Difference['tone']) => tone && TONES[tone]

interface DifferenceTextProps {
  difference: Difference
  stat?: StatKey
  className?: string
}
export const DifferenceText = ({ difference, stat, className }: DifferenceTextProps) => (
  <span data-stat={stat} className={cn(toneClass(difference.tone), className)}>
    {difference.text}
  </span>
)
