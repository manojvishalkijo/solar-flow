import { Card } from "@/components/ui/card";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { Activity } from "lucide-react";

interface DataPoint {
  time: string;
  solarPower: number;
  batteryPower: number;
  gridPower: number;
}

interface GridPowerChartProps {
  data: DataPoint[];
}

export const GridPowerChart = ({ data }: GridPowerChartProps) => {
  return (
    <Card className="data-card">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center">
          <Activity className="w-4 h-4 text-white" />
        </div>
        <h3 className="text-lg font-semibold">Live Power Flow</h3>
      </div>

      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={data} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
          <XAxis 
            dataKey="time" 
            tick={{ fill: 'hsl(var(--muted-foreground))' }}
            tickLine={{ stroke: 'hsl(var(--border))' }}
          />
          <YAxis 
            tick={{ fill: 'hsl(var(--muted-foreground))' }}
            tickLine={{ stroke: 'hsl(var(--border))' }}
            label={{ value: 'Power (W)', angle: -90, position: 'insideLeft', fill: 'hsl(var(--muted-foreground))' }}
          />
          <Tooltip 
            contentStyle={{ 
              backgroundColor: 'hsl(var(--card))',
              border: '1px solid hsl(var(--border))',
              borderRadius: '8px',
              color: 'hsl(var(--foreground))'
            }}
          />
          <Legend 
            wrapperStyle={{ color: 'hsl(var(--foreground))' }}
          />
          <Line 
            type="monotone" 
            dataKey="solarPower" 
            stroke="hsl(var(--warning))" 
            strokeWidth={2}
            name="Solar Power"
            dot={false}
            animationDuration={300}
          />
          <Line 
            type="monotone" 
            dataKey="batteryPower" 
            stroke="hsl(var(--accent))" 
            strokeWidth={2}
            name="Battery Power"
            dot={false}
            animationDuration={300}
          />
          <Line 
            type="monotone" 
            dataKey="gridPower" 
            stroke="hsl(var(--destructive))" 
            strokeWidth={2}
            name="Grid Power"
            dot={false}
            animationDuration={300}
          />
        </LineChart>
      </ResponsiveContainer>

      <div className="mt-4 grid grid-cols-3 gap-3">
        <div className="text-center p-2 rounded-lg bg-warning/10">
          <p className="text-xs text-muted-foreground mb-1">Avg Solar</p>
          <p className="text-sm font-semibold text-warning">
            {data.length > 0 ? (data.reduce((sum, d) => sum + d.solarPower, 0) / data.length).toFixed(0) : 0}W
          </p>
        </div>
        <div className="text-center p-2 rounded-lg bg-accent/10">
          <p className="text-xs text-muted-foreground mb-1">Avg Battery</p>
          <p className="text-sm font-semibold text-accent">
            {data.length > 0 ? (data.reduce((sum, d) => sum + d.batteryPower, 0) / data.length).toFixed(0) : 0}W
          </p>
        </div>
        <div className="text-center p-2 rounded-lg bg-destructive/10">
          <p className="text-xs text-muted-foreground mb-1">Avg Grid</p>
          <p className="text-sm font-semibold text-destructive">
            {data.length > 0 ? (data.reduce((sum, d) => sum + d.gridPower, 0) / data.length).toFixed(0) : 0}W
          </p>
        </div>
      </div>
    </Card>
  );
};
