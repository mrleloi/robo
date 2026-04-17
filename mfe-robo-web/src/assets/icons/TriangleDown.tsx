export default function TriangleDown({ size = 16 }: { size?: number }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      className="lucide lucide-triangle-down"
    >
      <path d="M12 18 l6 -10 H6 Z" />
    </svg>
  );
}
