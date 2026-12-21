import type { Wait } from '@/engine/types'

/** PoB2's names for a situation, where its own words don't read well. */
const SITUATIONS: Record<string, string> = {
  FullMana: 'your mana above 90%',
  LowLife: 'you on low life',
  FullEnergyShield: 'your energy shield full',
  Moved2m: '2 metres moved',
  Stationary: 'you standing still',
  Surrounded: 'you surrounded',
  Empowered: 'the skill empowered',
  CritRecently: 'a critical hit recently',
  BlockedRecently: 'a block recently',
  ChannelledRecently: 'a channelled skill used recently',
  ConsumedCorpseRecently: 'a corpse used',
  FrozenEnemyRecently: 'an enemy frozen recently',
  HeavyStunnedEnemyRecently: 'an enemy heavily stunned recently',
  CulledShockedEnemyRecently: 'a shocked enemy culled recently',
  KilledShockedLast3Seconds: 'a shocked enemy killed in the last 3 seconds',
  HitMeleeRecently: 'a melee hit recently',
  HitProjectileRecently: 'a projectile hit recently',
  HasInfusion: 'the infusion it needs',
  HasStunBuildup: 'some stun built up on you',
  ShotInDirection: 'a shot in the right direction',
  UsedLifeFlaskInPast8Sec: 'a life flask used in the last 8 seconds',
  UsingStoicism: 'Stoicism on',
  PerfectTiming: 'perfect timing',
  FinalStrike: 'the last strike',
  EnemyHigherLifePercent: 'more life left on the enemy than on you',
  'enemy:LowLife': 'the enemy on low life',
  'enemy:FullLife': 'the enemy on full life',
  'enemy:ArmourFullyBroken': "the enemy's armour fully broken",
  'enemy:Isolated': 'the enemy alone',
  'enemy:RareOrUnique': 'a rare or unique enemy',
  'enemy:OnJaggedGround': 'the enemy on jagged ground',
  'count:Rage=10': '10 Rage',
  'count:FrenzyCharge=1': 'a charge',
  'count:RemovableFrenzyCharge=1': 'a Frenzy Charge',
  'count:MinionPresenceCount=1': 'a minion near you',
  'count:DifferentElementalSkillUsedRecently=1': 'a skill of another element used recently',
}

export const saySituation = (name: string) =>
  SITUATIONS[name] ??
  name
    .replace(/^count:(.*)=(.*)/, '$2 $1')
    .replace('enemy:', 'the enemy ')
    .replace(/([a-z])([A-Z0-9])/g, '$1 $2')
    .toLowerCase()

const whole = (value: number) => Math.round(Math.abs(value)).toLocaleString('en-US')
/** What a support does to the damage of its skill once its situation is there. */
export function sayWait({ name, damage = 0 }: Wait) {
  const rounded = Math.round(damage)
  const gain = rounded ? `Damage ${rounded > 0 ? '+' : '-'}${whole(damage)}` : 'No more damage'
  return `${gain} with ${saySituation(name)}`
}

/** Whether the situation makes less of it than the number that is shown. */
export const isWorseThan = (wait: Wait, damage = 0) => (wait.damage ?? 0) < damage
export const sayWaitAgainst = (wait: Wait, damage?: number) =>
  (isWorseThan(wait, damage) ? 'But ' : '') + sayWait(wait)
