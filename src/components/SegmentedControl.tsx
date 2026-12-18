import type { ComponentChildren } from 'preact';
import './SegmentedControl.scss';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  title?: string;
  icon?: ComponentChildren;
}

interface SegmentedControlProps<T extends string> {
  ariaLabel: string;
  value: T;
  options: readonly SegmentedOption<T>[];
  onChange: (value: T) => void;
}

export default function SegmentedControl<T extends string>({
  ariaLabel,
  value,
  options,
  onChange,
}: SegmentedControlProps<T>) {
  return (
    <div className="segmented-control" role="radiogroup" aria-label={ariaLabel}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            title={option.title}
            className={`segmented-control-item${active ? ' is-active' : ''}`}
            onClick={() => {
              if (!active) {
                onChange(option.value);
              }
            }}
          >
            {option.icon && <span className="segmented-control-icon">{option.icon}</span>}
            <span>{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
