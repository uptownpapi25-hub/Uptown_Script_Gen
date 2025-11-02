
import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import EditorPanel from './components/EditorPanel';
import OptionsModal from './components/OptionsModal';
import { Options, ScriptSegment } from './types';
import { generateGsc } from './services/gscGenerator';
import { generateZoneFile } from './services/zoneFileGenerator';

export const initialOptions: Options = {
  // Debug options
  godMode: false,
  infiniteAmmo: false,
  maxPoints: false,
  giveWeapon: false,
  startingWeapon: 'rk5',
  zombieHealthMultiplier: 1,
  zombieSpeedMultiplier: 1,
  disableZombieSpawns: false,
  disableDogSpawns: false,
  roundSkip: false,
  startingRound: 1,
  customPowerups: false,

  // Map Elements
  buildableShield: {
    enabled: false,
    workbenchTargetName: 'shield_workbench',
    parts: [
      { partName: 'shield_part_1', triggerTargetName: 'shield_part_1_trigger', modelTargetName: 'shield_part_1_model', hintString: 'Hold [{+activate}] to pick up Shield Part' }
    ],
  },
  buyableEnding: {
    enabled: false,
    cost: 50000,
    triggerTargetName: 'buyable_ending_trigger',
    hintString: 'Hold [{+activate}] to complete the easter egg [{cost}]',
  },
  customBuildables: { 
    enabled: false, 
    buildables: [
      { buildableName: 'acid_trap', workbenchTargetName: 'acid_trap_workbench', rewardWeapon: 'acid_trap_weapon', parts: [
        { partName: 'acid_trap_part_1', triggerTargetName: 'acid_trap_part_1_trigger', modelTargetName: 'acid_trap_part_1_model', hintString: 'Hold [{+activate}] to pick up part' }
      ]}
    ] 
  },
  customScripts: { enabled: false, scripts: [] },
  doorManager: {
    enabled: false,
    doors: [
      { name: 'Spawn Exit Door', type: 'door', cost: 750, triggerTargetName: 'spawn_door_trigger', hintString: 'Hold [{+activate}] to open door [{cost}]', doorCount: 'double', openingStyle: 'rotate', doorLeftTargetName: 'spawn_door_l', doorRightTargetName: 'spawn_door_r', openSound: 'zmb_door_buy', lockedSound: 'zmb_door_locked', modelTargetName: '', requiresFlag: '', keyName: '', keyObtainMethod: 'start', zombieTargetName: '', keyModelTargetName: '', keyPickupHintString: '', keyPickupSound: '' },
      { name: 'Debris to Power', type: 'debris', cost: 1250, triggerTargetName: 'debris_trigger', modelTargetName: 'debris_model', hintString: 'Hold [{+activate}] to clear debris [{cost}]', doorCount: 'single', openingStyle: 'rotate', doorLeftTargetName: '', doorRightTargetName: '', openSound: 'zmb_door_buy', lockedSound: 'zmb_door_locked', requiresFlag: '', keyName: '', keyObtainMethod: 'start', zombieTargetName: '', keyModelTargetName: '', keyPickupHintString: '', keyPickupSound: '' },
      { name: 'Cell Door', type: 'key', cost: 0, triggerTargetName: 'cell_door_trigger', hintString: 'This door is locked. Find the key.', doorCount: 'single', openingStyle: 'slide', doorLeftTargetName: 'cell_door', doorRightTargetName: '', openSound: 'zmb_door_buy', lockedSound: 'zmb_door_locked', modelTargetName: '', requiresFlag: '', keyName: 'cell_key', keyObtainMethod: 'zombie_drop', zombieTargetName: 'key_zombie', keyModelTargetName: 'mdl_cell_key', keyPickupHintString: 'Hold [{+activate}] to pick up Cell Key', keyPickupSound: 'zmb_keys_jingle' },
    ]
  },
  electricTrap: { enabled: false, cost: 1000, duration: 30, cooldown: 60, triggerTargetName: 'trap_switch', modelTargetName: 'trap_model', hintString: 'Hold [{+activate}] to activate trap [{cost}]' },
  elevator: {
    enabled: false,
    costEnabled: false,
    cost: 500,
    modelTargetName: 'elevator_model',
    interiorTriggerTargetName: 'elevator_interior_trigger',
    interiorHintString: 'Hold [{+activate}] to select floor [{cost}]',
    elevatorDoorLeftTargetName: 'elevator_door_l',
    elevatorDoorRightTargetName: 'elevator_door_r',
    floors: [
        { floorName: 'Floor 1', triggerTargetName: 'elevator_floor1_trigger', doorLeftTargetName: 'floor1_door_l', doorRightTargetName: 'floor1_door_r' },
        { floorName: 'Floor 2', triggerTargetName: 'elevator_floor2_trigger', doorLeftTargetName: 'floor2_door_l', doorRightTargetName: 'floor2_door_r' },
    ],
    soundsEnabled: false,
    startSound: 'evt_elevator_start',
    loopSound: 'evt_elevator_loop',
    stopSound: 'evt_elevator_stop',
    doorOpenSound: 'evt_elevator_door_open',
    doorCloseSound: 'evt_elevator_door_close',
  },
  magicBox: {
    enabled: false,
    cost: 950,
    moveCost: 10,
    teddyBearSound: 'zmb_magicbox_teddy',
    locations: [
      { locationName: 'Spawn Room Box', triggerTargetName: 'magicbox_trigger_1', modelTargetName: 'magicbox_model_1' }
    ],
  },
  powerSwitch: { enabled: false, isFree: false, cost: 0, targetName: 'power_switch', hintString: 'Hold [{+activate}] to turn on power [{cost}]' },
  teleporterManager: {
    enabled: false,
    teleporters: [
      {
        name: 'Main Teleporter',
        type: 'power_activated',
        isFree: false,
        cost: 500,
        teleportSound: 'evt_teleport',
        lockedSound: 'zmb_door_locked',
        teleportFX: 'fx/misc/teleport_flash',
        padIdleFX: 'fx/env/powerup_on',
        padActiveFX: 'fx/env/powerup_on_perm',
        pads: [
          { name: 'Pad A', triggerTargetName: 'teleporter_a_trigger', modelTargetName: 'teleporter_a_model', destinationTargetName: 'teleporter_b_dest', hintString: 'Hold [{+activate}] to teleport [{cost}]' },
          { name: 'Pad B', triggerTargetName: 'teleporter_b_trigger', modelTargetName: 'teleporter_b_model', destinationTargetName: 'teleporter_a_dest', hintString: 'Hold [{+activate}] to teleport [{cost}]' }
        ]
      }
    ]
  },
  videoManager: {
    enabled: false,
    videos: [
      { videoAlias: 'intro_cutscene', resolution: '720p', isFree: true, cost: 0, triggerTargetName: 'video_trigger_1', hintString: 'Hold [{+activate}] to play video' }
    ],
  },
  wallbuyWeapons: { 
    enabled: false, 
    weapons: [
      { cost: 500, weaponName: 'rk5', triggerTargetName: 'wallbuy_1', modelTargetName: 'mdl_wallbuy_1' }
    ] 
  },
  zoneManager: { 
    enabled: false, 
    zones: [
      { name: 'zone_1', spawnerTargetName: 'zone_1_spawners', isBuyable: false, buyType: 'door', cost: 0, unlockTargetName: '', hintString: '' },
      { name: 'zone_2', spawnerTargetName: 'zone_2_spawners', isBuyable: true, buyType: 'door', cost: 1000, unlockTargetName: 'door_to_zone_2', hintString: 'Hold [{+activate}] to open door [{cost}]' }
    ] 
  },
  
  // Custom Sounds
  soundManager: { 
    enabled: false, 
    sounds: [
        { soundAlias: 'ui_zm_cha_ching', isFree: false, cost: 100, cooldown: 10, playbackType: '2d_player', triggerTargetName: 'sound_trigger_1', hintString: 'Activate Sound [{cost}]' }
    ]
  },

  // Player Abilities
  customPowerupsManager: { 
    enabled: false, 
    powerups: [
      { name: 'Bonus Points', cost: 500, powerupName: 'bonus_points_powerup', triggerTargetName: 'bonus_points_trigger', hintString: 'Hold [{+activate}] to buy Bonus Points [{cost}]' }
    ] 
  },
  doubleJump: { enabled: false, cost: 5000 },
  juggernog: { enabled: false, cost: 2500, triggerTargetName: 'juggernog_trigger' },
  phdFlopper: { enabled: false, cost: 2000 },
  speedCola: { enabled: false, cost: 3000, triggerTargetName: 'speedcola_trigger' },
  staminUp: { enabled: false, cost: 2000, triggerTargetName: 'staminup_trigger' },
  widowsWine: { enabled: false, cost: 4000, triggerTargetName: 'widowswine_trigger' },
};

