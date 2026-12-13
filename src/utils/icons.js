import {
  Award,
  BarChart3,
  Bot,
  Check,
  Crown,
  Flame,
  HelpCircle,
  History,
  Home,
  Play,
  RotateCcw,
  Settings,
  ShieldAlert,
  Sparkles,
  Swords,
  Trash2,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
  Zap
} from 'lucide';
import { createIcons } from 'lucide';

const ICON_SET = {
  Award,
  BarChart3,
  Bot,
  Check,
  Crown,
  Flame,
  HelpCircle,
  History,
  Home,
  Play,
  RotateCcw,
  Settings,
  ShieldAlert,
  Sparkles,
  Swords,
  Trash2,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
  Zap
};

/**
 * Hydrates all `[data-lucide]` elements inside `root` using tree-shaken Lucide icons.
 * @param {ParentNode} root
 */
export function hydrateIcons(root = document) {
  createIcons({
    icons: ICON_SET,
    root
  });
}
