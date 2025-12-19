import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Brain, TrendingUp, Zap } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface EnergyPredictionProps {
  temperature: number;
  irradiance: number;
  battery_soc: number;
  currentDemand: number;
}

export const EnergyPrediction = ({
  temperature,
  irradiance,
  battery_soc,
  currentDemand,
}: EnergyPredictionProps) => {
  const [prediction, setPrediction] = useState<{
    predicted_solar_w: number;
    predicted_demand_w: number;
    prediction_ts: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    const fetchPrediction = async () => {
      setLoading(true);
      try {
        const hour = new Date().getHours();
        const { data, error } = await supabase.functions.invoke("predict-energy", {
          body: {
            temperature,
            irradiance,
            battery_soc,
            hour,
            last_demand_w: currentDemand,
          },
        });

        if (error) throw error;
        setPrediction(data);
      } catch (error) {
        console.error("Prediction error:", error);
        toast({
          title: "Prediction Failed",
          description: "Unable to fetch energy predictions",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    const interval = setInterval(fetchPrediction, 15000); // Every 15 seconds
    fetchPrediction();

    return () => clearInterval(interval);
  }, [temperature, irradiance, battery_soc, currentDemand, toast]);

  if (loading && !prediction) {
    return (
      <Card className="border-primary/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="w-5 h-5 text-primary" />
            AI Energy Forecasting
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-primary/20 bg-gradient-to-br from-card to-card/50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Brain className="w-5 h-5 text-primary" />
          AI Energy Forecasting
        </CardTitle>
        <CardDescription>Random Forest ML Predictions</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between p-4 bg-green-500/10 rounded-lg border border-green-500/20">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-500/20 rounded-lg">
              <TrendingUp className="w-5 h-5 text-green-500" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Predicted Solar</p>
              <p className="text-2xl font-bold text-foreground">
                {prediction?.predicted_solar_w.toFixed(1)} W
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between p-4 bg-blue-500/10 rounded-lg border border-blue-500/20">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-500/20 rounded-lg">
              <Zap className="w-5 h-5 text-blue-500" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Predicted Demand</p>
              <p className="text-2xl font-bold text-foreground">
                {prediction?.predicted_demand_w.toFixed(1)} W
              </p>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Net Forecast</span>
            <span
              className={`font-semibold ${
                (prediction?.predicted_solar_w || 0) > (prediction?.predicted_demand_w || 0)
                  ? "text-green-500"
                  : "text-orange-500"
              }`}
            >
              {((prediction?.predicted_solar_w || 0) - (prediction?.predicted_demand_w || 0)).toFixed(
                1
              )}{" "}
              W
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
