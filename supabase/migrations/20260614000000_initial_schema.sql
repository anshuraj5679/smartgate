-- 1. Tables Setup

-- Profiles table (extends auth.users)
CREATE TABLE profiles (
  id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  full_name TEXT,
  email TEXT UNIQUE NOT NULL,
  avatar_url TEXT,
  expo_push_token TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- RFID Cards table
CREATE TABLE rfid_cards (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  uid TEXT UNIQUE NOT NULL,
  card_name TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Access Requests table
CREATE TABLE access_requests (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  uid TEXT NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'denied')),
  requested_at TIMESTAMPTZ DEFAULT NOW(),
  approved_by UUID REFERENCES profiles(id),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Access Logs table
CREATE TABLE access_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  uid TEXT NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('granted', 'denied', 'requested')),
  user_id UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Realtime Setup
-- Enable realtime for access_requests and access_logs
ALTER PUBLICATION supabase_realtime ADD TABLE access_requests;
ALTER PUBLICATION supabase_realtime ADD TABLE access_logs;

-- 3. Row Level Security (RLS) Policies

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE rfid_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE access_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE access_logs ENABLE ROW LEVEL SECURITY;

-- Profiles Policies
CREATE POLICY "Public profiles are viewable by everyone." ON profiles
  FOR SELECT USING (true);

CREATE POLICY "Users can update own profile." ON profiles
  FOR UPDATE USING (auth.uid() = id);

-- RFID Cards Policies
CREATE POLICY "Users can view own RFID cards." ON rfid_cards
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own RFID cards." ON rfid_cards
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own RFID cards." ON rfid_cards
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own RFID cards." ON rfid_cards
  FOR DELETE USING (auth.uid() = user_id);

-- Access Requests Policies (Assuming all authenticated users can manage requests for now)
CREATE POLICY "Authenticated users can view access requests." ON access_requests
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can update access requests." ON access_requests
  FOR UPDATE USING (auth.role() = 'authenticated');

-- Access Logs Policies
CREATE POLICY "Authenticated users can view access logs." ON access_logs
  FOR SELECT USING (auth.role() = 'authenticated');

-- 4. Functions & Triggers

-- Trigger to create profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (new.id, new.raw_user_meta_data->>'full_name', new.email);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- Function to handle updated_at
CREATE OR REPLACE FUNCTION handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER on_access_request_updated
  BEFORE UPDATE ON access_requests
  FOR EACH ROW EXECUTE PROCEDURE handle_updated_at();
