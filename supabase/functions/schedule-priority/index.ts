import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface Appliance {
  id: string;
  name: string;
  power_w: number;
  priority: number;
  min_runtime_slots: number;
  allowed_slots: [number, number];
}

interface ScheduleRequest {
  time_slots: number;
  solar_forecast: number[];
  battery_soc: number;
  battery_capacity_wh: number;
  appliances: Appliance[];
}

interface TimeSlotSchedule {
  slot: number;
  time: string;
  available_power: number;
  scheduled_appliances: string[];
  total_load: number;
}

function priorityScheduler(req: ScheduleRequest): {
  schedule: TimeSlotSchedule[];
  guaranteed_on: string[];
  deferred: Array<{ id: string; suggested_slot: number }>;
  expected_grid_import: number;
} {
  const { time_slots, solar_forecast, battery_soc, battery_capacity_wh, appliances } = req;
  const slot_duration_h = 24 / time_slots;
  
  // Initialize schedule
  const schedule: TimeSlotSchedule[] = [];
  const battery_energy_available = (battery_capacity_wh * (battery_soc - 20)) / 100; // Keep 20% reserve
  let remaining_battery = battery_energy_available;
  
  // Sort appliances by priority (descending), then by power (ascending)
  const sorted_appliances = [...appliances].sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    return a.power_w - b.power_w;
  });
  
  // Track which appliances are scheduled and for how many slots
  const appliance_slots = new Map<string, number[]>();
  const guaranteed_on: string[] = [];
  const deferred: Array<{ id: string; suggested_slot: number }> = [];
  
  // Schedule critical loads first (priority >= 9)
  for (const app of sorted_appliances.filter(a => a.priority >= 9)) {
    guaranteed_on.push(app.id);
  }
  
  // Process each time slot
  for (let slot = 0; slot < time_slots; slot++) {
    const hour = Math.floor(slot * slot_duration_h);
    const time = `${hour.toString().padStart(2, '0')}:${((slot * slot_duration_h % 1) * 60).toString().padStart(2, '0')}`;
    const solar_power = solar_forecast[slot] || 0;
    const available_power = solar_power + (remaining_battery / slot_duration_h);
    
    const scheduled_appliances: string[] = [];
    let total_load = 0;
    
    // Try to schedule appliances for this slot
    for (const app of sorted_appliances) {
      // Check if appliance can run in this time slot
      if (slot < app.allowed_slots[0] || slot > app.allowed_slots[1]) continue;
      
      // Check if already scheduled enough
      const scheduled_count = appliance_slots.get(app.id)?.length || 0;
      if (scheduled_count >= app.min_runtime_slots) continue;
      
      // Check if enough power available
      if (total_load + app.power_w <= available_power) {
        scheduled_appliances.push(app.id);
        total_load += app.power_w;
        
        if (!appliance_slots.has(app.id)) {
          appliance_slots.set(app.id, []);
        }
        appliance_slots.get(app.id)!.push(slot);
      } else if (app.priority >= 9) {
        // Critical load but no power - needs grid or schedule adjustment
        deferred.push({ id: app.id, suggested_slot: slot + 1 });
      }
    }
    
    // Update battery
    const power_used = total_load * slot_duration_h;
    const solar_used = Math.min(solar_power * slot_duration_h, power_used);
    remaining_battery -= (power_used - solar_used);
    
    schedule.push({
      slot,
      time,
      available_power,
      scheduled_appliances,
      total_load,
    });
  }
  
  // Calculate grid import needed
  const expected_grid_import = Math.max(0, -remaining_battery);
  
  return {
    schedule,
    guaranteed_on,
    deferred,
    expected_grid_import,
  };
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const payload: ScheduleRequest = await req.json();
    const result = priorityScheduler(payload);
    
    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    console.error("Priority scheduler error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      }
    );
  }
});
