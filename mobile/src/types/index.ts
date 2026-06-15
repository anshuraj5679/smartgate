export type Profile = {
  id: string;
  full_name: string | null;
  email: string;
  avatar_url: string | null;
  expo_push_token: string | null;
  created_at: string;
};

export type RFIDCard = {
  id: string;
  user_id: string;
  uid: string;
  card_name: string;
  created_at: string;
};

export type AccessRequest = {
  id: string;
  uid: string;
  status: 'pending' | 'approved' | 'denied';
  requested_at: string;
  approved_by: string | null;
  updated_at: string;
};

export type AccessLog = {
  id: string;
  uid: string;
  action: 'granted' | 'denied' | 'requested';
  user_id: string | null;
  created_at: string;
  profiles?: {
    full_name: string | null;
  };
};
