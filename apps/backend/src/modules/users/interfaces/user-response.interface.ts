export interface UserResponse {
  id: string;
  name: string;
  email: string;
  phone: string;
  emergencyContact: string;
  role: string;
  digitalId: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
