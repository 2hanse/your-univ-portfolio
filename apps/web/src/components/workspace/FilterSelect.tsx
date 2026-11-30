'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import type { KeyboardEvent } from 'react';
import styles from './FilterSelect.module.css';
interface Option {
  value: string;
  label: string;
}
interface Props {
  label: string;
  value: string;
  options: Option[];
  onChange: (value: string) => void;
  plain?: boolean;
  align?: 'start' | 'end';
  size?: 'default' | 'toolbar';
}
export function FilterSelect({
  label,
  value,
  options,
  onChange,
  plain = false,
  align = 'start',
  size = 'default',
}: Props) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [supportsPopover, setSupportsPopover] = useState(true);
  const [active, setActive] = useState(0);
  const [position, setPosition] = useState({
    left: 0,
    top: 0,
    width: 192,
    maxHeight: 320,
  });
  const current =
    options.find((option) => option.value === value) ?? options[0];
  useEffect(() => {
    setSupportsPopover(typeof HTMLElement.prototype.showPopover === 'function');
  }, []);
  const place = () => {
    if (!trigger.current) return;
    const rect = trigger.current.getBoundingClientRect();
    const width = Math.min(Math.max(rect.width, 192), window.innerWidth - 16);
    const desired = Math.min(
      popup.current?.scrollHeight || options.length * 36 + 8,
      320,
    );
    const below = window.innerHeight - rect.bottom - 16;
    const above = rect.top - 16;
    const up = below < desired && above > below;
    const maxHeight = Math.max(36, Math.min(320, up ? above : below));
    const height = Math.min(desired, maxHeight);
    setPosition({
      left: Math.max(
        8,
        Math.min(
          align === 'end' ? rect.right - width : rect.left,
          window.innerWidth - width - 8,
        ),
      ),
      top: up ? rect.top - height - 8 : rect.bottom + 8,
      width,
      maxHeight,
    });
  };
  const hide = (restore = true) => {
    popup.current?.hidePopover();
    setOpen(false);
    if (restore) trigger.current?.focus();
  };
  const show = () => {
    place();
    setActive(
      Math.max(
        0,
        options.findIndex((option) => option.value === value),
      ),
    );
    popup.current?.showPopover();
    setOpen(true);
    window.requestAnimationFrame(() => {
      place();
      popup.current?.focus();
    });
  };
  useEffect(() => {
    if (!open) return;
    const reposition = () => {
      const rect = trigger.current?.getBoundingClientRect();
      if (!rect) return;
      const width = Math.min(Math.max(rect.width, 192), window.innerWidth - 16);
      const desired = Math.min(
        popup.current?.scrollHeight || options.length * 36 + 8,
        320,
      );
      const below = window.innerHeight - rect.bottom - 16,
        above = rect.top - 16;
      const up = below < desired && above > below;
      const maxHeight = Math.max(36, Math.min(320, up ? above : below));
      setPosition({
        left: Math.max(
          8,
          Math.min(
            align === 'end' ? rect.right - width : rect.left,
            window.innerWidth - width - 8,
          ),
        ),
        top: up ? rect.top - Math.min(desired, maxHeight) - 8 : rect.bottom + 8,
        width,
        maxHeight,
      });
    };
    window.addEventListener('resize', reposition);
    window.addEventListener('scroll', reposition, true);
    return () => {
      window.removeEventListener('resize', reposition);
      window.removeEventListener('scroll', reposition, true);
    };
  }, [open, options.length, align]);
  useEffect(() => {
    if (open)
      document
        .getElementById(`${id}-${active}`)
        ?.scrollIntoView({ block: 'nearest' });
  }, [active, open, id]);
  const keyboard = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      hide();
    } else if (event.key === 'Tab')
      window.requestAnimationFrame(() => hide(false));
    else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setActive(
        (index) =>
          (index + (event.key === 'ArrowDown' ? 1 : -1) + options.length) %
          options.length,
      );
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      setActive(event.key === 'Home' ? 0 : options.length - 1);
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      const option = options[active];
      if (option) {
        onChange(option.value);
        hide();
      }
    }
  };
  const triggerClass = `${styles.trigger} ${plain ? styles.plain : ''} ${size === 'toolbar' ? styles.toolbarTrigger : ''}`;
  if (!supportsPopover) {
    return (
      <select
        aria-label={label}
        value={value}
        className={triggerClass}
        onChange={(event) => onChange(event.target.value)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    );
  }
  return (
    <div className={styles.control}>
      <button
        ref={trigger}
        type="button"
        role="combobox"
        aria-label={label}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={id}
        className={triggerClass}
        onClick={() => {
          if (popup.current?.matches(':popover-open')) hide();
          else show();
        }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            show();
          }
        }}
      >
        <span>{current?.label ?? label}</span>
        <ChevronDown size={16} aria-hidden="true" />
      </button>
      <div
        ref={popup}
        id={id}
        popover="auto"
        role="listbox"
        aria-label={`${label} 선택`}
        aria-activedescendant={`${id}-${active}`}
        tabIndex={-1}
        className={styles.popup}
        style={position}
        onToggle={(event) =>
          setOpen((event.nativeEvent as ToggleEvent).newState === 'open')
        }
        onKeyDown={keyboard}
      >
        {options.map((option, index) => (
          <div
            id={`${id}-${index}`}
            key={option.value}
            role="option"
            aria-selected={option.value === value}
            className={`${styles.option} ${option.value === value ? styles.selected : ''} ${active === index ? styles.active : ''}`}
            onPointerMove={() => setActive(index)}
            onClick={() => {
              onChange(option.value);
              hide();
            }}
          >
            <span>{option.label}</span>
            {option.value === value && <Check size={16} aria-hidden="true" />}
          </div>
        ))}
      </div>
    </div>
  );
}
