export function utcClock(date: Date) {
  return date.toISOString().slice(11, 19) + " UTC";
}

export function utcHM(date: Date) {
  return date.toISOString().slice(11, 16);
}

export function statusLabel(status: string) {
  switch (status) {
    case "on_date":
      return "In a clash";
    case "left_together":
      return "Left as allies";
    case "taken":
      return "Allied";
    case "dating":
      return "Alliance forming";
    case "talking":
      return "Talking";
    case "ex":
      return "Ex-rivals";
    default:
      return "Solo";
  }
}

export function clashKindLabel(kind?: string) {
  switch (kind) {
    case "rivalry":
      return "Rivalry";
    case "alliance":
      return "Alliance";
    case "competition":
      return "Competition";
    case "confrontation":
      return "Confrontation";
    case "season":
      return "Season event";
    case "special":
      return "Special episode";
    default:
      return "Coin Clash";
  }
}
