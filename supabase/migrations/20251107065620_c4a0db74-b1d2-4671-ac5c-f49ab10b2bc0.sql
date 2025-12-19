-- Create tables for solar home automation system

-- Weather data table
CREATE TABLE IF NOT EXISTS public.weather_data (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  timestamp TIMESTAMPTZ NOT NULL,
  temperature DECIMAL(5,2) NOT NULL,
  humidity DECIMAL(5,2) NOT NULL,
  solar_irradiance DECIMAL(8,2) NOT NULL,
  wind_speed DECIMAL(5,2) NOT NULL,
  cloud_cover DECIMAL(5,2) NOT NULL,
  weather_condition TEXT NOT NULL,
  predicted_solar_power DECIMAL(10,2) NOT NULL,
  predicted_load DECIMAL(10,2) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Battery storage data table
CREATE TABLE IF NOT EXISTS public.battery_data (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  timestamp TIMESTAMPTZ NOT NULL,
  voltage DECIMAL(6,2) NOT NULL,
  current DECIMAL(6,2) NOT NULL,
  temperature DECIMAL(5,2) NOT NULL,
  soc DECIMAL(5,2) NOT NULL,
  power DECIMAL(8,3) NOT NULL,
  cycle_count INTEGER NOT NULL,
  efficiency DECIMAL(5,2) NOT NULL,
  health DECIMAL(5,2) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Plant generation data table
CREATE TABLE IF NOT EXISTS public.plant_generation (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  timestamp TIMESTAMPTZ NOT NULL,
  plant_id TEXT NOT NULL,
  source_key TEXT NOT NULL,
  dc_power DECIMAL(10,2) NOT NULL,
  ac_power DECIMAL(10,2) NOT NULL,
  daily_yield DECIMAL(12,2) NOT NULL,
  total_yield BIGINT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Load management table
CREATE TABLE IF NOT EXISTS public.loads (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  power_rating DECIMAL(8,2) NOT NULL,
  priority TEXT NOT NULL CHECK (priority IN ('high', 'medium', 'low')),
  status BOOLEAN DEFAULT false,
  schedule JSONB,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Optimization results table
CREATE TABLE IF NOT EXISTS public.optimization_results (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT now(),
  algorithm TEXT NOT NULL,
  input_data JSONB NOT NULL,
  output_data JSONB NOT NULL,
  fitness_score DECIMAL(10,4),
  execution_time_ms INTEGER,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_weather_timestamp ON public.weather_data(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_battery_timestamp ON public.battery_data(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_plant_generation_timestamp ON public.plant_generation(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_optimization_timestamp ON public.optimization_results(timestamp DESC);

-- Enable Row Level Security
ALTER TABLE public.weather_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.battery_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plant_generation ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.loads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.optimization_results ENABLE ROW LEVEL SECURITY;

-- Public read policies (since this is a system dashboard)
CREATE POLICY "Allow public read access to weather_data" ON public.weather_data
  FOR SELECT USING (true);

CREATE POLICY "Allow public read access to battery_data" ON public.battery_data
  FOR SELECT USING (true);

CREATE POLICY "Allow public read access to plant_generation" ON public.plant_generation
  FOR SELECT USING (true);

CREATE POLICY "Allow public read access to loads" ON public.loads
  FOR SELECT USING (true);

CREATE POLICY "Allow public read access to optimization_results" ON public.optimization_results
  FOR SELECT USING (true);

-- Allow public insert/update for system operations
CREATE POLICY "Allow public insert to weather_data" ON public.weather_data
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow public insert to battery_data" ON public.battery_data
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow public insert to plant_generation" ON public.plant_generation
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow public update to loads" ON public.loads
  FOR UPDATE USING (true);

CREATE POLICY "Allow public insert to loads" ON public.loads
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow public insert to optimization_results" ON public.optimization_results
  FOR INSERT WITH CHECK (true);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for loads table
CREATE TRIGGER update_loads_updated_at
  BEFORE UPDATE ON public.loads
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Insert default loads
INSERT INTO public.loads (name, power_rating, priority, status) VALUES
  ('Refrigerator', 150, 'high', true),
  ('WiFi Router', 20, 'high', true),
  ('Air Conditioner', 1500, 'medium', false),
  ('LED Lights', 40, 'medium', true),
  ('Television', 120, 'low', false),
  ('Water Heater', 2000, 'low', false)
ON CONFLICT DO NOTHING;