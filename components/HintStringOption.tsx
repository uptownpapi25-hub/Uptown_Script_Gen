import React from 'react';

interface HintStringOptionProps {
  label: string;
  value: string;
  onChange: (newValue: string) => void;
  presets: string[];
}

const HintStringOption: React.FC<HintStringOptionProps> = ({ label, value, onChange, presets }) => {
  const isCustom = !presets.includes(value);
  const dropdownValue = isCustom ? '__CUSTOM__' : value;

  const handleDropdownChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedValue = e.target.value;
    if (selectedValue === '__CUSTOM__') {
      onChange(''); // Clear the value to let the user type a new one
    } else {
      onChange(selectedValue);
    }
  };

  const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange(e.target.value);
  };

  return (
    <div className="flex flex-col">
      <label className="text-sm font-medium text-bo-light-gray mb-1">{label}</label>
      <select
        value={dropdownValue}
        onChange={handleDropdownChange}
        className="bg-bo-gray border border-bo-light-gray/50 text-white text-sm rounded-lg focus:ring-bo-cyan focus:border-bo-cyan block w-full p-2"
      >
        {presets.map((preset, index) => (
          <option key={index} value={preset}>{preset}</option>
        ))}
        <option value="__CUSTOM__">Custom...</option>
      </select>
      {isCustom && (
        <div className="mt-2">
            <input
              type="text"
              value={value}
              onChange={handleTextChange}
              placeholder="Enter custom hint string"
              className="bg-bo-gray border border-bo-light-gray/50 text-white text-sm rounded-lg focus:ring-bo-cyan focus:border-bo-cyan block w-full p-2"
            />
             <p className="text-xs text-bo-light-gray italic mt-1 pl-1">
                Use `[{'{+activate}'}]` for the action key and `[{'{cost}'}]` for the price.
            </p>
        </div>
      )}
    </div>
  );
};

export default HintStringOption;
