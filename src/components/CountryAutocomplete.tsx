"use client";

import { useRef, useState } from "react";
import type { Country, PopularDestinationGroup } from "@/lib/types";

interface Props {
  /**
   * Element id of the text input. The autocomplete listbox is `<id>-listbox` and its options are
   * `<id>-option-<name>`. The popular destinations panel is `<id>-popular`, its region headings are
   * `<id>-popular-group-<index>` and its options are `<id>-popular-option-<name>`. <name> is the country's name
   * in lower case with hyphens, e.g. `destination-option-new-zealand`.
   */
  id: string;
  label: string;
  placeholder?: string;
  value: Country | null;
  onChange: (country: Country | null) => void;
  error?: string;
}

/** "New Zealand" → "new-zealand". Element ids can't contain spaces. */
function slug(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

export default function CountryAutocomplete({ id, label, placeholder, value, onChange, error }: Props) {
  const [text, setText] = useState(value?.name ?? "");
  const [options, setOptions] = useState<Country[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const requestId = useRef(0);
  const [popular, setPopular] = useState<PopularDestinationGroup[] | null>(null);
  const [popularOpen, setPopularOpen] = useState(false);
  const popularLoading = useRef(false);

  const listboxId = `${id}-listbox`;
  const optionId = (c: Country) => `${id}-option-${slug(c.name)}`;
  const popularId = `${id}-popular`;
  const popularOptionId = (c: Country) => `${id}-popular-option-${slug(c.name)}`;
  // Popular options in display order (column by column), for arrow-key navigation.
  const popularFlat = (popular ?? []).flatMap((g) => g.destinations);

  async function loadPopular() {
    if (popular || popularLoading.current) return;
    popularLoading.current = true;
    try {
      const res = await fetch("/api/popular-destinations");
      if (res.ok) setPopular((await res.json()) as PopularDestinationGroup[]);
    } catch {
      // Without the list the field still works as a plain autocomplete.
    } finally {
      popularLoading.current = false;
    }
  }

  function showPopular() {
    if (timer.current) clearTimeout(timer.current);
    requestId.current++; // drop any search still in flight
    setOptions([]);
    setOpen(false);
    setActive(-1);
    setPopularOpen(true);
    loadPopular();
  }

  // "See region list": swap the popular panel for a dropdown of every country. Typing still filters.
  async function showAllCountries() {
    if (timer.current) clearTimeout(timer.current);
    const mine = ++requestId.current;
    setPopularOpen(false);
    setActive(-1);
    try {
      const res = await fetch("/api/countries?all=1");
      if (!res.ok) return;
      const all = (await res.json()) as Country[];
      if (mine !== requestId.current) return; // the user typed meanwhile
      setOptions(all);
      setOpen(true);
    } catch {
      // Leave the field as a plain autocomplete.
    }
  }

  function search(q: string) {
    if (timer.current) clearTimeout(timer.current);
    if (!q.trim()) {
      showPopular();
      return;
    }
    // Typing replaces the popular list with the normal suggestions.
    setPopularOpen(false);
    timer.current = setTimeout(async () => {
      const mine = ++requestId.current;
      const res = await fetch(`/api/countries?q=${encodeURIComponent(q)}`);
      const found = (await res.json()) as Country[];
      if (mine !== requestId.current) return; // a newer search has started
      setOptions(found);
      setActive(-1);
      setOpen(true);
    }, 150);
  }

  function select(c: Country, label = c.name) {
    setText(label);
    setOptions([]);
    setOpen(false);
    setPopularOpen(false);
    setActive(-1);
    onChange(c);
  }

  function selectPopular(d: PopularDestinationGroup["destinations"][number]) {
    // The field shows the popular label (e.g. "England"); the quote uses the country's name.
    select(d.country, d.label);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (showPopularPanel) {
      const n = popularFlat.length;
      if (e.key === "ArrowDown" || e.key === "ArrowRight") {
        e.preventDefault();
        setActive((a) => (a + 1) % n);
      } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
        e.preventDefault();
        setActive((a) => (a <= 0 ? n - 1 : a - 1));
      } else if (e.key === "Enter" && active >= 0 && popularFlat[active]) {
        e.preventDefault();
        selectPopular(popularFlat[active]);
      } else if (e.key === "Escape") {
        setPopularOpen(false);
        setActive(-1);
      }
      return;
    }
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
  const showPopularPanel = popularOpen && popularFlat.length > 0;
  const activeDescendant = showList && active >= 0 && options[active]
    ? optionId(options[active])
    : showPopularPanel && active >= 0 && popularFlat[active]
      ? popularOptionId(popularFlat[active].country)
      : undefined;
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
        aria-expanded={showList || showPopularPanel}
        aria-controls={showPopularPanel ? popularId : listboxId}
        aria-activedescendant={activeDescendant}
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
        onBlur={() =>
          setTimeout(() => {
            setOpen(false);
            setPopularOpen(false);
          }, 150)
        }
        // Clicking an empty or already-chosen field shows the popular list; otherwise the last suggestions.
        onClick={() => {
          if (!text.trim() || value) showPopular();
          else if (options.length > 0) setOpen(true);
        }}
        onFocus={() => {
          if (!text.trim() || value) showPopular();
          else if (options.length > 0) setOpen(true);
        }}
      />
      {showPopularPanel && (
        <div id={popularId} role="listbox" className="popular-panel" aria-label={`Popular ${label.toLowerCase()}s`}>
          <p className="popular-title" aria-hidden="true">
            Popular Destinations
          </p>
          <div className="popular-groups">
            {popular!.map((g, gi) => {
              const headingId = `${popularId}-group-${gi}`;
              return (
                <ul key={g.name} role="group" aria-labelledby={headingId}>
                  <li id={headingId} role="presentation" className="popular-group-name">
                    {g.name}
                  </li>
                  {g.destinations.map((d) => {
                    const flatIndex = popularFlat.indexOf(d);
                    return (
                      <li
                        key={d.country.name}
                        id={popularOptionId(d.country)}
                        role="option"
                        aria-selected={flatIndex === active}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          selectPopular(d);
                        }}
                      >
                        {d.label}
                      </li>
                    );
                  })}
                </ul>
              );
            })}
          </div>
          <p className="popular-footer">
            Not Sure?{" "}
            <button
              type="button"
              className="region-link"
              tabIndex={-1}
              // mousedown fires before the input's blur, so the panel doesn't close first.
              onMouseDown={(e) => {
                e.preventDefault();
                showAllCountries();
              }}
            >
              See region list
            </button>
          </p>
        </div>
      )}
      {showList && (
        <ul id={listboxId} role="listbox" className="listbox" aria-label={`${label} suggestions`}>
          {options.map((c, i) => (
            <li
              key={c.name}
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
