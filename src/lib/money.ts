/** Money is whole dollars. Each cost line is rounded once, so the lines on screen always add up. */
export type Dollars = number;

export const dollars = (n: Dollars) => `${n < 0 ? "−" : ""}$${Math.abs(n).toLocaleString("en-US")}`;

/** With a plus sign, for gains. */
export const signed = (n: Dollars) => (n > 0 ? `+${dollars(n)}` : dollars(n));

export const perMile = (n: number) => `$${n.toFixed(2)}`;
