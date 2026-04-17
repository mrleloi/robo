import { createIcon } from './createIcon';

const TriangleUpDown = createIcon(
  () => (
    <>
      <path d="M12 5 l4 6 H8 Z" />
      <path d="M12 19 l4 -6 H8 Z" />
    </>
  ),
  { defaultSize: 16, defaultFill: 'currentColor', defaultColor: 'none' },
);

export default TriangleUpDown;
