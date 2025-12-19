import { useEffect, useState } from "react";
import { SolarMonitor } from "@/components/SolarMonitor";
import { BatteryStatus } from "@/components/BatteryStatus";
import { LoadControl } from "@/components/LoadControl";
import { WeatherForecast } from "@/components/WeatherForecast";
import { PowerFlowDiagram } from "@/components/PowerFlowDiagram";
import { GridPowerChart } from "@/components/GridPowerChart";
import { EnergyPrediction } from "@/components/EnergyPrediction";
import { ScheduleOptimizer } from "@/components/ScheduleOptimizer";
import { GridStatus } from "@/components/GridStatus";
import { ReportGenerator } from "@/components/ReportGenerator";
import { Activity, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";

interface WeatherData {
  Temperature: number;
  Humidity: number;
  Solar_Irradiance: number;
  Wind_Speed: number;
  Cloud_Cover: number;
  Weather_Condition: string;
  Predicted_Solar_Power: number;
  Predicted_Load: number;
}

interface BatteryData {
  Battery_Voltage: number;
  Battery_Current: number;
  Battery_Temperature: number;
  Battery_SOC: number;
  "Charge/Discharge_Power": number;
  Efficiency: number;
  "Battery_Health": number;
}

interface PlantData {
  DC_POWER: number;
  AC_POWER: number;
  DAILY_YIELD: number;
}

const Index = () => {
  const [weatherData, setWeatherData] = useState<WeatherData | null>(null);
  const [batteryData, setBatteryData] = useState<BatteryData | null>(null);
  const [plantData, setPlantData] = useState<PlantData | null>(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [powerHistory, setPowerHistory] = useState<Array<{
    time: string;
    solarPower: number;
    batteryPower: number;
    gridPower: number;
  }>>([]);
  const [dailyGridImport, setDailyGridImport] = useState(0);
  const [dailyGridExport, setDailyGridExport] = useState(0);
  const [dailySolarGenerated, setDailySolarGenerated] = useState(0);

  useEffect(() => {
    // Simulate real-time data updates
    const loadData = async () => {
      try {
        // Load weather data
        const weatherResponse = await fetch('/data/weather_forecasting.csv');
        const weatherText = await weatherResponse.text();
        const weatherLines = weatherText.split('\n').filter(line => line.trim());
        
        // Get a recent data point (skip header)
        const randomIndex = Math.floor(Math.random() * (weatherLines.length - 1)) + 1;
        const weatherLine = weatherLines[randomIndex].split(',');
        
        const newWeatherData = {
          Temperature: parseFloat(weatherLine[1]),
          Humidity: parseFloat(weatherLine[2]),
          Solar_Irradiance: parseFloat(weatherLine[3]),
          Wind_Speed: parseFloat(weatherLine[4]),
          Cloud_Cover: parseFloat(weatherLine[5]),
          Weather_Condition: weatherLine[6],
          Predicted_Solar_Power: parseFloat(weatherLine[7]),
          Predicted_Load: parseFloat(weatherLine[8])
        };
        setWeatherData(newWeatherData);

        // Load battery data
        const batteryResponse = await fetch('/data/battery_storage.csv');
        const batteryText = await batteryResponse.text();
        const batteryLines = batteryText.split('\n').filter(line => line.trim());
        
        const batteryIndex = Math.floor(Math.random() * (batteryLines.length - 1)) + 1;
        const batteryLine = batteryLines[batteryIndex].split(',');
        
        const newBatteryData = {
          Battery_Voltage: parseFloat(batteryLine[1]),
          Battery_Current: parseFloat(batteryLine[2]),
          Battery_Temperature: parseFloat(batteryLine[3]),
          Battery_SOC: parseFloat(batteryLine[4]),
          "Charge/Discharge_Power": parseFloat(batteryLine[5]),
          Efficiency: parseFloat(batteryLine[7]),
          "Battery_Health": parseFloat(batteryLine[8])
        };
        setBatteryData(newBatteryData);

        // Load plant generation data
        const plantResponse = await fetch('/data/plant_generation.csv');
        const plantText = await plantResponse.text();
        const plantLines = plantText.split('\n').filter(line => line.trim());
        
        const plantIndex = Math.floor(Math.random() * (plantLines.length - 1)) + 1;
        const plantLine = plantLines[plantIndex].split(',');
        
        const newPlantData = {
          DC_POWER: parseFloat(plantLine[3]),
          AC_POWER: parseFloat(plantLine[4]),
          DAILY_YIELD: parseFloat(plantLine[5])
        };
        setPlantData(newPlantData);

        // Update power history for chart
        const currentSolarPower = Math.max(0, newWeatherData.Solar_Irradiance * 0.15 + (Math.random() * 10 - 5));
        const currentLoad = newWeatherData.Predicted_Load;
        const batteryPowerW = newBatteryData["Charge/Discharge_Power"] * 1000;
        
        // Power flow calculation based on dataset:
        // Load needs power -> Solar provides -> Battery assists -> Grid fills gap
        let gridPower = 0;
        
        // Step 1: Solar tries to meet load
        let remainingLoad = currentLoad - currentSolarPower;
        
        // Step 2: If solar insufficient, battery discharges to help
        if (remainingLoad > 0 && batteryPowerW < 0) {
          // Battery is discharging
          const batterySupply = Math.abs(batteryPowerW);
          remainingLoad -= batterySupply;
        }
        
        // Step 3: If still not enough, import from grid to load
        if (remainingLoad > 0) {
          gridPower = remainingLoad; // Import to meet load
        } 
        // Step 4: If excess solar and battery full, export to grid
        else if (currentSolarPower > currentLoad && newBatteryData.Battery_SOC >= 95) {
          const excessSolar = currentSolarPower - currentLoad;
          gridPower = -excessSolar; // Export excess
        }
        
        // Update daily totals (approximate energy in Wh for 5-second intervals)
        const energyInterval = 5 / 3600; // 5 seconds in hours
        if (gridPower > 0) {
          setDailyGridImport(prev => prev + (gridPower * energyInterval) / 1000);
        } else if (gridPower < 0) {
          setDailyGridExport(prev => prev + (Math.abs(gridPower) * energyInterval) / 1000);
        }
        setDailySolarGenerated(prev => prev + (currentSolarPower * energyInterval) / 1000);
        
        setPowerHistory(prev => {
          const newHistory = [...prev, {
            time: new Date().toLocaleTimeString(),
            solarPower: currentSolarPower,
            batteryPower: batteryPowerW,
            gridPower: gridPower // Keep sign: positive=import, negative=export
          }];
          // Keep only last 20 data points for smooth visualization
          return newHistory.slice(-20);
        });
      } catch (error) {
        console.error('Error loading data:', error);
      }
    };

    loadData();
    const interval = setInterval(loadData, 5000); // Update every 5 seconds

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  if (!weatherData || !batteryData || !plantData) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-lg font-medium text-muted-foreground">Loading system data...</p>
        </div>
      </div>
    );
  }

  const currentSolarPower = Math.max(0, weatherData.Solar_Irradiance * 0.15 + (Math.random() * 10 - 5));
  const dailyYield = currentSolarPower * 8; // Approximate daily yield
  const batteryCapacity = 5000; // Battery capacity in Wh (5 kWh)
  
  // Calculate solar efficiency from plant data (AC/DC power ratio)
  const solarEfficiency = plantData.DC_POWER > 0 
    ? (plantData.AC_POWER / plantData.DC_POWER) * 100 
    : 0;

  // Power flow: Load <- Solar + Battery + Grid (dataset-based)
  const currentLoad = weatherData.Predicted_Load;
  const batteryPowerW = batteryData["Charge/Discharge_Power"] * 1000;
  
  let currentGridPower = 0;
  let gridStatus: 'importing' | 'exporting' | 'idle' = 'idle';
  
  // Step 1: Solar provides to load first
  let loadDeficit = currentLoad - currentSolarPower;
  
  // Step 2: Battery assists if load not fully met
  if (loadDeficit > 0 && batteryPowerW < 0) {
    const batterySupply = Math.abs(batteryPowerW);
    loadDeficit -= batterySupply;
  }
  
  // Step 3: Grid provides remaining power to load
  if (loadDeficit > 0) {
    currentGridPower = loadDeficit;
    gridStatus = 'importing';
  } 
  // Step 4: Excess solar exports when battery full
  else if (currentSolarPower > currentLoad && batteryData.Battery_SOC >= 95) {
    currentGridPower = -(currentSolarPower - currentLoad);
    gridStatus = 'exporting';
  }

  // Report data
  const reportData = {
    solarGenerated: dailySolarGenerated,
    batteryCharged: dailySolarGenerated * 0.3, // Approximate
    batteryDischarged: dailySolarGenerated * 0.25, // Approximate
    gridImport: dailyGridImport,
    gridExport: dailyGridExport,
    loadConsumed: dailySolarGenerated + dailyGridImport - dailyGridExport,
    renewableUtilization: dailySolarGenerated > 0 
      ? ((dailySolarGenerated / (dailySolarGenerated + dailyGridImport + 0.01)) * 100) 
      : 0,
    batteryCycles: Math.floor(dailySolarGenerated / (batteryCapacity / 1000)),
    costSavings: (dailySolarGenerated * 6) + (dailyGridExport * 4) - (dailyGridImport * 6)
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center energy-glow">
                <Activity className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                  Solar Energy Management
                </h1>
                <p className="text-sm text-muted-foreground">
                  Intelligent Load Balancing System
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-sm font-medium">{currentTime.toLocaleDateString()}</p>
                <p className="text-xs text-muted-foreground">{currentTime.toLocaleTimeString()}</p>
              </div>
              <Button variant="outline" size="icon">
                <Settings className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mb-6">
          <SolarMonitor
            currentPower={currentSolarPower}
            predictedPower={weatherData.Predicted_Solar_Power}
            dailyYield={dailyYield}
            efficiency={solarEfficiency}
          />
          
          <BatteryStatus
            soc={batteryData.Battery_SOC}
            voltage={batteryData.Battery_Voltage}
            current={batteryData.Battery_Current}
            power={batteryData["Charge/Discharge_Power"]}
            temperature={batteryData.Battery_Temperature}
            health={batteryData["Battery_Health"]}
          />

          <GridStatus
            gridPower={currentGridPower}
            dailyImport={dailyGridImport}
            dailyExport={dailyGridExport}
            gridStatus={gridStatus}
          />

          <WeatherForecast
            temperature={weatherData.Temperature}
            humidity={weatherData.Humidity}
            solarIrradiance={weatherData.Solar_Irradiance}
            windSpeed={weatherData.Wind_Speed}
            cloudCover={weatherData.Cloud_Cover}
            condition={weatherData.Weather_Condition}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <PowerFlowDiagram
            solarPower={currentSolarPower}
            batteryPower={batteryData["Charge/Discharge_Power"]}
            loadPower={weatherData.Predicted_Load}
            gridPower={currentGridPower}
          />

          <LoadControl 
            availablePower={currentSolarPower + (batteryData["Charge/Discharge_Power"] * 1000)}
            batterySOC={batteryData.Battery_SOC}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          <EnergyPrediction
            temperature={weatherData.Temperature}
            irradiance={weatherData.Solar_Irradiance}
            battery_soc={batteryData.Battery_SOC}
            currentDemand={weatherData.Predicted_Load}
          />

          <ScheduleOptimizer
            solarForecast={powerHistory.map(p => p.solarPower)}
            batterySOC={batteryData.Battery_SOC}
            batteryCapacity={batteryCapacity}
          />

          <ReportGenerator reportData={reportData} />
        </div>

        <GridPowerChart data={powerHistory} />
      </main>
    </div>
  );
};

export default Index;
