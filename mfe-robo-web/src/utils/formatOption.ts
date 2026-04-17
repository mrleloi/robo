export const formatOptionValue = (value: string): string => {
  const formatted = value.split('_').join(' ');
  return formatted.charAt(0).toUpperCase() + formatted.slice(1).toLowerCase();
};
