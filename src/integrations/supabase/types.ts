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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      academic_sources: {
        Row: {
          analyses: NonNullable<Json>
          archived_at: string | null
          authors: string
          body: string
          container: string
          created_at: string
          doi: string
          extraction_note: string
          id: string
          integrity: string
          metadata_checked_at: string | null
          metadata_source: string
          notes: string
          origin: string
          page_count: number
          title: string
          updated_at: string
          url: string
          user_id: string
          year: string
        }
        ComputedFields: never
        Insert: {
          analyses?: NonNullable<Json>
          archived_at?: string | null
          authors?: string
          body?: string
          container?: string
          created_at?: string
          doi?: string
          extraction_note?: string
          id?: string
          integrity?: string
          metadata_checked_at?: string | null
          metadata_source?: string
          notes?: string
          origin: string
          page_count?: number
          title?: string
          updated_at?: string
          url?: string
          user_id: string
          year?: string
        }
        Update: {
          analyses?: NonNullable<Json>
          archived_at?: string | null
          authors?: string
          body?: string
          container?: string
          created_at?: string
          doi?: string
          extraction_note?: string
          id?: string
          integrity?: string
          metadata_checked_at?: string | null
          metadata_source?: string
          notes?: string
          origin?: string
          page_count?: number
          title?: string
          updated_at?: string
          url?: string
          user_id?: string
          year?: string
        }
        Relationships: []
      }
      analytics_events: {
        Row: {
          created_at: string
          event: string
          id: string
          props: NonNullable<Json>
          session_id: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event: string
          id?: string
          props?: NonNullable<Json>
          session_id?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          event?: string
          id?: string
          props?: NonNullable<Json>
          session_id?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      argument_maps: {
        Row: {
          created_at: string
          doc: NonNullable<Json>
          id: string
          question: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          doc?: NonNullable<Json>
          id?: string
          question?: string
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          doc?: NonNullable<Json>
          id?: string
          question?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      billing_webhook_events: {
        Row: {
          event_type: string
          outcome: string
          processed_at: string | null
          provider: string
          received_at: string
          webhook_id: string
        }
        ComputedFields: never
        Insert: {
          event_type?: string
          outcome?: string
          processed_at?: string | null
          provider?: string
          received_at?: string
          webhook_id: string
        }
        Update: {
          event_type?: string
          outcome?: string
          processed_at?: string | null
          provider?: string
          received_at?: string
          webhook_id?: string
        }
        Relationships: []
      }
      conversation_shares: {
        Row: {
          content_md: string
          created_at: string
          expires_at: string | null
          id: string
          kind: string
          language: string
          philosopher: string
          revoked_at: string | null
          title: string
          token: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content_md: string
          created_at?: string
          expires_at?: string | null
          id?: string
          kind: string
          language?: string
          philosopher: string
          revoked_at?: string | null
          title: string
          token: string
          user_id: string
        }
        Update: {
          content_md?: string
          created_at?: string
          expires_at?: string | null
          id?: string
          kind?: string
          language?: string
          philosopher?: string
          revoked_at?: string | null
          title?: string
          token?: string
          user_id?: string
        }
        Relationships: []
      }
      decision_records: {
        Row: {
          created_at: string
          decision: string
          id: string
          learned: string | null
          outcome: string | null
          reason: string | null
          reflection_id: string | null
          review_at: string | null
          risk: string | null
          situation: string
          updated_at: string
          user_id: string
          watch_for: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decision: string
          id?: string
          learned?: string | null
          outcome?: string | null
          reason?: string | null
          reflection_id?: string | null
          review_at?: string | null
          risk?: string | null
          situation: string
          updated_at?: string
          user_id: string
          watch_for?: string | null
        }
        Update: {
          created_at?: string
          decision?: string
          id?: string
          learned?: string | null
          outcome?: string | null
          reason?: string | null
          reflection_id?: string | null
          review_at?: string | null
          risk?: string | null
          situation?: string
          updated_at?: string
          user_id?: string
          watch_for?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "decision_records_reflection_id_fkey"
            columns: ["reflection_id"]
            isOneToOne: false
            referencedRelation: "reflections"
            referencedColumns: ["id"]
          },
        ]
      }
      docente_ai_usage: {
        Row: {
          action: string
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          action?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      docente_preferences: {
        Row: {
          course: string
          created_at: string
          currency: string
          default_discipline: string
          default_language: string
          default_level: string
          faculty: string
          hourly_rate: number | null
          institution: string
          show_header: boolean
          teacher_name: string
          template: string
          track_time: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          course?: string
          created_at?: string
          currency?: string
          default_discipline?: string
          default_language?: string
          default_level?: string
          faculty?: string
          hourly_rate?: number | null
          institution?: string
          show_header?: boolean
          teacher_name?: string
          template?: string
          track_time?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          course?: string
          created_at?: string
          currency?: string
          default_discipline?: string
          default_language?: string
          default_level?: string
          faculty?: string
          hourly_rate?: number | null
          institution?: string
          show_header?: boolean
          teacher_name?: string
          template?: string
          track_time?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      docente_quality_reviews: {
        Row: {
          created_at: string
          decisions: NonNullable<Json>
          id: string
          material_id: string
          report: NonNullable<Json>
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decisions?: NonNullable<Json>
          id?: string
          material_id: string
          report: NonNullable<Json>
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          decisions?: NonNullable<Json>
          id?: string
          material_id?: string
          report?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "docente_quality_reviews_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "teaching_materials"
            referencedColumns: ["id"]
          },
        ]
      }
      docente_work_log: {
        Row: {
          day: string
          material_id: string
          seconds: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          day?: string
          material_id: string
          seconds?: number
          user_id: string
        }
        Update: {
          day?: string
          material_id?: string
          seconds?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "docente_work_log_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "teaching_materials"
            referencedColumns: ["id"]
          },
        ]
      }
      editorial_comment_reports: {
        Row: {
          comment_id: string
          created_at: string
          id: string
          reason: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          comment_id: string
          created_at?: string
          id?: string
          reason: string
          user_id: string
        }
        Update: {
          comment_id?: string
          created_at?: string
          id?: string
          reason?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "editorial_comment_reports_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "editorial_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "editorial_comment_reports_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      editorial_comments: {
        Row: {
          article_slug: string
          author_name: string
          content: string
          created_at: string
          id: string
          lang: string
          moderation_note: string | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          article_slug: string
          author_name: string
          content: string
          created_at?: string
          id?: string
          lang?: string
          moderation_note?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          article_slug?: string
          author_name?: string
          content?: string
          created_at?: string
          id?: string
          lang?: string
          moderation_note?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "editorial_comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      family_activities: {
        Row: {
          author_id: string
          content_md: string
          created_at: string
          family_id: string
          id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          content_md: string
          created_at?: string
          family_id: string
          id?: string
          title: string
        }
        Update: {
          author_id?: string
          content_md?: string
          created_at?: string
          family_id?: string
          id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "family_activities_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "family_members"
            referencedColumns: ["id"]
          },
        ]
      }
      family_members: {
        Row: {
          created_at: string
          id: string
          invited_email: string
          member_user_id: string | null
          owner_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          invited_email: string
          member_user_id?: string | null
          owner_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          invited_email?: string
          member_user_id?: string | null
          owner_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      feature_usage: {
        Row: {
          feature: string
          updated_at: string
          used: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          feature: string
          updated_at?: string
          used?: number
          user_id: string
        }
        Update: {
          feature?: string
          updated_at?: string
          used?: number
          user_id?: string
        }
        Relationships: []
      }
      institutional_leads: {
        Row: {
          country: string
          created_at: string
          email: string
          full_name: string
          id: string
          institution: string
          interest: string
          ip_hash: string | null
          job_title: string
          language: string
          message: string
          source_path: string
        }
        ComputedFields: never
        Insert: {
          country: string
          created_at?: string
          email: string
          full_name: string
          id?: string
          institution: string
          interest?: string
          ip_hash?: string | null
          job_title: string
          language?: string
          message?: string
          source_path?: string
        }
        Update: {
          country?: string
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          institution?: string
          interest?: string
          ip_hash?: string | null
          job_title?: string
          language?: string
          message?: string
          source_path?: string
        }
        Relationships: []
      }
      journey_nodes: {
        Row: {
          count: number
          created_at: string
          entity_id: string
          entity_kind: string
          id: string
          reason: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          count?: number
          created_at?: string
          entity_id: string
          entity_kind: string
          id?: string
          reason?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          count?: number
          created_at?: string
          entity_id?: string
          entity_kind?: string
          id?: string
          reason?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      material_collection_items: {
        Row: {
          added_at: string
          collection_id: string
          material_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          added_at?: string
          collection_id: string
          material_id: string
          user_id: string
        }
        Update: {
          added_at?: string
          collection_id?: string
          material_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "material_collection_items_collection_id_fkey"
            columns: ["collection_id"]
            isOneToOne: false
            referencedRelation: "material_collections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "material_collection_items_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "teaching_materials"
            referencedColumns: ["id"]
          },
        ]
      }
      material_collections: {
        Row: {
          created_at: string
          description: string
          id: string
          name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          id?: string
          name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      material_versions: {
        Row: {
          content: NonNullable<Json>
          created_at: string
          id: string
          material_id: string
          note: string
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content?: NonNullable<Json>
          created_at?: string
          id?: string
          material_id: string
          note?: string
          title?: string
          user_id: string
        }
        Update: {
          content?: NonNullable<Json>
          created_at?: string
          id?: string
          material_id?: string
          note?: string
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "material_versions_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "teaching_materials"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          content: string
          created_at: string
          id: string
          philosopher: string
          reflection_id: string | null
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          philosopher?: string
          reflection_id?: string | null
          role: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          philosopher?: string
          reflection_id?: string | null
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_reflection_id_fkey"
            columns: ["reflection_id"]
            isOneToOne: false
            referencedRelation: "reflections"
            referencedColumns: ["id"]
          },
        ]
      }
      newsletter_subscribers: {
        Row: {
          created_at: string
          email: string
          id: string
          lang: string
          phone: string | null
          user_id: string | null
          whatsapp_optin: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          lang?: string
          phone?: string | null
          user_id?: string | null
          whatsapp_optin?: boolean
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          lang?: string
          phone?: string | null
          user_id?: string | null
          whatsapp_optin?: boolean
        }
        Relationships: []
      }
      philosopher_sources: {
        Row: {
          content: string
          created_at: string
          embedding: string
          id: string
          lang: string
          philosopher: string
          reference: string
          work: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          embedding: string
          id?: string
          lang?: string
          philosopher: string
          reference: string
          work: string
        }
        Update: {
          content?: string
          created_at?: string
          embedding?: string
          id?: string
          lang?: string
          philosopher?: string
          reference?: string
          work?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string | null
          id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string | null
          id: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          id?: string
        }
        Relationships: []
      }
      question_bank: {
        Row: {
          competency: string
          concept: string
          created_at: string
          difficulty: string
          discipline: string
          id: string
          language: string
          points: number
          prompt: string
          qtype: string
          question: NonNullable<Json>
          review_status: string
          source_material_id: string | null
          sources: string
          subject: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          competency?: string
          concept?: string
          created_at?: string
          difficulty?: string
          discipline?: string
          id?: string
          language?: string
          points?: number
          prompt?: string
          qtype?: string
          question?: NonNullable<Json>
          review_status?: string
          source_material_id?: string | null
          sources?: string
          subject?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          competency?: string
          concept?: string
          created_at?: string
          difficulty?: string
          discipline?: string
          id?: string
          language?: string
          points?: number
          prompt?: string
          qtype?: string
          question?: NonNullable<Json>
          review_status?: string
          source_material_id?: string | null
          sources?: string
          subject?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "question_bank_source_material_id_fkey"
            columns: ["source_material_id"]
            isOneToOne: false
            referencedRelation: "teaching_materials"
            referencedColumns: ["id"]
          },
        ]
      }
      reflections: {
        Row: {
          created_at: string
          id: string
          opening_question: string | null
          philosopher: string | null
          state: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          opening_question?: string | null
          philosopher?: string | null
          state?: string
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          opening_question?: string | null
          philosopher?: string | null
          state?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      saved_insights: {
        Row: {
          context: string | null
          created_at: string
          id: string
          philosopher: string | null
          source_question: string | null
          text: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          context?: string | null
          created_at?: string
          id?: string
          philosopher?: string | null
          source_question?: string | null
          text: string
          updated_at?: string
          user_id: string
        }
        Update: {
          context?: string | null
          created_at?: string
          id?: string
          philosopher?: string | null
          source_question?: string | null
          text?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      shared_fragments: {
        Row: {
          created_at: string
          fragment: string
          id: string
          lang: string
          philosopher: string
          question: string | null
          reviewed_at: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          fragment: string
          id?: string
          lang?: string
          philosopher: string
          question?: string | null
          reviewed_at?: string | null
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          fragment?: string
          id?: string
          lang?: string
          philosopher?: string
          question?: string | null
          reviewed_at?: string | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          cancel_at_period_end: boolean
          confirmation_email_sent_at: string | null
          created_at: string
          current_period_end: string | null
          dodo_customer_id: string | null
          dodo_product_id: string | null
          dodo_subscription_id: string | null
          environment: string | null
          id: string
          ls_customer_id: string | null
          ls_order_id: string | null
          ls_status: string | null
          ls_subscription_id: string | null
          ls_variant_id: string | null
          paddle_subscription_id: string | null
          paddle_transaction_id: string | null
          plan: string
          provider: string | null
          provider_event_at: string | null
          status: string
          updated_at: string
          user_id: string
          whop_membership_id: string | null
          whop_receipt_id: string | null
        }
        ComputedFields: never
        Insert: {
          cancel_at_period_end?: boolean
          confirmation_email_sent_at?: string | null
          created_at?: string
          current_period_end?: string | null
          dodo_customer_id?: string | null
          dodo_product_id?: string | null
          dodo_subscription_id?: string | null
          environment?: string | null
          id?: string
          ls_customer_id?: string | null
          ls_order_id?: string | null
          ls_status?: string | null
          ls_subscription_id?: string | null
          ls_variant_id?: string | null
          paddle_subscription_id?: string | null
          paddle_transaction_id?: string | null
          plan: string
          provider?: string | null
          provider_event_at?: string | null
          status?: string
          updated_at?: string
          user_id: string
          whop_membership_id?: string | null
          whop_receipt_id?: string | null
        }
        Update: {
          cancel_at_period_end?: boolean
          confirmation_email_sent_at?: string | null
          created_at?: string
          current_period_end?: string | null
          dodo_customer_id?: string | null
          dodo_product_id?: string | null
          dodo_subscription_id?: string | null
          environment?: string | null
          id?: string
          ls_customer_id?: string | null
          ls_order_id?: string | null
          ls_status?: string | null
          ls_subscription_id?: string | null
          ls_variant_id?: string | null
          paddle_subscription_id?: string | null
          paddle_transaction_id?: string | null
          plan?: string
          provider?: string | null
          provider_event_at?: string | null
          status?: string
          updated_at?: string
          user_id?: string
          whop_membership_id?: string | null
          whop_receipt_id?: string | null
        }
        Relationships: []
      }
      teacher_access: {
        Row: {
          created_at: string
          discipline: string
          email: string | null
          full_name: string
          institution: string
          message: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          discipline?: string
          email?: string | null
          full_name: string
          institution: string
          message?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          discipline?: string
          email?: string | null
          full_name?: string
          institution?: string
          message?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      teaching_materials: {
        Row: {
          archived_at: string | null
          concept: string
          config: NonNullable<Json>
          content: NonNullable<Json>
          conversion: string
          created_at: string
          discipline: string
          favorite: boolean
          id: string
          kind: string
          language: string
          level: string
          ready_at: string | null
          review_status: string
          source_material_id: string | null
          source_synced_at: string | null
          subject: string
          tags: string[]
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          concept?: string
          config?: NonNullable<Json>
          content?: NonNullable<Json>
          conversion?: string
          created_at?: string
          discipline?: string
          favorite?: boolean
          id?: string
          kind: string
          language?: string
          level?: string
          ready_at?: string | null
          review_status?: string
          source_material_id?: string | null
          source_synced_at?: string | null
          subject?: string
          tags?: string[]
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          archived_at?: string | null
          concept?: string
          config?: NonNullable<Json>
          content?: NonNullable<Json>
          conversion?: string
          created_at?: string
          discipline?: string
          favorite?: boolean
          id?: string
          kind?: string
          language?: string
          level?: string
          ready_at?: string | null
          review_status?: string
          source_material_id?: string | null
          source_synced_at?: string | null
          subject?: string
          tags?: string[]
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "teaching_materials_source_material_id_fkey"
            columns: ["source_material_id"]
            isOneToOne: false
            referencedRelation: "teaching_materials"
            referencedColumns: ["id"]
          },
        ]
      }
      telegram_link_codes: {
        Row: {
          code: string
          created_at: string
          expires_at: string
          id: string
          used_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          expires_at?: string
          id?: string
          used_at?: string | null
          user_id: string
        }
        Update: {
          code?: string
          created_at?: string
          expires_at?: string
          id?: string
          used_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      telegram_links: {
        Row: {
          chat_id: number
          created_at: string
          current_philosopher: string
          id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          chat_id: number
          created_at?: string
          current_philosopher?: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          chat_id?: number
          created_at?: string
          current_philosopher?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      telegram_updates: {
        Row: {
          created_at: string
          update_id: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          update_id: number
        }
        Update: {
          created_at?: string
          update_id?: number
        }
        Relationships: []
      }
      thought_objects: {
        Row: {
          context: string | null
          created_at: string
          id: string
          in_map: boolean
          kind: string
          muted: boolean
          philosopher: string | null
          rationale: string | null
          reflection_id: string | null
          text: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          context?: string | null
          created_at?: string
          id?: string
          in_map?: boolean
          kind: string
          muted?: boolean
          philosopher?: string | null
          rationale?: string | null
          reflection_id?: string | null
          text: string
          updated_at?: string
          user_id: string
        }
        Update: {
          context?: string | null
          created_at?: string
          id?: string
          in_map?: boolean
          kind?: string
          muted?: boolean
          philosopher?: string | null
          rationale?: string | null
          reflection_id?: string | null
          text?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "thought_objects_reflection_id_fkey"
            columns: ["reflection_id"]
            isOneToOne: false
            referencedRelation: "reflections"
            referencedColumns: ["id"]
          },
        ]
      }
      usage_counters: {
        Row: {
          created_at: string
          free_messages_used: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          free_messages_used?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          free_messages_used?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_memory: {
        Row: {
          content: string
          created_at: string
          id: string
          kind: string
          philosopher: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          kind: string
          philosopher?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          kind?: string
          philosopher?: string
          user_id?: string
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
      accept_family_invite: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      apply_dodo_subscription: {
        Args: {
          _cancel_at_period_end: boolean
          _customer_id: string
          _environment: string
          _event_at: string
          _period_end: string
          _plan: string
          _product_id: string
          _status: string
          _subscription_id: string
          _user_id: string
        }
        Returns: boolean
      }
      consume_free_use: { Args: { _feature: string }; Returns: boolean }
      get_shared_conversation: {
        Args: { _token: string }
        Returns: {
          content_md: string
          created_at: string
          kind: string
          language: string
          philosopher: string
          title: string
        }[]
      }
      leave_family: { Args: Record<PropertyKey, never>; Returns: boolean }
      lifetime_seats_taken: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      log_docente_work: {
        Args: { _material_id: string; _seconds: number }
        Returns: undefined
      }
      match_philosopher_sources: {
        Args: {
          match_count?: number
          query_embedding: string
          target_philosopher: string
        }
        Returns: {
          content: string
          id: string
          lang: string
          reference: string
          similarity: number
          work: string
        }[]
      }
      my_plan_keys: { Args: Record<PropertyKey, never>; Returns: string[] }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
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
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
