export interface Direktor {
  id: string;
  email: string;
  pin?: string;
  password: string;
  fullName: string;
  schoolName: string;
  phone: string;
  region: string;
  districtOrCity: string;
  createdAt: string;
  isBlocked?: boolean;
}
