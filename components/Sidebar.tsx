
import React, { useState, ReactNode } from 'react';
import { 
  Options,
  ZoneOptions,
  WallbuyWeaponOptions,
  ElevatorFloorOptions,
  BuildablePart,
  CustomBuildableOptions,
  CustomBuildablePart,
  CustomScript,
  VideoOptions,
  SoundOptions,
  CustomPowerupOptions,
  MagicBoxLocationOptions,
  DoorOptions,
  TeleporterOptions,
  TeleporterPadOptions
} from '../types';
import CheckboxOption from './CheckboxOption';
import InputOption from './InputOption';
import HintStringOption from './HintStringOption';

// Props for the Sidebar
interface SidebarProps {
  options: Options;
  setOptions: React.Dispatch<React.SetStateAction<Options>>;
  initialOptions: Options;
  directoryHandle: FileSystemDirectoryHandle | null;
  gscFiles: FileSystemFileHandle[];
  zoneFiles: FileSystemFileHandle[];
  onSelectFolder: () => void;
  onLoadGsc: (handle: FileSystemFileHandle) => void;
  onLoadZone: (handle: FileSystemFileHandle) => void;
  fileError?: string;
}

const BO3_WEAPONS = [
    'rk5', 'sheiva', 'lcar9', 'krm262', 'kuda', 'vesper', 'kn44', 'vmp', 'hvk30', 'manofwar',
    'argus', 'brecci', 'haymaker12', 'gorgon', 'dingo', 'brm', 'locus', 'drakon', 'svg100',
    'xm53', 'ray_gun', 'wonderwaffe_dg2_zm', 'thundergun', 'bowie_knife'
];

const PRESET_SOUNDS = {
  "UI/Feedback": ["ui_zm_cha_ching", "ui_zm_fail", "ui_zm_power_on", "zmb_keys_jingle"],
  "Music": ["mus_zm_easter_egg_1", "mus_zm_round_start", "mus_zm_game_over"],
  "Ambience": ["amb_generator_rumble", "amb_wind_gust", "amb_insect_swarm"]
};


// Reusable Accordion component for individual features
const Accordion: React.FC<{ title: ReactNode; children: ReactNode; defaultOpen?: boolean; onReset?: () => void }> = ({ title, children, defaultOpen = false, onReset }) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className="border-b border-bo-gray">
      <div className="w-full text-left p-4 bg-bo-dark hover:bg-opacity-80 transition-colors flex justify-between items-center">
        <button onClick={() => setIsOpen(!isOpen)} className="flex-grow flex items-center justify-between text-left">
            <div className="text-xl font-bold text-white">{title}</div>
            <span className="text-2xl text-bo-cyan">{isOpen ? '−' : '+'}</span>
        </button>
        {onReset && (
             <button onClick={onReset} className="ml-4 text-xs bg-bo-orange text-white px-2 py-1 rounded hover:bg-opacity-80">Reset</button>
        )}
      </div>
      {isOpen && (
        <div className="p-4 space-y-4 bg-bo-darker">
          {children}
        </div>
      )}
    </div>
  );
};


