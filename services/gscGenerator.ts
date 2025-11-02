import { Options, ScriptSegment } from '../types';

const ZM_USERMAP_TEMPLATE = `#using scripts\\codescripts\\struct;
#using scripts\\shared\\array_shared;
#using scripts\\shared\\callbacks_shared;
#using scripts\\shared\\clientfield_shared;
#using scripts\\shared\\compass;
#using scripts\\shared\\exploder_shared;
#using scripts\\shared\\flag_shared;
#using scripts\\shared\\laststand_shared;
#using scripts\\shared\\math_shared;
#using scripts\\shared\\scene_shared;
#using scripts\\shared\\util_shared;

#insert scripts\\shared\\shared.gsh;
#insert scripts\\shared\\version.gsh;

#insert scripts\\zm\\_zm_utility.gsh;

#using scripts\\zm\\_load;
#using scripts\\zm\\_zm;
#using scripts\\zm\\_zm_audio;
#using scripts\\zm\\_zm_magicbox;
#using scripts\\zm\\_zm_powerups;
#using scripts\\zm\\_zm_utility;
#using scripts\\zm\\_zm_weapons;
#using scripts\\zm\\_zm_zonemgr;

#using scripts\\shared\\ai\\zombie_utility;

//Perks
#using scripts\\zm\\_zm_pack_a_punch;
#using scripts\\zm\\_zm_pack_a_punch_util;
#using scripts\\zm\\_zm_perk_additionalprimaryweapon;
#using scripts\\zm\\_zm_perk_doubletap2;
#using scripts\\zm\\_zm_perk_deadshot;
#using scripts\\zm\\_zm_perk_juggernaut;
#using scripts\\zm\\_zm_perk_quick_revive;
#using scripts\\zm\\_zm_perk_sleight_of_hand;
#using scripts\\zm\\_zm_perk_staminup;

//Powerups
#using scripts\\zm\\_zm_powerup_double_points;
#using scripts\\zm\\_zm_powerup_carpenter;
#using scripts\\zm\\_zm_powerup_fire_sale;
#using scripts\\zm\\_zm_powerup_free_perk;
#using scripts\\zm\\_zm_powerup_full_ammo;
#using scripts\\zm\\_zm_powerup_insta_kill;
#using scripts\\zm\\_zm_powerup_nuke;

//Traps
#using scripts\\zm\\_zm_trap_electric;

#using scripts\\zm\\zm_usermap;

//*****************************************************************************
// MAIN
//*****************************************************************************

function main()
{
	zm_usermap::main();
	
	level._zombie_custom_add_weapons =&custom_add_weapons;
	
	// This is the default zone setup. If you use the Zone Manager feature,
	// the generator will add its own setup call below.
	level.zones = [];
	level.zone_manager_init_func =&usermap_test_zone_init;
	init_zones[0] = "start_zone";
	level thread zm_zonemgr::manage_zones( init_zones );

	level.pathdist_type = PATHDIST_ORIGINAL;
    
    // Developer Options can be added here
    // level.player_out_of_playable_area_override = &player_op_area_override;
}

function usermap_test_zone_init()
{
	level flag::init( "always_on" );
	level flag::set( "always_on" );
}	

function custom_add_weapons()
{
	zm_weapons::load_weapon_spec_from_table("gamedata/weapons/zm/zm_levelcommon_weapons.csv", 1);
}
`;

