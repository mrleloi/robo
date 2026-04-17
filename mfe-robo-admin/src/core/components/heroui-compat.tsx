/**
 * HeroUI v3 compatibility wrappers.
 *
 * These thin wrappers bridge the v2-style "flat" API (single component with
 * label / placeholder / value / onValueChange props) to the v3 composable API
 * (TextField > Label + Input, etc.).
 *
 * They are intentionally kept minimal – just enough to satisfy the prop
 * contracts already used throughout the codebase.
 */

import type { ReactNode } from 'react';

import {
  Button as HButton,
  Description as HDescription,
  FieldError as HFieldError,
  Input as HInput,
  Label as HLabel,
  Select as HSelect,
  Tab as HTab,
  TabList as HTabList,
  TabPanel as HTabPanel,
  Tabs as HTabs,
  TextArea as HTextArea,
  TextField as HTextField,
  ListBox,
  SelectPopover,
  SelectTrigger,
  SelectValue,
  type ButtonRootProps,
} from '@heroui/react';
import type { Key } from '@react-types/shared';

/* ------------------------------------------------------------------ */
/*  CompatButton                                                      */
/* ------------------------------------------------------------------ */

/**
 * v2-compatible Button wrapper.
 * Accepts `color` (maps to `variant`), `startContent` / `endContent`
 * (rendered as children), and `isLoading` (maps to `isPending`).
 */
export interface CompatButtonProps extends Omit<ButtonRootProps, 'color'> {
  color?: 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'default';
  startContent?: ReactNode;
  endContent?: ReactNode;
  isLoading?: boolean;
}

const colorToVariant: Record<string, ButtonRootProps['variant']> = {
  primary: 'primary',
  secondary: 'secondary',
  success: 'primary',
  warning: 'outline',
  danger: 'danger',
  default: 'ghost',
};

export function CompatButton({
  color,
  variant,
  startContent,
  endContent,
  isLoading,
  children,
  ...rest
}: Readonly<CompatButtonProps>) {
  // If variant is explicitly provided, use it. Otherwise map color -> variant.
  const resolvedVariant = variant ?? (color ? colorToVariant[color] : undefined);

  return (
    <HButton variant={resolvedVariant} isPending={isLoading} {...rest}>
      {startContent}
      {children as ReactNode}
      {endContent}
    </HButton>
  );
}

/* ------------------------------------------------------------------ */
/*  CompatInput                                                       */
/* ------------------------------------------------------------------ */

export interface CompatInputProps {
  name?: string;
  label?: string;
  placeholder?: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  isRequired?: boolean;
  isReadOnly?: boolean;
  isDisabled?: boolean;
  isInvalid?: boolean;
  errorMessage?: ReactNode;
  description?: ReactNode;
  type?: string;
  className?: string;
  autoFocus?: boolean;
  autoComplete?: string;
  maxLength?: number;
  minLength?: number;
  pattern?: string;
  'aria-label'?: string;
  variant?: 'primary' | 'secondary';
  fullWidth?: boolean;
}

export function CompatInput({
  name,
  label,
  placeholder,
  value,
  defaultValue,
  onValueChange,
  onChange,
  isRequired,
  isReadOnly,
  isDisabled,
  isInvalid,
  errorMessage,
  description,
  type,
  className,
  autoFocus,
  autoComplete,
  maxLength,
  minLength,
  pattern,
  'aria-label': ariaLabel,
  variant,
  fullWidth,
}: Readonly<CompatInputProps>) {
  return (
    <HTextField
      name={name}
      value={value}
      defaultValue={defaultValue}
      onChange={(v) => onValueChange?.(v)}
      isRequired={isRequired}
      isReadOnly={isReadOnly}
      isDisabled={isDisabled}
      isInvalid={isInvalid}
      type={type}
      className={className}
      autoFocus={autoFocus}
      aria-label={ariaLabel ?? (label ? undefined : name)}
      autoComplete={autoComplete}
      maxLength={maxLength}
      minLength={minLength}
      pattern={pattern}
      variant={variant}
      fullWidth={fullWidth}
    >
      {label && <HLabel>{label}</HLabel>}
      <HInput placeholder={placeholder} onChange={onChange} />
      {description && <HDescription>{description}</HDescription>}
      {isInvalid && errorMessage && <HFieldError>{errorMessage}</HFieldError>}
    </HTextField>
  );
}

/* ------------------------------------------------------------------ */
/*  CompatTextArea                                                    */
/* ------------------------------------------------------------------ */

export interface CompatTextAreaProps {
  name?: string;
  label?: string;
  placeholder?: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  isRequired?: boolean;
  isReadOnly?: boolean;
  isDisabled?: boolean;
  isInvalid?: boolean;
  errorMessage?: ReactNode;
  description?: ReactNode;
  className?: string;
  minRows?: number;
  variant?: 'primary' | 'secondary';
  fullWidth?: boolean;
}

