'use client';

import { useRef, useState } from 'react';

import { Input } from '@base-ui/react/input';
import { cva } from 'class-variance-authority';

import { Icon } from '@/components/foundation/icon';
import { cn } from '@/lib/utils';

// Figma Search Field (291:143). 220 wide, radius 12, gap 8, 1px border/control, AK/Body/M.
// Sidebar = 40 high (size/control/lg), padding 12, search icon 20.
// Default = 36 high (size/control/md), padding left 12 · right 16, search icon 16.
// Focus is a 2px border/focus border in Figma. Drawn as the 1px border plus a 1px inset ring so
// the content does not move by 1px.
const fieldVariants = cva(
  'flex w-55 items-center gap-ak-8 rounded-lg border-(length:--ak-border-width-thin) transition-colors duration-150 ease-out motion-reduce:transition-none',
  {
    variants: {
      context: {
        sidebar: 'h-(--ak-size-control-lg) px-ak-12',
        default: 'h-(--ak-size-control-md) pr-ak-16 pl-ak-12',
      },
      disabled: {
        false:
          'border-ak-border-control bg-ak-bg-surface focus-within:border-ak-border-focus focus-within:ring-1 focus-within:ring-ak-border-focus focus-within:ring-inset not-focus-within:hover:border-ak-border-strong',
        true: 'border-ak-border-subtle bg-ak-bg-surface-subtle',
      },
    },
    defaultVariants: { context: 'default', disabled: false },
  },
);

type SearchFieldContext = 'sidebar' | 'default';

interface SearchFieldProps {
  /** Figma Context. Sidebar = the sidebar search, Default = everywhere else. */
  context?: SearchFieldContext;
  /** Accessible name (aria-label) of the input. */
  label: string;
  /** Figma Placeholder. */
  placeholder?: string;
  /** Current text. Use with onValueChange (controlled). */
  value?: string;
  /** Initial text when uncontrolled. */
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Figma State=Disabled. */
  disabled?: boolean;
  /** Form field name. */
  name?: string;
  className?: string;
  /**
   * Hold onValueChange while a Korean IME composes a syllable ("좀ㅂ"): the field shows what is
   * typed, and the value is passed on at compositionend and on plain input (Latin letters,
   * delete, paste). For a filter that should not flicker on half-typed syllables (던전 상세 몬스터
   * 표). Off (default): every input is passed on, as before (사이드바 검색).
   */
  holdWhileComposing?: boolean;
}

/**
 * Figma Search Field. A text input for finding by name or role. With text in it (Figma
 * State=Filled) a clear button (close 16) appears on the right.
 */
export function SearchField({
  context = 'default',
  label,
  placeholder = '몬스터 검색…',
  value,
  defaultValue = '',
  onValueChange,
  disabled = false,
  name,
  className,
  holdWhileComposing = false,
}: SearchFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [innerValue, setInnerValue] = useState(defaultValue);
  // While holding, the field shows its own draft; `value` from outside replaces it only when it
  // changes to something the field did not pass on (e.g. cleared by 조건 초기화).
  const [draft, setDraft] = useState(value ?? defaultValue);
  const [seenValue, setSeenValue] = useState(value);
  const composing = useRef(false);
  const passed = useRef(value ?? defaultValue);
  if (holdWhileComposing && value !== seenValue) {
    setSeenValue(value);
    // Our own pass comes back equal to the draft; anything else was set from outside.
    if (value !== undefined && value !== draft) setDraft(value);
  }
  const text = holdWhileComposing ? draft : (value ?? innerValue);

  /** Pass a value on once: Safari sends one more input with the same text after compositionend. */
  const pass = (next: string) => {
    if (next === passed.current && next === value) return;
    passed.current = next;
    onValueChange?.(next);
  };

  const change = (next: string) => {
    setInnerValue(next);
    if (!holdWhileComposing) {
      onValueChange?.(next);
      return;
    }
    setDraft(next);
    if (!composing.current) pass(next);
  };

  const clear = () => {
    change('');
    inputRef.current?.focus();
  };

  return (
    <div className={cn(fieldVariants({ context, disabled }), className)}>
      <Icon
        name="search"
        size={context === 'sidebar' ? 20 : 16}
        className={cn('shrink-0', disabled ? 'text-ak-icon-disabled' : 'text-ak-icon-secondary')}
      />
      <Input
        ref={inputRef}
        type="text"
        role="searchbox"
        enterKeyHint="search"
        autoComplete="off"
        aria-label={label}
        placeholder={placeholder}
        value={text}
        onValueChange={change}
        onCompositionStart={() => {
          composing.current = true;
        }}
        onCompositionEnd={(event) => {
          composing.current = false;
          if (holdWhileComposing) pass(event.currentTarget.value);
        }}
        disabled={disabled}
        name={name}
        className="h-ak-20 min-w-0 flex-1 truncate bg-transparent text-ak-body-m text-ak-text-primary outline-hidden placeholder:text-ak-text-tertiary disabled:cursor-not-allowed disabled:text-ak-text-disabled disabled:placeholder:text-ak-text-disabled"
      />
      {text !== '' && !disabled ? (
        <button
          type="button"
          aria-label="검색어 지우기"
          onClick={clear}
          className="flex shrink-0 cursor-pointer rounded-sm text-ak-icon-secondary outline-hidden focus-visible:shadow-ak-focus-ring"
        >
          <Icon name="close" size={16} />
        </button>
      ) : null}
    </div>
  );
}
