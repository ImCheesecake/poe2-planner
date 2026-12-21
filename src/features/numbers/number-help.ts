/** What a number means, where its name alone doesn't say. */
const HELP: Partial<Record<string, string>> = {
  TotalEHP:
    "PoB2's: how much of the enemy's average hit, again and again, it takes to kill you after your defences. It leaves out recovery, damage over time and being stunned, which have numbers of their own in Choose numbers.",
}
export const helpOf = (id: string) => HELP[id]
