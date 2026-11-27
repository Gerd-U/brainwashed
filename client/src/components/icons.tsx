/** One icon family for the whole game (lucide: consistent 2px stroke). */
export {
  Check,
  Circle,
  Diamond,
  Download,
  Flame,
  Heart,
  MessageCircle,
  Mic,
  Pause,
  Pencil,
  Play,
  Repeat2,
  Send,
  Settings,
  SkipForward,
  Smile,
  Square,
  Square as StopIcon,
  Triangle,
  Trophy,
  ListChecks,
  Volume2,
  X,
  Zap,
  ZapOff,
  Eye,
  BellRing,
} from 'lucide-react';

import { Circle, Diamond, Square, Triangle } from 'lucide-react';

const SHAPES = [Triangle, Diamond, Circle, Square];

/** The A-D answer shape, filled so it reads at projector distance. */
export function OptionShape({ index, size = 26 }: { index: number; size?: number }) {
  const Shape = SHAPES[index] ?? Circle;
  return <Shape size={size} fill="currentColor" strokeWidth={0} aria-hidden />;
}
