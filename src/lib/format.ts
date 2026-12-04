export function utcClock(date: Date) {
  return date.toISOString().slice(11, 19) + " UTC";
}

export function utcHM(date: Date) {
  return date.toISOString().slice(11, 16);
}

export function statusLabel(status: string) {
  switch (status) {
    case "on_date":
      return "On a date";
    case "left_together":
      return "Left together";
    case "taken":
      return "Taken";
    case "dating":
      return "Dating";
    case "talking":
      return "Talking";
    case "ex":
      return "Ex";
    default:
      return "Single";
  }
}