const iconBase64 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

const loadOptionsFromStorage = (): Options => {
  try {
    const savedOptionsJSON = localStorage.getItem('uptown-script-generator-config');
    if (savedOptionsJSON) {
      const savedOptions = JSON.parse(savedOptionsJSON);
      return { ...initialOptions, ...savedOptions };
    }
  } catch (error) {
    console.error("Failed to load or parse options from localStorage", error);
  }
  return initialOptions;
};

const App = () => {
  const [options, setOptions] = useState<Options>(loadOptionsFromStorage);
  const [script, setScript] = useState<ScriptSegment[]>([]);
  const [originalScript, setOriginalScript] = useState<string>('');
  const [zoneFileContent, setZoneFileContent] = useState<ScriptSegment[]>([]);
  const [originalZoneFile, setOriginalZoneFile] = useState<string>('');
  const [isOptionsModalOpen, setIsOptionsModalOpen] = useState(false);

  // File System Access API state
  const [directoryHandle, setDirectoryHandle] = useState<FileSystemDirectoryHandle | null>(null);
  const [gscFiles, setGscFiles] = useState<FileSystemFileHandle[]>([]);
  const [zoneFiles, setZoneFiles] = useState<FileSystemFileHandle[]>([]);
  const [selectedGscFile, setSelectedGscFile] = useState<FileSystemFileHandle | null>(null);
  const [selectedZoneFile, setSelectedZoneFile] = useState<FileSystemFileHandle | null>(null);
  const [fileError, setFileError] = useState<string>('');

  useEffect(() => {
    const generatedGsc = generateGsc(options, originalScript);
    setScript(generatedGsc);
    const generatedZoneFile = generateZoneFile(options, originalZoneFile);
    setZoneFileContent(generatedZoneFile);
  }, [options, originalScript, originalZoneFile]);
  
  const handleSelectFolder = async () => {
    try {
      setFileError(''); // Reset error state on new attempt
      const handle = await (window as any).showDirectoryPicker();
      setDirectoryHandle(handle);
      const gsc: FileSystemFileHandle[] = [];
      const zone: FileSystemFileHandle[] = [];
      for await (const entry of handle.values()) {
        if (entry.kind === 'file') {
          if (entry.name.endsWith('.gsc')) {
            gsc.push(entry);
          } else if (entry.name.endsWith('.zone') || entry.name.endsWith('.csv')) {
            zone.push(entry);
          }
        }
      }
      setGscFiles(gsc);
      setZoneFiles(zone);
      setSelectedGscFile(null);
      setOriginalScript('');
      setSelectedZoneFile(null);
      setOriginalZoneFile('');
    } catch (err) {
      console.error('Error selecting folder:', err);
       // Handle user cancellation gracefully
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      // Handle the cross-origin iframe security error
      if ((err instanceof DOMException && err.name === 'SecurityError') || (err as Error).message.includes("Cross origin sub frames")) {
        setFileError("Folder selection is blocked by browser security. This commonly occurs when the app is in a sandboxed environment (like an iframe). Please try opening the app in its own standalone browser tab.");
      } else {
        setFileError("An unexpected error occurred. Please check the browser console for more details.");
      }
    }
  };

  const loadFileContent = async (
    fileHandle: FileSystemFileHandle, 
    setContent: React.Dispatch<React.SetStateAction<string>>,
    setSelectedFile: React.Dispatch<React.SetStateAction<FileSystemFileHandle | null>>
  ) => {
    try {
      const file = await fileHandle.getFile();
      const content = await file.text();
      setContent(content);
      setSelectedFile(fileHandle);
    } catch (err) {
      console.error('Error loading file content:', err);
    }
  };

  const saveFileContent = async (
    fileHandle: FileSystemFileHandle | null,
    contentSegments: ScriptSegment[]
  ): Promise<boolean> => {
    if (!fileHandle) {
      alert('No file selected to save.');
      return false;
    }
    try {
      const writable = await fileHandle.createWritable();
      const fullContent = contentSegments.map(segment => segment.content).join('');
      await writable.write(fullContent);
      await writable.close();
      return true;
    } catch (err) {
      console.error('Error saving file:', err);
      alert(`Failed to save ${fileHandle.name}. See console for details.`);
      return false;
    }
  };

  return (
    <div className="bg-bo-darker text-white min-h-screen font-sans flex flex-col">
      <header className="bg-bo-dark p-4 flex justify-between items-center border-b-2 border-bo-gray shadow-lg">
        <div className="flex items-center">
          <img src={iconBase64} alt="Uptown Script Generator Logo" className="h-12 w-12 mr-4 rounded-full border-2 border-bo-cyan"/>
          <div>
            <h1 className="text-2xl font-bold text-white">Uptown Script Generator</h1>
            <p className="text-sm text-bo-light-gray">Black Ops 3 Zombies GSC & Zone File Tool</p>
          </div>
        </div>
        <button 
          onClick={() => setIsOptionsModalOpen(true)}
          className="bg-bo-gray hover:bg-bo-darker border-2 border-bo-light-gray/50 text-white font-semibold py-2 px-4 rounded-lg transition-colors"
        >
          Options & Help
        </button>
      </header>

      <main className="flex-grow flex flex-col lg:flex-row overflow-hidden">
        <aside className="w-full lg:max-w-md xl:max-w-lg bg-bo-darker p-4 overflow-y-auto border-r-2 border-bo-gray">
          <Sidebar 
            options={options} 
            setOptions={setOptions} 
            initialOptions={initialOptions} 
            directoryHandle={directoryHandle}
            gscFiles={gscFiles}
            zoneFiles={zoneFiles}
            onSelectFolder={handleSelectFolder}
            onLoadGsc={(handle) => loadFileContent(handle, setOriginalScript, setSelectedGscFile)}
            onLoadZone={(handle) => loadFileContent(handle, setOriginalZoneFile, setSelectedZoneFile)}
            fileError={fileError}
          />
        </aside>
        <section className="w-full p-0 flex flex-col">
          <EditorPanel 
            script={script}
            zoneFileContent={zoneFileContent}
            options={options}
            selectedGscFile={selectedGscFile}
            selectedZoneFile={selectedZoneFile}
            onSaveGsc={() => saveFileContent(selectedGscFile, script)}
            onSaveZone={() => saveFileContent(selectedZoneFile, zoneFileContent)}
          />
        </section>
      </main>

      {isOptionsModalOpen && <OptionsModal onClose={() => setIsOptionsModalOpen(false)} />}
    </div>
  );
};

export default App;
