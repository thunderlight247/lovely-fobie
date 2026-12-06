/**
 * Shared form styles. Kept in a plain module (not "use client") so server
 * pages get the real strings: a value imported from a client module turns
 * into a client reference on the server.
 */
export const inputClass =
  "w-full rounded-md border border-line bg-white px-3.5 py-2.5 text-[15px] text-ink placeholder:text-ink/40 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/25";
export const labelClass = "mb-1 block text-[13px] font-bold text-ink";
