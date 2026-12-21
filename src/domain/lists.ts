/** The list with the item taken out, or put in at the end. */
export const toggled = <T>(list: T[], item: T) =>
  list.includes(item) ? list.filter((other) => other !== item) : [...list, item]
