/** yyyy-mm-dd in India. */
export const indiaDay = (d: Date | string) => new Date(d).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
