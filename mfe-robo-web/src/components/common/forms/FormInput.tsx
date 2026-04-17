import { Input, TextField } from '@heroui/react';

interface FormInputProps {
  value: string;
  onChange?: (value: string) => void;
  readOnly?: boolean;
  width?: string;
  type?: string;
  placeholder?: string;
}

export default function FormInput({
  value,
  onChange,
  readOnly = true,
  width = 'w-24',
  type = 'text',
  placeholder,
}: FormInputProps) {
  return (
    <TextField
      value={value}
      onChange={onChange}
      isReadOnly={readOnly}
      isDisabled={readOnly}
      className={width}
    >
      <Input
        type={type}
        placeholder={placeholder}
        className="text-sm text-center !outline-none focus:!outline-none !py-2 border border-gray-300 rounded-md h-auto flex items-center"
      />
    </TextField>
  );
}
