import { ArrowRight, Home, Battery as BatteryIcon, Sun, Zap } from "lucide-react";
import { Card } from "@/components/ui/card";

interface PowerFlowDiagramProps {
  solarPower: number;
  batteryPower: number;
  loadPower: number;
  gridPower: number;
}

export const PowerFlowDiagram = ({ 
  solarPower, 
  batteryPower, 
  loadPower,
  gridPower
}: PowerFlowDiagramProps) => {
  const isImporting = gridPower > 0;
  
  return (
    <Card className="data-card">
      <h3 className="text-lg font-semibold mb-6">Power Flow</h3>
      
      <div className="grid grid-cols-3 gap-8 items-center">
        {/* Left Column: Solar and Grid (Sources) */}
        <div className="flex flex-col gap-8">
          {/* Solar */}
          <div className="flex items-center gap-3">
            <div className="flex flex-col items-center gap-2 flex-1">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-warning to-warning/60 flex items-center justify-center energy-glow">
                <Sun className="w-8 h-8 text-white" />
              </div>
              <p className="text-xs font-medium text-muted-foreground">Solar</p>
              <p className="text-lg font-bold text-warning">{solarPower.toFixed(0)}W</p>
            </div>
            <ArrowRight className="w-6 h-6 text-warning animate-pulse" />
          </div>

          {/* Grid */}
          <div className="flex items-center gap-3">
            <div className="flex flex-col items-center gap-2 flex-1">
              <div className={`w-16 h-16 rounded-full bg-gradient-to-br ${
                isImporting 
                  ? 'from-destructive to-destructive/60' 
                  : Math.abs(gridPower) > 1 
                    ? 'from-success to-success/60' 
                    : 'from-muted to-muted/60'
              } flex items-center justify-center`}>
                <Zap className="w-8 h-8 text-white" />
              </div>
              <p className="text-xs font-medium text-muted-foreground">Grid</p>
              <p className={`text-lg font-bold ${
                isImporting ? 'text-destructive' : Math.abs(gridPower) > 1 ? 'text-success' : 'text-muted-foreground'
              }`}>
                {Math.abs(gridPower).toFixed(0)}W
              </p>
              <p className="text-xs text-muted-foreground">
                {isImporting ? 'Importing' : Math.abs(gridPower) > 1 ? 'Exporting' : 'Balanced'}
              </p>
            </div>
            <ArrowRight className={`w-6 h-6 ${isImporting ? 'text-destructive' : 'text-success'} animate-pulse`} />
          </div>
        </div>

        {/* Center Column: Battery */}
        <div className="flex flex-col items-center gap-2">
          <div className={`w-20 h-20 rounded-full bg-gradient-to-br ${
            batteryPower > 0 ? 'from-accent to-accent/60 charging-glow' : 'from-primary to-primary/60'
          } flex items-center justify-center`}>
            <BatteryIcon className="w-10 h-10 text-white" />
          </div>
          <p className="text-sm font-medium text-muted-foreground">Battery</p>
          <p className={`text-xl font-bold ${batteryPower > 0 ? 'text-accent' : 'text-primary'}`}>
            {Math.abs(batteryPower).toFixed(2)}kW
          </p>
          <p className="text-xs text-muted-foreground">
            {batteryPower > 0 ? 'Charging' : 'Discharging'}
          </p>
        </div>

        {/* Right Column: Load */}
        <div className="flex items-center gap-3">
          <ArrowRight className="w-6 h-6 text-primary animate-pulse" />
          <div className="flex flex-col items-center gap-2 flex-1">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center">
              <Home className="w-8 h-8 text-white" />
            </div>
            <p className="text-xs font-medium text-muted-foreground">Load</p>
            <p className="text-lg font-bold text-primary">{loadPower.toFixed(0)}W</p>
          </div>
        </div>
      </div>
    </Card>
  );
};
