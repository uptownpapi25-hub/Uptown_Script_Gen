import { Options, ScriptSegment } from '../types';

const DEFAULT_ZONE_FILE_TEMPLATE = `class,zm_mod_level
group,modtools

xmodel,skybox_default_day
material,luts_t7_default
	
// BSP
col_map,maps/zm/template.d3dbsp
gfx_map,maps/zm/template.d3dbsp

// Audio
sound,template

scriptparsetree,scripts/zm/template.gsc
scriptparsetree,scripts/zm/template.csc`;


export const getRequiredZoneEntries = (options: Options): string[] => {
    const entries = new Set<string>();

    if (options.giveWeapon && options.startingWeapon) {
        entries.add(`weapon,${options.startingWeapon}`);
    }
    
    // Legacy simple powerup toggle for tutorials
    if (options.customPowerups) {
        entries.add('scriptparsetree,scripts/zm/_zm_powerups.gsc');
    }

    if (options.wallbuyWeapons.enabled) {
        options.wallbuyWeapons.weapons.forEach(w => entries.add(`weapon,${w.weaponName}`));
    }
    
    if (options.buildableShield.enabled) {
        entries.add('weapon,shield_riot_zm');
    }
    
    if (options.customBuildables.enabled) {
        options.customBuildables.buildables.forEach(b => entries.add(`weapon,${b.rewardWeapon}`));
    }

    if (options.doorManager.enabled) {
        options.doorManager.doors.forEach(d => {
            if (d.openSound) entries.add(`sound,${d.openSound}`);
            if (d.lockedSound) entries.add(`sound,${d.lockedSound}`);
            if (d.type === 'key' && d.keyObtainMethod === 'zombie_drop' && d.keyPickupSound) {
                entries.add(`sound,${d.keyPickupSound}`);
            }
        });
    }

    if (options.widowsWine.enabled) {
        entries.add('weapon,trip_mine_widows_wine');
        entries.add('fx,perks/fx_perk_bottle_widows_wine');
    }

    if (options.magicBox.enabled) {
        entries.add('weapon,magic_box');
        if (options.magicBox.teddyBearSound) {
            entries.add(`sound,${options.magicBox.teddyBearSound}`);
        }
    }
    
    if (options.teleporterManager.enabled) {
        options.teleporterManager.teleporters.forEach(t => {
            if (t.teleportSound) entries.add(`sound,${t.teleportSound}`);
            if (t.lockedSound) entries.add(`sound,${t.lockedSound}`);
            if (t.teleportFX) entries.add(`fx,${t.teleportFX}`);
            if (t.padIdleFX) entries.add(`fx,${t.padIdleFX}`);
            if (t.padActiveFX) entries.add(`fx,${t.padActiveFX}`);
        });
    }

    if (options.soundManager.enabled) {
        options.soundManager.sounds.forEach(s => {
            if (s.soundAlias) {
                entries.add(`sound,${s.soundAlias}`);
            }
        });
    }

    if (options.videoManager.enabled) {
        options.videoManager.videos.forEach(v => {
            if (v.videoAlias) {
                entries.add(`video,${v.videoAlias}`);
            }
        });
    }

    if (options.elevator.enabled && options.elevator.soundsEnabled) {
        const soundAliases = [
            options.elevator.startSound,
            options.elevator.loopSound,
            options.elevator.stopSound,
            options.elevator.doorOpenSound,
            options.elevator.doorCloseSound
        ];
        soundAliases.forEach(alias => {
            if (alias) entries.add(`sound,${alias}`);
        });
    }

    if (options.customScripts.enabled) {
        options.customScripts.scripts.forEach(script => {
            // Logic for parsing script-specific zone entries was here
        });
    }

    return Array.from(entries);
};

export const generateZoneFile = (options: Options, originalZoneFile: string): ScriptSegment[] => {
  const requiredEntries = getRequiredZoneEntries(options);
  
  const baseFile = originalZoneFile || DEFAULT_ZONE_FILE_TEMPLATE;

  if (requiredEntries.length === 0) {
      return [{ content: baseFile, type: 'original' }];
  }
  
  const baseLines = baseFile.split('\n').map(l => l.trim()).filter(l => l);
  const baseSet = new Set(baseLines);

  const missingEntries = requiredEntries.filter(entry => !baseSet.has(entry));
  
  if (missingEntries.length === 0) {
      return [{ content: baseFile, type: 'original' }];
  }

  const injectedContent = `\n\n# ----- Added by Uptown Script Generator -----\n${missingEntries.join('\n')}\n# ------------------------------------------\n`;
  
  return [
    { content: baseFile, type: 'original' },
    { content: injectedContent, type: 'injected' }
  ];
};