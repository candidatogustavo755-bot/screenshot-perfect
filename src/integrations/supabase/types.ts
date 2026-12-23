export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      ad_categories: {
        Row: {
          ad_id: string
          category_id: string
          created_at: string
        }
        ComputedFields: never
        Insert: {
          ad_id: string
          category_id: string
          created_at?: string
        }
        Update: {
          ad_id?: string
          category_id?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ad_categories_ad_id_fkey"
            columns: ["ad_id"]
            isOneToOne: false
            referencedRelation: "ads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_categories_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      ads: {
        Row: {
          active: boolean
          created_at: string
          ends_at: string | null
          id: string
          image_url: string
          name: string
          placement: string
          position: number
          starts_at: string | null
          target_url: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          ends_at?: string | null
          id?: string
          image_url: string
          name: string
          placement?: string
          position?: number
          starts_at?: string | null
          target_url: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          ends_at?: string | null
          id?: string
          image_url?: string
          name?: string
          placement?: string
          position?: number
          starts_at?: string | null
          target_url?: string
          updated_at?: string
        }
        Relationships: []
      }
      article_images: {
        Row: {
          alt: string
          article_id: string
          created_at: string
          id: string
          position: number
          url: string
        }
        ComputedFields: never
        Insert: {
          alt?: string
          article_id: string
          created_at?: string
          id?: string
          position?: number
          url: string
        }
        Update: {
          alt?: string
          article_id?: string
          created_at?: string
          id?: string
          position?: number
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "article_images_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
        ]
      }
      article_revisions: {
        Row: {
          article_id: string
          change_summary: string
          changed_by: string | null
          created_at: string
          id: string
          snapshot: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          article_id: string
          change_summary?: string
          changed_by?: string | null
          created_at?: string
          id?: string
          snapshot: NonNullable<Json>
        }
        Update: {
          article_id?: string
          change_summary?: string
          changed_by?: string | null
          created_at?: string
          id?: string
          snapshot?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "article_revisions_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "article_revisions_changed_by_fkey"
            columns: ["changed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      articles: {
        Row: {
          author_id: string | null
          author_name: string
          category_id: string | null
          content: string
          correction_note: string | null
          cover_alt: string
          cover_url: string | null
          created_at: string
          editor_id: string | null
          featured: boolean
          headline: boolean
          id: string
          keywords: string[]
          published_at: string | null
          publisher_id: string | null
          scheduled_for: string | null
          seo_description: string
          seo_title: string
          slug: string
          status: Database["public"]["Enums"]["article_status"]
          subtitle: string
          title: string
          updated_at: string
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          author_name?: string
          category_id?: string | null
          content?: string
          correction_note?: string | null
          cover_alt?: string
          cover_url?: string | null
          created_at?: string
          editor_id?: string | null
          featured?: boolean
          headline?: boolean
          id?: string
          keywords?: string[]
          published_at?: string | null
          publisher_id?: string | null
          scheduled_for?: string | null
          seo_description?: string
          seo_title?: string
          slug: string
          status?: Database["public"]["Enums"]["article_status"]
          subtitle?: string
          title: string
          updated_at?: string
          video_url?: string | null
        }
        Update: {
          author_id?: string | null
          author_name?: string
          category_id?: string | null
          content?: string
          correction_note?: string | null
          cover_alt?: string
          cover_url?: string | null
          created_at?: string
          editor_id?: string | null
          featured?: boolean
          headline?: boolean
          id?: string
          keywords?: string[]
          published_at?: string | null
          publisher_id?: string | null
          scheduled_for?: string | null
          seo_description?: string
          seo_title?: string
          slug?: string
          status?: Database["public"]["Enums"]["article_status"]
          subtitle?: string
          title?: string
          updated_at?: string
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "articles_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "articles_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "articles_editor_id_fkey"
            columns: ["editor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "articles_publisher_id_fkey"
            columns: ["publisher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      authorized_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          invited_by: string | null
          role: Database["public"]["Enums"]["app_role"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          invited_by?: string | null
          role?: Database["public"]["Enums"]["app_role"]
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          invited_by?: string | null
          role?: Database["public"]["Enums"]["app_role"]
        }
        Relationships: [
          {
            foreignKeyName: "authorized_emails_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          created_at: string
          id: string
          kind: string
          name: string
          position: number
          slug: string
          updated_at: string
          visible: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind?: string
          name: string
          position?: number
          slug: string
          updated_at?: string
          visible?: boolean
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          name?: string
          position?: number
          slug?: string
          updated_at?: string
          visible?: boolean
        }
        Relationships: []
      }
      comments: {
        Row: {
          article_id: string
          content: string
          created_at: string
          email: string | null
          id: string
          name: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          article_id: string
          content: string
          created_at?: string
          email?: string | null
          id?: string
          name: string
          status?: string
          updated_at?: string
        }
        Update: {
          article_id?: string
          content?: string
          created_at?: string
          email?: string | null
          id?: string
          name?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "comments_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
        ]
      }
      correction_requests: {
        Row: {
          article_id: string | null
          complementary_info: string
          contact: string | null
          created_at: string
          description: string
          id: string
          name: string | null
          response: string
          reviewer_id: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          article_id?: string | null
          complementary_info?: string
          contact?: string | null
          created_at?: string
          description: string
          id?: string
          name?: string | null
          response?: string
          reviewer_id?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          article_id?: string | null
          complementary_info?: string
          contact?: string | null
          created_at?: string
          description?: string
          id?: string
          name?: string | null
          response?: string
          reviewer_id?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "correction_requests_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "correction_requests_reviewer_id_fkey"
            columns: ["reviewer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      institutional_pages: {
        Row: {
          content: string
          created_at: string
          id: string
          published: boolean
          slug: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          published?: boolean
          slug: string
          title: string
          updated_at?: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          published?: boolean
          slug?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      journalists: {
        Row: {
          active: boolean
          beats: string[]
          biography: string
          created_at: string
          email: string
          full_name: string
          id: string
          job_title: string
          photo_url: string | null
          profile_id: string | null
          public_author: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          beats?: string[]
          biography?: string
          created_at?: string
          email: string
          full_name: string
          id?: string
          job_title?: string
          photo_url?: string | null
          profile_id?: string | null
          public_author?: boolean
          updated_at?: string
        }
        Update: {
          active?: boolean
          beats?: string[]
          biography?: string
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          job_title?: string
          photo_url?: string | null
          profile_id?: string | null
          public_author?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "journalists_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      live_streams: {
        Row: {
          active: boolean
          auto_detect: boolean
          channel_url: string
          created_at: string
          display_mode: string
          id: string
          redirect_url: string
          title: string
          updated_at: string
          updated_by: string | null
          video_id: string
          video_url: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          auto_detect?: boolean
          channel_url?: string
          created_at?: string
          display_mode?: string
          id?: string
          redirect_url?: string
          title?: string
          updated_at?: string
          updated_by?: string | null
          video_id?: string
          video_url?: string
        }
        Update: {
          active?: boolean
          auto_detect?: boolean
          channel_url?: string
          created_at?: string
          display_mode?: string
          id?: string
          redirect_url?: string
          title?: string
          updated_at?: string
          updated_by?: string | null
          video_id?: string
          video_url?: string
        }
        Relationships: [
          {
            foreignKeyName: "live_streams_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      navigation_items: {
        Row: {
          created_at: string
          destination: string
          id: string
          label: string
          menu: string
          position: number
          updated_at: string
          visible: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          destination: string
          id?: string
          label: string
          menu: string
          position?: number
          updated_at?: string
          visible?: boolean
        }
        Update: {
          created_at?: string
          destination?: string
          id?: string
          label?: string
          menu?: string
          position?: number
          updated_at?: string
          visible?: boolean
        }
        Relationships: []
      }
      newsletter_campaigns: {
        Row: {
          article_id: string | null
          created_at: string
          created_by: string | null
          custom_message: string
          id: string
          preheader: string
          sent_at: string | null
          status: string
          subject: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          article_id?: string | null
          created_at?: string
          created_by?: string | null
          custom_message?: string
          id?: string
          preheader?: string
          sent_at?: string | null
          status?: string
          subject: string
          updated_at?: string
        }
        Update: {
          article_id?: string | null
          created_at?: string
          created_by?: string | null
          custom_message?: string
          id?: string
          preheader?: string
          sent_at?: string | null
          status?: string
          subject?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "newsletter_campaigns_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "newsletter_campaigns_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      newsletter_deliveries: {
        Row: {
          campaign_id: string
          created_at: string
          error_message: string | null
          id: string
          provider_id: string | null
          sent_at: string | null
          status: string
          subscriber_id: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string
          error_message?: string | null
          id?: string
          provider_id?: string | null
          sent_at?: string | null
          status?: string
          subscriber_id: string
        }
        Update: {
          campaign_id?: string
          created_at?: string
          error_message?: string | null
          id?: string
          provider_id?: string | null
          sent_at?: string | null
          status?: string
          subscriber_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "newsletter_deliveries_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "newsletter_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "newsletter_deliveries_subscriber_id_fkey"
            columns: ["subscriber_id"]
            isOneToOne: false
            referencedRelation: "newsletter_subscribers"
            referencedColumns: ["id"]
          },
        ]
      }
      newsletter_subscribers: {
        Row: {
          consent_given: boolean
          consent_text: string
          consented_at: string
          created_at: string
          email: string
          id: string
          name: string
          status: string
          unsubscribe_token: string
          unsubscribed_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          consent_given?: boolean
          consent_text: string
          consented_at?: string
          created_at?: string
          email: string
          id?: string
          name: string
          status?: string
          unsubscribe_token?: string
          unsubscribed_at?: string | null
          updated_at?: string
        }
        Update: {
          consent_given?: boolean
          consent_text?: string
          consented_at?: string
          created_at?: string
          email?: string
          id?: string
          name?: string
          status?: string
          unsubscribe_token?: string
          unsubscribed_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      page_views: {
        Row: {
          article_id: string | null
          created_at: string
          device: string | null
          duration_seconds: number
          id: string
          path: string
          referrer: string | null
          session_key: string | null
        }
        ComputedFields: never
        Insert: {
          article_id?: string | null
          created_at?: string
          device?: string | null
          duration_seconds?: number
          id?: string
          path: string
          referrer?: string | null
          session_key?: string | null
        }
        Update: {
          article_id?: string | null
          created_at?: string
          device?: string | null
          duration_seconds?: number
          id?: string
          path?: string
          referrer?: string | null
          session_key?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "page_views_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          created_at: string
          full_name: string | null
          id: string
          preferences: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          full_name?: string | null
          id: string
          preferences?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          preferences?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          active: boolean
          categories: string[]
          created_at: string
          endpoint: string
          id: string
          keys: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          categories?: string[]
          created_at?: string
          endpoint: string
          id?: string
          keys: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          active?: boolean
          categories?: string[]
          created_at?: string
          endpoint?: string
          id?: string
          keys?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      reader_notifications: {
        Row: {
          article_id: string | null
          created_at: string
          created_by: string | null
          id: string
          image_url: string | null
          message: string
          sent_at: string | null
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          article_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          image_url?: string | null
          message: string
          sent_at?: string | null
          status?: string
          title: string
        }
        Update: {
          article_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          image_url?: string | null
          message?: string
          sent_at?: string | null
          status?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "reader_notifications_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reader_notifications_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      site_settings: {
        Row: {
          is_public: boolean
          key: string
          updated_at: string
          updated_by: string | null
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          is_public?: boolean
          key: string
          updated_at?: string
          updated_by?: string | null
          value: NonNullable<Json>
        }
        Update: {
          is_public?: boolean
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "site_settings_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      social_integrations: {
        Row: {
          beats: string[]
          created_at: string
          enabled: boolean
          external_url: string
          id: string
          last_error: string | null
          platform: string
          publication_mode: string
          settings: NonNullable<Json>
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          beats?: string[]
          created_at?: string
          enabled?: boolean
          external_url?: string
          id?: string
          last_error?: string | null
          platform: string
          publication_mode?: string
          settings?: NonNullable<Json>
          status?: string
          updated_at?: string
        }
        Update: {
          beats?: string[]
          created_at?: string
          enabled?: boolean
          external_url?: string
          id?: string
          last_error?: string | null
          platform?: string
          publication_mode?: string
          settings?: NonNullable<Json>
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      submission_files: {
        Row: {
          content_type: string
          created_at: string
          id: string
          original_name: string
          size_bytes: number
          storage_path: string
          submission_id: string
        }
        ComputedFields: never
        Insert: {
          content_type: string
          created_at?: string
          id?: string
          original_name: string
          size_bytes: number
          storage_path: string
          submission_id: string
        }
        Update: {
          content_type?: string
          created_at?: string
          id?: string
          original_name?: string
          size_bytes?: number
          storage_path?: string
          submission_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "submission_files_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "submissions"
            referencedColumns: ["id"]
          },
        ]
      }
      submissions: {
        Row: {
          category: string
          city: string
          converted_article_id: string | null
          created_at: string
          description: string
          email: string
          event_date: string
          full_name: string
          id: string
          location: string
          phone: string
          reviewer_id: string | null
          reviewer_notes: string
          status: Database["public"]["Enums"]["submission_status"]
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category: string
          city: string
          converted_article_id?: string | null
          created_at?: string
          description: string
          email: string
          event_date: string
          full_name: string
          id?: string
          location?: string
          phone: string
          reviewer_id?: string | null
          reviewer_notes?: string
          status?: Database["public"]["Enums"]["submission_status"]
          title: string
          updated_at?: string
        }
        Update: {
          category?: string
          city?: string
          converted_article_id?: string | null
          created_at?: string
          description?: string
          email?: string
          event_date?: string
          full_name?: string
          id?: string
          location?: string
          phone?: string
          reviewer_id?: string | null
          reviewer_notes?: string
          status?: Database["public"]["Enums"]["submission_status"]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "submissions_converted_article_id_fkey"
            columns: ["converted_article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "submissions_reviewer_id_fkey"
            columns: ["reviewer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      teams: {
        Row: {
          active: boolean
          bio: string
          created_at: string
          id: string
          name: string
          photo_url: string | null
          position: number
          profile_url: string | null
          role: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          bio?: string
          created_at?: string
          id?: string
          name: string
          photo_url?: string | null
          position?: number
          profile_url?: string | null
          role?: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          bio?: string
          created_at?: string
          id?: string
          name?: string
          photo_url?: string | null
          position?: number
          profile_url?: string | null
          role?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_audience_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      can_publish: { Args: { _user_id: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: { _user_id: string }; Returns: boolean }
      is_principal: { Args: { _user_id: string }; Returns: boolean }
      popular_article_stats: {
        Args: { limit_count?: number }
        Returns: {
          article_id: string
          views: number
        }[]
      }
    }
    Enums: {
      app_role:
        | "principal_admin"
        | "admin"
        | "editor"
        | "journalist"
        | "contributor"
      article_status:
        | "draft"
        | "review"
        | "scheduled"
        | "published"
        | "unpublished"
      submission_status:
        | "new"
        | "in_review"
        | "approved"
        | "rejected"
        | "needs_info"
        | "archived"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: [
        "principal_admin",
        "admin",
        "editor",
        "journalist",
        "contributor",
      ],
      article_status: [
        "draft",
        "review",
        "scheduled",
        "published",
        "unpublished",
      ],
      submission_status: [
        "new",
        "in_review",
        "approved",
        "rejected",
        "needs_info",
        "archived",
      ],
    },
  },
} as const
