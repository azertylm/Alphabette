export type ActiveTab = 'energie' | 'reparer' | 'maison' | 'trajets' | 'carnet';

export interface StandbySelection {
  checked: boolean;
  qty: number;
  watts?: number;
}

export interface HeatingSettings {
  annualBill: number;
  currentTemp: number;
  targetTemp: number;
  waterHeater55: boolean;
  aerators: boolean;
  waterHeaterKwh: number;
  aeratorEuro: number;
}

export interface SeniorContact {
  id: string;
  name: string;
  note: string;
  lastCallIso: string | null;
}

export interface CarSettings {
  useDirectFuel: boolean;
  monthlyFuelDirect: number;
  kmPerYear: number;
  litersPer100: number;
  fuelPrice: number;
  insurancePerYear: number;
  maintenancePerYear: number;
  parkingTollsPerMonth: number;
  purchasePrice: number;
  resaleValue: number;
  ownershipYears: number;
}

export interface CommuteSettings {
  keepCar: boolean;
  bikeYearly: number;
  ebikeYearly: number;
  oneWayKm: number;
  roundTripsPerWeek: number;
  transitMonthlyCost: number;
}

export interface EcoDriveSettings {
  highwayKm: number;
  litersPer100At130: number;
  savingPct: number;
  fuelPrice: number;
}

export interface ApplianceRecord {
  id: string;
  name: string;
  room: string;
  purchaseDate: string;
  warrantyYears: number;
  notes: string;
  lastMaintenanceDate: string;
}

export type SubscriptionUtility = 'indispensable' | 'reduire' | 'resilier';

export interface SubscriptionRecord {
  id: string;
  name: string;
  category: string;
  monthlyCost: number;
  utility: SubscriptionUtility;
}

export type WishStatus = 'waiting' | 'skipped' | 'bought';

export interface WishItem {
  id: string;
  name: string;
  price: number;
  createdAt: string;
  status: WishStatus;
}

export interface MaisonJusteState {
  version: number;
  kwhPrice: number;
  standby: Record<string, StandbySelection>;
  heating: HeatingSettings;
  winterAudit: Record<string, boolean>;
  summerRoutine: Record<string, boolean>;
  seniorContacts: SeniorContact[];
  emergencyKit: Record<string, boolean>;
  car: CarSettings;
  commute: CommuteSettings;
  ecoDrive: EcoDriveSettings;
  appliances: ApplianceRecord[];
  subscriptions: SubscriptionRecord[];
  wishlist48h: WishItem[];
  openRouterKey: string;
  openRouterModel: string;
}
