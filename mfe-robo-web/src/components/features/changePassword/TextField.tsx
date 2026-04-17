import React from 'react';

import Lock from '@/assets/icons/Lock';

type TextFieldProps = {
  type?: 'password' | 'text';
  label?: string;
};

const TextField = ({ type, label }: TextFieldProps) => {
  return (
    <div className="flex-1 flex flex-col items-start">
      {label && <label className="mb-3.5 pt-3.5 pl-1 text-sm font-semibold">{label}</label>}

      <div className="w-full flex items-center border border-[#e6e6e6] rounded-xs">
        <label className="mx-5">
          <Lock size={18} />
        </label>
        <input
          type={type}
          className="w-full h-[55px] outline-none border-none text-sm pr-4"
          minLength={8}
        />
      </div>
    </div>
  );
};

export default React.memo(TextField);
