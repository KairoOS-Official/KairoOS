import { invokeCommand } from './client';
import { LibretroCoreInfo, MameMachine, ScanStats } from '../types';

export async function scanRomsDirectory(path: string, calculateHashes: boolean = false): Promise<ScanStats> {
  return invokeCommand<ScanStats>('scan_roms_directory', { path, calculateHashes });
}

export async function getLibretroCores(infoDir: string, coresDir?: string): Promise<LibretroCoreInfo[]> {
  return invokeCommand<LibretroCoreInfo[]>('get_libretro_cores', { infoDir, coresDir });
}

export async function parseMameListxmlFile(path: string): Promise<MameMachine[]> {
  return invokeCommand<MameMachine[]>('parse_mame_listxml_file', { path });
}