function generateFeatureFunctions(options: Options): string {
    let code = '';
    const needsPlayerSpawnLogic = options.doubleJump.enabled || options.doorManager.doors.some(d => d.type === 'key' && d.keyObtainMethod === 'start');

    if (needsPlayerSpawnLogic) {
        code += `
//-----------------------------------------------------------------------------------
// Player Setup
//-----------------------------------------------------------------------------------
function player_setup_think()
{
    for(;;)
    {
        level waittill("connecting", player);
        player thread on_player_spawned_init();
    }
}

function on_player_spawned_init()
{
    self endon("disconnect");
    // Initialize flags and variables for the player
    ${options.doubleJump.enabled ? 'if (!isdefined(self.has_double_jump) || !self.has_double_jump) { self.has_double_jump = 0; }' : ''}
    ${options.doorManager.doors.filter(d => d.type === 'key' && d.keyObtainMethod === 'start').map(d => `self flag::init("${d.keyName}"); self flag::set("${d.keyName}");`).join('\n\t')}

    for(;;)
    {
        self waittill("spawned_player");
        // Re-initialize flags if needed after respawning
        ${options.doubleJump.enabled ? 'if (!isdefined(self.has_double_jump) || !self.has_double_jump) { self.has_double_jump = 0; }' : ''}
        ${options.doorManager.doors.filter(d => d.type === 'key' && d.keyObtainMethod === 'start').map(d => `if (!self flag::get("${d.keyName}")) { self flag::set("${d.keyName}"); }`).join('\n\t\t')}
    }
}
`;
    }

    if (options.powerSwitch.enabled) {
        code += `
//-----------------------------------------------------------------------------------
// Power Switch
//-----------------------------------------------------------------------------------
function setup_power_switch()
{
    trigger = GetEnt("${options.powerSwitch.targetName}", "targetname");
    trigger sethintstring("${options.powerSwitch.hintString}");
    trigger UseTriggerRequireLookAt();
    ${!options.powerSwitch.isFree ? `trigger SetCursorHint("HINT_NOICON"); trigger zm_utility::set_trigger_cost(${options.powerSwitch.cost});` : ''}
    trigger thread power_switch_think();
}

function power_switch_think()
{
    self waittill("trigger", who);
    if (flag::get("power_on")) {
        return;
    }
    ${!options.powerSwitch.isFree ? 'if (who.score < self.zombie_cost) { return; } who maps\\mp\\gametypes\\_gamelogic::givescore( -1 * self.zombie_cost );' : ''}
    
    flag::set("power_on");
    playsoundatposition("evt_power_on", (0,0,0));
    // Add any power-on logic here, like enabling perks
}
`;
    }

    if (options.wallbuyWeapons.enabled) {
        code += `
//-----------------------------------------------------------------------------------
// Wallbuy Weapons
//-----------------------------------------------------------------------------------
function setup_wallbuy(cost, weapon_name, trigger_targetname, model_targetname)
{
    trig = GetEnt(trigger_targetname, "targetname");
    mdl = GetEnt(model_targetname, "targetname");
    trig zm_weapons::weapon_purchase_trigger_init(weapon_name, cost, 1);
    trig zm_weapons::weapon_purchase_trig_set_model(mdl);
}
`;
    }
    
    if (options.doorManager.enabled) {
        code += `
//-----------------------------------------------------------------------------------
// Door Manager
//-----------------------------------------------------------------------------------
function setup_door_manager_door(type, cost, trigger_targetname, hint_string, model_targetname, door_count, opening_style, door_l_targetname, door_r_targetname, open_sound, locked_sound, required_flag, key_name)
{
    trigger = GetEnt(trigger_targetname, "targetname");
    trigger sethintstring(hint_string);
    trigger UseTriggerRequireLookAt();
    trigger SetCursorHint("HINT_NOICON");
    if (type != "key") {
      trigger.zombie_cost = cost;
    }

    trigger.door_type = type;
    trigger.model_targetname = model_targetname;
    trigger.door_count = door_count;
    trigger.opening_style = opening_style;
    trigger.door_l_targetname = door_l_targetname;
    trigger.door_r_targetname = door_r_targetname;
    trigger.open_sound = open_sound;
    trigger.locked_sound = locked_sound;
    trigger.required_flag = required_flag;
    trigger.key_name = key_name;
    
    trigger thread door_manager_think();
}

function door_manager_think()
{
    for(;;)
    {
        self waittill("trigger", who);

        if (self.door_type == "magic" && isdefined(self.required_flag) && self.required_flag != "" && !flag::get(self.required_flag))
        {
            playsoundatposition(self.locked_sound, self.origin);
            continue; 
        }

        if (self.door_type == "key")
        {
            if (!isdefined(self.key_name) || self.key_name == "" || !who flag::get(self.key_name))
            {
                playsoundatposition(self.locked_sound, self.origin);
                continue;
            }
        }
        else 
        {
            if(who.score < self.zombie_cost)
            {
                playsoundatposition(self.locked_sound, self.origin);
                continue;
            }
            who maps\\mp\\gametypes\\_gamelogic::givescore( -1 * self.zombie_cost );
        }

        playsoundatposition(self.open_sound, self.origin);

        if(self.door_type == "debris")
        {
            model = GetEnt(self.model_targetname, "targetname");
            if(isdefined(model)) model delete();
        }
        else // "door", "magic", or "key"
        {
            door_l = GetEnt(self.door_l_targetname, "targetname");
            
            if (self.opening_style == "slide")
            {
                if (isdefined(door_l)) door_l MoveTo(door_l.origin + (door_l GetRightVector() * -64), 1.5, 0.1, 0.1);
                if (self.door_count == "double")
                {
                    door_r = GetEnt(self.door_r_targetname, "targetname");
                    if (isdefined(door_r)) door_r MoveTo(door_r.origin + (door_r GetRightVector() * 64), 1.5, 0.1, 0.1);
                }
            }
            else // "rotate"
            {
                if (isdefined(door_l)) door_l RotateYaw(90, 1.5, 0.1, 0.1);
                if (self.door_count == "double")
                {
                    door_r = GetEnt(self.door_r_targetname, "targetname");
                    if (isdefined(door_r)) door_r RotateYaw(-90, 1.5, 0.1, 0.1);
                }
            }
        }
        
        self delete();
        break; 
    }
}

function setup_key_zombie_drop(zombie_targetname, key_model_targetname, key_name, hint_string, sound_alias)
{
    zombie = getent(zombie_targetname, "targetname");
    if (!isdefined(zombie)) {
        return;
    }
    zombie thread key_zombie_think(key_model_targetname, key_name, hint_string, sound_alias);
}

function key_zombie_think(key_model_targetname, key_name, hint_string, sound_alias)
{
    self waittill("death");

    key_model = GetEnt(key_model_targetname, "targetname");
    if (!isdefined(key_model)) {
        return;
    }

    key_model.origin = self.origin + (0,0,30);
    
    pickup_trigger = spawn("trigger_radius", key_model.origin);
    pickup_trigger setcursorhint("HINT_NOICON");
    pickup_trigger sethintstring(hint_string);
    pickup_trigger.radius = 64;

    pickup_trigger thread key_pickup_think(key_model, key_name, sound_alias);
}

function key_pickup_think(key_model, key_name, sound_alias)
{
    self endon("delete");
    key_model endon("delete");
    
    for(;;)
    {
        self waittill("trigger", who);
        
        who flag::init(key_name);
        who flag::set(key_name);
        
        if(isdefined(sound_alias) && sound_alias != "")
        {
            who playsound(sound_alias);
        }

        if (isdefined(key_model)) {
            key_model delete();
        }
        self delete();
        break;
    }
}
`;
    }

    if (options.magicBox.enabled) {
        code += `
//-----------------------------------------------------------------------------------
// Magic Box
//-----------------------------------------------------------------------------------
function setup_magic_box()
{
    zm_weapons::register_zombie_weapon_upgrade( "magic_box_weapon", "" ); // Placeholder for wonder weapons
    
    ${options.magicBox.locations.map(loc => `
    zm_magicbox::add_box_location(GetEnt("${loc.triggerTargetName}", "targetname"), GetEnt("${loc.modelTargetName}", "targetname"));
    `).join('')}

    zm_magicbox::set_box_cost(${options.magicBox.cost});
    zm_magicbox::set_box_move_cost(${options.magicBox.moveCost});
    zm_magicbox::set_box_teddy_bear_sound("${options.magicBox.teddyBearSound}");
}
`;
    }

    if (options.teleporterManager.enabled) {
        code += `
//-----------------------------------------------------------------------------------
// Teleporter Manager
//-----------------------------------------------------------------------------------
function setup_teleporter_manager()
{
    level.teleporters = [];
    ${options.teleporterManager.teleporters.map((tele, i) => `
    level.teleporters[${i}] = spawnstruct();
    level.teleporters[${i}].name = "${tele.name}";
    level.teleporters[${i}].type = "${tele.type}";
    level.teleporters[${i}].cost = ${tele.cost};
    level.teleporters[${i}].is_free = ${tele.isFree};
    level.teleporters[${i}].teleport_sound = "${tele.teleportSound}";
    level.teleporters[${i}].locked_sound = "${tele.lockedSound}";
    level.teleporters[${i}].teleport_fx = "${tele.teleportFX}";
    level.teleporters[${i}].pad_idle_fx = "${tele.padIdleFX}";
    level.teleporters[${i}].pad_active_fx = "${tele.padActiveFX}";
    level.teleporters[${i}].is_active = ${tele.type === 'standard' ? 'true' : 'false'};

    ${tele.pads.map((pad, p_i) => `
    pad_trigger_${i}_${p_i} = GetEnt("${pad.triggerTargetName}", "targetname");
    pad_trigger_${i}_${p_i}.teleporter_index = ${i};
    pad_trigger_${i}_${p_i}.destination_targetname = "${pad.destinationTargetName}";
    pad_trigger_${i}_${p_i}.hint_string = "${pad.hintString}";
    pad_trigger_${i}_${p_i}.model = GetEnt("${pad.modelTargetName}", "targetname");
    pad_trigger_${i}_${p_i} thread teleporter_pad_think();
    pad_trigger_${i}_${p_i} thread teleporter_pad_fx_think();
    `).join('')}
    `).join('')}

    ${options.teleporterManager.teleporters.some(t => t.type === 'power_activated') ? `
    // Monitor power flag to activate teleporters
    level thread teleporter_power_monitor();
    ` : ''}
}

function teleporter_power_monitor()
{
    level flag::wait_till("power_on");
    for(i=0; i<level.teleporters.size; i++)
    {
        if(level.teleporters[i].type == "power_activated")
        {
            level.teleporters[i].is_active = true;
        }
    }
}

function teleporter_pad_fx_think()
{
    teleporter = level.teleporters[self.teleporter_index];
    if(!isdefined(self.model)) return;

    if(teleporter.pad_idle_fx != "")
    {
        self.idle_fx = playfxontag(level._effect[teleporter.pad_idle_fx], self.model, "tag_origin");
    }

    // Wait until the teleporter is active
    for(;;)
    {
        if(teleporter.is_active) break;
        wait 0.5;
    }
    
    if(isdefined(self.idle_fx)) StopFXOnTag(self.idle_fx);

    if(teleporter.pad_active_fx != "")
    {
        self.active_fx = playfxontag(level._effect[teleporter.pad_active_fx], self.model, "tag_origin");
    }
}

function teleporter_pad_think()
{
    teleporter = level.teleporters[self.teleporter_index];
    
    self sethintstring(self.hint_string);
    self UseTriggerRequireLookAt();
    self SetCursorHint("HINT_NOICON");
    if(!teleporter.is_free)
    {
        self.zombie_cost = teleporter.cost;
    }

    for(;;)
    {
        self waittill("trigger", who);

        if(!teleporter.is_active)
        {
            playsoundatposition(teleporter.locked_sound, self.origin);
            continue;
        }

        if(!teleporter.is_free)
        {
            if(who.score < self.zombie_cost)
            {
                playsoundatposition(teleporter.locked_sound, self.origin);
                continue;
            }
            who maps\\mp\\gametypes\\_gamelogic::givescore( -1 * self.zombie_cost );
        }

        destination = GetEnt(self.destination_targetname, "targetname");
        if(!isdefined(destination))
        {
            continue;
        }
        
        playsoundatposition(teleporter.teleport_sound, self.origin);
        if(teleporter.teleport_fx != "")
        {
            playfxontag(level._effect[teleporter.teleport_fx], who, "j_head");
        }
        
        who shellshock("flashbang", 0.5);

        who SetOrigin(destination.origin);
        who SetPlayerAngles(destination.angles);
        wait 0.1;
        who playrumbleonplayer("damage_heavy");
    }
}
`;
    }

    if (options.soundManager.enabled) {
        code += `
//-----------------------------------------------------------------------------------
// Custom Sounds
//-----------------------------------------------------------------------------------
function setup_custom_sound(alias, is_free, cost, cooldown, hint, type, trigger_targetname)
{
    trigger = GetEnt(trigger_targetname, "targetname");
    trigger sethintstring(hint);
    trigger UseTriggerRequireLookAt();
    trigger SetCursorHint("HINT_NOICON");
    if (!is_free && cost > 0) {
        trigger zm_utility::set_trigger_cost(cost);
    }
    trigger thread custom_sound_logic(alias, is_free, cost, cooldown, type);
}

function custom_sound_logic(alias, is_free, cost, cooldown, type)
{
    self.is_on_cooldown = false;
    for(;;)
    {
        self waittill("trigger", who);

        if(self.is_on_cooldown) {
            continue;
        }
        
        if (!is_free)
        {
            if(who.score < cost) {
                continue;
            }
            who maps\\mp\\gametypes\\_gamelogic::givescore( -1 * cost );
        }

        switch(type)
        {
            case "3d":
                playsoundatposition(alias, self.origin);
                break;
            case "2d_player":
                who playloopsound(alias); // Using playloopsound as an example for player-only
                break;
            case "2d_all":
                PlaySoundOnPlayers(alias);
                break;
        }

        self.is_on_cooldown = true;
        wait(cooldown);
        self.is_on_cooldown = false;
    }
}
`;
    }
    
    if (options.videoManager.enabled) {
        code += `
//-----------------------------------------------------------------------------------
// Custom Videos
//-----------------------------------------------------------------------------------
function setup_custom_video(alias, is_free, cost, hint, trigger_targetname)
{
    trigger = GetEnt(trigger_targetname, "targetname");
    trigger sethintstring(hint);
    trigger UseTriggerRequireLookAt();
    trigger SetCursorHint("HINT_NOICON");
    if (!is_free && cost > 0) {
        trigger zm_utility::set_trigger_cost(cost);
    }
    trigger thread custom_video_trigger_think(alias, is_free, cost);
}

function custom_video_trigger_think(alias, is_free, cost)
{
    for(;;)
    {
        self waittill("trigger", who);

        if (!is_free)
        {
            if(who.score < cost) {
                continue;
            }
            who maps\\mp\\gametypes\\_gamelogic::givescore( -1 * cost );
        }
        
        who zm_utility::play_movie_on_player(alias);
    }
}
`;
    }

    if (options.elevator.enabled) {
      code += `
//-----------------------------------------------------------------------------------
// Elevator
//-----------------------------------------------------------------------------------
function setup_elevator()
{
    level.elevator = spawnstruct();
    level.elevator.model = GetEnt("${options.elevator.modelTargetName}", "targetname");
    level.elevator.interior_trigger = GetEnt("${options.elevator.interiorTriggerTargetName}", "targetname");
    
    level.elevator.doors = [];
    level.elevator.doors[0] = GetEnt("${options.elevator.elevatorDoorLeftTargetName}", "targetname");
    level.elevator.doors[1] = GetEnt("${options.elevator.elevatorDoorRightTargetName}", "targetname");
    array::thread_all(level.elevator.doors, &linkto, level.elevator.model);

    level.elevator.interior_trigger sethintstring("${options.elevator.interiorHintString}");
    level.elevator.interior_trigger UseTriggerRequireLookAt();
    level.elevator.interior_trigger SetCursorHint("HINT_NOICON");
    ${options.elevator.costEnabled ? `level.elevator.interior_trigger zm_utility::set_trigger_cost(${options.elevator.cost});` : ''}
    level.elevator.interior_trigger thread elevator_interior_trigger_think();

    level.elevator.floors = [];
    level.elevator.floor_doors = [];

    // Sound Setup
    level.elevator.sounds_enabled = ${options.elevator.soundsEnabled};
    if(level.elevator.sounds_enabled)
    {
        level.elevator.door_open_sound = "${options.elevator.doorOpenSound}";
        level.elevator.door_close_sound = "${options.elevator.doorCloseSound}";
        level.elevator.start_sound = "${options.elevator.startSound}";
        level.elevator.loop_sound = "${options.elevator.loopSound}";
        level.elevator.stop_sound = "${options.elevator.stopSound}";
    }
    
    ${options.elevator.floors.map((floor, i) => `
    level.elevator.floors[${i}] = spawnstruct();
    level.elevator.floors[${i}].name = "${floor.floorName}";
    level.elevator.floors[${i}].trigger = GetEnt("${floor.triggerTargetName}", "targetname");
    level.elevator.floors[${i}].trigger.floor_index = ${i};
    level.elevator.floors[${i}].trigger thread elevator_exterior_trigger_think();
    
    level.elevator.floor_doors[${i}] = [];
    level.elevator.floor_doors[${i}][0] = GetEnt("${floor.doorLeftTargetName}", "targetname");
    level.elevator.floor_doors[${i}][1] = GetEnt("${floor.doorRightTargetName}", "targetname");
    `).join('\n')}

    level.elevator.current_floor = 0;
    level.elevator.is_moving = false;
    
    level.elevator.model.origin = level.elevator.floor_doors[0][0].origin; 
    
    level thread elevator_initial_door_setup();
}

function elevator_initial_door_setup()
{
    array::thread_all(level.elevator.doors, &elevator_doors_close_instant);
    for (i = 0; i < level.elevator.floor_doors.size; i++) {
        array::thread_all(level.elevator.floor_doors[i], &elevator_doors_close_instant);
    }
    wait 0.2;
    
    if(level.elevator.sounds_enabled) playsoundatposition(level.elevator.door_open_sound, level.elevator.model.origin);
    array::thread_all(level.elevator.doors, &elevator_doors_open, 0.5);
    array::thread_all(level.elevator.floor_doors[0], &elevator_doors_open, 0.5);
}

function elevator_interior_trigger_think()
{
    for (;;) {
        self waittill("trigger", who);
        if (level.elevator.is_moving) continue;
        
        ${options.elevator.costEnabled ? 'if (who.score < self.zombie_cost) continue; who maps\\mp\\gametypes\\_gamelogic::givescore(-1 * self.zombie_cost);' : ''}
        
        next_floor = (level.elevator.current_floor + 1) % level.elevator.floors.size;
        level thread elevator_move(next_floor);
    }
}

function elevator_exterior_trigger_think()
{
    self SetCursorHint("HINT_NOICON");
    self sethintstring("Call Elevator");
    my_floor = self.floor_index;

    for (;;) {
        self waittill("trigger", who);
        if (level.elevator.is_moving) continue;
        if (level.elevator.current_floor == my_floor) {
             if(level.elevator.sounds_enabled) playsoundatposition(level.elevator.door_open_sound, level.elevator.model.origin);
             array::thread_all(level.elevator.doors, &elevator_doors_open, 0.5);
             array::thread_all(level.elevator.floor_doors[my_floor], &elevator_doors_open, 0.5);
        } else {
             level thread elevator_move(my_floor);
        }
    }
}

function elevator_move(target_floor_index)
{
    level.elevator.is_moving = true;
    
    if(level.elevator.sounds_enabled) playsoundatposition(level.elevator.door_close_sound, level.elevator.model.origin);
    array::thread_all(level.elevator.doors, &elevator_doors_close, 0.5);
    array::thread_all(level.elevator.floor_doors[level.elevator.current_floor], &elevator_doors_close, 0.5);
    wait 0.6;

    if(level.elevator.sounds_enabled) level.elevator.model playsoundatposition(level.elevator.start_sound, level.elevator.model.origin);
    if(level.elevator.sounds_enabled) level.elevator.model playloopsound(level.elevator.loop_sound);

    start_pos = level.elevator.model.origin;
    end_pos = level.elevator.floor_doors[target_floor_index][0].origin;
    travel_time = distance(start_pos, end_pos) / 100;
    
    level.elevator.model MoveTo(end_pos, travel_time, 0.5, 0.5);
    level.elevator.model waittill("movedone");
    
    if(level.elevator.sounds_enabled) level.elevator.model stoploopsound(0.5);
    if(level.elevator.sounds_enabled) level.elevator.model playsoundatposition(level.elevator.stop_sound, level.elevator.model.origin);
    
    level.elevator.current_floor = target_floor_index;
    
    wait 0.2; // Small delay before opening doors
    if(level.elevator.sounds_enabled) playsoundatposition(level.elevator.door_open_sound, level.elevator.model.origin);
    array::thread_all(level.elevator.doors, &elevator_doors_open, 0.5);
    array::thread_all(level.elevator.floor_doors[level.elevator.current_floor], &elevator_doors_open, 0.5);
    
    level.elevator.is_moving = false;
}

function elevator_doors_open(time)
{
    if (!isdefined(self.start_origin)) self.start_origin = self.origin;
    
    move_dir = self GetRightVector();
    if (self.targetname find("_l") != -1) move_dir *= -1;
    
    self MoveTo(self.start_origin + (move_dir * 64), time, 0.1, 0.1);
}

function elevator_doors_close(time)
{
    if (!isdefined(self.start_origin)) self.start_origin = self.origin;
    self MoveTo(self.start_origin, time, 0.1, 0.1);
}

function elevator_doors_close_instant()
{
    if (!isdefined(self.start_origin)) self.start_origin = self.origin;
    self.origin = self.start_origin;
}
`;
    }

     if (options.juggernog.enabled) {
        code += `
function setup_juggernog() {
    trigger = GetEnt("${options.juggernog.triggerTargetName}", "targetname");
    zm_utility::register_perk_trigger(trigger, "specialty_juggernaut", ${options.juggernog.cost});
}
`;
    }
    if (options.speedCola.enabled) {
        code += `
function setup_speedcola() {
    trigger = GetEnt("${options.speedCola.triggerTargetName}", "targetname");
    zm_utility::register_perk_trigger(trigger, "specialty_fastreload", ${options.speedCola.cost});
}
`;
    }
    if (options.staminUp.enabled) {
        code += `
function setup_staminup() {
    trigger = GetEnt("${options.staminUp.triggerTargetName}", "targetname");
    zm_utility::register_perk_trigger(trigger, "specialty_unlimitedsprint", ${options.staminUp.cost});
}
`;
    }
    if (options.doubleJump.enabled) {
        code += `
function setup_double_jump() {
    level.double_jump_cost = ${options.doubleJump.cost};
}
`;
    }

    if (options.customScripts.enabled) {
        options.customScripts.scripts.forEach(script => {
            code += `\n\n// ----- Custom Script: ${script.name} -----\n`;
            code += script.content;
            code += `\n// ----- End Custom Script: ${script.name} -----\n\n`;
        });
    }

    return code;
}


