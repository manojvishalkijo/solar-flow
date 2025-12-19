import { Sun, Zap } from "lucide-react";
import { Card } from "@/components/ui/card";

interface SolarMonitorProps {
  currentPower: number;
  predictedPower: number;
  dailyYield: number;
  efficiency: number;
}

export const SolarMonitor = ({ 
  currentPower, 
  predictedPower, 
  dailyYield, 
  efficiency 
}: SolarMonitorProps) => {
  return (
    <Card className="data-card bg-gradient-to-br from-primary/10 to-primary/5">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-lg bg-primary/10">
            <Sun className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h3 className="text-lg font-semibold">Solar Generation</h3>
            <p className="text-sm text-muted-foreground">Real-time monitoring</p>
          </div>
        </div>
        <div className={`px-3 py-1 rounded-full text-xs font-medium ${
          currentPower > predictedPower * 0.9 
            ? 'bg-accent/20 text-accent' 
            : 'bg-warning/20 text-warning'
        }`}>
          {efficiency.toFixed(1)}% Efficiency
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6">
        <div>
          <p className="metric-label mb-2">Current Output</p>
          <div className="flex items-baseline gap-2">
            <p className="metric-value text-primary">{currentPower.toFixed(1)}</p>
            <span className="text-sm text-muted-foreground">W</span>
          </div>
        </div>

        <div>
          <p className="metric-label mb-2">Predicted</p>
          <div className="flex items-baseline gap-2">
            <p className="metric-value">{predictedPower.toFixed(1)}</p>
            <span className="text-sm text-muted-foreground">W</span>
          </div>
        </div>

        <div>
          <p className="metric-label mb-2">Daily Yield</p>
          <div className="flex items-baseline gap-2">
            <p className="metric-value">{(dailyYield / 1000).toFixed(2)}</p>
            <span className="text-sm text-muted-foreground">kWh</span>
          </div>
        </div>

        <div>
          <p className="metric-label mb-2">Power Status</p>
          <div className="flex items-center gap-2">
            <Zap className={`w-5 h-5 ${currentPower > 0 ? 'text-accent energy-glow' : 'text-muted-foreground'}`} />
            <span className="text-sm font-medium">
              {currentPower > 0 ? 'Generating' : 'Inactive'}
            </span>
          </div>
        </div>
      </div>
    </Card>
  );
};
