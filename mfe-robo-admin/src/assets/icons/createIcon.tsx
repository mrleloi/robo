import type { ReactNode } from 'react';

interface IconProps {
  readonly size?: number;
  readonly color?: string;
  readonly fill?: string;
  readonly className?: string;
}

interface CreateIconOptions {
  defaultSize?: number;
  defaultColor?: string;
  defaultFill?: string;
  viewBox?: string;
  xmlns?: boolean;
}

export function createIcon(
  children: (props: IconProps) => ReactNode,
  options: CreateIconOptions & { name?: string } = {},
) {
  const {
    defaultSize = 24,
    defaultColor = 'currentColor',
    defaultFill = 'none',
    viewBox = '0 0 24 24',
    xmlns = true,
    name,
  } = options;

  const Icon = ({
    size = defaultSize,
    color = defaultColor,
    fill = defaultFill,
    className,
  }: IconProps) => {
    return (
      <svg
        {...(xmlns ? { xmlns: 'http://www.w3.org/2000/svg' } : {})}
        width={size}
        height={size}
        viewBox={viewBox}
        fill={fill}
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
      >
        {children({ size, color, fill, className })}
      </svg>
    );
  };

  if (name) Icon.displayName = name;

  return Icon;
}

export function createSimpleIcon(children: ReactNode, options: CreateIconOptions = {}) {
  return createIcon(() => children, options);
}
