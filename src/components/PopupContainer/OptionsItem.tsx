import './OptionsItem.scss';

export type OptionValue = string | boolean;

/** An option of a options item */
interface Option {
  /** This option's i18n name key */
  name: string;
  /** This option's storage value */
  value: OptionValue;
}

/** An options item of this extension */
export interface OptionsItem {
  /** This item's i18n name key */
  name: string;
  /** This item's storage key */
  storage: string;
  /** This item's type */
  type: 'radio' | 'checkbox';
  /** Controlled current value */
  value: OptionValue;
  /** This item's options */
  options: Option[];
  /** callback after value change */
  onChange: (val: OptionValue) => Promise<void> | void;
}

interface OptionsItemProps extends OptionsItem {}

export default function OptionsItem({
  name: itemName,
  type,
  value,
  options,
  onChange,
}: OptionsItemProps) {
  const name = itemName.replace('_', '-');

  const onRadioChangeHandler = (e: Event) => {
    if (e.currentTarget instanceof HTMLInputElement) {
      void onChange(e.currentTarget.value);
    }
  };

  const onCheckboxChangeHandler = (e: Event) => {
    if (e.currentTarget instanceof HTMLInputElement) {
      void onChange(e.currentTarget.checked);
    }
  };

  return (
    <div className="options-item">
      <span>{chrome.i18n.getMessage(itemName)}</span>
      {type === 'radio' &&
        options.map((option) => {
          const valStr = String(option.value);
          const id = `${name}-${valStr.replace('_', '-')}`;
          return (
            <div className="options-item-option" key={valStr}>
              <input
                type="radio"
                name={name}
                id={id}
                value={valStr}
                checked={value === option.value}
                onChange={onRadioChangeHandler}
              />
              <label for={id}>
                {itemName === 'root_folder' ? option.name : chrome.i18n.getMessage(option.name)}
              </label>
            </div>
          );
        })}
      {type === 'checkbox' && (
        <input
          type="checkbox"
          name={name}
          id={name}
          checked={Boolean(value)}
          onChange={onCheckboxChangeHandler}
        />
      )}
    </div>
  );
}
