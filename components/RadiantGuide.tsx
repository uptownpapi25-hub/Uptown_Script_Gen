import React from 'react';
import { Options } from '../types';
import { getRequiredZoneEntries } from '../services/zoneFileGenerator';

interface RadiantGuideProps {
  options: Options;
}

const Entity: React.FC<{ name: string }> = ({ name }) => {
    let color = 'text-white';
    if (name.includes('trigger')) color = 'text-bo-cyan';
    if (name.includes('model') || name.includes('origin')) color = 'text-yellow-400';
    if (name.includes('struct')) color = 'text-purple-400';
    return <span className={`font-bold ${color}`}>{name}</span>;
};

const KVP: React.FC<{ field: string; value: string | number; }> = ({ field, value }) => {
    let color = 'text-bo-orange';
    if (field === 'targetname') color = 'text-green-400';
    if (field.startsWith('script_')) color = 'text-purple-400';
    return (
        <div className="ml-4 font-mono">
          <span className={`font-semibold ${color}`}>{field}</span>: <span className="text-white">{String(value)}</span>
        </div>
    );
};

const RadiantGuide: React.FC<RadiantGuideProps> = ({ options }) => {
  const zoneFileEntries = getRequiredZoneEntries(options);

  const calculateEntities = () => {
    let trigger_use = 0;
    let script_model = 0;
    let script_struct = 0;
    let ai_actor = 0;
    let script_origin = 0;

    // Map Elements
    if (options.zoneManager.enabled) {
        script_struct += options.zoneManager.zones.length;
        options.zoneManager.zones.forEach(z => {
            if (z.isBuyable) {
                trigger_use++;
                if (z.buyType === 'debris') script_model++;
            }
        });
    }
    if (options.powerSwitch.enabled) trigger_use++;
    if (options.wallbuyWeapons.enabled) {
        trigger_use += options.wallbuyWeapons.weapons.length;
        script_model += options.wallbuyWeapons.weapons.length;
    }
    if (options.doorManager.enabled) {
        options.doorManager.doors.forEach(door => {
            trigger_use++;
            if (door.type === 'debris') {
                script_model++;
            } else if (door.type === 'door' || door.type === 'magic' || door.type === 'key') {
                if (door.doorLeftTargetName) script_model++;
                if (door.doorCount === 'double' && door.doorRightTargetName) script_model++;
            }
            if (door.type === 'key' && door.keyObtainMethod === 'zombie_drop') {
                script_model++; // The key model
                ai_actor++; // The zombie with a targetname
            }
        });
    }
    if (options.electricTrap.enabled) {
        trigger_use++;
        script_model++;
    }
    if (options.elevator.enabled) {
        script_model++; // Elevator model
        trigger_use++; // Interior trigger
        script_model += 2; // Elevator doors (L+R)
        options.elevator.floors.forEach(() => {
            trigger_use++; // Exterior trigger
            script_model += 2; // Floor doors (L+R)
        });
    }
    if (options.buildableShield.enabled) {
        script_model++; // workbench
        options.buildableShield.parts.forEach(() => {
            trigger_use++;
            script_model++;
        });
    }
    if (options.buyableEnding.enabled) trigger_use++;
    if (options.customBuildables.enabled) {
        options.customBuildables.buildables.forEach(b => {
            script_model++; // workbench
            b.parts.forEach(() => {
                trigger_use++;
                script_model++;
            });
        });
    }
    if (options.magicBox.enabled) {
        trigger_use += options.magicBox.locations.length;
        script_model += options.magicBox.locations.length;
    }
    if (options.teleporterManager.enabled) {
        options.teleporterManager.teleporters.forEach(t => {
            t.pads.forEach(() => {
                trigger_use++;
                script_model++;
                script_origin++;
            });
        });
    }
    if (options.soundManager.enabled) {
        trigger_use += options.soundManager.sounds.length;
    }
    if (options.videoManager.enabled) {
        trigger_use += options.videoManager.videos.length;
    }

    // Player Abilities
    if (options.staminUp.enabled) trigger_use++;
    if (options.speedCola.enabled) trigger_use++;
    if (options.juggernog.enabled) trigger_use++;
    if (options.widowsWine.enabled) trigger_use++;
    if (options.customPowerupsManager.enabled) {
        trigger_use += options.customPowerupsManager.powerups.length;
    }

    return { trigger_use, script_model, script_struct, ai_actor, script_origin };
  };

  const entities = calculateEntities();
  const totalEntities = entities.trigger_use + entities.script_model + entities.script_struct + entities.ai_actor + entities.script_origin;


  return (
    <div className="bg-bo-dark rounded-lg shadow-xl h-full flex flex-col">
       <div className="p-4 border-b border-bo-gray">
           <h2 className="text-xl font-bold text-white">Radiant Setup Guide</h2>
        </div>
        <div className="flex-grow p-4 overflow-auto">
            <div className="text-bo-light-gray space-y-4 text-sm">
                
                {totalEntities > 0 && (
                    <div className="p-3 bg-bo-darker rounded-lg">
                        <h3 className="font-bold text-white mb-2 text-base">Entity Summary</h3>
                        <p>Total Entities to Create/Modify: <span className="font-bold text-bo-orange">{totalEntities}</span></p>
                        <ul className="list-disc list-inside pl-2 mt-1">
                            {entities.trigger_use > 0 && <li><Entity name="trigger_use" />: <span className="font-bold text-white">{entities.trigger_use}</span></li>}
                            {entities.script_model > 0 && <li><Entity name="script_model" />: <span className="font-bold text-white">{entities.script_model}</span></li>}
                            {entities.script_origin > 0 && <li><Entity name="script_origin" />: <span className="font-bold text-white">{entities.script_origin}</span></li>}
                            {entities.script_struct > 0 && <li><Entity name="script_struct" />: <span className="font-bold text-white">{entities.script_struct}</span></li>}
                            {entities.ai_actor > 0 && <li><Entity name="ai_actor/character (with targetname)" />: <span className="font-bold text-white">{entities.ai_actor}</span></li>}
                        </ul>
                    </div>
                )}

                {zoneFileEntries.length > 0 && (
                    <div className="p-3 bg-bo-darker rounded-lg">
                        <h3 className="font-bold text-white mb-2 text-base">Zone File Entries</h3>
                        <p>Add these lines to your map's <span className="font-mono bg-bo-gray p-1 rounded text-xs">.zone</span> or <span className="font-mono bg-bo-gray p-1 rounded text-xs">.csv</span> file:</p>
                        <pre className="bg-bo-gray p-2 rounded mt-2 text-xs overflow-x-auto"><code>{zoneFileEntries.join('\n')}</code></pre>
                    </div>
                )}
                
                <h3 className="text-lg font-bold text-white border-b border-bo-gray pb-1 mt-6">Map Elements Setup</h3>

                {/* Zone Manager */}
                {options.zoneManager.enabled && (
                    <div className="p-3 bg-bo-darker rounded-lg">
                        <h4 className="font-bold text-bo-cyan mb-2">Zone Manager</h4>
                        <p>For each zone, create a <Entity name="script_struct" /> at the center of the zone.</p>
                        {options.zoneManager.zones.map((zone, i) => (
                             <div key={i} className="mt-2 p-2 bg-bo-gray rounded">
                                <p className="font-semibold text-white">Zone: {zone.name}</p>
                                <KVP field="targetname" value={zone.spawnerTargetName} />
                                {zone.isBuyable && (
                                    <>
                                        <p className="mt-2">Create a <Entity name="trigger_use" /> for the {zone.buyType}.</p>
                                        <KVP field="targetname" value={zone.unlockTargetName} />
                                        <KVP field="script_noteworthy" value={zone.name} />
                                        {zone.buyType === 'debris' && (
                                            <>
                                                <p className="mt-2">Create a <Entity name="script_model" /> for the debris model.</p>
                                                <KVP field="target" value={zone.unlockTargetName} />
                                            </>
                                        )}
                                    </>
                                )}
                            </div>
                        ))}
                    </div>
                )}

                {/* Power Switch */}
                {options.powerSwitch.enabled && (
                    <div className="p-3 bg-bo-darker rounded-lg">
                        <h4 className="font-bold text-bo-cyan mb-2">Power Switch</h4>
                        <p>Create a <Entity name="trigger_use" /> for the switch handle.</p>
                        <KVP field="targetname" value={options.powerSwitch.targetName} />
                    </div>
                )}

                {/* Wallbuys */}
                {options.wallbuyWeapons.enabled && options.wallbuyWeapons.weapons.map((w, i) => (
                    <div key={i} className="p-3 bg-bo-darker rounded-lg">
                        <h4 className="font-bold text-bo-cyan mb-2">Wallbuy: {w.weaponName}</h4>
                        <p>Create a <Entity name="trigger_use" /> where players will buy the weapon.</p>
                        <KVP field="targetname" value={w.triggerTargetName} />
                        <p className="mt-2">Create a <Entity name="script_model" /> for the weapon model.</p>
                        <KVP field="targetname" value={w.modelTargetName} />
                    </div>
                ))}
                
                 {/* Door Manager */}
                {options.doorManager.enabled && (
                    <div className="p-3 bg-bo-darker rounded-lg">
                        <h4 className="font-bold text-bo-cyan mb-2">Door Manager</h4>
                        <p className="text-xs italic p-2 bg-bo-gray rounded">Note: Any custom sounds you enter (like 'Open Sound' or 'Locked Sound') must be defined in your map's sound alias CSV to work in-game.</p>
                        {options.doorManager.doors.map((door, i) => (
                             <div key={i} className="mt-2 p-2 bg-bo-gray rounded">
                                <p className="font-semibold text-white">Door: {door.name} ({door.type})</p>
                                <p className="mt-1">Create a <Entity name="trigger_use" /> for players to interact with.</p>
                                <KVP field="targetname" value={door.triggerTargetName} />
                                
                                {door.type === 'debris' && (
                                    <>
                                        <p className="mt-2">Create a <Entity name="script_model" /> for the debris.</p>
                                        <KVP field="targetname" value={door.modelTargetName} />
                                    </>
                                )}
                                {(door.type === 'door' || door.type === 'magic' || door.type === 'key') && (
                                    <>
                                        <p className="mt-2">Create {door.doorCount === 'single' ? 'one' : 'two'} <Entity name="script_model" /> entity/entities for the door model(s).</p>
                                        <KVP field="targetname" value={door.doorLeftTargetName} />
                                        {door.doorCount === 'double' && <KVP field="targetname" value={door.doorRightTargetName} />}
                                    </>
                                )}
                                {door.type === 'magic' && (
                                    <p className="text-xs italic mt-2 p-1 bg-bo-darker rounded">This door will only open if the flag "{door.requiresFlag}" is set in your script.</p>
                                )}
                                {door.type === 'key' && door.keyObtainMethod === 'zombie_drop' && (
                                    <div className="mt-2 pl-2 border-l-2 border-bo-cyan/50 space-y-2">
                                        <p className="text-sm">Create the zombie (<Entity name="ai_actor" />, etc.) that will drop the key and give it a KVP:</p>
                                        <KVP field="targetname" value={door.zombieTargetName} />
                                        <p className="text-sm">Create the <Entity name="script_model" /> for the key. Place it anywhere, the script will move it.</p>
                                        <KVP field="targetname" value={door.keyModelTargetName} />
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}

                {/* Electric Trap */}
                {options.electricTrap.enabled && (
                     <div className="p-3 bg-bo-darker rounded-lg">
                        <h4 className="font-bold text-bo-cyan mb-2">Electric Trap</h4>
                        <p>Create a <Entity name="trigger_use" /> for the trap switch.</p>
                        <KVP field="targetname" value={options.electricTrap.triggerTargetName} />
                        <p className="mt-2">Create a <Entity name="script_model" /> for the trap itself (the part that sparks).</p>
                        <KVP field="targetname" value={options.electricTrap.modelTargetName} />
                        <KVP field="target" value={options.electricTrap.triggerTargetName} />
                    </div>
                )}
                
                {/* Elevator */}
                {options.elevator.enabled && (
                    <div className="p-3 bg-bo-darker rounded-lg">
                        <h4 className="font-bold text-bo-cyan mb-2">Elevator</h4>
                        <p>Create a <Entity name="script_model" /> for the moving elevator platform.</p>
                        <KVP field="targetname" value={options.elevator.modelTargetName} />
                        <p className="mt-2">Create two <Entity name="script_model" /> entities for the elevator's own doors (left and right).</p>
                        <KVP field="targetname" value={options.elevator.elevatorDoorLeftTargetName} />
                        <KVP field="targetname" value={options.elevator.elevatorDoorRightTargetName} />
                        <p className="mt-1 ml-4 text-xs">Both elevator doors should have a KVP of 'target' with the value of the elevator model's targetname ({options.elevator.modelTargetName}).</p>

                        <p className="mt-2">Create a <Entity name="trigger_use" /> inside the elevator for players to select a floor.</p>
                        <KVP field="targetname" value={options.elevator.interiorTriggerTargetName} />
                        <KVP field="target" value={options.elevator.modelTargetName} />
                        
                        {options.elevator.soundsEnabled && (
                            <p className="text-xs italic mt-2 p-2 bg-bo-gray rounded">
                                Note: You must define the sound aliases for the elevator in your map's sound settings for them to play in-game.
                            </p>
                        )}
                        
                        {options.elevator.floors.map((floor, i) => (
                            <div key={i} className="mt-2 p-2 bg-bo-gray rounded">
                                <p className="font-semibold text-white">{floor.floorName}</p>
                                <p className="mt-1">Create a <Entity name="trigger_use" /> outside the elevator on this floor to call it.</p>
                                <KVP field="targetname" value={floor.triggerTargetName} />
                                <p className="mt-2">Create two <Entity name="script_model" /> entities for this floor's stationary doors (left and right).</p>
                                <KVP field="targetname" value={floor.doorLeftTargetName} />
                                <KVP field="targetname" value={floor.doorRightTargetName} />
                            </div>
                        ))}
                    </div>
                )}
                
                {/* Magic Box */}
                {options.magicBox.enabled && (
                    <div className="p-3 bg-bo-darker rounded-lg">
                        <h4 className="font-bold text-bo-cyan mb-2">Magic Box</h4>
                        <p>For each location, create one trigger and one model.</p>
                        {options.magicBox.locations.map((loc, i) => (
                             <div key={i} className="mt-2 p-2 bg-bo-gray rounded">
                                <p className="font-semibold text-white">Location: {loc.locationName}</p>
                                <p className="mt-1">Create a <Entity name="trigger_use" /> for player interaction.</p>
                                <KVP field="targetname" value={loc.triggerTargetName} />
                                <p className="mt-2">Create a <Entity name="script_model" /> for the box model.</p>
                                <KVP field="targetname" value={loc.modelTargetName} />
                            </div>
                        ))}
                    </div>
                )}

                 {/* Teleporter Manager */}
                 {options.teleporterManager.enabled && (
                    <div className="p-3 bg-bo-darker rounded-lg">
                        <h4 className="font-bold text-bo-cyan mb-2">Teleporter Manager</h4>
                        {options.teleporterManager.teleporters.map((tele, i) => (
                            <div key={i} className="mt-2 p-2 bg-bo-gray rounded">
                                <p className="font-semibold text-white">Teleporter System: {tele.name}</p>
                                {tele.type === 'power_activated' && <p className="text-xs italic p-1 bg-bo-darker rounded">This teleporter requires the Power Switch feature to be enabled.</p>}
                                {tele.pads.map((pad, p_i) => (
                                    <div key={p_i} className="mt-2 pl-2 border-l-2 border-bo-cyan/50">
                                        <p className="font-semibold text-white text-sm">Pad: {pad.name}</p>
                                        <p className="mt-1">1. Create a <Entity name="trigger_use" />.</p>
                                        <KVP field="targetname" value={pad.triggerTargetName} />
                                        <p className="mt-1">2. Create a <Entity name="script_model" /> for the pad's visual.</p>
                                        <KVP field="targetname" value={pad.modelTargetName} />
                                        <p className="mt-1">3. Create a <Entity name="script_origin" /> for the destination point.</p>
                                        <KVP field="targetname" value={pad.destinationTargetName} />
                                    </div>
                                ))}
                            </div>
                        ))}
                    </div>
                )}

                {/* Buildable Shield */}
                {options.buildableShield.enabled && (
                     <div className="p-3 bg-bo-darker rounded-lg">
                        <h4 className="font-bold text-bo-cyan mb-2">Buildable Shield</h4>
                        <p>Create a <Entity name="script_model" /> for the workbench.</p>
                        <KVP field="targetname" value={options.buildableShield.workbenchTargetName} />
                        <KVP field="script_noteworthy" value="zombie_shield" />
                         {options.buildableShield.parts.map((part, i) => (
                             <div key={i} className="mt-2 p-2 bg-bo-gray rounded">
                                <p className="font-semibold text-white">Part: {part.partName}</p>
                                <p className="mt-1">Create a <Entity name="trigger_use" /> to pick up the part.</p>
                                <KVP field="targetname" value={part.triggerTargetName} />
                                <KVP field="script_noteworthy" value={part.partName} />
                                 <p className="mt-2">Create a <Entity name="script_model" /> for the part model.</p>
                                <KVP field="targetname" value={part.modelTargetName} />
                                <KVP field="target" value={part.triggerTargetName} />
                            </div>
                        ))}
                    </div>
                )}

                 {/* Buyable Ending */}
                {options.buyableEnding.enabled && (
                    <div className="p-3 bg-bo-darker rounded-lg">
                        <h4 className="font-bold text-bo-cyan mb-2">Buyable Ending</h4>
                        <p>Create a <Entity name="trigger_use" /> for the ending trigger.</p>
                        <KVP field="targetname" value={options.buyableEnding.triggerTargetName} />
                    </div>
                )}
                
                {/* Custom Buildables */}
                {options.customBuildables.enabled && options.customBuildables.buildables.map((buildable, i) => (
                    <div key={i} className="p-3 bg-bo-darker rounded-lg">
                        <h4 className="font-bold text-bo-cyan mb-2">Custom Buildable: {buildable.buildableName}</h4>
                        <p>Create a <Entity name="script_model" /> for the workbench.</p>
                        <KVP field="targetname" value={buildable.workbenchTargetName} />
                        <KVP field="script_noteworthy" value={buildable.buildableName} />
                         {buildable.parts.map((part, pIndex) => (
                             <div key={pIndex} className="mt-2 p-2 bg-bo-gray rounded">
                                <p className="font-semibold text-white">Part: {part.partName}</p>
                                <p className="mt-1">Create a <Entity name="trigger_use" /> to pick up the part.</p>
                                <KVP field="targetname" value={part.triggerTargetName} />
                                <KVP field="script_noteworthy" value={part.partName} />
                                <KVP field="script_string" value={buildable.buildableName} />
                                 <p className="mt-2">Create a <Entity name="script_model" /> for the part model.</p>
                                <KVP field="targetname" value={part.modelTargetName} />
                                <KVP field="target" value={part.triggerTargetName} />
                            </div>
                        ))}
                    </div>
                ))}
                
                {/* Custom Scripts */}
                {options.customScripts.enabled && (
                    <div className="p-3 bg-bo-darker rounded-lg">
                        <h4 className="font-bold text-bo-cyan mb-2">Custom Scripts</h4>
                        <p>Your uploaded scripts have been injected. Please check the scripts themselves for any required Radiant setup instructions.</p>
                    </div>
                )}
                
                 {/* Custom Videos */}
                {options.videoManager.enabled && (
                    <div className="p-3 bg-bo-darker rounded-lg">
                        <h4 className="font-bold text-bo-cyan mb-2">Custom Videos</h4>
                        <p className="text-xs italic p-2 bg-bo-gray rounded">
                            Important: Your video file (e.g., <span className="font-mono text-white">my_video.bik</span>) must be placed in your mod's source folder before compiling your map:
                            <br />
                            <code className="text-white">&lt;BO3 Root&gt;/zone_source/all/video/</code>
                            <br />
                            The game uses the Bink Video (.bik) format.
                        </p>
                        {options.videoManager.videos.map((video, i) => (
                            <div key={i} className="mt-2 p-2 bg-bo-gray rounded">
                                <p className="font-semibold text-white">Video: {video.videoAlias}</p>
                                <p className="mt-1">Create a <Entity name="trigger_use" /> to play the video.</p>
                                <KVP field="targetname" value={video.triggerTargetName} />
                            </div>
                        ))}
                    </div>
                )}

                <h3 className="text-lg font-bold text-white border-b border-bo-gray pb-1 mt-6">Custom Sounds Setup</h3>
                {/* Custom Sounds */}
                {options.soundManager.enabled && options.soundManager.sounds.map((sound, i) => (
                    <div key={i} className="p-3 bg-bo-darker rounded-lg">
                        <h4 className="font-bold text-bo-cyan mb-2">Custom Sound: {sound.soundAlias}</h4>
                        <p>Create a <Entity name="trigger_use" /> where players will activate the sound.</p>
                        <KVP field="targetname" value={sound.triggerTargetName} />
                        {sound.playbackType === '3d' && <p className="text-xs italic mt-1">For 3D playback, the sound will emanate from this trigger's location.</p>}
                    </div>
                ))}

                <h3 className="text-lg font-bold text-white border-b border-bo-gray pb-1 mt-6">Player Abilities Setup</h3>
                
                {/* Perks */}
                {options.juggernog.enabled && (
                    <div className="p-3 bg-bo-darker rounded-lg">
                        <h4 className="font-bold text-bo-cyan mb-2">Juggernog</h4>
                        <p className="italic">Increases player health.</p>
                        <p className="mt-1">Create a <Entity name="trigger_use" /> for the machine.</p>
                        <KVP field="targetname" value={options.juggernog.triggerTargetName} />
                    </div>
                )}
                 {options.speedCola.enabled && (
                    <div className="p-3 bg-bo-darker rounded-lg">
                        <h4 className="font-bold text-bo-cyan mb-2">Speed Cola</h4>
                         <p className="italic">Increases reload speed.</p>
                        <p className="mt-1">Create a <Entity name="trigger_use" /> for the machine.</p>
                        <KVP field="targetname" value={options.speedCola.triggerTargetName} />
                    </div>
                )}
                 {options.staminUp.enabled && (
                    <div className="p-3 bg-bo-darker rounded-lg">
                        <h4 className="font-bold text-bo-cyan mb-2">Stamin-Up</h4>
                         <p className="italic">Allows infinite sprint.</p>
                        <p className="mt-1">Create a <Entity name="trigger_use" /> for the machine.</p>
                        <KVP field="targetname" value={options.staminUp.triggerTargetName} />
                    </div>
                )}
                 {options.widowsWine.enabled && (
                    <div className="p-3 bg-bo-darker rounded-lg">
                        <h4 className="font-bold text-bo-cyan mb-2">Widow's Wine</h4>
                         <p className="italic">Creates a web explosion on hit and provides a special grenade.</p>
                        <p className="mt-1">Create a <Entity name="trigger_use" /> for the machine.</p>
                        <KVP field="targetname" value={options.widowsWine.triggerTargetName} />
                    </div>
                )}

                {/* Script-based abilities */}
                {(options.doubleJump.enabled || options.phdFlopper.enabled) && (
                    <div className="p-3 bg-bo-darker rounded-lg">
                        <h4 className="font-bold text-bo-cyan mb-2">Scripted Abilities</h4>
                         {options.doubleJump.enabled && <p><span className="font-semibold text-white">Double Jump:</span> Activated by a script call, no Radiant entity needed.</p>}
                         {options.phdFlopper.enabled && <p><span className="font-semibold text-white">PhD Flopper:</span> Activated by a script call, no Radiant entity needed.</p>}
                    </div>
                )}
                
                {/* Custom Powerups */}
                {options.customPowerupsManager.enabled && options.customPowerupsManager.powerups.map((p, i) => (
                    <div key={i} className="p-3 bg-bo-darker rounded-lg">
                        <h4 className="font-bold text-bo-cyan mb-2">Custom Power-up: {p.name}</h4>
                        <p>Create a <Entity name="trigger_use" /> to activate this power-up.</p>
                        <KVP field="targetname" value={p.triggerTargetName} />
                    </div>
                ))}
            </div>
        </div>
    </div>
  );
};

export default RadiantGuide;