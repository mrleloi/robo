import { createIcon } from './createIcon';

const TriangleDown = createIcon(() => <path d="M12 18 l6 -10 H6 Z" />, {
  defaultSize: 16,
  defaultFill: 'currentColor',
  defaultColor: 'none',
});

export default TriangleDown;