export const generateGsc = (options: Options, originalScript: string): ScriptSegment[] => {
    let setupCalls = '\n\t// ----- UPTOWN SCRIPT GENERATOR START -----\n';
    let hasSetupCalls = false;
    const needsPlayerSpawnLogic = options.doubleJump.enabled || options.doorManager.doors.some(d => d.type === 'key' && d.keyObtainMethod === 'start');

    if (needsPlayerSpawnLogic) {
      setupCalls += '\tlevel thread player_setup_think();\n';
      hasSetupCalls = true;
    }
    
    // Debug Options
    if (options.godMode) { setupCalls += `\tlevel flag::init("dev_god_mode"); level flag::set("dev_god_mode");\n`; hasSetupCalls = true; }
    if (options.infiniteAmmo) { setupCalls += `\tlevel flag::init("dev_inf_ammo"); level flag::set("dev_inf_ammo");\n`; hasSetupCalls = true; }
    if (options.maxPoints) { setupCalls += `\tlevel flag::init("dev_max_points"); level flag::set("dev_max_points");\n`; hasSetupCalls = true; }
    if (options.giveWeapon) { setupCalls += `\tlevel.dev_start_weapon = "${options.startingWeapon}";\n`; hasSetupCalls = true; }
    if (options.zombieHealthMultiplier !== 1) { setupCalls += `\tlevel.zombie_health_start = ${50 * options.zombieHealthMultiplier};\n`; hasSetupCalls = true; }
    if (options.zombieSpeedMultiplier !== 1) { setupCalls += `\t// Zombie speed is handled by AI templates, multiplier is a concept.\n`; }
    if (options.disableZombieSpawns) { setupCalls += `\tlevel.zombie_total = 0;\n`; hasSetupCalls = true; }
    if (options.disableDogSpawns) { setupCalls += `\tlevel.zm_disable_dogs = true;\n`; hasSetupCalls = true; }
    if (options.roundSkip && options.startingRound > 1) { setupCalls += `\tlevel flag::init( "skip_rounds" ); level flag::set( "skip_rounds" );\n\tlevel.start_round_override = ${options.startingRound};\n`; hasSetupCalls = true;}

    // Map Elements
    if (options.powerSwitch.enabled) { setupCalls += `\tlevel thread setup_power_switch();\n`; hasSetupCalls = true; }
    if (options.wallbuyWeapons.enabled) {
        options.wallbuyWeapons.weapons.forEach(w => {
            setupCalls += `\tsetup_wallbuy(${w.cost}, "${w.weaponName}", "${w.triggerTargetName}", "${w.modelTargetName}");\n`;
        });
        hasSetupCalls = true;
    }
    if (options.doorManager.enabled) {
        options.doorManager.doors.forEach(d => {
            const params = `"${d.type}", ${d.cost}, "${d.triggerTargetName}", "${d.hintString}", "${d.modelTargetName || ''}", "${d.doorCount}", "${d.openingStyle}", "${d.doorLeftTargetName || ''}", "${d.doorRightTargetName || ''}", "${d.openSound}", "${d.lockedSound}", "${d.requiresFlag || ''}", "${d.keyName || ''}"`;
            setupCalls += `\tsetup_door_manager_door(${params});\n`;
             if (d.type === 'key' && d.keyObtainMethod === 'zombie_drop') {
                setupCalls += `\tsetup_key_zombie_drop("${d.zombieTargetName}", "${d.keyModelTargetName}", "${d.keyName}", "${d.keyPickupHintString}", "${d.keyPickupSound}");\n`;
            }
        });
        hasSetupCalls = true;
    }
    if (options.magicBox.enabled) { setupCalls += `\tlevel thread setup_magic_box();\n`; hasSetupCalls = true; }
    if (options.elevator.enabled) { setupCalls += `\tlevel thread setup_elevator();\n`; hasSetupCalls = true; }
    if (options.teleporterManager.enabled) { setupCalls += `\tlevel thread setup_teleporter_manager();\n`; hasSetupCalls = true; }
    if (options.videoManager.enabled) {
        options.videoManager.videos.forEach(v => {
            setupCalls += `\tlevel thread setup_custom_video("${v.videoAlias}", ${v.isFree}, ${v.isFree ? 0 : v.cost}, "${v.hintString}", "${v.triggerTargetName}");\n`;
        });
        hasSetupCalls = true;
    }

    // Custom Sounds
    if (options.soundManager.enabled) {
        options.soundManager.sounds.forEach(s => {
            setupCalls += `\tlevel thread setup_custom_sound("${s.soundAlias}", ${s.isFree}, ${s.isFree ? 0 : s.cost}, ${s.cooldown}, "${s.hintString}", "${s.playbackType}", "${s.triggerTargetName}");\n`;
        });
        hasSetupCalls = true;
    }

    // Player Abilities
    if (options.juggernog.enabled) { setupCalls += `\tlevel thread setup_juggernog();\n`; hasSetupCalls = true; }
    if (options.speedCola.enabled) { setupCalls += `\tlevel thread setup_speedcola();\n`; hasSetupCalls = true; }
    if (options.staminUp.enabled) { setupCalls += `\tlevel thread setup_staminup();\n`; hasSetupCalls = true; }
    if (options.doubleJump.enabled) { setupCalls += `\tlevel thread setup_double_jump();\n`; hasSetupCalls = true; }


    setupCalls += '\t// ----- UPTOWN SCRIPT GENERATOR END -----\n';

    const scriptToUse = originalScript || ZM_USERMAP_TEMPLATE;
    const functions = generateFeatureFunctions(options);

    if (!hasSetupCalls && !functions.trim()) {
        return [{ content: scriptToUse, type: 'original' }];
    }

    const mainFuncRegex = /function main\(\s*\)\s*{/i;
    const mainMatch = scriptToUse.match(mainFuncRegex);
    
    if(mainMatch && mainMatch.index !== undefined) {
         const injectionIndex = mainMatch.index + mainMatch[0].length;
         const before = scriptToUse.substring(0, injectionIndex);
         const after = scriptToUse.substring(injectionIndex);

         const result: ScriptSegment[] = [
             { content: before, type: 'original' },
             { content: setupCalls, type: 'injected' },
             { content: after, type: 'original' }
         ];

         if (functions.trim()) {
            result.push({ content: '\n\n' + functions, type: 'injected' });
         }
         
         return result;
    }

    // Fallback if main isn't found
    return [
        { content: scriptToUse, type: 'original' },
        { content: setupCalls + functions, type: 'injected' }
    ];
};