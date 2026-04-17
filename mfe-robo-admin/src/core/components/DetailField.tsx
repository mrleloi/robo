interface DetailFieldProps {
  readonly label: string;
  readonly children: React.ReactNode;
  readonly className?: string;
  /** Additional className for the dd element */
  readonly valueClassName?: string;
}

export function DetailField({
  label,
  children,
  className,
  valueClassName = 'text-foreground',
}: DetailFieldProps) {
  return (
    <div className={className}>
      <dt className="text-sm font-medium text-default-500">{label}</dt>
      <dd className={`mt-1 text-sm ${valueClassName}`}>{children}</dd>
    </div>
  );
}
