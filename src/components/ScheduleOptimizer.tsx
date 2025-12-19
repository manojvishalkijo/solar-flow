import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Cpu, ListOrdered, Zap } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";

interface ScheduleOptimizerProps {
  solarForecast: number[];
  batterySOC: number;
  batteryCapacity: number;
}

interface Appliance {
  id: string;
  name: string;
  power_w: number;
  priority: number;
  min_runtime_slots: number;
  allowed_slots: [number, number];
}

export const ScheduleOptimizer = ({
  solarForecast,
  batterySOC,
  batteryCapacity,
}: ScheduleOptimizerProps) => {
  const [loading, setLoading] = useState(false);
  const [gaResult, setGaResult] = useState<any>(null);
  const [priorityResult, setPriorityResult] = useState<any>(null);
  const { toast } = useToast();

  const appliances: Appliance[] = [
    { id: "fridge", name: "Refrigerator", power_w: 150, priority: 10, min_runtime_slots: 24, allowed_slots: [0, 47] },
    { id: "washing", name: "Washing Machine", power_w: 500, priority: 5, min_runtime_slots: 3, allowed_slots: [8, 18] },
    { id: "ac", name: "Air Conditioning", power_w: 1500, priority: 7, min_runtime_slots: 4, allowed_slots: [12, 22] },
    { id: "water_heater", name: "Water Heater", power_w: 2000, priority: 8, min_runtime_slots: 2, allowed_slots: [6, 10] },
    { id: "ev", name: "EV Charger", power_w: 3000, priority: 4, min_runtime_slots: 6, allowed_slots: [0, 8] },
  ];

  const runGAOptimization = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("schedule-optimize", {
        body: {
          time_slots: 48,
          solar_forecast: solarForecast.length >= 48 ? solarForecast : new Array(48).fill(solarForecast[0] || 500),
          battery_soc: batterySOC,
          battery_capacity_wh: batteryCapacity,
          appliances,
        },
      });

      if (error) throw error;
      setGaResult(data);
      toast({
        title: "GA Optimization Complete",
        description: `Renewable utilization: ${(data.renewable_utilization * 100).toFixed(1)}%`,
      });
    } catch (error) {
      console.error("GA error:", error);
      toast({
        title: "Optimization Failed",
        description: "Unable to run genetic algorithm",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const runPriorityScheduler = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("schedule-priority", {
        body: {
          time_slots: 48,
          solar_forecast: solarForecast.length >= 48 ? solarForecast : new Array(48).fill(solarForecast[0] || 500),
          battery_soc: batterySOC,
          battery_capacity_wh: batteryCapacity,
          appliances,
        },
      });

      if (error) throw error;
      setPriorityResult(data);
      toast({
        title: "Priority Scheduling Complete",
        description: `${data.guaranteed_on.length} critical loads guaranteed`,
      });
    } catch (error) {
      console.error("Priority scheduler error:", error);
      toast({
        title: "Scheduling Failed",
        description: "Unable to run priority scheduler",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="border-primary/20">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Cpu className="w-5 h-5 text-primary" />
          Intelligent Load Scheduler
        </CardTitle>
        <CardDescription>AI-powered optimization algorithms</CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="ga" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="ga">
              <Zap className="w-4 h-4 mr-2" />
              Genetic Algorithm
            </TabsTrigger>
            <TabsTrigger value="priority">
              <ListOrdered className="w-4 h-4 mr-2" />
              Priority-Based
            </TabsTrigger>
          </TabsList>

          <TabsContent value="ga" className="space-y-4">
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">
                Advanced optimization using evolutionary algorithms to maximize renewable energy utilization and minimize costs.
              </p>
              <Button onClick={runGAOptimization} disabled={loading} className="w-full">
                {loading ? "Optimizing..." : "Run GA Optimization"}
              </Button>
            </div>

            {gaResult && (
              <div className="space-y-4 pt-4 border-t">
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 bg-primary/10 rounded-lg">
                    <p className="text-xs text-muted-foreground">Renewable Usage</p>
                    <p className="text-xl font-bold text-primary">
                      {(gaResult.renewable_utilization * 100).toFixed(1)}%
                    </p>
                  </div>
                  <div className="p-3 bg-orange-500/10 rounded-lg">
                    <p className="text-xs text-muted-foreground">Grid Import</p>
                    <p className="text-xl font-bold text-orange-500">
                      {(gaResult.expected_grid_import / 1000).toFixed(2)} kWh
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-sm font-medium mb-2">Schedule Preview (First 8 hours)</p>
                  <div className="grid grid-cols-8 gap-1">
                    {gaResult.schedule.slice(0, 8).map((_: any, idx: number) => (
                      <div
                        key={idx}
                        className="h-12 bg-primary/20 rounded flex items-center justify-center text-xs"
                      >
                        {idx}h
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="priority" className="space-y-4">
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">
                Fast deterministic scheduling based on load priorities and available power.
              </p>
              <Button onClick={runPriorityScheduler} disabled={loading} className="w-full">
                {loading ? "Scheduling..." : "Run Priority Scheduler"}
              </Button>
            </div>

            {priorityResult && (
              <div className="space-y-4 pt-4 border-t">
                <div>
                  <p className="text-sm font-medium mb-2">Guaranteed Critical Loads</p>
                  <div className="flex flex-wrap gap-2">
                    {priorityResult.guaranteed_on.map((id: string) => (
                      <Badge key={id} variant="default">
                        {appliances.find(a => a.id === id)?.name || id}
                      </Badge>
                    ))}
                  </div>
                </div>

                {priorityResult.deferred.length > 0 && (
                  <div>
                    <p className="text-sm font-medium mb-2">Deferred Loads</p>
                    <div className="flex flex-wrap gap-2">
                      {priorityResult.deferred.map((item: any, idx: number) => (
                        <Badge key={idx} variant="outline">
                          {appliances.find(a => a.id === item.id)?.name || item.id}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                <div className="p-3 bg-orange-500/10 rounded-lg">
                  <p className="text-xs text-muted-foreground">Expected Grid Import</p>
                  <p className="text-xl font-bold text-orange-500">
                    {(priorityResult.expected_grid_import / 1000).toFixed(2)} kWh
                  </p>
                </div>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};
