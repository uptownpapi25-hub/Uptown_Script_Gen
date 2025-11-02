import React from 'react';

interface InputOptionProps {
  label: string;
  type: 'text' | 'number';
  value: string | number;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  disabled?: boolean;
}

const InputOption: React.FC<InputOptionProps> = ({ label, type, value, onChange, disabled = false }) => {
  return (
    <div className="flex flex-col">
      <label className="text-sm font-medium text-bo-light-gray mb-1">{label}</label>
      <input
        type={type}
        value={value}
        onChange={onChange}
        disabled={disabled}
        className="bg-bo-gray border border-bo-light-gray/50 text-white text-sm rounded-lg focus:ring-bo-cyan focus:border-bo-cyan block w-full p-2 disabled:bg-bo-darker disabled:text-bo-light-gray/50 disabled:cursor-not-allowed"
        step={type === 'number' ? '0.1' : undefined}
      />
    </div>
  );
};

export default InputOption;
