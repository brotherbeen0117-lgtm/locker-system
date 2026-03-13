import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://pyohhvusbtdnhgrjlctc.supabase.co';
const supabaseKey = 'sb_publishable_p00HSKZaRBE0ekMqD1zE-g_lWgIiEfa';

export const supabase = createClient(supabaseUrl, supabaseKey);

export interface FloorConfig {
  name: string;
  start: number;
  end: number;
}

export interface Settings {
  id: number;
  open_at: string;
  max_capacity: number;
  floors: FloorConfig[];
}

export interface Reservation {
  id: string;
  student_name: string;
  school: string;
  grade: string;
  teacher: string;
  floor: string;
  locker_number: number;
  password?: string;
  created_at: string;
}