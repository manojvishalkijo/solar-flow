import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface Appliance {
  id: string;
  name: string;
  power_w: number;
  priority: number;
  min_runtime_slots: number;
  allowed_slots: [number, number];
}

interface ScheduleRequest {
  time_slots: number;
  solar_forecast: number[];
  battery_soc: number;
  battery_capacity_wh: number;
  appliances: Appliance[];
  grid_price?: number[];
}

interface GAResult {
  schedule: boolean[][]; // [time_slot][appliance]
  fitness: number;
  renewable_utilization: number;
  expected_grid_import: number;
  battery_soc_trajectory: number[];
}

class GeneticAlgorithm {
  private popSize = 100;
  private maxGen = 200;
  private crossoverRate = 0.8;
  private elitism = 2;
  
  constructor(
    private timeSlots: number,
    private appliances: Appliance[],
    private solarForecast: number[],
    private batterySOC: number,
    private batteryCapacity: number,
    private gridPrice: number[]
  ) {}
  
  private createChromosome(): boolean[][] {
    const chromosome: boolean[][] = [];
    for (let t = 0; t < this.timeSlots; t++) {
      chromosome[t] = [];
      for (let a = 0; a < this.appliances.length; a++) {
        const app = this.appliances[a];
        // Random initialization with constraints
        const inRange = t >= app.allowed_slots[0] && t <= app.allowed_slots[1];
        chromosome[t][a] = inRange && Math.random() < 0.3;
      }
    }
    return chromosome;
  }
  
  private evaluateFitness(chromosome: boolean[][]): number {
    const slotDuration = 24 / this.timeSlots;
    let batteryEnergy = (this.batteryCapacity * this.batterySOC) / 100;
    let gridImport = 0;
    let renewableUsed = 0;
    let totalDemand = 0;
    let criticalViolations = 0;
    
    // Track runtime for each appliance
    const runtimes = new Array(this.appliances.length).fill(0);
    
    for (let t = 0; t < this.timeSlots; t++) {
      let slotLoad = 0;
      
      for (let a = 0; a < this.appliances.length; a++) {
        if (chromosome[t][a]) {
          slotLoad += this.appliances[a].power_w;
          runtimes[a]++;
        }
      }
      
      const solar = this.solarForecast[t] || 0;
      const energyNeeded = slotLoad * slotDuration;
      const solarEnergy = solar * slotDuration;
      
      totalDemand += energyNeeded;
      renewableUsed += Math.min(solarEnergy, energyNeeded);
      
      // Energy balance
      let deficit = energyNeeded - solarEnergy;
      if (deficit > 0) {
        if (batteryEnergy >= deficit) {
          batteryEnergy -= deficit;
        } else {
          deficit -= batteryEnergy;
          batteryEnergy = 0;
          gridImport += deficit;
        }
      } else {
        // Charge battery with excess
        batteryEnergy = Math.min(this.batteryCapacity, batteryEnergy - deficit);
      }
    }
    
    // Check minimum runtime constraints
    for (let a = 0; a < this.appliances.length; a++) {
      const app = this.appliances[a];
      if (runtimes[a] < app.min_runtime_slots) {
        if (app.priority >= 9) {
          criticalViolations += (app.min_runtime_slots - runtimes[a]) * 100;
        } else {
          criticalViolations += (app.min_runtime_slots - runtimes[a]) * app.priority;
        }
      }
    }
    
    // Check battery minimum (20%)
    if (batteryEnergy < this.batteryCapacity * 0.2) {
      criticalViolations += 500;
    }
    
    const renewableUtil = totalDemand > 0 ? renewableUsed / totalDemand : 1;
    const avgGridPrice = this.gridPrice.reduce((a, b) => a + b, 0) / this.gridPrice.length;
    const gridCost = gridImport * avgGridPrice;
    
    // Fitness: minimize grid cost + violations, maximize renewable utilization
    const fitness = -(gridCost + criticalViolations * 10 + (1 - renewableUtil) * 1000);
    
    return fitness;
  }
  
  private tournamentSelection(population: boolean[][][], fitnesses: number[]): boolean[][] {
    const tournamentSize = 3;
    let best = Math.floor(Math.random() * population.length);
    
    for (let i = 1; i < tournamentSize; i++) {
      const competitor = Math.floor(Math.random() * population.length);
      if (fitnesses[competitor] > fitnesses[best]) {
        best = competitor;
      }
    }
    
    return population[best];
  }
  
  private crossover(parent1: boolean[][], parent2: boolean[][]): [boolean[][], boolean[][]] {
    if (Math.random() > this.crossoverRate) {
      return [parent1.map(row => [...row]), parent2.map(row => [...row])];
    }
    
    const totalGenes = this.timeSlots * this.appliances.length;
    const point1 = Math.floor(Math.random() * totalGenes);
    const point2 = Math.floor(Math.random() * totalGenes);
    const [start, end] = [Math.min(point1, point2), Math.max(point1, point2)];
    
    const child1 = parent1.map(row => [...row]);
    const child2 = parent2.map(row => [...row]);
    
    for (let i = start; i < end; i++) {
      const t = Math.floor(i / this.appliances.length);
      const a = i % this.appliances.length;
      [child1[t][a], child2[t][a]] = [child2[t][a], child1[t][a]];
    }
    
    return [child1, child2];
  }
  
