"use client";

import { useRef, useState } from "react";
import type { Country } from "@/lib/types";

interface Props {
  /** Element id of the text input. The listbox is `<id>-listbox` and the options are `<id>-option-<CODE>`. */
  id: string;
  label: string;
  placeholder?: string;
  value: Country | null;
  onChange: (country: Country | null) => void;
  error?: string;
}

export default function CountryAutocomplete({ id, label, placeholder, value, onChange, error }: Props) {
  const [text, setText] = useState(value?.name ?? "");
  const [options, setOptions] = useState<Country[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const requestId = useRef(0);

  const listboxId = `${id}-listbox`;
  const optionId = (c: Country) => `${id}-option-${c.code}`;

  function search(q: string) {
    if (timer.current) clearTimeout(timer.current);
    if (!q.trim()) {
      setOptions([]);
      setOpen(false);
      return;
    }
    timer.current = setTimeout(async () => {
      const mine = ++requestId.current;
      const res = await fetch(`/api/countries?q=${encodeURIComponent(q)}&exclude=AU`);
      const found = (await res.json()) as Country[];
      if (mine !== requestId.current) return; // a newer search has started
      setOptions(found);
      setActive(-1);
      setOpen(true);
    }, 150);
  }

  function select(c: Country) {
    setText(c.name);
    setOptions([]);
    setOpen(false);
    setActive(-1);
    onChange(c);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" && options.length > 0) {
      e.preventDefault();
      setOpen(true);
      setActive((a) => (a + 1) % options.length);
    } else if (e.key === "ArrowUp" && options.length > 0) {
      e.preventDefault();
      setOpen(true);
      setActive((a) => (a <= 0 ? options.length - 1 : a - 1));
    } else if (e.key === "Enter" && open && active >= 0 && options[active]) {
      e.preventDefault();
      select(options[active]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  const showList = open && options.length > 0;
  const errorId = `${id}-error`;

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        name={id}
        type="text"
        role="combobox"
        autoComplete="off"
        placeholder={placeholder}
        aria-autocomplete="list"
        aria-expanded={showList}
        aria-controls={listboxId}
        aria-activedescendant={showList && active >= 0 ? optionId(options[active]) : undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          // Typing again clears the previous selection until a country is picked.
          if (value) onChange(null);
          search(e.target.value);
        }}
        onKeyDown={onKeyDown}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onFocus={() => options.length > 0 && setOpen(true)}
      />
      {showList && (
        <ul id={listboxId} role="listbox" className="listbox" aria-label={`${label} suggestions`}>
          {options.map((c, i) => (
            <li
              key={c.code}
              id={optionId(c)}
              role="option"
              aria-selected={i === active}
              // mousedown fires before the input's blur, so the click isn't lost.
              onMouseDown={(e) => {
                e.preventDefault();
                select(c);
              }}
            >
              {c.name}
            </li>
          ))}
        </ul>
      )}
      {error && (
        <p id={errorId} className="error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
