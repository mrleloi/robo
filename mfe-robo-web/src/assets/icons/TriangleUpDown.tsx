export default function TriangleUpDown({ size = 16 }: { size?: number }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      className="lucide lucide-triangle-up-down"
    >
      <path d="M12 5 l4 6 H8 Z" />
      <path d="M12 19 l4 -6 H8 Z" />
    </svg>
  );
}
