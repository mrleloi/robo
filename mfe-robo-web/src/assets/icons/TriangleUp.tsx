export default function TriangleUp({ size = 16 }: { size?: number }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      className="lucide lucide-triangle-up"
    >
      <path d="M12 6 l6 10 H6 Z" />
    </svg>
  );
}
