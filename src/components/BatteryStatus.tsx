import { Battery, BatteryCharging, TrendingUp, TrendingDown } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

interface BatteryStatusProps {
  soc: number;
  voltage: number;
  current: number;
  power: number;
  temperature: number;
  health: number;
}

export const BatteryStatus = ({ 
  soc, 
  voltage, 
  current, 
  power,
  temperature,
  health
}: BatteryStatusProps) => {
  const isCharging = current > 0;
  const socColor = soc > 60 ? 'text-accent' : soc > 30 ? 'text-warning' : 'text-destructive';

  return (
    <Card className="data-card">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className={`p-3 rounded-lg ${isCharging ? 'bg-accent/10' : 'bg-primary/10'}`}>
            {isCharging ? (
              <BatteryCharging className="w-6 h-6 text-accent charging-glow" />
            ) : (
              <Battery className="w-6 h-6 text-primary" />
            )}
          </div>
          <div>
            <h3 className="text-lg font-semibold">Battery Storage</h3>
            <p className="text-sm text-muted-foreground">
              {isCharging ? 'Charging' : current < 0 ? 'Discharging' : 'Idle'}
            </p>
          </div>
        </div>
        <div className="text-right">
          <div className={`text-xs font-medium px-2 py-1 rounded ${
            health > 95 ? 'bg-accent/20 text-accent' : 'bg-warning/20 text-warning'
          }`}>
            {health.toFixed(1)}% Health
          </div>
        </div>
      </div>

      <div className="space-y-6">
        <div>
          <div className="flex items-baseline justify-between mb-2">
            <p className="metric-label">State of Charge</p>
            <div className="flex items-baseline gap-2">
              <p className={`text-4xl font-bold ${socColor}`}>{soc.toFixed(1)}</p>
              <span className="text-sm text-muted-foreground">%</span>
            </div>
          </div>
          <Progress value={soc} className="h-3" />
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div>
            <p className="metric-label mb-1">Voltage</p>
            <div className="flex items-baseline gap-1">
              <p className="text-xl font-semibold">{voltage.toFixed(1)}</p>
              <span className="text-xs text-muted-foreground">V</span>
            </div>
          </div>

          <div>
            <p className="metric-label mb-1">Current</p>
            <div className="flex items-baseline gap-1">
              <p className="text-xl font-semibold">{Math.abs(current).toFixed(2)}</p>
              <span className="text-xs text-muted-foreground">A</span>
              {current !== 0 && (
                current > 0 ? (
                  <TrendingUp className="w-3 h-3 text-accent ml-1" />
                ) : (
                  <TrendingDown className="w-3 h-3 text-warning ml-1" />
                )
              )}
            </div>
          </div>

          <div>
            <p className="metric-label mb-1">Power</p>
            <div className="flex items-baseline gap-1">
              <p className="text-xl font-semibold">{Math.abs(power).toFixed(2)}</p>
              <span className="text-xs text-muted-foreground">kW</span>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Temperature</span>
            <span className={`font-medium ${
              temperature > 35 ? 'text-warning' : 'text-foreground'
            }`}>
              {temperature.toFixed(1)}°C
            </span>
          </div>
        </div>
      </div>
    </Card>
  );
};
