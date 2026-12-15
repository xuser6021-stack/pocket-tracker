import { monthDates, weekDates, todayISO } from "./dates.js";

/**
 * Extract all transportation expenses across a list of dates.
 * Infers transportMode ("bus" | "petrol" | "other") if missing by checking note keywords
 * so legacy transport entries also appear meaningfully.
 */
export function inferTransportMode(expense) {
  if (expense.transportMode) return expense.transportMode;
  const note = (expense.note || "").toLowerCase();
  if (note.includes("petrol") || note.includes("fuel") || note.includes("bike") || note.includes("scooty")) return "petrol";
  if (note.includes("bus") || note.includes("pass") || note.includes("ticket")) return "bus";
  return "other";
}

export function getTransportStats(days, dates) {
  let petrolTotal = 0;
  let petrolCount = 0;
  let busTotal = 0;
  let busCount = 0;
  let otherTotal = 0;
  let otherCount = 0;
  let totalDistance = 0;
  const entries = [];

  for (const iso of dates) {
    const day = days[iso];
    if (!day) continue;
    for (const exp of day.expenses || []) {
      if (exp.category !== "transport") continue;
      const mode = inferTransportMode(exp);
      if (mode === "petrol") {
        petrolTotal += exp.amount;
        petrolCount += 1;
      } else if (mode === "bus") {
        busTotal += exp.amount;
        busCount += 1;
      } else {
        otherTotal += exp.amount;
        otherCount += 1;
      }
      if (exp.distanceKm > 0) totalDistance += exp.distanceKm;
      entries.push({ ...exp, date: iso, mode });
    }
  }

  entries.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  const totalSpent = petrolTotal + busTotal + otherTotal;
  const totalCount = petrolCount + busCount + otherCount;

  return {
    petrolTotal,
    petrolCount,
    busTotal,
    busCount,
    otherTotal,
    otherCount,
    totalSpent,
    totalCount,
    totalDistance,
    avgCost: totalCount > 0 ? totalSpent / totalCount : 0,
    avgPetrolCost: petrolCount > 0 ? petrolTotal / petrolCount : 0,
    avgBusCost: busCount > 0 ? busTotal / busCount : 0,
    entries,
  };
}

export function buildTransportDashboard(days, settings, refDate = new Date()) {
  const today = todayISO();
  const weekList = weekDates(refDate).filter((d) => d <= today);
  const monthList = monthDates(refDate.getFullYear(), refDate.getMonth()).filter((d) => d <= today);

  const week = getTransportStats(days, weekList);
  const month = getTransportStats(days, monthList);

  const budget = Number(settings?.monthlyBudget) || 0;
  const budgetPct = budget > 0 ? (month.totalSpent / budget) * 100 : 0;

  // Actual transport savings from recorded bus trips vs typical bike petrol cost
  const typicalBike = Number(settings?.typicalBikeCost) || 120;
  const estimatedBikeEquivalent = month.busCount * typicalBike;
  const actualBusSavingsMonth = Math.max(0, estimatedBikeEquivalent - month.busTotal);

  return {
    week,
    month,
    budget,
    budgetPct,
    actualBusSavingsMonth,
    overBudget: budget > 0 && month.totalSpent > budget,
    nearBudget: budget > 0 && budgetPct >= 80 && month.totalSpent <= budget,
  };
}

/**
 * Journey comparison calculator:
 * Compares Bus vs Petrol cost using user-configured mileage, petrol price, or manual amounts.
 */
export function compareJourney({ distanceKm, busFare, petrolCostOverride, settings }) {
  const mileage = Number(settings?.vehicleMileageKmPerLitre) || 45;
  const petrolPrice = Number(settings?.petrolPricePerLitre) || 105;
  const bus = Number(busFare) || 0;

  const estimatedPetrol =
    petrolCostOverride !== "" && petrolCostOverride != null && Number(petrolCostOverride) > 0
      ? Number(petrolCostOverride)
      : distanceKm > 0
        ? (distanceKm / mileage) * petrolPrice
        : 0;

  const diff = estimatedPetrol - bus;
  return {
    bus,
    petrol: estimatedPetrol,
    savingsWithBus: Math.max(0, diff),
    monthly20TripsSavings: Math.max(0, diff) * 20,
  };
}
