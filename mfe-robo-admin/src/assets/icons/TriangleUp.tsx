import { createIcon } from './createIcon';

const TriangleUp = createIcon(() => <path d="M12 6 l6 10 H6 Z" />, {
  defaultSize: 16,
  defaultFill: 'currentColor',
  defaultColor: 'none',
});

export default TriangleUp;
