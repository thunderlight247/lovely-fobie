"use client";

import { useState } from "react";
import { whatsappHref } from "@/lib/site-settings";
import { useSiteSettings } from "@/components/site-settings-provider";

/** Newsletter-style row that hands off to WhatsApp (no backend needed). */
export function TipsSignup() {
  const { contact } = useSiteSettings();
  const [name, setName] = useState("");

  return (
    <form
      className="mx-auto mt-6 flex max-w-md gap-3 lg:mx-0"
      onSubmit={(e) => {
        e.preventDefault();
        const text = `Hello Lovely Fobie Glam! My name is ${name.trim() || "—"}. Please add me to your beauty tips and updates.`;
        window.open(whatsappHref(contact, text), "_blank", "noopener");
      }}
    >
      <label htmlFor="tips-name" className="sr-only">
        Your name
      </label>
      <input
        id="tips-name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Enter Your Name"
        className="min-w-0 flex-1 rounded-[4px] border border-white/70 bg-transparent px-4 py-3 text-[16px] text-white placeholder:text-white/75 focus:border-white focus:outline-none"
      />
      <button type="submit" className="btn-primary px-7 py-3">
        Submit
      </button>
    </form>
  );
}