  private mutate(chromosome: boolean[][]): boolean[][] {
    const mutated = chromosome.map(row => [...row]);
    const mutationRate = 1 / (this.timeSlots * this.appliances.length);
    
    for (let t = 0; t < this.timeSlots; t++) {
      for (let a = 0; a < this.appliances.length; a++) {
        if (Math.random() < mutationRate) {
          const app = this.appliances[a];
          const inRange = t >= app.allowed_slots[0] && t <= app.allowed_slots[1];
          if (inRange) {
            mutated[t][a] = !mutated[t][a];
          }
        }
      }
    }
    
    return mutated;
  }
  
  optimize(): GAResult {
    // Initialize population
    let population = Array.from({ length: this.popSize }, () => this.createChromosome());
    let fitnesses = population.map(chromo => this.evaluateFitness(chromo));
    
    let bestFitness = Math.max(...fitnesses);
    let bestChromosome = population[fitnesses.indexOf(bestFitness)];
    let noImprovementCount = 0;
    
    // Evolution loop
    for (let gen = 0; gen < this.maxGen; gen++) {
      const newPopulation: boolean[][][] = [];
      
      // Elitism
      const sortedIndices = fitnesses
        .map((fit, idx) => ({ fit, idx }))
        .sort((a, b) => b.fit - a.fit);
      
      for (let i = 0; i < this.elitism; i++) {
        newPopulation.push(population[sortedIndices[i].idx].map(row => [...row]));
      }
      
      // Generate offspring
      while (newPopulation.length < this.popSize) {
        const parent1 = this.tournamentSelection(population, fitnesses);
        const parent2 = this.tournamentSelection(population, fitnesses);
        const [child1, child2] = this.crossover(parent1, parent2);
        
        newPopulation.push(this.mutate(child1));
        if (newPopulation.length < this.popSize) {
          newPopulation.push(this.mutate(child2));
        }
      }
      
      population = newPopulation;
      fitnesses = population.map(chromo => this.evaluateFitness(chromo));
      
      const genBestFitness = Math.max(...fitnesses);
      if (genBestFitness > bestFitness) {
        bestFitness = genBestFitness;
        bestChromosome = population[fitnesses.indexOf(genBestFitness)];
        noImprovementCount = 0;
      } else {
        noImprovementCount++;
      }
      
      if (noImprovementCount >= 30) break;
    }
    
    // Calculate final metrics
    const slotDuration = 24 / this.timeSlots;
    let batteryEnergy = (this.batteryCapacity * this.batterySOC) / 100;
    const batteryTrajectory: number[] = [this.batterySOC];
    let gridImport = 0;
    let renewableUsed = 0;
    let totalDemand = 0;
    
    for (let t = 0; t < this.timeSlots; t++) {
      let slotLoad = 0;
      for (let a = 0; a < this.appliances.length; a++) {
        if (bestChromosome[t][a]) {
          slotLoad += this.appliances[a].power_w;
        }
      }
      
      const solar = this.solarForecast[t] || 0;
      const energyNeeded = slotLoad * slotDuration;
      const solarEnergy = solar * slotDuration;
      
      totalDemand += energyNeeded;
      renewableUsed += Math.min(solarEnergy, energyNeeded);
      
      let deficit = energyNeeded - solarEnergy;
      if (deficit > 0) {
        if (batteryEnergy >= deficit) {
          batteryEnergy -= deficit;
        } else {
          deficit -= batteryEnergy;
          batteryEnergy = 0;
          gridImport += deficit;
        }
      } else {
        batteryEnergy = Math.min(this.batteryCapacity, batteryEnergy - deficit);
      }
      
      batteryTrajectory.push((batteryEnergy / this.batteryCapacity) * 100);
    }
    
    return {
      schedule: bestChromosome,
      fitness: bestFitness,
      renewable_utilization: totalDemand > 0 ? renewableUsed / totalDemand : 1,
      expected_grid_import: gridImport,
      battery_soc_trajectory: batteryTrajectory,
    };
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const payload: ScheduleRequest = await req.json();
    const gridPrice = payload.grid_price || new Array(payload.time_slots).fill(5);
    
    const ga = new GeneticAlgorithm(
      payload.time_slots,
      payload.appliances,
      payload.solar_forecast,
      payload.battery_soc,
      payload.battery_capacity_wh,
      gridPrice
    );
    
    const result = ga.optimize();
    
    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    console.error("GA optimization error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      }
    );
  }
});
