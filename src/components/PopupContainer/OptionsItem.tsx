import { useEffect, useState } from 'preact/hooks';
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
  /** This item's options */
  options: Option[];
  /** callback after value change */
  callback?: (val: OptionValue) => void;
}

interface OptionsItemProps extends OptionsItem {}

export default function OptionsItem({
  name: itemName,
  storage,
  type,
  options,
  callback,
}: OptionsItemProps) {
  const [value, setValue] = useState<OptionValue | undefined>(options[0]?.value);
  const name = itemName.replace('_', '-');

  const saveValue = async (val: OptionValue) => {
    await chrome.storage.local.set({ [storage]: val });
    setValue(val);
    if (callback) {
      callback(val);
    }
  };

  const onRadioChangeHandler = (e: Event) => {
    if (e.currentTarget instanceof HTMLInputElement) {
      void saveValue(e.currentTarget.value);
    }
  };

  const onCheckboxChangeHandler = (e: Event) => {
    if (e.currentTarget instanceof HTMLInputElement) {
      void saveValue(e.currentTarget.checked);
    }
  };

  useEffect(() => {
    (async () => {
      const keys = await chrome.storage.local.get(storage);
      const stored = keys[storage];
      if (type === 'checkbox') {
        if (typeof stored === 'boolean') {
          setValue(stored);
        }
      } else if (typeof stored === 'string' && stored.length > 0) {
        setValue(stored);
      }
    })();
  }, [storage, type]);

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
