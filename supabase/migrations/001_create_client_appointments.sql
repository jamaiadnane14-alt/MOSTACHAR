-- Create client_appointments table for storing client appointment bookings
CREATE TABLE IF NOT EXISTS client_appointments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  scheduled_at TIMESTAMP WITH TIME ZONE NOT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'cancelled')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_client_appointments_user_id ON client_appointments(user_id);
CREATE INDEX IF NOT EXISTS idx_client_appointments_scheduled_at ON client_appointments(scheduled_at);

-- Enable RLS
ALTER TABLE client_appointments ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Users can see their own appointments
CREATE POLICY "Users can view own appointments" ON client_appointments
  FOR SELECT USING (auth.uid() = user_id);

-- RLS Policy: Users can insert their own appointments
CREATE POLICY "Users can create own appointments" ON client_appointments
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- RLS Policy: Admins can view all appointments (for the assistant)
CREATE POLICY "Admins can view all appointments" ON client_appointments
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );
