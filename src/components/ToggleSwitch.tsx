import './ToggleSwitch.scss';

interface ToggleSwitchProps {
  id: string;
  checked: boolean;
  ariaLabel: string;
  onChange: (checked: boolean) => void;
}

export default function ToggleSwitch({ id, checked, ariaLabel, onChange }: ToggleSwitchProps) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      className={`toggle-switch${checked ? ' is-checked' : ''}`}
      onClick={() => onChange(!checked)}
    >
      <span className="toggle-switch-thumb" />
    </button>
  );
}
