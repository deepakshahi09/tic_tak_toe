import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import './styles/screens.css';

import { PhaserGameController } from './game/PhaserGame.js';
import { StorageManager } from './managers/StorageManager.js';
import { ProgressionManager } from './managers/ProgressionManager.js';
import { AudioManager } from './managers/AudioManager.js';
import { PlatformManager } from './managers/PlatformManager.js';
import { UIController } from './ui/UIController.js';

async function bootstrap() {
  const canvasContainer = document.getElementById('game-canvas-container');
  const uiRoot = document.getElementById('ui-root');
  const toastContainer = document.getElementById('toast-container');
  const announcer = document.getElementById('sr-announcer');

  const platform = new PlatformManager();
  platform.loadingStart();
  await platform.init();

  const storage = new StorageManager();
  const settings = storage.loadSettings();
  const progression = new ProgressionManager(storage);
  const audio = new AudioManager(settings);
  audio.init();

  let uiController = null;

  const phaserController = new PhaserGameController(canvasContainer, () => {
    uiController?.onPhaserReady();
    platform.loadingStop();
  });

  uiController = new UIController({
    uiRoot,
    toastContainer,
    announcer,
    phaserController,
    storage,
    progression,
    audio,
    platform
  });

  uiController.init();
  phaserController.init();

  window.addEventListener('beforeunload', () => {
    uiController.destroy();
    audio.destroy();
    platform.destroy();
    phaserController.destroy();
  });
}

bootstrap().catch((err) => {
  console.error('Failed to bootstrap TIC TAC TOE: ULTIMATE ARENA:', err);
});
