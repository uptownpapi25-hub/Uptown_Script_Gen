export interface ScriptSegment {
  content: string;
  type: 'original' | 'injected';
}

// Map Elements
export interface ZoneOptions {
  name: string;
  spawnerTargetName: string;
  isBuyable: boolean;
  buyType: 'door' | 'debris';
  cost: number;
  unlockTargetName: string;
  hintString: string;
}

export interface ZoneManagerOptions {
  enabled: boolean;
  zones: ZoneOptions[];
}

export interface PowerSwitchOptions {
  enabled: boolean;
  isFree: boolean;
  cost: number;
  targetName: string;
  hintString: string;
}

export interface WallbuyWeaponOptions {
  cost: number;
  weaponName: string;
  triggerTargetName: string;
  modelTargetName: string;
}

export interface WallbuyOptions {
  enabled: boolean;
  weapons: WallbuyWeaponOptions[];
}

export interface ElectricTrapOptions {
  enabled: boolean;
  cost: number;
  duration: number;
  cooldown: number;
  triggerTargetName: string;
  modelTargetName: string;
  hintString: string;
}

export interface ElevatorFloorOptions {
  floorName: string;
  triggerTargetName: string;
  doorLeftTargetName: string;
  doorRightTargetName: string;
}

export interface ElevatorOptions {
  enabled: boolean;
  costEnabled: boolean;
  cost: number;
  modelTargetName: string;
  interiorTriggerTargetName: string;
  interiorHintString: string;
  elevatorDoorLeftTargetName: string;
  elevatorDoorRightTargetName: string;
  floors: ElevatorFloorOptions[];
  soundsEnabled: boolean;
  startSound: string;
  loopSound: string;
  stopSound: string;
  doorOpenSound: string;
  doorCloseSound: string;
}

export interface BuildablePart {
  partName: string;
  triggerTargetName: string;
  modelTargetName: string;
  hintString: string;
}

export interface BuildableShieldOptions {
  enabled: boolean;
  workbenchTargetName: string;
  parts: BuildablePart[];
}

export interface BuyableEndingOptions {
  enabled: boolean;
  cost: number;
  triggerTargetName: string;
  hintString: string;
}

export interface CustomBuildablePart {
  partName: string;
  triggerTargetName: string;
  modelTargetName: string;
  hintString: string;
}

export interface CustomBuildableOptions {
  buildableName: string;
  workbenchTargetName: string;
  rewardWeapon: string;
  parts: CustomBuildablePart[];
}

export interface CustomBuildablesManager {
  enabled: boolean;
  buildables: CustomBuildableOptions[];
}

export interface CustomScript {
  name: string;
  content: string;
}

export interface CustomScriptsManager {
  enabled: boolean;
  scripts: CustomScript[];
}

export interface DoorOptions {
  name: string;
  type: 'door' | 'debris' | 'magic' | 'key';
  cost: number;
  triggerTargetName: string;
  hintString: string;
  modelTargetName: string; 
  // Door model options
  doorCount: 'single' | 'double';
  openingStyle: 'rotate' | 'slide';
  doorLeftTargetName: string; 
  doorRightTargetName: string;
  // Sound options
  openSound: string;
  lockedSound: string;
  // Flag/Key options
  requiresFlag: string;
  keyName: string;
  keyObtainMethod: 'start' | 'zombie_drop';
  zombieTargetName: string;
  keyModelTargetName: string;
  keyPickupHintString: string;
  keyPickupSound: string;
}

export interface DoorManagerOptions {
  enabled: boolean;
  doors: DoorOptions[];
}

export interface VideoOptions {
  videoAlias: string;
  resolution: '720p' | '1080p';
  isFree: boolean;
  cost: number;
  triggerTargetName: string;
  hintString: string;
}

export interface VideoManagerOptions {
  enabled: boolean;
  videos: VideoOptions[];
}

export interface MagicBoxLocationOptions {
  locationName: string;
  triggerTargetName: string;
  modelTargetName: string;
}

export interface MagicBoxOptions {
  enabled: boolean;
  cost: number;
  moveCost: number;
  teddyBearSound: string;
  locations: MagicBoxLocationOptions[];
}

export interface TeleporterPadOptions {
  name: string;
  triggerTargetName: string;
  modelTargetName: string;
  destinationTargetName: string; // script_origin
  hintString: string;
}

export interface TeleporterOptions {
  name: string;
  type: 'standard' | 'power_activated';
  isFree: boolean;
  cost: number;
  // Sounds
  teleportSound: string;
  lockedSound: string;
  // FX
  teleportFX: string;
  padIdleFX: string;
  padActiveFX: string;
  // Pads
  pads: TeleporterPadOptions[];
}

export interface TeleporterManagerOptions {
  enabled: boolean;
  teleporters: TeleporterOptions[];
}


// Custom Sounds
export interface SoundOptions {
  soundAlias: string;
  isFree: boolean;
  cost: number;
  cooldown: number;
  playbackType: '3d' | '2d_player' | '2d_all';
  triggerTargetName: string;
  hintString: string;
}

export interface SoundManagerOptions {
  enabled: boolean;
  sounds: SoundOptions[];
}


// Player Abilities
export interface DoubleJumpOptions {
  enabled: boolean;
  cost: number;
}

export interface PhdFlopperOptions {
  enabled: boolean;
  cost: number;
}

export interface StaminUpOptions {
  enabled: boolean;
  cost: number;
  triggerTargetName: string;
}

export interface SpeedColaOptions {
  enabled: boolean;
  cost: number;
  triggerTargetName: string;
}

export interface JuggernogOptions {
  enabled: boolean;
  cost: number;
  triggerTargetName: string;
}

export interface WidowsWineOptions {
  enabled: boolean;
  cost: number;
  triggerTargetName: string;
}

export interface CustomPowerupOptions {
  name: string;
  cost: number;
  powerupName: string;
  triggerTargetName: string;
  hintString: string;
}

export interface CustomPowerupsManager {
  enabled: boolean;
  powerups: CustomPowerupOptions[];
}


export interface Options {
  // Debug options
  godMode: boolean;
  infiniteAmmo: boolean;
  maxPoints: boolean;
  giveWeapon: boolean;
  startingWeapon: string;
  zombieHealthMultiplier: number;
  zombieSpeedMultiplier: number;
  disableZombieSpawns: boolean;
  disableDogSpawns: boolean;
  roundSkip: boolean;
  startingRound: number;

  // Map Elements
  buildableShield: BuildableShieldOptions;
  buyableEnding: BuyableEndingOptions;
  customBuildables: CustomBuildablesManager;
  customScripts: CustomScriptsManager;
  doorManager: DoorManagerOptions;
  electricTrap: ElectricTrapOptions;
  elevator: ElevatorOptions;
  magicBox: MagicBoxOptions;
  powerSwitch: PowerSwitchOptions;
  teleporterManager: TeleporterManagerOptions;
  videoManager: VideoManagerOptions;
  wallbuyWeapons: WallbuyOptions;
  zoneManager: ZoneManagerOptions;
  
  // Custom Sounds
  soundManager: SoundManagerOptions;

  // Player Abilities
  customPowerupsManager: CustomPowerupsManager;
  doubleJump: DoubleJumpOptions;
  juggernog: JuggernogOptions;
  phdFlopper: PhdFlopperOptions;
  speedCola: SpeedColaOptions;
  staminUp: StaminUpOptions;
  widowsWine: WidowsWineOptions;
  
  // Kept for simple zone file generation
  customPowerups: boolean; 
}