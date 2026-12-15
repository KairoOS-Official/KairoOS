import { invokeCommand } from './client';
import { GamepadMapping } from '../types';
import { DetectedController } from '../types/gamepad';

export async function getGamepadMappings(): Promise<GamepadMapping[]> {
  return invokeCommand<GamepadMapping[]>('get_gamepad_mappings');
}

export async function saveGamepadMappings(mappings: GamepadMapping[]): Promise<void> {
  return invokeCommand<void>('save_gamepad_mappings', { mappings });
}

export async function detectGamepads(): Promise<DetectedController[]> {
  return invokeCommand<DetectedController[]>('detect_gamepads');
}

export async function initSdlGamepad(): Promise<void> {
  return invokeCommand<void>('init_sdl_gamepad');
}

export async function loadGamepadDb(path: string): Promise<number> {
  return invokeCommand<number>('load_gamepad_db', { path });
}

export async function parseGamepadDb(path: string): Promise<any[]> {
  return invokeCommand<any[]>('parse_gamepad_db', { path });
}