// Main Sidebar component
const Sidebar: React.FC<SidebarProps> = ({ options, setOptions, initialOptions, directoryHandle, gscFiles, zoneFiles, onSelectFolder, onLoadGsc, onLoadZone, fileError }) => {
  type Tab = 'debug' | 'main' | 'elements' | 'sounds' | 'abilities';
  const [activeTab, setActiveTab] = useState<Tab>('debug');
  const [collapsedFloors, setCollapsedFloors] = useState<Record<number, boolean>>({});
  const [saveButtonText, setSaveButtonText] = useState('Save Config');
  const [loadButtonText, setLoadButtonText] = useState('Load Config');

  const getTabClass = (tabName: Tab) => {
    return activeTab === tabName
      ? 'bg-bo-dark text-bo-orange border-bo-orange'
      : 'bg-bo-gray text-white border-transparent hover:bg-bo-darker';
  };

  const handleSave = () => {
    try {
      localStorage.setItem('uptown-script-generator-config', JSON.stringify(options));
      setSaveButtonText('Saved!');
      setTimeout(() => setSaveButtonText('Save Config'), 2000);
    } catch (error) {
      console.error("Failed to save options to localStorage", error);
      setSaveButtonText('Error!');
      setTimeout(() => setSaveButtonText('Save Config'), 2000);
    }
  };

  const handleLoad = () => {
    if (window.confirm('Are you sure you want to load the saved configuration? This will overwrite your current settings.')) {
      try {
        const savedOptions = localStorage.getItem('uptown-script-generator-config');
        if (savedOptions) {
          setOptions(JSON.parse(savedOptions));
          setLoadButtonText('Loaded!');
          setTimeout(() => setLoadButtonText('Load Config'), 2000);
        } else {
          alert('No saved configuration found.');
        }
      } catch (error) {
        console.error("Failed to load or parse options from localStorage", error);
        setLoadButtonText('Error!');
        setTimeout(() => setLoadButtonText('Load Config'), 2000);
      }
    }
  };

  const handleResetSection = (sectionKey: keyof Options) => {
    setOptions(prev => ({
        ...prev,
        [sectionKey]: initialOptions[sectionKey]
    }));
  };
  
  // Generic handler for top-level options
  const handleChange = (field: keyof Options, value: any) => {
    setOptions(prev => ({ ...prev, [field]: value }));
  };

  // Generic handler for nested options (e.g., options.powerSwitch.cost)
  const handleNestedChange = (parent: keyof Options, field: string, value: any) => {
    setOptions(prev => ({
      ...prev,
      [parent]: {
        ...(prev[parent] as object),
        [field]: value,
      },
    }));
  };

  // Generic handler for array updates
  const handleArrayChange = <T,>(parent: keyof Options, arrayName: string, index: number, field: keyof T, value: any) => {
      setOptions(prev => {
          const parentState = prev[parent] as any;
          const newArray = [...parentState[arrayName]];
          newArray[index] = { ...newArray[index], [field]: value };
          return { ...prev, [parent]: { ...parentState, [arrayName]: newArray } }
      });
  };
  
  const handleNestedArrayChange = <T,>(grandparent: keyof Options, parentArrayName: string, parentIndex: number, childArrayName: string, childIndex: number, field: keyof T, value: any) => {
     setOptions(prev => {
        const grandparentState = prev[grandparent] as any;
        const newParentArray = [...grandparentState[parentArrayName]];
        const parentObject = { ...newParentArray[parentIndex] };
        const newChildArray = [...parentObject[childArrayName]];
        newChildArray[childIndex] = { ...newChildArray[childIndex], [field]: value };
        parentObject[childArrayName] = newChildArray;
        newParentArray[parentIndex] = parentObject;
        return { ...prev, [grandparent]: { ...grandparentState, [parentArrayName]: newParentArray } };
     });
  };

  const addToArray = <T,>(parent: keyof Options, arrayName: string, newItem: T) => {
      setOptions(prev => {
          const parentState = prev[parent] as any;
          return { ...prev, [parent]: { ...parentState, [arrayName]: [...parentState[arrayName], newItem] } }
      })
  };
  
  const addToArrayNested = (grandparent: keyof Options, parentArrayName: string, parentIndex: number, childArrayName: string, newItem: any) => {
    setOptions(prev => {
      const grandparentState = prev[grandparent] as any;
      const newParentArray = [...grandparentState[parentArrayName]];
      const parentObject = { ...newParentArray[parentIndex] };
      const newChildArray = parentObject[childArrayName] ? [...parentObject[childArrayName], newItem] : [newItem];
      parentObject[childArrayName] = newChildArray;
      newParentArray[parentIndex] = parentObject;
      return { ...prev, [grandparent]: { ...grandparentState, [parentArrayName]: newParentArray }};
    });
  };


  const removeFromArray = (parent: keyof Options, arrayName: string, index: number) => {
      setOptions(prev => {
          const parentState = prev[parent] as any;
          const newArray = [...parentState[arrayName]];
          newArray.splice(index, 1);
          return { ...prev, [parent]: { ...parentState, [arrayName]: newArray } }
      });
  };
  
  const removeFromArrayNested = (grandparent: keyof Options, parentArrayName: string, parentIndex: number, childArrayName: string, childIndex: number) => {
    setOptions(prev => {
      const grandparentState = prev[grandparent] as any;
      const newParentArray = [...grandparentState[parentArrayName]];
      const parentObject = { ...newParentArray[parentIndex] };
      const newChildArray = [...parentObject[childArrayName]];
      newChildArray.splice(childIndex, 1);
      parentObject[childArrayName] = newChildArray;
      newParentArray[parentIndex] = parentObject;
      return { ...prev, [grandparent]: { ...grandparentState, [parentArrayName]: newParentArray }};
    });
  };


   const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, onAdd: (script: CustomScript) => void) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const content = event.target?.result as string;
        onAdd({ name: file.name, content });
      };
      reader.readAsText(file);
    }
  };

  const renderSectionHeader = (title: string, enabled: boolean, onToggle: () => void) => (
    <div className="flex items-center gap-2">
      <input 
        type="checkbox" 
        checked={enabled} 
        onChange={onToggle}
        className="form-checkbox h-5 w-5 text-bo-cyan bg-bo-gray border-bo-light-gray rounded focus:ring-bo-cyan"
      />
      <span>{title}</span>
    </div>
  )
    
  return (
    <div className="h-full flex flex-col bg-bo-darker">
        <div className="p-4 bg-bo-dark border-b-2 border-bo-gray">
             <h1 className="text-2xl font-bold text-white mb-2">Feature Configuration</h1>
             <p className="text-sm text-bo-light-gray">Select features below or load your existing map files to modify them.</p>

             <div className="mt-4 p-3 bg-bo-darker rounded-lg border border-bo-gray">
                <h2 className="text-lg font-semibold text-bo-cyan mb-3">File Management</h2>
                <button 
                  onClick={onSelectFolder}
                  className="w-full bg-bo-cyan text-bo-darker font-bold py-2 px-4 rounded-lg hover:bg-opacity-80 transition-all"
                >
                  Select Map Folder
                </button>
                {fileError && (
                  <div className="mt-2 p-2 bg-red-900/50 text-red-300 border border-red-500/50 rounded-md text-xs">
                    <p className="font-bold mb-1">Could Not Open Folder</p>
                    <p>{fileError}</p>
                  </div>
                )}
                {directoryHandle && !fileError && <p className="text-xs mt-2 text-bo-light-gray">Selected Folder: <span className="font-bold text-white">{directoryHandle.name}</span></p>}
                
                <div className="mt-3 space-y-3">
                  <div>
                    <label className="text-sm font-medium text-bo-light-gray mb-1 block">GSC File</label>
                    <select
                      onChange={(e) => {
                        if (e.target.value) {
                          onLoadGsc(gscFiles[parseInt(e.target.value)])
                        }
                      }}
                      disabled={gscFiles.length === 0}
                      className="bg-bo-gray border border-bo-light-gray/50 text-white text-sm rounded-lg focus:ring-bo-cyan focus:border-bo-cyan block w-full p-2 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <option value="">{gscFiles.length > 0 ? 'Select a GSC file to edit...' : 'No GSC files found'}</option>
                      {gscFiles.map((file, i) => <option key={file.name} value={i}>{file.name}</option>)}
                    </select>
                  </div>
                   <div>
                    <label className="text-sm font-medium text-bo-light-gray mb-1 block">Zone File</label>
                    <select
                      onChange={(e) => {
                        if (e.target.value) {
                          onLoadZone(zoneFiles[parseInt(e.target.value)])
                        }
                      }}
                      disabled={zoneFiles.length === 0}
                      className="bg-bo-gray border border-bo-light-gray/50 text-white text-sm rounded-lg focus:ring-bo-cyan focus:border-bo-cyan block w-full p-2 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <option value="">{zoneFiles.length > 0 ? 'Select a Zone/CSV file...' : 'No Zone files found'}</option>
                      {zoneFiles.map((file, i) => <option key={file.name} value={i}>{file.name}</option>)}
                    </select>
                  </div>
                </div>
             </div>
        </div>
        
        <div className="flex-shrink-0 border-b-2 border-bo-gray">
            <div className="grid grid-cols-3 text-center text-sm">
                <button onClick={() => setActiveTab('debug')} className={`p-3 font-bold border-b-4 ${getTabClass('debug')}`}>Debug</button>
                <button onClick={() => setActiveTab('main')} className={`p-3 font-bold border-b-4 ${getTabClass('main')}`}>Main</button>
                <button onClick={() => setActiveTab('elements')} className={`p-3 font-bold border-b-4 ${getTabClass('elements')}`}>Elements</button>
                <button onClick={() => setActiveTab('sounds')} className={`p-3 font-bold border-b-4 ${getTabClass('sounds')}`}>Sounds</button>
                <button onClick={() => setActiveTab('abilities')} className={`p-3 font-bold border-b-4 ${getTabClass('abilities')}`}>Abilities</button>
            </div>
        </div>

        <div className="flex-grow overflow-y-auto">
            {activeTab === 'debug' && (
                <div className="p-4 space-y-4">
                    <CheckboxOption label="God Mode" checked={options.godMode} onChange={() => handleChange('godMode', !options.godMode)} />
                    <CheckboxOption label="Infinite Ammo" checked={options.infiniteAmmo} onChange={() => handleChange('infiniteAmmo', !options.infiniteAmmo)} />
                    <CheckboxOption label="Max Points" checked={options.maxPoints} onChange={() => handleChange('maxPoints', !options.maxPoints)} />
                    <CheckboxOption label="Give Starting Weapon" checked={options.giveWeapon} onChange={() => handleChange('giveWeapon', !options.giveWeapon)} />
                    {options.giveWeapon && (
                        <div className="pl-6">
                            <label className="text-sm font-medium text-bo-light-gray mb-1">Starting Weapon</label>
                            <select value={options.startingWeapon} onChange={e => handleChange('startingWeapon', e.target.value)} className="bg-bo-gray border border-bo-light-gray/50 text-white text-sm rounded-lg focus:ring-bo-cyan focus:border-bo-cyan block w-full p-2">
                                {BO3_WEAPONS.map(w => <option key={w} value={w}>{w}</option>)}
                            </select>
                        </div>
                    )}
                    <InputOption label="Zombie Health Multiplier" type="number" value={options.zombieHealthMultiplier} onChange={e => handleChange('zombieHealthMultiplier', parseFloat(e.target.value) || 1)} />
                    <InputOption label="Zombie Speed Multiplier" type="number" value={options.zombieSpeedMultiplier} onChange={e => handleChange('zombieSpeedMultiplier', parseFloat(e.target.value) || 1)} />
                    <CheckboxOption label="Disable Zombie Spawns" checked={options.disableZombieSpawns} onChange={() => handleChange('disableZombieSpawns', !options.disableZombieSpawns)} />
                    <CheckboxOption label="Disable Dog Spawns" checked={options.disableDogSpawns} onChange={() => handleChange('disableDogSpawns', !options.disableDogSpawns)} />
                    <CheckboxOption label="Enable Round Skipping" checked={options.roundSkip} onChange={() => handleChange('roundSkip', !options.roundSkip)} />
                    {options.roundSkip && <InputOption label="Starting Round" type="number" value={options.startingRound} onChange={e => handleChange('startingRound', parseInt(e.target.value, 10) || 1)} />}
                    <CheckboxOption label="Enable Custom Powerups Script (Legacy)" checked={options.customPowerups} onChange={() => handleChange('customPowerups', !options.customPowerups)} />
                </div>
            )}
            {activeTab === 'main' && (
                 <div>
                    <Accordion title={renderSectionHeader("Zone Manager", options.zoneManager.enabled, () => handleNestedChange('zoneManager', 'enabled', !options.zoneManager.enabled))} onReset={() => handleResetSection('zoneManager')}>
                        {options.zoneManager.enabled && <>
                        {options.zoneManager.zones.map((z, i) => (
                            <div key={i} className="p-3 bg-bo-gray rounded-lg space-y-2 relative">
                            <p className="font-bold text-bo-cyan">Zone: {z.name}</p>
                            <button onClick={() => removeFromArray('zoneManager', 'zones', i)} className="absolute top-2 right-2 text-sm text-red-500">Remove</button>
                            <InputOption label="Zone Name" type="text" value={z.name} onChange={e => handleArrayChange('zoneManager', 'zones', i, 'name', e.target.value)} />
                            <InputOption label="Spawner Targetname" type="text" value={z.spawnerTargetName} onChange={e => handleArrayChange('zoneManager', 'zones', i, 'spawnerTargetName', e.target.value)} />
                            <CheckboxOption label="Is Buyable to Unlock" checked={z.isBuyable} onChange={() => handleArrayChange('zoneManager', 'zones', i, 'isBuyable', !z.isBuyable)} />
                            {z.isBuyable && <div className="pl-4 space-y-2">
                                <label className="text-sm font-medium text-bo-light-gray mb-1">Buyable Type</label>
                                <select value={z.buyType} onChange={e => handleArrayChange('zoneManager', 'zones', i, 'buyType', e.target.value)} className="bg-bo-darker border border-bo-light-gray/50 text-white text-sm rounded-lg block w-full p-2">
                                    <option value="door">Door</option>
                                    <option value="debris">Debris</option>
                                </select>
                                <InputOption label="Cost" type="number" value={z.cost} onChange={e => handleArrayChange('zoneManager', 'zones', i, 'cost', parseInt(e.target.value) || 0)} />
                                <InputOption label="Unlock Trigger Targetname" type="text" value={z.unlockTargetName} onChange={e => handleArrayChange('zoneManager', 'zones', i, 'unlockTargetName', e.target.value)} />
                                <HintStringOption label="Hint String" value={z.hintString} onChange={newValue => handleArrayChange('zoneManager', 'zones', i, 'hintString', newValue)} presets={[`Hold [{+activate}] to open ${z.buyType} [{cost}]`, `Hold [{+activate}] to clear debris [{cost}]`]}/>
                            </div>}
                            </div>
                        ))}
                        <button onClick={() => addToArray<ZoneOptions>('zoneManager', 'zones', { name: `zone_${options.zoneManager.zones.length + 1}`, spawnerTargetName: `zone_${options.zoneManager.zones.length + 1}_spawners`, isBuyable: false, buyType: 'door', cost: 1000, unlockTargetName: '', hintString: '' })} className="w-full mt-2 bg-bo-cyan text-bo-darker font-bold py-2 px-4 rounded-lg">Add Zone</button>
                        </>}
                    </Accordion>
                    <Accordion title={renderSectionHeader("Custom Scripts", options.customScripts.enabled, () => handleNestedChange('customScripts', 'enabled', !options.customScripts.enabled))} onReset={() => handleResetSection('customScripts')}>
                        {options.customScripts.enabled && (
                        <>
                            {options.customScripts.scripts.map((script, index) => (
                            <div key={index} className="flex justify-between items-center p-2 bg-bo-gray rounded">
                                <span className="text-white font-mono">{script.name}</span>
                                <button onClick={() => removeFromArray('customScripts', 'scripts', index)} className="text-red-500 text-sm">Remove</button>
                            </div>
                            ))}
                            <div className="mt-2">
                                <label className="w-full text-center cursor-pointer bg-bo-cyan text-bo-darker font-bold py-2 px-4 rounded-lg block hover:bg-opacity-80">
                                    Add GSC Script
                                    <input type="file" className="hidden" accept=".gsc" onChange={(e) => handleFileUpload(e, (script) => addToArray('customScripts', 'scripts', script))} />
                                </label>
                            </div>
                        </>
                        )}
                    </Accordion>
                </div>
            )}
            {activeTab === 'elements' && (
                <div>
                  <Accordion title={renderSectionHeader("Buildable Shield", options.buildableShield.enabled, () => handleNestedChange('buildableShield', 'enabled', !options.buildableShield.enabled))} onReset={() => handleResetSection('buildableShield')}>
                {options.buildableShield.enabled && (
                  <>
                    <InputOption
                      label="Workbench Targetname"
                      type="text"
                      value={options.buildableShield.workbenchTargetName}
                      onChange={(e) => handleNestedChange('buildableShield', 'workbenchTargetName', e.target.value)}
                    />
                    <h3 className="text-lg font-semibold text-white mt-4 pt-2 border-t border-bo-gray">Parts</h3>
                    {options.buildableShield.parts.map((part, index) => (
                      <div key={index} className="p-3 bg-bo-gray rounded-lg space-y-2 relative">
                        <p className="font-bold text-bo-cyan">Part {index + 1}</p>
                        <InputOption
                          label="Part Name (script_noteworthy)"
                          type="text"
                          value={part.partName}
                          onChange={(e) => handleArrayChange('buildableShield', 'parts', index, 'partName', e.target.value)}
                        />
                        <InputOption
                          label="Trigger Targetname"
                          type="text"
                          value={part.triggerTargetName}
                          onChange={(e) => handleArrayChange('buildableShield', 'parts', index, 'triggerTargetName', e.target.value)}
                        />
                        <InputOption
                          label="Model Targetname"
                          type="text"
                          value={part.modelTargetName}
                          onChange={(e) => handleArrayChange('buildableShield', 'parts', index, 'modelTargetName', e.target.value)}
                        />
                        <HintStringOption
                          label="Hint String"
                          value={part.hintString}
                          onChange={(newValue) => handleArrayChange('buildableShield', 'parts', index, 'hintString', newValue)}
                          presets={[`Hold [{+activate}] to pick up ${part.partName}`, 'Hold [{+activate}] to pick up Shield Part']}
                        />
                        <button
                          onClick={() => removeFromArray('buildableShield', 'parts', index)}
                          className="absolute top-2 right-2 text-sm text-red-500 hover:text-red-400"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                    <button
                      onClick={() => addToArray<BuildablePart>('buildableShield', 'parts', { partName: `shield_part_${options.buildableShield.parts.length + 1}`, triggerTargetName: `shield_part_${options.buildableShield.parts.length + 1}_trigger`, modelTargetName: `shield_part_${options.buildableShield.parts.length + 1}_model`, hintString: 'Hold [{+activate}] to pick up Shield Part' })}
                      className="w-full mt-2 bg-bo-cyan text-bo-darker font-bold py-2 px-4 rounded-lg hover:bg-opacity-80 transition-all"
                    >
                      Add Part
                    </button>
                  </>
                )}
              </Accordion>
              <Accordion title={renderSectionHeader("Buyable Ending", options.buyableEnding.enabled, () => handleNestedChange('buyableEnding', 'enabled', !options.buyableEnding.enabled))} onReset={() => handleResetSection('buyableEnding')}>
                 {options.buyableEnding.enabled && (
                  <>
                    <InputOption label="Cost" type="number" value={options.buyableEnding.cost} onChange={e => handleNestedChange('buyableEnding', 'cost', parseInt(e.target.value, 10) || 0)} />
                    <InputOption label="Trigger Targetname" type="text" value={options.buyableEnding.triggerTargetName} onChange={e => handleNestedChange('buyableEnding', 'triggerTargetName', e.target.value)} />
                    <HintStringOption label="Hint String" value={options.buyableEnding.hintString} onChange={newValue => handleNestedChange('buyableEnding', 'hintString', newValue)} presets={['Hold [{+activate}] to complete the easter egg [{cost}]']} />
                  </>
                )}
              </Accordion>
              <Accordion title={renderSectionHeader("Custom Buildables", options.customBuildables.enabled, () => handleNestedChange('customBuildables', 'enabled', !options.customBuildables.enabled))} onReset={() => handleResetSection('customBuildables')}>
                {options.customBuildables.enabled && (
                    <>
                    {options.customBuildables.buildables.map((buildable, bIndex) => (
                        <div key={bIndex} className="p-3 bg-bo-gray rounded-lg space-y-3 mb-3 relative border-l-2 border-bo-cyan">
                             <p className="font-bold text-bo-cyan text-lg">Buildable: {buildable.buildableName}</p>
                             <button onClick={() => removeFromArray('customBuildables', 'buildables', bIndex)} className="absolute top-2 right-2 text-sm text-red-500">Remove Buildable</button>
                             <InputOption label="Buildable Name" type="text" value={buildable.buildableName} onChange={e => handleArrayChange('customBuildables', 'buildables', bIndex, 'buildableName', e.target.value)} />
                             <InputOption label="Workbench Targetname" type="text" value={buildable.workbenchTargetName} onChange={e => handleArrayChange('customBuildables', 'buildables', bIndex, 'workbenchTargetName', e.target.value)} />
                             <InputOption label="Reward Weapon Name" type="text" value={buildable.rewardWeapon} onChange={e => handleArrayChange('customBuildables', 'buildables', bIndex, 'rewardWeapon', e.target.value)} />
                             <h4 className="text-md font-semibold text-white mt-4 pt-2 border-t border-bo-gray">Parts</h4>
                             {buildable.parts.map((part, pIndex) => (
                                <div key={pIndex} className="p-2 bg-bo-darker rounded space-y-2 relative">
                                    <p className="font-semibold text-bo-cyan">Part {pIndex + 1}</p>
                                    <button onClick={() => removeFromArrayNested('customBuildables', 'buildables', bIndex, 'parts', pIndex)} className="absolute top-1 right-1 text-xs text-red-500">Remove Part</button>
                                    <InputOption label="Part Name (script_noteworthy)" type="text" value={part.partName} onChange={e => handleNestedArrayChange('customBuildables', 'buildables', bIndex, 'parts', pIndex, 'partName', e.target.value)} />
                                    <InputOption label="Trigger Targetname" type="text" value={part.triggerTargetName} onChange={e => handleNestedArrayChange('customBuildables', 'buildables', bIndex, 'parts', pIndex, 'triggerTargetName', e.target.value)} />
                                    <InputOption label="Model Targetname" type="text" value={part.modelTargetName} onChange={e => handleNestedArrayChange('customBuildables', 'buildables', bIndex, 'parts', pIndex, 'modelTargetName', e.target.value)} />
                                    <HintStringOption label="Hint String" value={part.hintString} onChange={newValue => handleNestedArrayChange('customBuildables', 'buildables', bIndex, 'parts', pIndex, 'hintString', newValue)} presets={[`Hold [{+activate}] to pick up ${part.partName}`]} />
                                </div>
                             ))}
                             <button onClick={() => addToArrayNested('customBuildables', 'buildables', bIndex, 'parts', { partName: 'new_part', triggerTargetName: 'new_part_trigger', modelTargetName: 'new_part_model', hintString: 'Pick up part'})} className="w-full mt-2 text-sm bg-bo-cyan/80 text-bo-darker font-bold py-1 px-2 rounded hover:bg-opacity-80">Add Part</button>
                        </div>
                    ))}
                    <button onClick={() => addToArray<CustomBuildableOptions>('customBuildables', 'buildables', initialOptions.customBuildables.buildables[0] || { buildableName: 'new_buildable', workbenchTargetName: 'new_workbench', rewardWeapon: 'new_weapon', parts: []})} className="w-full mt-2 bg-bo-cyan text-bo-darker font-bold py-2 px-4 rounded-lg">Add Buildable</button>
                    </>
                )}
              </Accordion>
              <Accordion title={renderSectionHeader("Door Manager", options.doorManager.enabled, () => handleNestedChange('doorManager', 'enabled', !options.doorManager.enabled))} onReset={() => handleResetSection('doorManager')}>
                {options.doorManager.enabled && <>
                  {options.doorManager.doors.map((door, i) => (
                    <div key={i} className="p-3 bg-bo-gray rounded-lg space-y-3 relative border-l-2 border-bo-cyan">
                      <p className="font-bold text-bo-cyan">Door: {door.name}</p>
                      <button onClick={() => removeFromArray('doorManager', 'doors', i)} className="absolute top-2 right-2 text-sm text-red-500 hover:text-red-400">Remove</button>
                      
                      <InputOption label="UI Name" type="text" value={door.name} onChange={e => handleArrayChange('doorManager', 'doors', i, 'name', e.target.value)} />
                      
                      <div className="grid grid-cols-2 gap-x-2">
                        <div>
                          <label className="text-sm font-medium text-bo-light-gray mb-1">Type</label>
                          <select value={door.type} onChange={e => handleArrayChange('doorManager', 'doors', i, 'type', e.target.value)} className="bg-bo-darker border border-bo-light-gray/50 text-white text-sm rounded-lg block w-full p-2">
                            <option value="door">Standard Door</option>
                            <option value="debris">Debris</option>
                            <option value="magic">Magic Door</option>
                            <option value="key">Key Door</option>
                          </select>
                        </div>
                        {door.type !== 'debris' && <div>
                          <label className="text-sm font-medium text-bo-light-gray mb-1">Door Count</label>
                          <select value={door.doorCount} onChange={e => handleArrayChange('doorManager', 'doors', i, 'doorCount', e.target.value)} className="bg-bo-darker border border-bo-light-gray/50 text-white text-sm rounded-lg block w-full p-2">
                            <option value="single">Single</option>
                            <option value="double">Double</option>
                          </select>
                        </div>}
                      </div>

                      {door.type !== 'debris' && <div>
                        <label className="text-sm font-medium text-bo-light-gray mb-1">Opening Style</label>
                          <select value={door.openingStyle} onChange={e => handleArrayChange('doorManager', 'doors', i, 'openingStyle', e.target.value)} className="bg-bo-darker border border-bo-light-gray/50 text-white text-sm rounded-lg block w-full p-2">
                            <option value="rotate">Rotate</option>
                            <option value="slide">Slide</option>
                          </select>
                      </div>}
                      
                      <InputOption label="Trigger Targetname" type="text" value={door.triggerTargetName} onChange={e => handleArrayChange('doorManager', 'doors', i, 'triggerTargetName', e.target.value)} />

                      {door.type !== 'key' && (
                        <InputOption label="Cost" type="number" value={door.cost} onChange={e => handleArrayChange('doorManager', 'doors', i, 'cost', parseInt(e.target.value) || 0)} />
                      )}
                      
                      {door.type === 'debris' && (
                        <InputOption label="Debris Model Targetname" type="text" value={door.modelTargetName} onChange={e => handleArrayChange('doorManager', 'doors', i, 'modelTargetName', e.target.value)} />
                      )}

                      {(door.type === 'door' || door.type === 'magic' || door.type === 'key') && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <InputOption label={door.doorCount === 'single' ? "Door Model" : "Left Door Model"} type="text" value={door.doorLeftTargetName} onChange={e => handleArrayChange('doorManager', 'doors', i, 'doorLeftTargetName', e.target.value)} />
                          {door.doorCount === 'double' && <InputOption label="Right Door Model" type="text" value={door.doorRightTargetName} onChange={e => handleArrayChange('doorManager', 'doors', i, 'doorRightTargetName', e.target.value)} />}
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <InputOption label="Open Sound Alias" type="text" value={door.openSound} onChange={e => handleArrayChange('doorManager', 'doors', i, 'openSound', e.target.value)} />
                        <InputOption label="Locked Sound Alias" type="text" value={door.lockedSound} onChange={e => handleArrayChange('doorManager', 'doors', i, 'lockedSound', e.target.value)} />
                      </div>

                      {door.type === 'magic' && (
                        <InputOption label="Required Flag to Open" type="text" value={door.requiresFlag} onChange={e => handleArrayChange('doorManager', 'doors', i, 'requiresFlag', e.target.value)} />
                      )}

                      {door.type === 'key' && (
                        <div className="pl-2 border-l-2 border-bo-cyan/50 space-y-3 mt-3">
                           <InputOption label="Key Name (Script Flag)" type="text" value={door.keyName} onChange={e => handleArrayChange('doorManager', 'doors', i, 'keyName', e.target.value)} />
                           <label className="text-sm font-medium text-bo-light-gray mb-1">How to get the key?</label>
                            <select value={door.keyObtainMethod} onChange={e => handleArrayChange('doorManager', 'doors', i, 'keyObtainMethod', e.target.value)} className="bg-bo-darker border border-bo-light-gray/50 text-white text-sm rounded-lg block w-full p-2">
                                <option value="start">Player starts with key</option>
                                <option value="zombie_drop">Zombie drop</option>
                            </select>
                            {door.keyObtainMethod === 'zombie_drop' && (
                                <div className="space-y-2 pt-2">
                                    <InputOption label="Key-holding Zombie Targetname" type="text" value={door.zombieTargetName} onChange={e => handleArrayChange('doorManager', 'doors', i, 'zombieTargetName', e.target.value)} />
                                    <InputOption label="Key Model Targetname" type="text" value={door.keyModelTargetName} onChange={e => handleArrayChange('doorManager', 'doors', i, 'keyModelTargetName', e.target.value)} />
                                    <InputOption label="Key Pickup Sound" type="text" value={door.keyPickupSound} onChange={e => handleArrayChange('doorManager', 'doors', i, 'keyPickupSound', e.target.value)} />
                                    <HintStringOption label="Key Pickup Hint String" value={door.keyPickupHintString} onChange={newValue => handleArrayChange('doorManager', 'doors', i, 'keyPickupHintString', newValue)} presets={[`Hold [{+activate}] to pick up ${door.keyName}`]} />
                                </div>
                            )}
                        </div>
                      )}

                      <HintStringOption 
                        label="Door Hint String" 
                        value={door.hintString} 
                        onChange={newValue => handleArrayChange('doorManager', 'doors', i, 'hintString', newValue)} 
                        presets={[`Hold [{+activate}] to open ${door.type} [{cost}]`, `Hold [{+activate}] to clear debris [{cost}]`, `Requires the ${door.keyName}`]}
                      />
                    </div>
                  ))}
                  <button 
                    onClick={() => addToArray<DoorOptions>('doorManager', 'doors', { name: 'New Door', type: 'door', cost: 1000, triggerTargetName: 'door_trigger', hintString: 'Hold [{+activate}] to open door [{cost}]', doorCount: 'single', openingStyle: 'rotate', doorLeftTargetName: 'door_model', doorRightTargetName: '', openSound: 'zmb_door_buy', lockedSound: 'zmb_door_locked', modelTargetName: '', requiresFlag: '', keyName: 'new_key', keyObtainMethod: 'start', zombieTargetName: '', keyModelTargetName: '', keyPickupHintString: '', keyPickupSound: '' })} 
                    className="w-full mt-2 bg-bo-cyan text-bo-darker font-bold py-2 px-4 rounded-lg hover:bg-opacity-80"
                  >
                    Add Door
                  </button>
                </>}
              </Accordion>
              <Accordion title={renderSectionHeader("Electric Trap", options.electricTrap.enabled, () => handleNestedChange('electricTrap', 'enabled', !options.electricTrap.enabled))} onReset={() => handleResetSection('electricTrap')}>
                {options.electricTrap.enabled && (
                  <>
                    <InputOption label="Cost" type="number" value={options.electricTrap.cost} onChange={e => handleNestedChange('electricTrap', 'cost', parseInt(e.target.value, 10) || 0)} />
                    <InputOption label="Duration (seconds)" type="number" value={options.electricTrap.duration} onChange={e => handleNestedChange('electricTrap', 'duration', parseInt(e.target.value, 10) || 0)} />
                    <InputOption label="Cooldown (seconds)" type="number" value={options.electricTrap.cooldown} onChange={e => handleNestedChange('electricTrap', 'cooldown', parseInt(e.target.value, 10) || 0)} />
                    <InputOption label="Trigger Targetname" type="text" value={options.electricTrap.triggerTargetName} onChange={e => handleNestedChange('electricTrap', 'triggerTargetName', e.target.value)} />
                    <InputOption label="Model Targetname" type="text" value={options.electricTrap.modelTargetName} onChange={e => handleNestedChange('electricTrap', 'modelTargetName', e.target.value)} />
                    <HintStringOption label="Hint String" value={options.electricTrap.hintString} onChange={newValue => handleNestedChange('electricTrap', 'hintString', newValue)} presets={['Hold [{+activate}] to activate trap [{cost}]']} />
                  </>
                )}
              </Accordion>
              <Accordion title={renderSectionHeader("Elevator", options.elevator.enabled, () => handleNestedChange('elevator', 'enabled', !options.elevator.enabled))} onReset={() => handleResetSection('elevator')}>
                {options.elevator.enabled && (
                  <>
                    <InputOption label="Elevator Model Targetname" type="text" value={options.elevator.modelTargetName} onChange={e => handleNestedChange('elevator', 'modelTargetName', e.target.value)} />
                    <div className="grid grid-cols-2 gap-2">
                      <InputOption label="Elevator Left Door" type="text" value={options.elevator.elevatorDoorLeftTargetName} onChange={e => handleNestedChange('elevator', 'elevatorDoorLeftTargetName', e.target.value)} />
                      <InputOption label="Elevator Right Door" type="text" value={options.elevator.elevatorDoorRightTargetName} onChange={e => handleNestedChange('elevator', 'elevatorDoorRightTargetName', e.target.value)} />
                    </div>
                    <InputOption label="Interior Trigger Targetname" type="text" value={options.elevator.interiorTriggerTargetName} onChange={e => handleNestedChange('elevator', 'interiorTriggerTargetName', e.target.value)} />
                    <HintStringOption label="Interior Hint String" value={options.elevator.interiorHintString} onChange={newValue => handleNestedChange('elevator', 'interiorHintString', newValue)} presets={['Hold [{+activate}] to select floor [{cost}]', 'Hold [{+activate}] to move elevator']} />
                    <CheckboxOption label="Enable Interior Cost" checked={options.elevator.costEnabled} onChange={() => handleNestedChange('elevator', 'costEnabled', !options.elevator.costEnabled)} />
                    {options.elevator.costEnabled && <InputOption label="Interior Cost" type="number" value={options.elevator.cost} onChange={e => handleNestedChange('elevator', 'cost', parseInt(e.target.value, 10) || 0)} />}
                    
                    <CheckboxOption label="Enable Elevator Sounds" checked={options.elevator.soundsEnabled} onChange={() => handleNestedChange('elevator', 'soundsEnabled', !options.elevator.soundsEnabled)} />
                    {options.elevator.soundsEnabled && <div className="pl-4 space-y-2">
                        <InputOption label="Door Open Sound" type="text" value={options.elevator.doorOpenSound} onChange={e => handleNestedChange('elevator', 'doorOpenSound', e.target.value)} />
                        <InputOption label="Door Close Sound" type="text" value={options.elevator.doorCloseSound} onChange={e => handleNestedChange('elevator', 'doorCloseSound', e.target.value)} />
                        <InputOption label="Movement Start Sound" type="text" value={options.elevator.startSound} onChange={e => handleNestedChange('elevator', 'startSound', e.target.value)} />
                        <InputOption label="Movement Loop Sound" type="text" value={options.elevator.loopSound} onChange={e => handleNestedChange('elevator', 'loopSound', e.target.value)} />
                        <InputOption label="Movement Stop Sound" type="text" value={options.elevator.stopSound} onChange={e => handleNestedChange('elevator', 'stopSound', e.target.value)} />
                    </div>}

                    <h3 className="text-lg font-semibold text-white mt-4 pt-2 border-t border-bo-gray">Floors</h3>
                    {options.elevator.floors.map((floor, index) => (
                      <div key={index} className="p-3 bg-bo-gray rounded-lg space-y-2 relative">
                         <div className="flex justify-between items-center cursor-pointer" onClick={() => setCollapsedFloors(prev => ({...prev, [index]: !prev[index]}))}>
                            <p className="font-bold text-bo-cyan">Floor: {floor.floorName}</p>
                            <span className="text-xl">{collapsedFloors[index] ? '▸' : '▾'}</span>
                         </div>
                        {!collapsedFloors[index] && <div className="pt-2 space-y-2">
                            <InputOption label="Floor Name" type="text" value={floor.floorName} onChange={e => handleArrayChange('elevator', 'floors', index, 'floorName', e.target.value)} />
                            <InputOption label="Exterior Trigger Targetname" type="text" value={floor.triggerTargetName} onChange={e => handleArrayChange('elevator', 'floors', index, 'triggerTargetName', e.target.value)} />
                            <div className="grid grid-cols-2 gap-2">
                                <InputOption label="Floor Left Door" type="text" value={floor.doorLeftTargetName} onChange={e => handleArrayChange('elevator', 'floors', index, 'doorLeftTargetName', e.target.value)} />
                                <InputOption label="Floor Right Door" type="text" value={floor.doorRightTargetName} onChange={e => handleArrayChange('elevator', 'floors', index, 'doorRightTargetName', e.target.value)} />
                            </div>
                        </div>}
                        <button onClick={() => removeFromArray('elevator', 'floors', index)} className="absolute top-2 right-8 text-sm text-red-500">Remove</button>
                      </div>
                    ))}
                    <button onClick={() => addToArray<ElevatorFloorOptions>('elevator', 'floors', { floorName: `Floor ${options.elevator.floors.length + 1}`, triggerTargetName: `elevator_floor${options.elevator.floors.length + 1}_trigger`, doorLeftTargetName: `floor${options.elevator.floors.length + 1}_door_l`, doorRightTargetName: `floor${options.elevator.floors.length + 1}_door_r`})} className="w-full mt-2 bg-bo-cyan text-bo-darker font-bold py-2 px-4 rounded-lg">Add Floor</button>
                  </>
                )}
              </Accordion>
              <Accordion title={renderSectionHeader("Magic Box", options.magicBox.enabled, () => handleNestedChange('magicBox', 'enabled', !options.magicBox.enabled))} onReset={() => handleResetSection('magicBox')}>
                {options.magicBox.enabled && (
                  <>
                    <InputOption label="Weapon Cost" type="number" value={options.magicBox.cost} onChange={e => handleNestedChange('magicBox', 'cost', parseInt(e.target.value, 10) || 0)} />
                    <InputOption label="Move Cost" type="number" value={options.magicBox.moveCost} onChange={e => handleNestedChange('magicBox', 'moveCost', parseInt(e.target.value, 10) || 0)} />
                    <InputOption label="Teddy Bear Sound Alias" type="text" value={options.magicBox.teddyBearSound} onChange={e => handleNestedChange('magicBox', 'teddyBearSound', e.target.value)} />
                     <h3 className="text-lg font-semibold text-white mt-4 pt-2 border-t border-bo-gray">Locations</h3>
                     {options.magicBox.locations.map((loc, i) => (
                        <div key={i} className="p-3 bg-bo-gray rounded-lg space-y-2 relative">
                            <p className="font-bold text-bo-cyan">Location {i+1}</p>
                            <button onClick={() => removeFromArray('magicBox', 'locations', i)} className="absolute top-2 right-2 text-sm text-red-500">Remove</button>
                            <InputOption label="Location Name" type="text" value={loc.locationName} onChange={e => handleArrayChange('magicBox', 'locations', i, 'locationName', e.target.value)} />
                            <InputOption label="Trigger Targetname" type="text" value={loc.triggerTargetName} onChange={e => handleArrayChange('magicBox', 'locations', i, 'triggerTargetName', e.target.value)} />
                            <InputOption label="Model Targetname" type="text" value={loc.modelTargetName} onChange={e => handleArrayChange('magicBox', 'locations', i, 'modelTargetName', e.target.value)} />
                        </div>
                     ))}
                     <button onClick={() => addToArray<MagicBoxLocationOptions>('magicBox', 'locations', { locationName: `Box Location ${options.magicBox.locations.length + 1}`, triggerTargetName: `magicbox_trigger_${options.magicBox.locations.length + 1}`, modelTargetName: `magicbox_model_${options.magicBox.locations.length + 1}` })} className="w-full mt-2 bg-bo-cyan text-bo-darker font-bold py-2 px-4 rounded-lg">Add Location</button>
                  </>
                )}
              </Accordion>
              <Accordion title={renderSectionHeader("Power Switch", options.powerSwitch.enabled, () => handleNestedChange('powerSwitch', 'enabled', !options.powerSwitch.enabled))} onReset={() => handleResetSection('powerSwitch')}>
                {options.powerSwitch.enabled && (
                  <>
                    <CheckboxOption label="Free to activate" checked={options.powerSwitch.isFree} onChange={() => handleNestedChange('powerSwitch', 'isFree', !options.powerSwitch.isFree)} />
                    <InputOption label="Cost" type="number" value={options.powerSwitch.cost} onChange={e => handleNestedChange('powerSwitch', 'cost', parseInt(e.target.value, 10) || 0)} disabled={options.powerSwitch.isFree} />
                    <InputOption label="Targetname" type="text" value={options.powerSwitch.targetName} onChange={e => handleNestedChange('powerSwitch', 'targetName', e.target.value)} />
                    <HintStringOption label="Hint String" value={options.powerSwitch.hintString} onChange={newValue => handleNestedChange('powerSwitch', 'hintString', newValue)} presets={['Hold [{+activate}] to turn on power [{cost}]', 'Hold [{+activate}] to turn on power']} />
                  </>
                )}
              </Accordion>
              <Accordion title={renderSectionHeader("Teleporter Manager", options.teleporterManager.enabled, () => handleNestedChange('teleporterManager', 'enabled', !options.teleporterManager.enabled))} onReset={() => handleResetSection('teleporterManager')}>
                {options.teleporterManager.enabled && <>
                  {options.teleporterManager.teleporters.map((tele, tIndex) => (
                    <div key={tIndex} className="p-3 bg-bo-gray rounded-lg space-y-3 mb-3 relative border-l-2 border-bo-cyan">
                      <p className="font-bold text-bo-cyan text-lg">Teleporter: {tele.name}</p>
                      <button onClick={() => removeFromArray('teleporterManager', 'teleporters', tIndex)} className="absolute top-2 right-2 text-sm text-red-500">Remove Teleporter</button>
                      
                      <InputOption label="Teleporter Name" type="text" value={tele.name} onChange={e => handleArrayChange('teleporterManager', 'teleporters', tIndex, 'name', e.target.value)} />

                      <label className="text-sm font-medium text-bo-light-gray mb-1">Teleporter Type</label>
                      <select value={tele.type} onChange={e => handleArrayChange('teleporterManager', 'teleporters', tIndex, 'type', e.target.value)} className="bg-bo-darker border border-bo-light-gray/50 text-white text-sm rounded-lg block w-full p-2">
                          <option value="standard">Standard</option>
                          <option value="power_activated">Power Activated</option>
                      </select>
                      {tele.type === 'power_activated' && <p className="text-xs text-bo-light-gray italic pl-1">Requires the Power Switch feature to be enabled.</p>}

                      <CheckboxOption label="Free to use" checked={tele.isFree} onChange={() => handleArrayChange('teleporterManager', 'teleporters', tIndex, 'isFree', !tele.isFree)} />
                      <InputOption label="Cost" type="number" value={tele.cost} onChange={e => handleArrayChange('teleporterManager', 'teleporters', tIndex, 'cost', parseInt(e.target.value) || 0)} disabled={tele.isFree} />

                      <h4 className="text-md font-semibold text-white mt-4 pt-2 border-t border-bo-gray">Sounds & FX</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <InputOption label="Teleport Sound" type="text" value={tele.teleportSound} onChange={e => handleArrayChange('teleporterManager', 'teleporters', tIndex, 'teleportSound', e.target.value)} />
                        <InputOption label="Locked Sound" type="text" value={tele.lockedSound} onChange={e => handleArrayChange('teleporterManager', 'teleporters', tIndex, 'lockedSound', e.target.value)} />
                        <InputOption label="Teleport Player FX" type="text" value={tele.teleportFX} onChange={e => handleArrayChange('teleporterManager', 'teleporters', tIndex, 'teleportFX', e.target.value)} />
                        <InputOption label="Pad Idle FX" type="text" value={tele.padIdleFX} onChange={e => handleArrayChange('teleporterManager', 'teleporters', tIndex, 'padIdleFX', e.target.value)} />
                        <InputOption label="Pad Active FX" type="text" value={tele.padActiveFX} onChange={e => handleArrayChange('teleporterManager', 'teleporters', tIndex, 'padActiveFX', e.target.value)} />
                      </div>

                      <h4 className="text-md font-semibold text-white mt-4 pt-2 border-t border-bo-gray">Teleporter Pads</h4>
                      {tele.pads.map((pad, pIndex) => (
                        <div key={pIndex} className="p-2 bg-bo-darker rounded space-y-2 relative">
                          <p className="font-semibold text-bo-cyan">Pad: {pad.name}</p>
                          <button onClick={() => removeFromArrayNested('teleporterManager', 'teleporters', tIndex, 'pads', pIndex)} className="absolute top-1 right-1 text-xs text-red-500">Remove Pad</button>
                          <InputOption label="Pad Name" type="text" value={pad.name} onChange={e => handleNestedArrayChange('teleporterManager', 'teleporters', tIndex, 'pads', pIndex, 'name', e.target.value)} />
                          <InputOption label="Trigger Targetname" type="text" value={pad.triggerTargetName} onChange={e => handleNestedArrayChange('teleporterManager', 'teleporters', tIndex, 'pads', pIndex, 'triggerTargetName', e.target.value)} />
                          <InputOption label="Model Targetname" type="text" value={pad.modelTargetName} onChange={e => handleNestedArrayChange('teleporterManager', 'teleporters', tIndex, 'pads', pIndex, 'modelTargetName', e.target.value)} />
                          <InputOption label="Destination Targetname (script_origin)" type="text" value={pad.destinationTargetName} onChange={e => handleNestedArrayChange('teleporterManager', 'teleporters', tIndex, 'pads', pIndex, 'destinationTargetName', e.target.value)} />
                          <HintStringOption label="Hint String" value={pad.hintString} onChange={newValue => handleNestedArrayChange('teleporterManager', 'teleporters', tIndex, 'pads', pIndex, 'hintString', newValue)} presets={[`Hold [{+activate}] to teleport [{cost}]`]} />
                        </div>
                      ))}
                      <button onClick={() => addToArrayNested('teleporterManager', 'teleporters', tIndex, 'pads', { name: 'New Pad', triggerTargetName: 'new_pad_trigger', modelTargetName: 'new_pad_model', destinationTargetName: 'new_pad_dest', hintString: 'Hold [{+activate}] to teleport [{cost}]'})} className="w-full mt-2 text-sm bg-bo-cyan/80 text-bo-darker font-bold py-1 px-2 rounded hover:bg-opacity-80">Add Pad</button>
                    </div>
                  ))}
                  <button onClick={() => addToArray<TeleporterOptions>('teleporterManager', 'teleporters', initialOptions.teleporterManager.teleporters[0] || { name: 'New Teleporter', type: 'standard', isFree: true, cost: 0, teleportSound: 'evt_teleport', lockedSound: 'zmb_door_locked', teleportFX: '', padIdleFX: '', padActiveFX: '', pads: []})} className="w-full mt-2 bg-bo-cyan text-bo-darker font-bold py-2 px-4 rounded-lg">Add Teleporter</button>
                </>}
              </Accordion>
              <Accordion title={renderSectionHeader("Custom Videos", options.videoManager.enabled, () => handleNestedChange('videoManager', 'enabled', !options.videoManager.enabled))} onReset={() => handleResetSection('videoManager')}>
                {options.videoManager.enabled && (
                  <>
                    {options.videoManager.videos.map((video, i) => (
                        <div key={i} className="p-3 bg-bo-gray rounded-lg space-y-2 relative">
                           <p className="font-bold text-bo-cyan">Video {i+1}</p>
                           <button onClick={() => removeFromArray('videoManager', 'videos', i)} className="absolute top-2 right-2 text-sm text-red-500">Remove</button>
                           <InputOption label="Video Alias" type="text" value={video.videoAlias} onChange={e => handleArrayChange('videoManager', 'videos', i, 'videoAlias', e.target.value)} />
                           <label className="text-sm font-medium text-bo-light-gray mb-1">Resolution</label>
                           <select value={video.resolution} onChange={e => handleArrayChange('videoManager', 'videos', i, 'resolution', e.target.value)} className="bg-bo-darker border border-bo-light-gray/50 text-white text-sm rounded-lg block w-full p-2">
                              <option value="720p">720p</option>
                              <option value="1080p">1080p</option>
                           </select>
                           <CheckboxOption label="Free to activate" checked={video.isFree} onChange={() => handleArrayChange('videoManager', 'videos', i, 'isFree', !video.isFree)} />
                           <InputOption label="Cost" type="number" value={video.cost} onChange={e => handleArrayChange('videoManager', 'videos', i, 'cost', parseInt(e.target.value) || 0)} disabled={video.isFree} />
                           <InputOption label="Trigger Targetname" type="text" value={video.triggerTargetName} onChange={e => handleArrayChange('videoManager', 'videos', i, 'triggerTargetName', e.target.value)} />
                           <HintStringOption label="Hint String" value={video.hintString} onChange={newValue => handleArrayChange('videoManager', 'videos', i, 'hintString', newValue)} presets={['Hold [{+activate}] to play video', 'Hold [{+activate}] to play video [{cost}]']} />
                        </div>
                    ))}
                    <button onClick={() => addToArray<VideoOptions>('videoManager', 'videos', initialOptions.videoManager.videos[0] || { videoAlias: 'my_video', resolution: '720p', isFree: true, cost: 0, triggerTargetName: 'video_trigger', hintString: 'Play video'})} className="w-full mt-2 bg-bo-cyan text-bo-darker font-bold py-2 px-4 rounded-lg">Add Video</button>
                  </>
                )}
              </Accordion>
              <Accordion title={renderSectionHeader("Wallbuy Weapons", options.wallbuyWeapons.enabled, () => handleNestedChange('wallbuyWeapons', 'enabled', !options.wallbuyWeapons.enabled))} onReset={() => handleResetSection('wallbuyWeapons')}>
                 {options.wallbuyWeapons.enabled && <>
                    {options.wallbuyWeapons.weapons.map((w, i) => (
                        <div key={i} className="p-3 bg-bo-gray rounded-lg space-y-2 relative">
                             <p className="font-bold text-bo-cyan">Weapon: {w.weaponName}</p>
                            <button onClick={() => removeFromArray('wallbuyWeapons', 'weapons', i)} className="absolute top-2 right-2 text-sm text-red-500">Remove</button>
                            <InputOption label="Cost" type="number" value={w.cost} onChange={e => handleArrayChange('wallbuyWeapons', 'weapons', i, 'cost', parseInt(e.target.value) || 0)} />
                            <label className="text-sm font-medium text-bo-light-gray mb-1">Weapon Name</label>
                            <select value={w.weaponName} onChange={e => handleArrayChange('wallbuyWeapons', 'weapons', i, 'weaponName', e.target.value)} className="bg-bo-darker border border-bo-light-gray/50 text-white text-sm rounded-lg block w-full p-2">
                                {BO3_WEAPONS.map(weap => <option key={weap} value={weap}>{weap}</option>)}
                            </select>
                            <InputOption label="Trigger Targetname" type="text" value={w.triggerTargetName} onChange={e => handleArrayChange('wallbuyWeapons', 'weapons', i, 'triggerTargetName', e.target.value)} />
                            <InputOption label="Model Targetname" type="text" value={w.modelTargetName} onChange={e => handleArrayChange('wallbuyWeapons', 'weapons', i, 'modelTargetName', e.target.value)} />
                        </div>
                    ))}
                    <button onClick={() => addToArray<WallbuyWeaponOptions>('wallbuyWeapons', 'weapons', { cost: 500, weaponName: 'rk5', triggerTargetName: 'wallbuy_trigger', modelTargetName: 'wallbuy_model' })} className="w-full mt-2 bg-bo-cyan text-bo-darker font-bold py-2 px-4 rounded-lg">Add Wallbuy</button>
                 </>}
              </Accordion>
                </div>
            )}
            {activeTab === 'sounds' && (
                <div>
                  <Accordion title={renderSectionHeader("Sound Manager", options.soundManager.enabled, () => handleNestedChange('soundManager', 'enabled', !options.soundManager.enabled))} onReset={() => handleResetSection('soundManager')}>
                    {options.soundManager.enabled && <>
                    {options.soundManager.sounds.map((sound, index) => (
                        <div key={index} className="p-3 bg-bo-gray rounded-lg space-y-2 relative">
                        <p className="font-bold text-bo-cyan">Sound {index + 1}</p>
                        <button onClick={() => removeFromArray('soundManager', 'sounds', index)} className="absolute top-2 right-2 text-sm text-red-500 hover:text-red-400">Remove</button>
                        
                        <label className="text-sm font-medium text-bo-light-gray mb-1">Sound Alias</label>
                            <select
                                value={(Object.values(PRESET_SOUNDS).flat().includes(sound.soundAlias)) ? sound.soundAlias : 'custom'}
                                onChange={e => {
                                    if (e.target.value === 'custom') {
                                        handleArrayChange('soundManager', 'sounds', index, 'soundAlias', '');
                                    } else {
                                        handleArrayChange('soundManager', 'sounds', index, 'soundAlias', e.target.value);
                                    }
                                }}
                                className="bg-bo-darker border border-bo-light-gray/50 text-white text-sm rounded-lg block w-full p-2"
                            >
                                {Object.entries(PRESET_SOUNDS).map(([group, sounds]) => (
                                    <optgroup label={group} key={group}>
                                        {sounds.map(s => <option key={s} value={s}>{s}</option>)}
                                    </optgroup>
                                ))}
                                <option value="custom">Custom Alias...</option>
                            </select>
                            {(!Object.values(PRESET_SOUNDS).flat().includes(sound.soundAlias)) && (
                                <div className="mt-2">
                                    <InputOption label="Custom Sound Alias" type="text" value={sound.soundAlias} onChange={e => handleArrayChange('soundManager', 'sounds', index, 'soundAlias', e.target.value)} />
                                    <p className="text-xs text-bo-light-gray italic mt-1 pl-1">Enter the sound alias defined in your map's sound settings (e.g., `my_custom_sound`).</p>
                                </div>
                            )}
                        
                        <CheckboxOption label="Free to activate" checked={sound.isFree} onChange={() => handleArrayChange('soundManager', 'sounds', index, 'isFree', !sound.isFree)} />
                        <InputOption label="Cost" type="number" value={sound.cost} onChange={e => handleArrayChange('soundManager', 'sounds', index, 'cost', parseInt(e.target.value) || 0)} disabled={sound.isFree} />
                        <p className="text-xs text-bo-light-gray italic mt-[-0.5rem] pl-1">The price for activating this sound trigger.</p>

                        <InputOption label="Cooldown (seconds)" type="number" value={sound.cooldown} onChange={e => handleArrayChange('soundManager', 'sounds', index, 'cooldown', parseInt(e.target.value) || 0)} />
                        <p className="text-xs text-bo-light-gray italic mt-[-0.5rem] pl-1">How long to wait before the trigger can be used again.</p>
                        
                        <label className="text-sm font-medium text-bo-light-gray mb-1">Playback Type</label>
                        <select value={sound.playbackType} onChange={e => handleArrayChange('soundManager', 'sounds', index, 'playbackType', e.target.value)} className="bg-bo-darker border border-bo-light-gray/50 text-white text-sm rounded-lg block w-full p-2">
                            <option value="3d">3D (From Trigger)</option>
                            <option value="2d_player">2D (Player Only)</option>
                            <option value="2d_all">2D (All Players)</option>
                        </select>
                        
                        <InputOption label="Trigger Targetname" type="text" value={sound.triggerTargetName} onChange={e => handleArrayChange('soundManager', 'sounds', index, 'triggerTargetName', e.target.value)} />
                        <p className="text-xs text-bo-light-gray italic mt-[-0.5rem] pl-1">The `targetname` of the `trigger_use` in Radiant.</p>
                        
                        <HintStringOption label="Hint String" value={sound.hintString} onChange={newValue => handleArrayChange('soundManager', 'sounds', index, 'hintString', newValue)} presets={['Activate Sound [{cost}]', 'Play Music [{cost}]']} />
                        </div>
                    ))}
                    <button onClick={() => addToArray<SoundOptions>('soundManager', 'sounds', initialOptions.soundManager.sounds[0] || { soundAlias: 'ui_zm_cha_ching', isFree: false, cost: 100, cooldown: 10, playbackType: '2d_player', triggerTargetName: 'sound_trigger_1', hintString: 'Activate Sound [{cost}]' })} className="w-full mt-2 bg-bo-cyan text-bo-darker font-bold py-2 px-4 rounded-lg hover:bg-opacity-80">Add Sound</button>
                    </>}
                </Accordion>
                </div>
            )}
            {activeTab === 'abilities' && (
                <div>
                   <Accordion title={renderSectionHeader("Custom Powerups", options.customPowerupsManager.enabled, () => handleNestedChange('customPowerupsManager', 'enabled', !options.customPowerupsManager.enabled))} onReset={() => handleResetSection('customPowerupsManager')}>
                 {options.customPowerupsManager.enabled && <>
                    {options.customPowerupsManager.powerups.map((p, i) => (
                        <div key={i} className="p-3 bg-bo-gray rounded-lg space-y-2 relative">
                            <p className="font-bold text-bo-cyan">Powerup: {p.name}</p>
                            <button onClick={() => removeFromArray('customPowerupsManager', 'powerups', i)} className="absolute top-2 right-2 text-sm text-red-500">Remove</button>
                            <InputOption label="Display Name" type="text" value={p.name} onChange={e => handleArrayChange('customPowerupsManager', 'powerups', i, 'name', e.target.value)} />
                            <InputOption label="Cost" type="number" value={p.cost} onChange={e => handleArrayChange('customPowerupsManager', 'powerups', i, 'cost', parseInt(e.target.value) || 0)} />
                            <InputOption label="Powerup Name (in script)" type="text" value={p.powerupName} onChange={e => handleArrayChange('customPowerupsManager', 'powerups', i, 'powerupName', e.target.value)} />
                            <InputOption label="Trigger Targetname" type="text" value={p.triggerTargetName} onChange={e => handleArrayChange('customPowerupsManager', 'powerups', i, 'triggerTargetName', e.target.value)} />
                            <HintStringOption label="Hint String" value={p.hintString} onChange={newValue => handleArrayChange('customPowerupsManager', 'powerups', i, 'hintString', newValue)} presets={[`Hold [{+activate}] to buy ${p.name} [{cost}]`]} />
                        </div>
                    ))}
                    <button onClick={() => addToArray<CustomPowerupOptions>('customPowerupsManager', 'powerups', { name: 'New Powerup', cost: 500, powerupName: 'new_powerup', triggerTargetName: 'new_powerup_trigger', hintString: 'Buy Powerup [{cost}]'})} className="w-full mt-2 bg-bo-cyan text-bo-darker font-bold py-2 px-4 rounded-lg">Add Powerup</button>
                 </>}
              </Accordion>
              <Accordion title={renderSectionHeader("Double Jump", options.doubleJump.enabled, () => handleNestedChange('doubleJump', 'enabled', !options.doubleJump.enabled))} onReset={() => handleResetSection('doubleJump')}>
                {options.doubleJump.enabled && <InputOption label="Cost" type="number" value={options.doubleJump.cost} onChange={e => handleNestedChange('doubleJump', 'cost', parseInt(e.target.value) || 0)} />}
              </Accordion>
              <Accordion title={renderSectionHeader("Juggernog", options.juggernog.enabled, () => handleNestedChange('juggernog', 'enabled', !options.juggernog.enabled))} onReset={() => handleResetSection('juggernog')}>
                {options.juggernog.enabled && <>
                  <InputOption label="Cost" type="number" value={options.juggernog.cost} onChange={e => handleNestedChange('juggernog', 'cost', parseInt(e.target.value) || 0)} />
                  <InputOption label="Trigger Targetname" type="text" value={options.juggernog.triggerTargetName} onChange={e => handleNestedChange('juggernog', 'triggerTargetName', e.target.value)} />
                </>}
              </Accordion>
              <Accordion title={renderSectionHeader("PhD Flopper", options.phdFlopper.enabled, () => handleNestedChange('phdFlopper', 'enabled', !options.phdFlopper.enabled))} onReset={() => handleResetSection('phdFlopper')}>
                {options.phdFlopper.enabled && <InputOption label="Cost" type="number" value={options.phdFlopper.cost} onChange={e => handleNestedChange('phdFlopper', 'cost', parseInt(e.target.value) || 0)} />}
              </Accordion>
              <Accordion title={renderSectionHeader("Speed Cola", options.speedCola.enabled, () => handleNestedChange('speedCola', 'enabled', !options.speedCola.enabled))} onReset={() => handleResetSection('speedCola')}>
                 {options.speedCola.enabled && <>
                  <InputOption label="Cost" type="number" value={options.speedCola.cost} onChange={e => handleNestedChange('speedCola', 'cost', parseInt(e.target.value) || 0)} />
                  <InputOption label="Trigger Targetname" type="text" value={options.speedCola.triggerTargetName} onChange={e => handleNestedChange('speedCola', 'triggerTargetName', e.target.value)} />
                </>}
              </Accordion>
              <Accordion title={renderSectionHeader("Stamin-Up", options.staminUp.enabled, () => handleNestedChange('staminUp', 'enabled', !options.staminUp.enabled))} onReset={() => handleResetSection('staminUp')}>
                 {options.staminUp.enabled && <>
                  <InputOption label="Cost" type="number" value={options.staminUp.cost} onChange={e => handleNestedChange('staminUp', 'cost', parseInt(e.target.value) || 0)} />
                  <InputOption label="Trigger Targetname" type="text" value={options.staminUp.triggerTargetName} onChange={e => handleNestedChange('staminUp', 'triggerTargetName', e.target.value)} />
                </>}
              </Accordion>
              <Accordion title={renderSectionHeader("Widow's Wine", options.widowsWine.enabled, () => handleNestedChange('widowsWine', 'enabled', !options.widowsWine.enabled))} onReset={() => handleResetSection('widowsWine')}>
                 {options.widowsWine.enabled && <>
                  <InputOption label="Cost" type="number" value={options.widowsWine.cost} onChange={e => handleNestedChange('widowsWine', 'cost', parseInt(e.target.value) || 0)} />
                  <InputOption label="Trigger Targetname" type="text" value={options.widowsWine.triggerTargetName} onChange={e => handleNestedChange('widowsWine', 'triggerTargetName', e.target.value)} />
                </>}
              </Accordion>
                </div>
            )}
        </div>
        <div className="p-4 bg-bo-dark border-t-2 border-bo-gray">
             <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                 <button
                    onClick={handleSave}
                    className="w-full bg-bo-cyan text-bo-darker font-bold py-2 px-4 rounded-lg hover:bg-opacity-80 transition-all duration-200"
                >
                    {saveButtonText}
                </button>
                <button
                    onClick={handleLoad}
                    className="w-full bg-bo-orange text-white font-bold py-2 px-4 rounded-lg hover:bg-opacity-80 transition-all duration-200"
                >
                    {loadButtonText}
                </button>
             </div>
        </div>
    </div>
  )
};

export default Sidebar;
