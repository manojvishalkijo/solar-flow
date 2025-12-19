import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface PredictionRequest {
  temperature: number;
  irradiance: number;
  battery_soc: number;
  hour: number;
  last_demand_w?: number;
}

// Simple Random Forest-like heuristic model (in production, use trained model weights)
function predictSolarGeneration(temp: number, irradiance: number, hour: number): number {
  // Base prediction from irradiance
  let solar = irradiance * 0.15;
  
  // Time of day adjustment (peak hours 10-14)
  const hourFactor = hour >= 10 && hour <= 14 ? 1.2 : hour >= 8 && hour <= 16 ? 1.0 : 0.3;
  solar *= hourFactor;
  
  // Temperature adjustment (optimal 25°C)
  const tempFactor = 1 - (Math.abs(temp - 25) * 0.01);
  solar *= Math.max(0.7, Math.min(1.1, tempFactor));
  
  return Math.max(0, solar);
}

function predictDemand(hour: number, battery_soc: number, lastDemand?: number): number {
  // Base demand by time of day
  let demand = 500; // Base load
  
  if (hour >= 6 && hour <= 9) demand = 1200; // Morning peak
  else if (hour >= 12 && hour <= 14) demand = 900; // Lunch
  else if (hour >= 18 && hour <= 22) demand = 1500; // Evening peak
  else if (hour >= 23 || hour <= 5) demand = 300; // Night
  
  // Incorporate last demand with exponential smoothing
  if (lastDemand) {
    demand = 0.7 * demand + 0.3 * lastDemand;
  }
  
  return demand;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const payload: PredictionRequest = await req.json();
    
    const predicted_solar_w = predictSolarGeneration(
      payload.temperature,
      payload.irradiance,
      payload.hour
    );
    
    const predicted_demand_w = predictDemand(
      payload.hour,
      payload.battery_soc,
      payload.last_demand_w
    );
    
    return new Response(
      JSON.stringify({
        predicted_solar_w,
        predicted_demand_w,
        prediction_ts: new Date().toISOString(),
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      }
    );
  } catch (error) {
    console.error("Prediction error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      }
    );
  }
});
