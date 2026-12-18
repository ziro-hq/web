import { CaretDown, Check } from "@phosphor-icons/react";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";

export interface DropdownOption<T extends string = string> {
  value: T;
  label: string;
  meta?: string;
}

interface DropdownProps<T extends string> {
  value: T;
  options: DropdownOption<T>[];
  onChange: (value: T) => void;
  label: string;
  className?: string;
}

export function Dropdown<T extends string>({
  value,
  options,
  onChange,
  label,
  className,
}: DropdownProps<T>) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const listboxId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const typeaheadRef = useRef<{ buffer: string; timer: number | null }>({
    buffer: "",
    timer: null,
  });

  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );
  const selected = options[selectedIndex];

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    optionRefs.current[activeIndex]?.scrollIntoView({ block: "nearest" });
  }, [open, activeIndex]);

  useEffect(() => {
    return () => {
      if (typeaheadRef.current.timer !== null) {
        window.clearTimeout(typeaheadRef.current.timer);
      }
    };
  }, []);

  if (!selected) return null;

  const openMenu = (index = selectedIndex) => {
    setActiveIndex(Math.min(Math.max(index, 0), options.length - 1));
    setOpen(true);
  };

  const commit = (index: number) => {
    const next = options[index];
    if (next && next.value !== value) onChange(next.value);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    const count = options.length;
    if (count === 0) return;

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        if (!open) openMenu(selectedIndex);
        else setActiveIndex((i) => (i + 1) % count);
        return;
      case "ArrowUp":
        e.preventDefault();
        if (!open) openMenu(selectedIndex);
        else setActiveIndex((i) => (i - 1 + count) % count);
        return;
      case "Home":
        if (!open) return;
        e.preventDefault();
        setActiveIndex(0);
        return;
      case "End":
        if (!open) return;
        e.preventDefault();
        setActiveIndex(count - 1);
        return;
      case "Enter":
      case " ":
        e.preventDefault();
        if (open) commit(activeIndex);
        else openMenu(selectedIndex);
        return;
      case "Escape":
        if (!open) return;
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
        return;
      case "Tab":
        if (open) setOpen(false);
        return;
      default:
        break;
    }

    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const state = typeaheadRef.current;
      if (state.timer !== null) window.clearTimeout(state.timer);
      state.buffer = (state.buffer + e.key).toLowerCase();
      state.timer = window.setTimeout(() => {
        state.buffer = "";
        state.timer = null;
      }, 450);

      const start = open ? (activeIndex + 1) % count : (selectedIndex + 1) % count;
      const ordered = [...options.slice(start), ...options.slice(0, start)];
      const match = ordered.find(
        (o) =>
          o.label.toLowerCase().startsWith(state.buffer) ||
          o.value.toLowerCase().startsWith(state.buffer),
      );
      if (match) {
        const idx = options.indexOf(match);
        if (open) setActiveIndex(idx);
        else onChange(match.value);
      }
    }
  };

  const activeOptionId = open ? `${listboxId}-opt-${activeIndex}` : undefined;

  return (
    <div ref={rootRef} className={className ? `dropdown ${className}` : "dropdown"}>
      <button
        ref={triggerRef}
        type="button"
        role="combobox"
        className="dropdown-trigger mono"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-activedescendant={activeOptionId}
        onClick={() => (open ? setOpen(false) : openMenu(selectedIndex))}
        onKeyDown={onKeyDown}
      >
        <span className="dropdown-label-stack">
          {options.map((o) => (
            <span key={o.value} className="dropdown-spacer" aria-hidden="true">
              {o.label}
            </span>
          ))}
          <span className="dropdown-label">{selected.label}</span>
        </span>
        <CaretDown
          size={13}
          className={`dropdown-caret${open ? " open" : ""}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          id={listboxId}
          role="listbox"
          aria-label={label}
          className="dropdown-menu mono"
        >
          {options.map((option, index) => {
            const isSelected = option.value === value;
            const isActive = index === activeIndex;
            return (
              <button
                key={option.value}
                ref={(node) => {
                  optionRefs.current[index] = node;
                }}
                id={`${listboxId}-opt-${index}`}
                type="button"
                role="option"
                tabIndex={-1}
                aria-selected={isSelected}
                data-active={isActive ? "true" : undefined}
                className="dropdown-option"
                onMouseEnter={() => setActiveIndex(index)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => commit(index)}
              >
                <span className="dropdown-option-label">{option.label}</span>
                <span className="dropdown-option-right">
                  {option.meta && <span className="dropdown-option-meta">{option.meta}</span>}
                  <span className="dropdown-option-check" aria-hidden="true">
                    {isSelected && <Check size={13} weight="bold" className="ok-icon" />}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
