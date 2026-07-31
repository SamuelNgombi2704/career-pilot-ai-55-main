export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      ai_usage_events: {
        Row: {
          created_at: string
          credits: number
          feature: string
          id: string
          metadata: Json
          model: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          credits?: number
          feature: string
          id?: string
          metadata?: Json
          model?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          credits?: number
          feature?: string
          id?: string
          metadata?: Json
          model?: string | null
          user_id?: string
        }
        Relationships: []
      }
      application_reminders: {
        Row: {
          application_id: string
          completed_at: string | null
          created_at: string
          due_at: string
          id: string
          kind: string
          notes: string | null
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          application_id: string
          completed_at?: string | null
          created_at?: string
          due_at: string
          id?: string
          kind: string
          notes?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          application_id?: string
          completed_at?: string | null
          created_at?: string
          due_at?: string
          id?: string
          kind?: string
          notes?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "application_reminders_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
        ]
      }
      applications: {
        Row: {
          attachments: Json
          checklist: Json
          contacts: Json | null
          created_at: string
          id: string
          interview_dates: Json
          notes: string | null
          offer_id: string | null
          responded_at: string | null
          sent_at: string | null
          status: Database["public"]["Enums"]["application_status"]
          timeline: Json | null
          updated_at: string
          user_id: string
        }
        Insert: {
          attachments?: Json
          checklist?: Json
          contacts?: Json | null
          created_at?: string
          id?: string
          interview_dates?: Json
          notes?: string | null
          offer_id?: string | null
          responded_at?: string | null
          sent_at?: string | null
          status?: Database["public"]["Enums"]["application_status"]
          timeline?: Json | null
          updated_at?: string
          user_id: string
        }
        Update: {
          attachments?: Json
          checklist?: Json
          contacts?: Json | null
          created_at?: string
          id?: string
          interview_dates?: Json
          notes?: string | null
          offer_id?: string | null
          responded_at?: string | null
          sent_at?: string | null
          status?: Database["public"]["Enums"]["application_status"]
          timeline?: Json | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "applications_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "job_offers"
            referencedColumns: ["id"]
          },
        ]
      }
      ats_reports: {
        Row: {
          created_at: string
          explanation: string | null
          formatting: Json
          id: string
          keyword_coverage: Json
          missing_keywords: string[]
          offer_id: string | null
          readability: Json
          recommendations: Json
          resume_id: string
          score: number
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          explanation?: string | null
          formatting?: Json
          id?: string
          keyword_coverage?: Json
          missing_keywords?: string[]
          offer_id?: string | null
          readability?: Json
          recommendations?: Json
          resume_id: string
          score?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          explanation?: string | null
          formatting?: Json
          id?: string
          keyword_coverage?: Json
          missing_keywords?: string[]
          offer_id?: string | null
          readability?: Json
          recommendations?: Json
          resume_id?: string
          score?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ats_reports_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "job_offers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ats_reports_resume_id_fkey"
            columns: ["resume_id"]
            isOneToOne: false
            referencedRelation: "resumes"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_recipients: {
        Row: {
          campaign_id: string
          company: string
          contact_name: string | null
          created_at: string
          email: string
          error: string | null
          id: string
          no_reply_at: string | null
          provider_message_id: string | null
          replied_at: string | null
          sent_at: string | null
          status: string
          user_id: string
        }
        Insert: {
          campaign_id: string
          company: string
          contact_name?: string | null
          created_at?: string
          email: string
          error?: string | null
          id?: string
          no_reply_at?: string | null
          provider_message_id?: string | null
          replied_at?: string | null
          sent_at?: string | null
          status?: string
          user_id: string
        }
        Update: {
          campaign_id?: string
          company?: string
          contact_name?: string | null
          created_at?: string
          email?: string
          error?: string | null
          id?: string
          no_reply_at?: string | null
          provider_message_id?: string | null
          replied_at?: string | null
          sent_at?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaign_recipients_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "email_campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      career_advice: {
        Row: {
          certifications: Json
          created_at: string
          github: Json
          id: string
          linkedin: Json
          networking: Json
          portfolio: Json
          projects: Json
          roadmap: Json
          skills_to_learn: Json
          technologies: Json
          updated_at: string
          user_id: string
        }
        Insert: {
          certifications?: Json
          created_at?: string
          github?: Json
          id?: string
          linkedin?: Json
          networking?: Json
          portfolio?: Json
          projects?: Json
          roadmap?: Json
          skills_to_learn?: Json
          technologies?: Json
          updated_at?: string
          user_id: string
        }
        Update: {
          certifications?: Json
          created_at?: string
          github?: Json
          id?: string
          linkedin?: Json
          networking?: Json
          portfolio?: Json
          projects?: Json
          roadmap?: Json
          skills_to_learn?: Json
          technologies?: Json
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      company_intel: {
        Row: {
          company: string
          created_at: string
          culture: Json
          hiring_insights: Json
          id: string
          industry: string | null
          news: Json
          offer_id: string | null
          overview: string | null
          products: Json
          talking_points: Json
          technologies: string[]
          updated_at: string
          user_id: string
          values: Json
        }
        Insert: {
          company: string
          created_at?: string
          culture?: Json
          hiring_insights?: Json
          id?: string
          industry?: string | null
          news?: Json
          offer_id?: string | null
          overview?: string | null
          products?: Json
          talking_points?: Json
          technologies?: string[]
          updated_at?: string
          user_id: string
          values?: Json
        }
        Update: {
          company?: string
          created_at?: string
          culture?: Json
          hiring_insights?: Json
          id?: string
          industry?: string | null
          news?: Json
          offer_id?: string | null
          overview?: string | null
          products?: Json
          talking_points?: Json
          technologies?: string[]
          updated_at?: string
          user_id?: string
          values?: Json
        }
        Relationships: [
          {
            foreignKeyName: "company_intel_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "job_offers"
            referencedColumns: ["id"]
          },
        ]
      }
      cover_letters: {
        Row: {
          application_id: string | null
          content: Json
          created_at: string
          id: string
          language: string
          name: string
          offer_id: string | null
          parent_id: string | null
          resume_id: string | null
          template: string
          tone: string
          traceability: Json
          updated_at: string
          user_id: string
          version: number
        }
        Insert: {
          application_id?: string | null
          content?: Json
          created_at?: string
          id?: string
          language?: string
          name?: string
          offer_id?: string | null
          parent_id?: string | null
          resume_id?: string | null
          template?: string
          tone?: string
          traceability?: Json
          updated_at?: string
          user_id: string
          version?: number
        }
        Update: {
          application_id?: string | null
          content?: Json
          created_at?: string
          id?: string
          language?: string
          name?: string
          offer_id?: string | null
          parent_id?: string | null
          resume_id?: string | null
          template?: string
          tone?: string
          traceability?: Json
          updated_at?: string
          user_id?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "cover_letters_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cover_letters_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "job_offers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cover_letters_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "cover_letters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cover_letters_resume_id_fkey"
            columns: ["resume_id"]
            isOneToOne: false
            referencedRelation: "resumes"
            referencedColumns: ["id"]
          },
        ]
      }
      email_campaigns: {
        Row: {
          attachment_paths: Json
          body: string
          completed_at: string | null
          created_at: string
          id: string
          name: string
          no_reply_after_days: number
          reply_to: string | null
          sender_email: string
          sender_name: string
          started_at: string | null
          status: string
          subject: string
          updated_at: string
          user_id: string
        }
        Insert: {
          attachment_paths?: Json
          body: string
          completed_at?: string | null
          created_at?: string
          id?: string
          name: string
          no_reply_after_days?: number
          reply_to?: string | null
          sender_email: string
          sender_name: string
          started_at?: string | null
          status?: string
          subject: string
          updated_at?: string
          user_id: string
        }
        Update: {
          attachment_paths?: Json
          body?: string
          completed_at?: string | null
          created_at?: string
          id?: string
          name?: string
          no_reply_after_days?: number
          reply_to?: string | null
          sender_email?: string
          sender_name?: string
          started_at?: string | null
          status?: string
          subject?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      email_suppressions: {
        Row: {
          created_at: string
          email: string
          id: string
          reason: string
          user_id: string
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          reason?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          reason?: string
          user_id?: string
        }
        Relationships: []
      }
      imported_documents: {
        Row: {
          created_at: string
          extracted: Json
          filename: string
          id: string
          kind: string
          merged_at: string | null
          raw_text: string | null
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          extracted?: Json
          filename: string
          id?: string
          kind?: string
          merged_at?: string | null
          raw_text?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          extracted?: Json
          filename?: string
          id?: string
          kind?: string
          merged_at?: string | null
          raw_text?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      interview_prep: {
        Row: {
          application_id: string | null
          checklist: Json
          created_at: string
          id: string
          offer_id: string | null
          progress: Json
          questions: Json
          study_plan: Json
          updated_at: string
          user_id: string
        }
        Insert: {
          application_id?: string | null
          checklist?: Json
          created_at?: string
          id?: string
          offer_id?: string | null
          progress?: Json
          questions?: Json
          study_plan?: Json
          updated_at?: string
          user_id: string
        }
        Update: {
          application_id?: string | null
          checklist?: Json
          created_at?: string
          id?: string
          offer_id?: string | null
          progress?: Json
          questions?: Json
          study_plan?: Json
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "interview_prep_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "interview_prep_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "job_offers"
            referencedColumns: ["id"]
          },
        ]
      }
      job_offers: {
        Row: {
          company: string
          created_at: string
          degree: string | null
          id: string
          languages: string[] | null
          location: string | null
          match_details: Json | null
          match_score: number | null
          optional_skills: string[] | null
          raw_content: string | null
          required_skills: string[] | null
          responsibilities: string[] | null
          seniority: string | null
          soft_skills: string[] | null
          source_url: string | null
          technologies: string[] | null
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          company: string
          created_at?: string
          degree?: string | null
          id?: string
          languages?: string[] | null
          location?: string | null
          match_details?: Json | null
          match_score?: number | null
          optional_skills?: string[] | null
          raw_content?: string | null
          required_skills?: string[] | null
          responsibilities?: string[] | null
          seniority?: string | null
          soft_skills?: string[] | null
          source_url?: string | null
          technologies?: string[] | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          company?: string
          created_at?: string
          degree?: string | null
          id?: string
          languages?: string[] | null
          location?: string | null
          match_details?: Json | null
          match_score?: number | null
          optional_skills?: string[] | null
          raw_content?: string | null
          required_skills?: string[] | null
          responsibilities?: string[] | null
          seniority?: string | null
          soft_skills?: string[] | null
          source_url?: string | null
          technologies?: string[] | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      master_profiles: {
        Row: {
          awards: Json
          certifications: Json
          created_at: string
          education: Json
          experiences: Json
          id: string
          is_default: boolean
          languages: Json
          links: Json
          name: string
          personal: Json
          projects: Json
          publications: Json
          skills: Json
          updated_at: string
          user_id: string
        }
        Insert: {
          awards?: Json
          certifications?: Json
          created_at?: string
          education?: Json
          experiences?: Json
          id?: string
          is_default?: boolean
          languages?: Json
          links?: Json
          name?: string
          personal?: Json
          projects?: Json
          publications?: Json
          skills?: Json
          updated_at?: string
          user_id: string
        }
        Update: {
          awards?: Json
          certifications?: Json
          created_at?: string
          education?: Json
          experiences?: Json
          id?: string
          is_default?: boolean
          languages?: Json
          links?: Json
          name?: string
          personal?: Json
          projects?: Json
          publications?: Json
          skills?: Json
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          id: string
          kind: string
          link: string | null
          read_at: string | null
          title: string
          user_id: string
        }
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          kind: string
          link?: string | null
          read_at?: string | null
          title: string
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          kind?: string
          link?: string | null
          read_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          full_name: string | null
          headline: string | null
          id: string
          onboarding_completed_at: string | null
          plan: string
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          headline?: string | null
          id: string
          onboarding_completed_at?: string | null
          plan?: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          headline?: string | null
          id?: string
          onboarding_completed_at?: string | null
          plan?: string
          updated_at?: string
        }
        Relationships: []
      }
      recruiter_reviews: {
        Row: {
          concerns: Json
          created_at: string
          id: string
          improvements: Json
          interview_probability: number
          missing_skills: string[]
          offer_id: string | null
          recommendation: string | null
          resume_feedback: Json
          resume_id: string | null
          strengths: Json
          updated_at: string
          user_id: string
          weaknesses: Json
        }
        Insert: {
          concerns?: Json
          created_at?: string
          id?: string
          improvements?: Json
          interview_probability?: number
          missing_skills?: string[]
          offer_id?: string | null
          recommendation?: string | null
          resume_feedback?: Json
          resume_id?: string | null
          strengths?: Json
          updated_at?: string
          user_id: string
          weaknesses?: Json
        }
        Update: {
          concerns?: Json
          created_at?: string
          id?: string
          improvements?: Json
          interview_probability?: number
          missing_skills?: string[]
          offer_id?: string | null
          recommendation?: string | null
          resume_feedback?: Json
          resume_id?: string | null
          strengths?: Json
          updated_at?: string
          user_id?: string
          weaknesses?: Json
        }
        Relationships: [
          {
            foreignKeyName: "recruiter_reviews_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "job_offers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recruiter_reviews_resume_id_fkey"
            columns: ["resume_id"]
            isOneToOne: false
            referencedRelation: "resumes"
            referencedColumns: ["id"]
          },
        ]
      }
      resume_generation_runs: {
        Row: {
          after_score: number
          before_score: number
          created_at: string
          developing_keywords: string[]
          id: string
          missing_keywords: string[]
          offer_id: string | null
          resume_id: string
          strategy: string
          supported_keywords: string[]
          user_id: string
        }
        Insert: {
          after_score?: number
          before_score?: number
          created_at?: string
          developing_keywords?: string[]
          id?: string
          missing_keywords?: string[]
          offer_id?: string | null
          resume_id: string
          strategy: string
          supported_keywords?: string[]
          user_id: string
        }
        Update: {
          after_score?: number
          before_score?: number
          created_at?: string
          developing_keywords?: string[]
          id?: string
          missing_keywords?: string[]
          offer_id?: string | null
          resume_id?: string
          strategy?: string
          supported_keywords?: string[]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "resume_generation_runs_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "job_offers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "resume_generation_runs_resume_id_fkey"
            columns: ["resume_id"]
            isOneToOne: false
            referencedRelation: "resumes"
            referencedColumns: ["id"]
          },
        ]
      }
      resumes: {
        Row: {
          application_id: string | null
          ats_analysis: Json | null
          content: Json
          created_at: string
          id: string
          language: string
          name: string
          offer_id: string | null
          parent_id: string | null
          targeting_strategy: string
          template: string
          traceability: Json
          updated_at: string
          user_id: string
          version: number
        }
        Insert: {
          application_id?: string | null
          ats_analysis?: Json | null
          content?: Json
          created_at?: string
          id?: string
          language?: string
          name?: string
          offer_id?: string | null
          parent_id?: string | null
          targeting_strategy?: string
          template?: string
          traceability?: Json
          updated_at?: string
          user_id: string
          version?: number
        }
        Update: {
          application_id?: string | null
          ats_analysis?: Json | null
          content?: Json
          created_at?: string
          id?: string
          language?: string
          name?: string
          offer_id?: string | null
          parent_id?: string | null
          targeting_strategy?: string
          template?: string
          traceability?: Json
          updated_at?: string
          user_id?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "resumes_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "resumes_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "job_offers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "resumes_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "resumes"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      application_status:
        | "to_prepare"
        | "ready"
        | "sent"
        | "interview_hr"
        | "interview_tech"
        | "offer"
        | "rejected"
        | "accepted"
        | "withdrawn"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      application_status: [
        "to_prepare",
        "ready",
        "sent",
        "interview_hr",
        "interview_tech",
        "offer",
        "rejected",
        "accepted",
        "withdrawn",
      ],
    },
  },
} as const
