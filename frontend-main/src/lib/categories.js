export const CATEGORY_STYLE = {
  Food: {
    bar: "bg-accent-food dark:bg-mocha-peach",
    dotClass: "bg-accent-food dark:bg-mocha-peach",
    text: "text-accent-food dark:text-mocha-peach",
    color: "#fe640b",
    darkColor: "#de9263",
  },
  Leisure: {
    bar: "bg-accent-leisure dark:bg-mocha-mauve",
    dotClass: "bg-accent-leisure dark:bg-mocha-mauve",
    text: "text-accent-leisure dark:text-mocha-mauve",
    color: "#8839ef",
    darkColor: "#b086df",
  },
  Study: {
    bar: "bg-accent-stationery dark:bg-mocha-blue",
    dotClass: "bg-accent-stationery dark:bg-mocha-blue",
    text: "text-accent-stationery dark:text-mocha-blue",
    color: "#1e66f5",
    darkColor: "#6997e0",
  },
  Transit: {
    bar: "bg-accent-transport dark:bg-mocha-pink",
    dotClass: "bg-accent-transport dark:bg-mocha-pink",
    text: "text-accent-transport dark:text-mocha-pink",
    color: "#ea76cb",
    darkColor: "#d89cc7",
  },
  Essentials: {
    bar: "bg-light-primary dark:bg-mocha-teal",
    dotClass: "bg-light-primary dark:bg-mocha-teal",
    text: "text-light-primary dark:text-mocha-teal",
    color: "#40a02b",
    darkColor: "#6fc4b6",
  },
};

export function inferCategory(title = "", ch = "") {
  if (ch === "Refund") return "Refund";
  const s = title.toLowerCase();
  if (
    /(food|chai|tea|coffee|mess|meal|lunch|dinner|breakfast|cafe|snack|pizza|burger|biryani|zomato|swiggy)/.test(
      s,
    )
  )
    return "Food";
  if (
    /(book|print|lab|study|tuition|exam|note|pen|stationery|course|paper)/.test(
      s,
    )
  )
    return "Study";
  if (
    /(metro|bus|cab|uber|ola|auto|train|flight|transit|ticket|fare|fuel|petrol)/.test(
      s,
    )
  )
    return "Transit";
  if (
    /(movie|game|party|fest|trip|concert|netflix|spotify|stream|club|outing|split)/.test(
      s,
    ) ||
    ch === "Split"
  )
    return "Leisure";
  return "Essentials";
}

export function entryCategory(e) {
  if (e?.isCredit || e?.channel === "Refund") return "Refund";
  if (e?.category && CATEGORY_STYLE[e.category]) return e.category;
  return inferCategory(e?.title, e?.channel);
}