export function CompatTextArea({
  name,
  label,
  placeholder,
  value,
  defaultValue,
  onValueChange,
  isRequired,
  isReadOnly,
  isDisabled,
  isInvalid,
  errorMessage,
  description,
  className,
  minRows,
  variant,
  fullWidth,
}: Readonly<CompatTextAreaProps>) {
  return (
    <HTextField
      name={name}
      value={value}
      defaultValue={defaultValue}
      onChange={(v) => onValueChange?.(v)}
      isRequired={isRequired}
      isReadOnly={isReadOnly}
      isDisabled={isDisabled}
      isInvalid={isInvalid}
      className={className}
      variant={variant}
      fullWidth={fullWidth}
    >
      {label && <HLabel>{label}</HLabel>}
      <HTextArea placeholder={placeholder} rows={minRows} />
      {description && <HDescription>{description}</HDescription>}
      {isInvalid && errorMessage && <HFieldError>{errorMessage}</HFieldError>}
    </HTextField>
  );
}

/* ------------------------------------------------------------------ */
/*  CompatSelect                                                      */
/* ------------------------------------------------------------------ */

export interface CompatSelectProps {
  name?: string;
  label?: string;
  placeholder?: string;
  selectedKeys?: Iterable<Key>;
  defaultSelectedKeys?: Iterable<Key>;
  onSelectionChange?: (keys: Key | null) => void;
  isRequired?: boolean;
  isDisabled?: boolean;
  isInvalid?: boolean;
  errorMessage?: ReactNode;
  description?: ReactNode;
  className?: string;
  children: ReactNode;
  'aria-label'?: string;
  variant?: 'primary' | 'secondary';
  fullWidth?: boolean;
}

export function CompatSelect({
  name,
  label,
  placeholder,
  selectedKeys,
  defaultSelectedKeys,
  onSelectionChange,
  isRequired,
  isDisabled,
  isInvalid,
  errorMessage,
  description,
  className,
  children,
  'aria-label': ariaLabel,
  variant,
  fullWidth,
}: Readonly<CompatSelectProps>) {
  // Convert selectedKeys iterable to a single value for the v3 API
  const selectedValue: Key | null = selectedKeys ? (Array.from(selectedKeys)[0] ?? null) : null;

  const defaultVal: Key | null = defaultSelectedKeys
    ? (Array.from(defaultSelectedKeys)[0] ?? null)
    : null;

  return (
    <HSelect
      name={name}
      value={selectedKeys ? selectedValue : undefined}
      defaultValue={defaultSelectedKeys ? defaultVal : undefined}
      onChange={(key: Key | null) => onSelectionChange?.(key)}
      isRequired={isRequired}
      isDisabled={isDisabled}
      isInvalid={isInvalid}
      className={className}
      aria-label={ariaLabel ?? (label ? undefined : name)}
      placeholder={placeholder}
      variant={variant}
      fullWidth={fullWidth}
    >
      {label && <HLabel>{label}</HLabel>}
      <SelectTrigger>
        <SelectValue />
      </SelectTrigger>
      {description && <HDescription>{description}</HDescription>}
      {isInvalid && errorMessage && <HFieldError>{errorMessage}</HFieldError>}
      <SelectPopover>
        <ListBox>{children}</ListBox>
      </SelectPopover>
    </HSelect>
  );
}

/* ------------------------------------------------------------------ */
/*  CompatTabs / CompatTab                                            */
/* ------------------------------------------------------------------ */

export interface CompatTabItem {
  key: string;
  title: ReactNode;
  children: ReactNode;
}

export interface CompatTabsProps {
  'aria-label'?: string;
  selectedKey?: string;
  onSelectionChange?: (key: Key) => void;
  className?: string;
  items?: CompatTabItem[];
  children?: ReactNode;
}

/**
 * Accepts v2-style Tab items with `title` and `key` props and renders them
 * using the v3 composable Tabs API.
 */
export function CompatTabs({
  'aria-label': ariaLabel,
  selectedKey,
  onSelectionChange,
  className,
  items,
  children,
}: Readonly<CompatTabsProps>) {
  if (items) {
    return (
      <HTabs selectedKey={selectedKey} onSelectionChange={onSelectionChange} className={className}>
        <HTabList aria-label={ariaLabel}>
          {items.map((item) => (
            <HTab key={item.key} id={item.key}>
              {item.title}
            </HTab>
          ))}
        </HTabList>
        {items.map((item) => (
          <HTabPanel key={item.key} id={item.key}>
            {item.children}
          </HTabPanel>
        ))}
      </HTabs>
    );
  }

  // Pass-through for cases where children are already v3 composable
  return (
    <HTabs selectedKey={selectedKey} onSelectionChange={onSelectionChange} className={className}>
      {children}
    </HTabs>
  );
}
