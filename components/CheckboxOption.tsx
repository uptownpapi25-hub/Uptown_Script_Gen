
import React from 'react';

interface CheckboxOptionProps {
  label: React.ReactNode;
  checked: boolean;
  onChange: () => void;
}

const CheckboxOption: React.FC<CheckboxOptionProps> = ({ label, checked, onChange }) => {
  return (
    <label className="flex items-center space-x-3 cursor-pointer">
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="form-checkbox h-5 w-5 text-bo-cyan bg-bo-gray border-bo-light-gray rounded focus:ring-bo-cyan"
      />
      <span className="text-white font-semibold">{label}</span>
    </label>
  );
};

export default CheckboxOption;
