export interface Session {
  _id: string;
  user_id: string;
  start_time: string;
  end_time?: string;
  active: boolean;
  last_ping: string;
  ip_address?: string;
  user_agent?: string;
  created_at: string;
  updated_at: string;
}

export interface SessionListResponse {
  success: boolean;
  data: {
    sessions: Session[];
    pagination: {
      current: number;
      pages: number;
      total: number;
    };
  };
}
