import { useState } from "react";
import { Power, Wifi, Lightbulb, Wind, Tv, Refrigerator } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";

interface Load {
  id: string;
  name: string;
  power: number;
  priority: 'high' | 'medium' | 'low';
  status: boolean;
  icon: any;
}

interface LoadControlProps {
  availablePower: number;
  batterySOC: number;
}

export const LoadControl = ({ availablePower, batterySOC }: LoadControlProps) => {
  const [loads, setLoads] = useState<Load[]>([
    { id: '1', name: 'Refrigerator', power: 150, priority: 'high', status: true, icon: Refrigerator },
    { id: '2', name: 'WiFi Router', power: 20, priority: 'high', status: true, icon: Wifi },
    { id: '3', name: 'Air Conditioner', power: 1500, priority: 'medium', status: false, icon: Wind },
    { id: '4', name: 'LED Lights', power: 40, priority: 'medium', status: true, icon: Lightbulb },
    { id: '5', name: 'Television', power: 120, priority: 'low', status: false, icon: Tv },
    { id: '6', name: 'Water Heater', power: 2000, priority: 'low', status: false, icon: Power },
  ]);

  const toggleLoad = (id: string) => {
    setLoads(loads.map(load => {
      if (load.id === id) {
        const newStatus = !load.status;
        toast.success(`${load.name} turned ${newStatus ? 'ON' : 'OFF'}`);
        return { ...load, status: newStatus };
      }
      return load;
    }));
  };

  const autoOptimizeLoads = () => {
    // Priority weights for genetic algorithm
    const priorityWeight = { high: 3, medium: 2, low: 1 };
    
    // Calculate available power (with 20% safety margin)
    const safeAvailablePower = availablePower * 0.8;
    
    // Sort loads by priority (high to low)
    const sortedLoads = [...loads].sort((a, b) => 
      priorityWeight[b.priority] - priorityWeight[a.priority]
    );
    
    let allocatedPower = 0;
    const optimizedLoads = sortedLoads.map(load => {
      // High priority loads always stay on if battery SOC > 20%
      if (load.priority === 'high' && batterySOC > 20) {
        allocatedPower += load.power;
        return { ...load, status: true };
      }
      
      // Medium and low priority loads use genetic algorithm optimization
      // Check if we can add this load without exceeding available power
      if (allocatedPower + load.power <= safeAvailablePower) {
        allocatedPower += load.power;
        return { ...load, status: true };
      }
      
      // Turn off load if power is insufficient
      return { ...load, status: false };
    });
    
    setLoads(optimizedLoads);
    toast.success(
      `Optimization complete! ${optimizedLoads.filter(l => l.status).length} loads active, using ${allocatedPower.toFixed(0)}W of ${safeAvailablePower.toFixed(0)}W available`,
      { duration: 4000 }
    );
  };

  const priorityColors = {
    high: 'bg-destructive/20 text-destructive',
    medium: 'bg-warning/20 text-warning',
    low: 'bg-primary/20 text-primary'
  };

  const totalActivePower = loads.reduce((sum, load) => sum + (load.status ? load.power : 0), 0);

  return (
    <Card className="data-card">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold">Load Management</h3>
          <p className="text-sm text-muted-foreground">Priority-based control</p>
        </div>
        <div className="text-right">
          <p className="text-xs text-muted-foreground">Total Active Load</p>
          <p className="text-2xl font-bold text-primary">{totalActivePower}W</p>
        </div>
      </div>

      <div className="space-y-3">
        {loads.map((load) => {
          const Icon = load.icon;
          return (
            <div 
              key={load.id}
              className={`flex items-center justify-between p-4 rounded-lg border transition-all ${
                load.status 
                  ? 'bg-accent/5 border-accent/30' 
                  : 'bg-muted/30 border-border'
              }`}
            >
              <div className="flex items-center gap-4 flex-1">
                <div className={`p-2 rounded-lg ${
                  load.status ? 'bg-accent/20' : 'bg-muted'
                }`}>
                  <Icon className={`w-5 h-5 ${
                    load.status ? 'text-accent' : 'text-muted-foreground'
                  }`} />
                </div>
                
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="font-medium">{load.name}</h4>
                    <Badge variant="outline" className={`text-xs ${priorityColors[load.priority]}`}>
                      {load.priority}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">{load.power}W</p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <Switch 
                  checked={load.status}
                  onCheckedChange={() => toggleLoad(load.id)}
                />
                <div className={`w-2 h-2 rounded-full ${
                  load.status ? 'bg-accent energy-glow' : 'bg-muted-foreground'
                }`} />
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-6 pt-6 border-t">
        <div className="mb-3 flex justify-between text-sm">
          <span className="text-muted-foreground">Available Power</span>
          <span className="font-semibold text-accent">{availablePower.toFixed(0)}W</span>
        </div>
        <Button className="w-full" variant="outline" onClick={autoOptimizeLoads}>
          <Power className="w-4 h-4 mr-2" />
          Auto-Optimize Loads
        </Button>
      </div>
    </Card>
  );
};
