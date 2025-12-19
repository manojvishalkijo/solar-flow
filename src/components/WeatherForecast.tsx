import { Cloud, Sun, CloudRain, Wind } from "lucide-react";
import { Card } from "@/components/ui/card";

interface WeatherForecastProps {
  temperature: number;
  humidity: number;
  solarIrradiance: number;
  windSpeed: number;
  cloudCover: number;
  condition: string;
}

export const WeatherForecast = ({ 
  temperature, 
  humidity, 
  solarIrradiance,
  windSpeed,
  cloudCover,
  condition
}: WeatherForecastProps) => {
  const getWeatherIcon = () => {
    if (condition.toLowerCase().includes('sunny')) return Sun;
    if (condition.toLowerCase().includes('rain')) return CloudRain;
    if (condition.toLowerCase().includes('cloud')) return Cloud;
    if (condition.toLowerCase().includes('night')) return Cloud;
    return Sun;
  };

  const WeatherIcon = getWeatherIcon();

  return (
    <Card className="data-card bg-gradient-to-br from-blue-50 to-sky-50 dark:from-blue-950/20 dark:to-sky-950/20">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-lg bg-primary/10">
            <WeatherIcon className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h3 className="text-lg font-semibold">Weather Forecast</h3>
            <p className="text-sm text-muted-foreground capitalize">{condition}</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-4xl font-bold">{temperature.toFixed(1)}°</p>
          <p className="text-xs text-muted-foreground">Celsius</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Sun className="w-4 h-4 text-warning" />
            <p className="metric-label">Irradiance</p>
          </div>
          <div className="flex items-baseline gap-2">
            <p className="text-2xl font-bold">{solarIrradiance.toFixed(0)}</p>
            <span className="text-xs text-muted-foreground">W/m²</span>
          </div>
        </div>

        <div>
          <div className="flex items-center gap-2 mb-2">
            <Wind className="w-4 h-4 text-primary" />
            <p className="metric-label">Wind Speed</p>
          </div>
          <div className="flex items-baseline gap-2">
            <p className="text-2xl font-bold">{windSpeed.toFixed(1)}</p>
            <span className="text-xs text-muted-foreground">m/s</span>
          </div>
        </div>

        <div>
          <p className="metric-label mb-2">Humidity</p>
          <div className="flex items-baseline gap-2">
            <p className="text-2xl font-bold">{humidity.toFixed(0)}</p>
            <span className="text-xs text-muted-foreground">%</span>
          </div>
        </div>

        <div>
          <p className="metric-label mb-2">Cloud Cover</p>
          <div className="flex items-baseline gap-2">
            <p className="text-2xl font-bold">{cloudCover.toFixed(0)}</p>
            <span className="text-xs text-muted-foreground">%</span>
          </div>
        </div>
      </div>
    </Card>
  );
};
