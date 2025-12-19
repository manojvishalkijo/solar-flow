import { Card } from "@/components/ui/card";
import { Zap, ArrowDownToLine, ArrowUpFromLine } from "lucide-react";

interface GridStatusProps {
  gridPower: number;
  dailyImport: number;
  dailyExport: number;
  gridStatus: 'importing' | 'exporting' | 'idle';
}

export const GridStatus = ({ gridPower, dailyImport, dailyExport, gridStatus }: GridStatusProps) => {
  return (
    <Card className="data-card">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center">
          <Zap className="w-4 h-4 text-white" />
        </div>
        <h3 className="text-lg font-semibold">Grid Status</h3>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
          <div className="flex items-center gap-2">
            {gridStatus === 'importing' ? (
              <ArrowDownToLine className="w-5 h-5 text-destructive" />
            ) : gridStatus === 'exporting' ? (
              <ArrowUpFromLine className="w-5 h-5 text-success" />
            ) : (
              <Zap className="w-5 h-5 text-muted-foreground" />
            )}
            <span className="text-sm font-medium">Current</span>
          </div>
          <div className="text-right">
            <p className={`text-xl font-bold ${
              gridStatus === 'importing' ? 'text-destructive' : 
              gridStatus === 'exporting' ? 'text-success' : 
              'text-muted-foreground'
            }`}>
              {Math.abs(gridPower).toFixed(0)}W
            </p>
            <p className="text-xs text-muted-foreground">
              {gridStatus === 'importing' ? 'Importing' : 
               gridStatus === 'exporting' ? 'Exporting' : 
               'Balanced'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="text-center p-3 rounded-lg bg-destructive/10">
            <p className="text-xs text-muted-foreground mb-1">Daily Import</p>
            <p className="text-sm font-semibold text-destructive">
              {dailyImport.toFixed(2)} kWh
            </p>
          </div>
          <div className="text-center p-3 rounded-lg bg-success/10">
            <p className="text-xs text-muted-foreground mb-1">Daily Export</p>
            <p className="text-sm font-semibold text-success">
              {dailyExport.toFixed(2)} kWh
            </p>
          </div>
        </div>

        <div className="p-3 rounded-lg bg-primary/10">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Net Energy</span>
            <span className={`text-lg font-bold ${
              (dailyExport - dailyImport) >= 0 ? 'text-success' : 'text-destructive'
            }`}>
              {(dailyExport - dailyImport).toFixed(2)} kWh
            </span>
          </div>
        </div>
      </div>
    </Card>
  );
};
