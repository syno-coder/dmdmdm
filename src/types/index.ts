export type Plan = 'free' | 'pro' | 'enterprise';
export type TriggerType = 'comment' | 'dm_keyword' | 'story_mention' | 'reel_comment';
export type AutoStatus = 'active' | 'paused' | 'draft';
export type LogStatus = 'sent' | 'failed' | 'skipped';

export interface AppUser {
  id: string;
  email: string;
  name: string;
  password_hash?: string;
  google_id?: string;
  avatar_url?: string;
  plan: Plan;
  plan_expires_at?: string;
  razorpay_customer_id?: string;
  created_at: string;
}

export interface InstagramAccount {
  id: string;
  ig_user_id: string;
  ig_username: string;
  followers_count: number;
  avatar_url: string;
  is_active: boolean;
  connected_at: string;
  account_type: 'personal' | 'creator' | 'business';
  access_token?: string;
}

export interface DMButton {
  title: string;
  url: string;
}

export interface Automation {
  id: string;
  ig_account_id: string;
  name: string;
  status: AutoStatus;
  trigger_type: TriggerType;
  trigger_source: 'any_post' | 'specific_post';
  post_id?: string;
  trigger_keywords: string[];
  keyword_match_type: 'exact' | 'contains' | 'starts_with';
  trigger_on_any_comment: boolean;
  require_follow: boolean;
  not_follower_action: 'skip' | 'send_follow_message';
  not_follower_message: string;
  dm_message: string;
  dm_buttons: DMButton[];
  auto_reply_comment: boolean;
  comment_reply_text: string;
  hide_trigger_comment: boolean;
  unique_users_only: boolean;
  cooldown_hours: number;
  dm_sent_count: number;
  daily_sent_count: number;
  last_sent_date: string;
  is_autopilot: boolean;
  autopilot_prompt: string;
  created_at: string;
  updated_at: string;
}

export interface DMLog {
  id: string;
  automation_id?: string;
  automation_name?: string;
  recipient_ig_id: string;
  recipient_username: string;
  trigger_type: TriggerType;
  trigger_comment?: string;
  message_sent: string;
  was_follower: boolean;
  status: LogStatus;
  error_message?: string;
  sent_at: string;
}

export interface Subscriber {
  id: string;
  subscriber_ig_id: string;
  subscriber_username: string;
  is_follower: boolean;
  first_interaction_at: string;
  last_interaction_at: string;
  interaction_count: number;
  tags: string[];
  opted_out: boolean;
}

export interface Analytics {
  activeAutomations: number;
  totalDMsSent: number;
  planLimit: number;
  subscriberCount: number;
  deliveryRate: number;
  followersGained: number;
  timeline: { date: string; sent: number; skipped: number }[];
}
