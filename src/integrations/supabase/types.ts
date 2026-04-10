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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      ai_feedback: {
        Row: {
          comment: string | null
          created_at: string
          id: string
          module: string
          rating: string
          response_text: string
          user_id: string
        }
        Insert: {
          comment?: string | null
          created_at?: string
          id?: string
          module?: string
          rating?: string
          response_text: string
          user_id: string
        }
        Update: {
          comment?: string | null
          created_at?: string
          id?: string
          module?: string
          rating?: string
          response_text?: string
          user_id?: string
        }
        Relationships: []
      }
      audit_missions: {
        Row: {
          auditor: string | null
          created_at: string
          end_date: string | null
          findings_count: number | null
          id: string
          scope: string | null
          start_date: string | null
          status: string
          title: string
        }
        Insert: {
          auditor?: string | null
          created_at?: string
          end_date?: string | null
          findings_count?: number | null
          id?: string
          scope?: string | null
          start_date?: string | null
          status?: string
          title: string
        }
        Update: {
          auditor?: string | null
          created_at?: string
          end_date?: string | null
          findings_count?: number | null
          id?: string
          scope?: string | null
          start_date?: string | null
          status?: string
          title?: string
        }
        Relationships: []
      }
      audit_recommendations: {
        Row: {
          created_at: string
          description: string
          due_date: string | null
          id: string
          mission_id: string
          priority: string
          responsible: string | null
          status: string
        }
        Insert: {
          created_at?: string
          description: string
          due_date?: string | null
          id?: string
          mission_id: string
          priority?: string
          responsible?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          description?: string
          due_date?: string | null
          id?: string
          mission_id?: string
          priority?: string
          responsible?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_recommendations_mission_id_fkey"
            columns: ["mission_id"]
            isOneToOne: false
            referencedRelation: "audit_missions"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_trail: {
        Row: {
          action: string
          changed_at: string
          changed_by: string | null
          changed_fields: string[] | null
          id: string
          new_values: Json | null
          old_values: Json | null
          record_id: string
          table_name: string
        }
        Insert: {
          action: string
          changed_at?: string
          changed_by?: string | null
          changed_fields?: string[] | null
          id?: string
          new_values?: Json | null
          old_values?: Json | null
          record_id: string
          table_name: string
        }
        Update: {
          action?: string
          changed_at?: string
          changed_by?: string | null
          changed_fields?: string[] | null
          id?: string
          new_values?: Json | null
          old_values?: Json | null
          record_id?: string
          table_name?: string
        }
        Relationships: []
      }
      budget_lines: {
        Row: {
          actual_amount: number | null
          budget_amount: number
          category: string | null
          committed_amount: number | null
          created_at: string
          description: string
          direction: string
          execution_rate: number | null
          id: string
          programme: string
          project_id: string | null
          reference_erp: string | null
          status: string | null
          updated_at: string
          year: number
        }
        Insert: {
          actual_amount?: number | null
          budget_amount: number
          category?: string | null
          committed_amount?: number | null
          created_at?: string
          description: string
          direction: string
          execution_rate?: number | null
          id?: string
          programme: string
          project_id?: string | null
          reference_erp?: string | null
          status?: string | null
          updated_at?: string
          year: number
        }
        Update: {
          actual_amount?: number | null
          budget_amount?: number
          category?: string | null
          committed_amount?: number | null
          created_at?: string
          description?: string
          direction?: string
          execution_rate?: number | null
          id?: string
          programme?: string
          project_id?: string | null
          reference_erp?: string | null
          status?: string | null
          updated_at?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "budget_lines_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      budgets: {
        Row: {
          created_at: string
          debt_service: number
          id: string
          investments: number
          operating_expenses: number
          other_expenses: number
          rse: number | null
          status: string | null
          total_budget: number
          total_expenses: number
          total_resources: number
          updated_at: string
          year: number
        }
        Insert: {
          created_at?: string
          debt_service: number
          id?: string
          investments: number
          operating_expenses: number
          other_expenses: number
          rse?: number | null
          status?: string | null
          total_budget: number
          total_expenses: number
          total_resources: number
          updated_at?: string
          year: number
        }
        Update: {
          created_at?: string
          debt_service?: number
          id?: string
          investments?: number
          operating_expenses?: number
          other_expenses?: number
          rse?: number | null
          status?: string | null
          total_budget?: number
          total_expenses?: number
          total_resources?: number
          updated_at?: string
          year?: number
        }
        Relationships: []
      }
      d365_sync_history: {
        Row: {
          bc_count: number | null
          completed_at: string | null
          duration_ms: number | null
          error_messages: string[] | null
          id: string
          invoice_count: number | null
          payment_count: number | null
          started_at: string
          status: string
          synced_count: number | null
          total_count: number | null
          triggered_by: string | null
          vendor_count: number | null
        }
        Insert: {
          bc_count?: number | null
          completed_at?: string | null
          duration_ms?: number | null
          error_messages?: string[] | null
          id?: string
          invoice_count?: number | null
          payment_count?: number | null
          started_at?: string
          status?: string
          synced_count?: number | null
          total_count?: number | null
          triggered_by?: string | null
          vendor_count?: number | null
        }
        Update: {
          bc_count?: number | null
          completed_at?: string | null
          duration_ms?: number | null
          error_messages?: string[] | null
          id?: string
          invoice_count?: number | null
          payment_count?: number | null
          started_at?: string
          status?: string
          synced_count?: number | null
          total_count?: number | null
          triggered_by?: string | null
          vendor_count?: number | null
        }
        Relationships: []
      }
      dashboard_preferences: {
        Row: {
          created_at: string
          hidden_widgets: string[]
          id: string
          updated_at: string
          user_id: string
          widget_order: string[]
        }
        Insert: {
          created_at?: string
          hidden_widgets?: string[]
          id?: string
          updated_at?: string
          user_id: string
          widget_order?: string[]
        }
        Update: {
          created_at?: string
          hidden_widgets?: string[]
          id?: string
          updated_at?: string
          user_id?: string
          widget_order?: string[]
        }
        Relationships: []
      }
      data_sources: {
        Row: {
          bloc: string
          created_at: string
          frequency: string
          id: string
          last_verified_at: string | null
          name: string
          notes: string | null
          responsible: string | null
          status: string
          type: string
          updated_at: string
          url: string | null
        }
        Insert: {
          bloc?: string
          created_at?: string
          frequency?: string
          id?: string
          last_verified_at?: string | null
          name: string
          notes?: string | null
          responsible?: string | null
          status?: string
          type?: string
          updated_at?: string
          url?: string | null
        }
        Update: {
          bloc?: string
          created_at?: string
          frequency?: string
          id?: string
          last_verified_at?: string | null
          name?: string
          notes?: string | null
          responsible?: string | null
          status?: string
          type?: string
          updated_at?: string
          url?: string | null
        }
        Relationships: []
      }
      decision_comments: {
        Row: {
          author_name: string
          content: string
          created_at: string
          decision_id: string
          id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          author_name: string
          content: string
          created_at?: string
          decision_id: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          author_name?: string
          content?: string
          created_at?: string
          decision_id?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "decision_comments_decision_id_fkey"
            columns: ["decision_id"]
            isOneToOne: false
            referencedRelation: "pending_decisions"
            referencedColumns: ["id"]
          },
        ]
      }
      direction_budgets: {
        Row: {
          actual_amount: number | null
          charges: number | null
          committed_amount: number | null
          created_at: string
          direction: string
          execution_rate: number | null
          id: string
          investments: number | null
          programme_count: number | null
          programmes: string | null
          total_budget: number
          updated_at: string
          year: number
        }
        Insert: {
          actual_amount?: number | null
          charges?: number | null
          committed_amount?: number | null
          created_at?: string
          direction: string
          execution_rate?: number | null
          id?: string
          investments?: number | null
          programme_count?: number | null
          programmes?: string | null
          total_budget: number
          updated_at?: string
          year: number
        }
        Update: {
          actual_amount?: number | null
          charges?: number | null
          committed_amount?: number | null
          created_at?: string
          direction?: string
          execution_rate?: number | null
          id?: string
          investments?: number | null
          programme_count?: number | null
          programmes?: string | null
          total_budget?: number
          updated_at?: string
          year?: number
        }
        Relationships: []
      }
      documents: {
        Row: {
          bucket_path: string
          category: string | null
          created_at: string
          direction: string | null
          file_name: string
          id: string
          tags: string[] | null
          title: string
          uploaded_by: string | null
        }
        Insert: {
          bucket_path: string
          category?: string | null
          created_at?: string
          direction?: string | null
          file_name: string
          id?: string
          tags?: string[] | null
          title: string
          uploaded_by?: string | null
        }
        Update: {
          bucket_path?: string
          category?: string | null
          created_at?: string
          direction?: string | null
          file_name?: string
          id?: string
          tags?: string[] | null
          title?: string
          uploaded_by?: string | null
        }
        Relationships: []
      }
      employee_stats: {
        Row: {
          created_at: string
          direction: string
          female_count: number | null
          id: string
          male_count: number | null
          month: number
          presence_rate: number | null
          total_count: number | null
          training_rate: number | null
          year: number
        }
        Insert: {
          created_at?: string
          direction: string
          female_count?: number | null
          id?: string
          male_count?: number | null
          month: number
          presence_rate?: number | null
          total_count?: number | null
          training_rate?: number | null
          year: number
        }
        Update: {
          created_at?: string
          direction?: string
          female_count?: number | null
          id?: string
          male_count?: number | null
          month?: number
          presence_rate?: number | null
          total_count?: number | null
          training_rate?: number | null
          year?: number
        }
        Relationships: []
      }
      employees: {
        Row: {
          category: string | null
          contract_type: string | null
          created_at: string
          department: string | null
          direction: string
          email: string | null
          full_name: string
          gender: string
          grade: string | null
          hire_date: string | null
          id: string
          matricule: string
          phone: string | null
          photo_url: string | null
          position: string | null
          program_mtnd: string | null
          service: string | null
          status: string | null
          updated_at: string
          user_id: string | null
        }
        Insert: {
          category?: string | null
          contract_type?: string | null
          created_at?: string
          department?: string | null
          direction: string
          email?: string | null
          full_name: string
          gender: string
          grade?: string | null
          hire_date?: string | null
          id?: string
          matricule: string
          phone?: string | null
          photo_url?: string | null
          position?: string | null
          program_mtnd?: string | null
          service?: string | null
          status?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          category?: string | null
          contract_type?: string | null
          created_at?: string
          department?: string | null
          direction?: string
          email?: string | null
          full_name?: string
          gender?: string
          grade?: string | null
          hire_date?: string | null
          id?: string
          matricule?: string
          phone?: string | null
          photo_url?: string | null
          position?: string | null
          program_mtnd?: string | null
          service?: string | null
          status?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      geo_backbone_segments: {
        Row: {
          capacite_gbps: number | null
          created_at: string
          date_mise_en_service: string | null
          distance_km: number | null
          end_lat: number
          end_lng: number
          end_point_name: string
          id: string
          name: string
          operateur: string | null
          start_lat: number
          start_lng: number
          start_point_name: string
          status: string | null
          technologie: string | null
          updated_at: string
        }
        Insert: {
          capacite_gbps?: number | null
          created_at?: string
          date_mise_en_service?: string | null
          distance_km?: number | null
          end_lat: number
          end_lng: number
          end_point_name: string
          id?: string
          name: string
          operateur?: string | null
          start_lat: number
          start_lng: number
          start_point_name: string
          status?: string | null
          technologie?: string | null
          updated_at?: string
        }
        Update: {
          capacite_gbps?: number | null
          created_at?: string
          date_mise_en_service?: string | null
          distance_km?: number | null
          end_lat?: number
          end_lng?: number
          end_point_name?: string
          id?: string
          name?: string
          operateur?: string | null
          start_lat?: number
          start_lng?: number
          start_point_name?: string
          status?: string | null
          technologie?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      geo_coverage_zones: {
        Row: {
          created_at: string
          date_releve: string | null
          debit_moyen: string | null
          description: string | null
          id: string
          lat: number
          lng: number
          name: string
          operateur: string | null
          polygon_coordinates: Json | null
          population: number | null
          radius_km: number
          region: string
          technologie: string | null
          type: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          date_releve?: string | null
          debit_moyen?: string | null
          description?: string | null
          id?: string
          lat: number
          lng: number
          name: string
          operateur?: string | null
          polygon_coordinates?: Json | null
          population?: number | null
          radius_km: number
          region: string
          technologie?: string | null
          type: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          date_releve?: string | null
          debit_moyen?: string | null
          description?: string | null
          id?: string
          lat?: number
          lng?: number
          name?: string
          operateur?: string | null
          polygon_coordinates?: Json | null
          population?: number | null
          radius_km?: number
          region?: string
          technologie?: string | null
          type?: string
          updated_at?: string
        }
        Relationships: []
      }
      geo_sites: {
        Row: {
          adresse: string | null
          capacite: string | null
          category: string
          code: string
          created_at: string
          date_commissioning: string | null
          description: string | null
          id: string
          lat: number
          lng: number
          name: string
          operateur: string | null
          project_id: string | null
          region: string
          status: string | null
          type: string
          updated_at: string
          ville: string
        }
        Insert: {
          adresse?: string | null
          capacite?: string | null
          category: string
          code: string
          created_at?: string
          date_commissioning?: string | null
          description?: string | null
          id?: string
          lat: number
          lng: number
          name: string
          operateur?: string | null
          project_id?: string | null
          region: string
          status?: string | null
          type: string
          updated_at?: string
          ville: string
        }
        Update: {
          adresse?: string | null
          capacite?: string | null
          category?: string
          code?: string
          created_at?: string
          date_commissioning?: string | null
          description?: string | null
          id?: string
          lat?: number
          lng?: number
          name?: string
          operateur?: string | null
          project_id?: string | null
          region?: string
          status?: string | null
          type?: string
          updated_at?: string
          ville?: string
        }
        Relationships: [
          {
            foreignKeyName: "geo_sites_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      governance_calendar: {
        Row: {
          completed_date: string | null
          created_at: string
          description: string | null
          documents_required: string | null
          documents_submitted: string | null
          due_date: string
          event_type: string
          id: string
          notes: string | null
          recurrence: string | null
          reminder_days: number | null
          responsible_direction: string | null
          responsible_name: string | null
          status: string | null
          title: string
          updated_at: string
          year: number | null
        }
        Insert: {
          completed_date?: string | null
          created_at?: string
          description?: string | null
          documents_required?: string | null
          documents_submitted?: string | null
          due_date: string
          event_type: string
          id?: string
          notes?: string | null
          recurrence?: string | null
          reminder_days?: number | null
          responsible_direction?: string | null
          responsible_name?: string | null
          status?: string | null
          title: string
          updated_at?: string
          year?: number | null
        }
        Update: {
          completed_date?: string | null
          created_at?: string
          description?: string | null
          documents_required?: string | null
          documents_submitted?: string | null
          due_date?: string
          event_type?: string
          id?: string
          notes?: string | null
          recurrence?: string | null
          reminder_days?: number | null
          responsible_direction?: string | null
          responsible_name?: string | null
          status?: string | null
          title?: string
          updated_at?: string
          year?: number | null
        }
        Relationships: []
      }
      governance_ratios: {
        Row: {
          category: string
          code: string
          created_at: string
          current_value: number | null
          description: string | null
          formula: string | null
          id: string
          name: string
          period: string | null
          status: string | null
          target_value: number | null
          updated_at: string
          year: number | null
        }
        Insert: {
          category: string
          code: string
          created_at?: string
          current_value?: number | null
          description?: string | null
          formula?: string | null
          id?: string
          name: string
          period?: string | null
          status?: string | null
          target_value?: number | null
          updated_at?: string
          year?: number | null
        }
        Update: {
          category?: string
          code?: string
          created_at?: string
          current_value?: number | null
          description?: string | null
          formula?: string | null
          id?: string
          name?: string
          period?: string | null
          status?: string | null
          target_value?: number | null
          updated_at?: string
          year?: number | null
        }
        Relationships: []
      }
      hr_training: {
        Row: {
          budget_allocated: number | null
          budget_consumed: number | null
          created_at: string | null
          id: string
          participants_count: number | null
          satisfaction_score: number | null
          status: string | null
          title: string
          year: number | null
        }
        Insert: {
          budget_allocated?: number | null
          budget_consumed?: number | null
          created_at?: string | null
          id?: string
          participants_count?: number | null
          satisfaction_score?: number | null
          status?: string | null
          title: string
          year?: number | null
        }
        Update: {
          budget_allocated?: number | null
          budget_consumed?: number | null
          created_at?: string | null
          id?: string
          participants_count?: number | null
          satisfaction_score?: number | null
          status?: string | null
          title?: string
          year?: number | null
        }
        Relationships: []
      }
      kpi_alerts: {
        Row: {
          alert_type: string
          created_at: string
          id: string
          is_read: boolean
          kpi_code: string
          kpi_label: string
          message: string
          target_profile: string
        }
        Insert: {
          alert_type: string
          created_at?: string
          id?: string
          is_read?: boolean
          kpi_code: string
          kpi_label: string
          message: string
          target_profile: string
        }
        Update: {
          alert_type?: string
          created_at?: string
          id?: string
          is_read?: boolean
          kpi_code?: string
          kpi_label?: string
          message?: string
          target_profile?: string
        }
        Relationships: []
      }
      kpi_values: {
        Row: {
          category: string
          direction: string | null
          id: string
          kpi_code: string
          kpi_label: string
          notes: string | null
          period_month: number | null
          period_quarter: number | null
          period_year: number
          screen: string
          source: string | null
          status: string
          target_num: number | null
          target_text: string | null
          unit: string
          updated_at: string
          updated_by: string | null
          value_num: number | null
          value_text: string | null
        }
        Insert: {
          category: string
          direction?: string | null
          id?: string
          kpi_code: string
          kpi_label: string
          notes?: string | null
          period_month?: number | null
          period_quarter?: number | null
          period_year: number
          screen: string
          source?: string | null
          status?: string
          target_num?: number | null
          target_text?: string | null
          unit?: string
          updated_at?: string
          updated_by?: string | null
          value_num?: number | null
          value_text?: string | null
        }
        Update: {
          category?: string
          direction?: string | null
          id?: string
          kpi_code?: string
          kpi_label?: string
          notes?: string | null
          period_month?: number | null
          period_quarter?: number | null
          period_year?: number
          screen?: string
          source?: string | null
          status?: string
          target_num?: number | null
          target_text?: string | null
          unit?: string
          updated_at?: string
          updated_by?: string | null
          value_num?: number | null
          value_text?: string | null
        }
        Relationships: []
      }
      objective_kpis: {
        Row: {
          baseline_value: number | null
          created_at: string
          current_value: number | null
          id: string
          name: string
          objective_id: string | null
          target_value: number | null
          trend: string | null
          unit: string | null
          updated_at: string
        }
        Insert: {
          baseline_value?: number | null
          created_at?: string
          current_value?: number | null
          id?: string
          name: string
          objective_id?: string | null
          target_value?: number | null
          trend?: string | null
          unit?: string | null
          updated_at?: string
        }
        Update: {
          baseline_value?: number | null
          created_at?: string
          current_value?: number | null
          id?: string
          name?: string
          objective_id?: string | null
          target_value?: number | null
          trend?: string | null
          unit?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "objective_kpis_objective_id_fkey"
            columns: ["objective_id"]
            isOneToOne: false
            referencedRelation: "strategic_objectives"
            referencedColumns: ["id"]
          },
        ]
      }
      operational_indicators: {
        Row: {
          category: string
          code: string
          id: string
          label: string
          target_num: number | null
          unit: string | null
          updated_at: string | null
          value_num: number | null
          year: number
        }
        Insert: {
          category: string
          code: string
          id?: string
          label: string
          target_num?: number | null
          unit?: string | null
          updated_at?: string | null
          value_num?: number | null
          year?: number
        }
        Update: {
          category?: string
          code?: string
          id?: string
          label?: string
          target_num?: number | null
          unit?: string | null
          updated_at?: string | null
          value_num?: number | null
          year?: number
        }
        Relationships: []
      }
      p2p_checklist_progress: {
        Row: {
          checklist_item_id: string
          completed: boolean
          completed_at: string | null
          completed_by: string | null
          created_at: string
          id: string
          pipeline_id: string
        }
        Insert: {
          checklist_item_id: string
          completed?: boolean
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          id?: string
          pipeline_id: string
        }
        Update: {
          checklist_item_id?: string
          completed?: boolean
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          id?: string
          pipeline_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "p2p_checklist_progress_checklist_item_id_fkey"
            columns: ["checklist_item_id"]
            isOneToOne: false
            referencedRelation: "p2p_checklists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "p2p_checklist_progress_pipeline_id_fkey"
            columns: ["pipeline_id"]
            isOneToOne: false
            referencedRelation: "p2p_timeline"
            referencedColumns: ["id"]
          },
        ]
      }
      p2p_checklists: {
        Row: {
          created_at: string
          id: string
          item_order: number
          label: string
          step: string
        }
        Insert: {
          created_at?: string
          id?: string
          item_order: number
          label: string
          step: string
        }
        Update: {
          created_at?: string
          id?: string
          item_order?: number
          label?: string
          step?: string
        }
        Relationships: []
      }
      p2p_escalation_recipients: {
        Row: {
          active: boolean
          created_at: string
          direction: string | null
          email: string | null
          id: string
          level: string
          name: string
          phone: string | null
          role: string | null
        }
        Insert: {
          active?: boolean
          created_at?: string
          direction?: string | null
          email?: string | null
          id?: string
          level?: string
          name: string
          phone?: string | null
          role?: string | null
        }
        Update: {
          active?: boolean
          created_at?: string
          direction?: string | null
          email?: string | null
          id?: string
          level?: string
          name?: string
          phone?: string | null
          role?: string | null
        }
        Relationships: []
      }
      p2p_escalations: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          level: string
          message: string | null
          pipeline_id: string | null
          resolved_at: string | null
          status: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          level?: string
          message?: string | null
          pipeline_id?: string | null
          resolved_at?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          level?: string
          message?: string | null
          pipeline_id?: string | null
          resolved_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "p2p_escalations_pipeline_id_fkey"
            columns: ["pipeline_id"]
            isOneToOne: false
            referencedRelation: "p2p_timeline"
            referencedColumns: ["id"]
          },
        ]
      }
      p2p_timeline: {
        Row: {
          acheteur: string | null
          actual_days: Json | null
          actual_end_date: string | null
          amount: number | null
          bc_number: string | null
          bc_signature_date: string | null
          created_at: string
          current_step: string | null
          description: string | null
          eb_affectation_acheteur_date: string | null
          eb_cloture: boolean | null
          eb_emission_date: string | null
          eb_number: string | null
          eb_reception_djmg_date: string | null
          eb_reception_sapm_date: string | null
          expected_end_date: string | null
          id: string
          notes: string | null
          reference: string
          responsible_direction: string | null
          sla_compliance: number | null
          sla_targets: Json | null
          start_date: string | null
          status: string | null
          step_dates: Json | null
          supplier_name: string
          type_achat: string | null
          updated_at: string
        }
        Insert: {
          acheteur?: string | null
          actual_days?: Json | null
          actual_end_date?: string | null
          amount?: number | null
          bc_number?: string | null
          bc_signature_date?: string | null
          created_at?: string
          current_step?: string | null
          description?: string | null
          eb_affectation_acheteur_date?: string | null
          eb_cloture?: boolean | null
          eb_emission_date?: string | null
          eb_number?: string | null
          eb_reception_djmg_date?: string | null
          eb_reception_sapm_date?: string | null
          expected_end_date?: string | null
          id?: string
          notes?: string | null
          reference: string
          responsible_direction?: string | null
          sla_compliance?: number | null
          sla_targets?: Json | null
          start_date?: string | null
          status?: string | null
          step_dates?: Json | null
          supplier_name: string
          type_achat?: string | null
          updated_at?: string
        }
        Update: {
          acheteur?: string | null
          actual_days?: Json | null
          actual_end_date?: string | null
          amount?: number | null
          bc_number?: string | null
          bc_signature_date?: string | null
          created_at?: string
          current_step?: string | null
          description?: string | null
          eb_affectation_acheteur_date?: string | null
          eb_cloture?: boolean | null
          eb_emission_date?: string | null
          eb_number?: string | null
          eb_reception_djmg_date?: string | null
          eb_reception_sapm_date?: string | null
          expected_end_date?: string | null
          id?: string
          notes?: string | null
          reference?: string
          responsible_direction?: string | null
          sla_compliance?: number | null
          sla_targets?: Json | null
          start_date?: string | null
          status?: string | null
          step_dates?: Json | null
          supplier_name?: string
          type_achat?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      pending_decisions: {
        Row: {
          created_at: string
          data_quality: string | null
          deadline: string
          id: string
          impact_budget: string
          impact_delay: string
          impact_objectives: string
          next_review: string
          priority: string | null
          problem: string
          processed_at: string | null
          processing_notes: string | null
          recommendation: string
          residual_risks: string
          responsible_name: string
          responsible_role: string
          situation: string
          status: string | null
          strategic_axis: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          data_quality?: string | null
          deadline: string
          id?: string
          impact_budget: string
          impact_delay: string
          impact_objectives: string
          next_review: string
          priority?: string | null
          problem: string
          processed_at?: string | null
          processing_notes?: string | null
          recommendation: string
          residual_risks: string
          responsible_name: string
          responsible_role: string
          situation: string
          status?: string | null
          strategic_axis: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          data_quality?: string | null
          deadline?: string
          id?: string
          impact_budget?: string
          impact_delay?: string
          impact_objectives?: string
          next_review?: string
          priority?: string | null
          problem?: string
          processed_at?: string | null
          processing_notes?: string | null
          recommendation?: string
          residual_risks?: string
          responsible_name?: string
          responsible_role?: string
          situation?: string
          status?: string | null
          strategic_axis?: string
          updated_at?: string
        }
        Relationships: []
      }
      pestel_entries: {
        Row: {
          category: string
          content: string
          created_at: string | null
          display_order: number | null
          id: string
        }
        Insert: {
          category: string
          content: string
          created_at?: string | null
          display_order?: number | null
          id?: string
        }
        Update: {
          category?: string
          content?: string
          created_at?: string | null
          display_order?: number | null
          id?: string
        }
        Relationships: []
      }
      programmes: {
        Row: {
          budget_allocated: number | null
          budget_consumed: number | null
          code: string
          created_at: string
          description: string | null
          direction: string | null
          display_order: number | null
          id: string
          name: string
          responsible_name: string | null
          status: string | null
          updated_at: string
        }
        Insert: {
          budget_allocated?: number | null
          budget_consumed?: number | null
          code: string
          created_at?: string
          description?: string | null
          direction?: string | null
          display_order?: number | null
          id?: string
          name: string
          responsible_name?: string | null
          status?: string | null
          updated_at?: string
        }
        Update: {
          budget_allocated?: number | null
          budget_consumed?: number | null
          code?: string
          created_at?: string
          description?: string | null
          direction?: string | null
          display_order?: number | null
          id?: string
          name?: string
          responsible_name?: string | null
          status?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      project_milestones: {
        Row: {
          code: string | null
          due_date: string | null
          id: string
          label: string
          notes: string | null
          project_id: string
          status: string
        }
        Insert: {
          code?: string | null
          due_date?: string | null
          id?: string
          label: string
          notes?: string | null
          project_id: string
          status?: string
        }
        Update: {
          code?: string | null
          due_date?: string | null
          id?: string
          label?: string
          notes?: string | null
          project_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_milestones_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          axe_acces_universel: boolean | null
          axe_competence_numerique: boolean | null
          axe_gouvernance_interne: boolean | null
          axe_usage_universel: boolean | null
          budget: number | null
          budget_consumed: number | null
          code: string | null
          created_at: string
          description: string | null
          direction: string | null
          end_date: string | null
          id: string
          manager: string | null
          name: string
          priority: string | null
          programme_id: string | null
          progress: number | null
          risk_level: string | null
          sponsor: string | null
          start_date: string | null
          status: string
          updated_at: string
        }
        Insert: {
          axe_acces_universel?: boolean | null
          axe_competence_numerique?: boolean | null
          axe_gouvernance_interne?: boolean | null
          axe_usage_universel?: boolean | null
          budget?: number | null
          budget_consumed?: number | null
          code?: string | null
          created_at?: string
          description?: string | null
          direction?: string | null
          end_date?: string | null
          id?: string
          manager?: string | null
          name: string
          priority?: string | null
          programme_id?: string | null
          progress?: number | null
          risk_level?: string | null
          sponsor?: string | null
          start_date?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          axe_acces_universel?: boolean | null
          axe_competence_numerique?: boolean | null
          axe_gouvernance_interne?: boolean | null
          axe_usage_universel?: boolean | null
          budget?: number | null
          budget_consumed?: number | null
          code?: string | null
          created_at?: string
          description?: string | null
          direction?: string | null
          end_date?: string | null
          id?: string
          manager?: string | null
          name?: string
          priority?: string | null
          programme_id?: string | null
          progress?: number | null
          risk_level?: string | null
          sponsor?: string | null
          start_date?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "projects_programme_id_fkey"
            columns: ["programme_id"]
            isOneToOne: false
            referencedRelation: "programmes"
            referencedColumns: ["id"]
          },
        ]
      }
      pta_activities: {
        Row: {
          actual_end_date: string | null
          actual_start_date: string | null
          budget_allocated: number | null
          budget_consumed: number | null
          created_at: string
          deliverables: string | null
          description: string | null
          display_order: number | null
          id: string
          name: string
          notes: string | null
          objective_id: string
          planned_end_date: string | null
          planned_start_date: string | null
          progress: number | null
          quarter: number
          reference: string
          responsible_name: string | null
          status: string | null
          updated_at: string
        }
        Insert: {
          actual_end_date?: string | null
          actual_start_date?: string | null
          budget_allocated?: number | null
          budget_consumed?: number | null
          created_at?: string
          deliverables?: string | null
          description?: string | null
          display_order?: number | null
          id?: string
          name: string
          notes?: string | null
          objective_id: string
          planned_end_date?: string | null
          planned_start_date?: string | null
          progress?: number | null
          quarter: number
          reference: string
          responsible_name?: string | null
          status?: string | null
          updated_at?: string
        }
        Update: {
          actual_end_date?: string | null
          actual_start_date?: string | null
          budget_allocated?: number | null
          budget_consumed?: number | null
          created_at?: string
          deliverables?: string | null
          description?: string | null
          display_order?: number | null
          id?: string
          name?: string
          notes?: string | null
          objective_id?: string
          planned_end_date?: string | null
          planned_start_date?: string | null
          progress?: number | null
          quarter?: number
          reference?: string
          responsible_name?: string | null
          status?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pta_activities_objective_id_fkey"
            columns: ["objective_id"]
            isOneToOne: false
            referencedRelation: "pta_objectives"
            referencedColumns: ["id"]
          },
        ]
      }
      pta_objectives: {
        Row: {
          budget_allocated: number | null
          budget_consumed: number | null
          created_at: string
          current_value: number | null
          description: string | null
          display_order: number | null
          id: string
          name: string
          priority: string | null
          reference: string
          responsible_direction: string
          responsible_name: string | null
          strategic_axis: string
          target_value: number | null
          unit: string | null
          updated_at: string
          weight: number | null
          year: number
        }
        Insert: {
          budget_allocated?: number | null
          budget_consumed?: number | null
          created_at?: string
          current_value?: number | null
          description?: string | null
          display_order?: number | null
          id?: string
          name: string
          priority?: string | null
          reference: string
          responsible_direction: string
          responsible_name?: string | null
          strategic_axis: string
          target_value?: number | null
          unit?: string | null
          updated_at?: string
          weight?: number | null
          year?: number
        }
        Update: {
          budget_allocated?: number | null
          budget_consumed?: number | null
          created_at?: string
          current_value?: number | null
          description?: string | null
          display_order?: number | null
          id?: string
          name?: string
          priority?: string | null
          reference?: string
          responsible_direction?: string
          responsible_name?: string | null
          strategic_axis?: string
          target_value?: number | null
          unit?: string | null
          updated_at?: string
          weight?: number | null
          year?: number
        }
        Relationships: []
      }
      report_schedules: {
        Row: {
          created_at: string
          format: string
          frequency: string
          id: string
          is_active: boolean
          last_run_at: string | null
          name: string
          next_run_at: string | null
          recipients: string[]
          screens: string[]
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          format?: string
          frequency?: string
          id?: string
          is_active?: boolean
          last_run_at?: string | null
          name: string
          next_run_at?: string | null
          recipients?: string[]
          screens?: string[]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          format?: string
          frequency?: string
          id?: string
          is_active?: boolean
          last_run_at?: string | null
          name?: string
          next_run_at?: string | null
          recipients?: string[]
          screens?: string[]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      results_framework: {
        Row: {
          baseline: string | null
          created_at: string | null
          current_value: string | null
          id: string
          indicator: string
          level: string
          level_number: number | null
          pillar: string
          status: string | null
          target_2026: string | null
          target_2027: string | null
          target_2028: string | null
          target_2029: string | null
          target_2030: string | null
          title: string
          unit: string | null
          updated_at: string | null
        }
        Insert: {
          baseline?: string | null
          created_at?: string | null
          current_value?: string | null
          id?: string
          indicator: string
          level: string
          level_number?: number | null
          pillar: string
          status?: string | null
          target_2026?: string | null
          target_2027?: string | null
          target_2028?: string | null
          target_2029?: string | null
          target_2030?: string | null
          title: string
          unit?: string | null
          updated_at?: string | null
        }
        Update: {
          baseline?: string | null
          created_at?: string | null
          current_value?: string | null
          id?: string
          indicator?: string
          level?: string
          level_number?: number | null
          pillar?: string
          status?: string | null
          target_2026?: string | null
          target_2027?: string | null
          target_2028?: string | null
          target_2029?: string | null
          target_2030?: string | null
          title?: string
          unit?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      risk_actions: {
        Row: {
          action_type: string | null
          actual_effectiveness: number | null
          budget_allocated: number | null
          budget_spent: number | null
          completed_date: string | null
          created_at: string
          description: string | null
          due_date: string | null
          expected_effectiveness: number | null
          id: string
          notes: string | null
          priority: string | null
          progress: number | null
          reference: string
          responsible_direction: string | null
          responsible_name: string | null
          risk_id: string
          status: string | null
          title: string
          updated_at: string
        }
        Insert: {
          action_type?: string | null
          actual_effectiveness?: number | null
          budget_allocated?: number | null
          budget_spent?: number | null
          completed_date?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          expected_effectiveness?: number | null
          id?: string
          notes?: string | null
          priority?: string | null
          progress?: number | null
          reference: string
          responsible_direction?: string | null
          responsible_name?: string | null
          risk_id: string
          status?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          action_type?: string | null
          actual_effectiveness?: number | null
          budget_allocated?: number | null
          budget_spent?: number | null
          completed_date?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          expected_effectiveness?: number | null
          id?: string
          notes?: string | null
          priority?: string | null
          progress?: number | null
          reference?: string
          responsible_direction?: string | null
          responsible_name?: string | null
          risk_id?: string
          status?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "risk_actions_risk_id_fkey"
            columns: ["risk_id"]
            isOneToOne: false
            referencedRelation: "risks"
            referencedColumns: ["id"]
          },
        ]
      }
      risk_incidents: {
        Row: {
          category: string
          id: string
          opened_at: string | null
          resolution_target_hours: number | null
          resolved_at: string | null
          severity: string | null
          status: string | null
          title: string
          year: number | null
        }
        Insert: {
          category: string
          id?: string
          opened_at?: string | null
          resolution_target_hours?: number | null
          resolved_at?: string | null
          severity?: string | null
          status?: string | null
          title: string
          year?: number | null
        }
        Update: {
          category?: string
          id?: string
          opened_at?: string | null
          resolution_target_hours?: number | null
          resolved_at?: string | null
          severity?: string | null
          status?: string | null
          title?: string
          year?: number | null
        }
        Relationships: []
      }
      risk_indicators: {
        Row: {
          category: string
          code: string
          created_at: string
          current_value: number | null
          direction: string | null
          id: string
          name: string
          previous_value: number | null
          status: string | null
          strategic_axis: string | null
          target_value: number | null
          trend: string | null
          updated_at: string
          year: number | null
        }
        Insert: {
          category: string
          code: string
          created_at?: string
          current_value?: number | null
          direction?: string | null
          id?: string
          name: string
          previous_value?: number | null
          status?: string | null
          strategic_axis?: string | null
          target_value?: number | null
          trend?: string | null
          updated_at?: string
          year?: number | null
        }
        Update: {
          category?: string
          code?: string
          created_at?: string
          current_value?: number | null
          direction?: string | null
          id?: string
          name?: string
          previous_value?: number | null
          status?: string | null
          strategic_axis?: string | null
          target_value?: number | null
          trend?: string | null
          updated_at?: string
          year?: number | null
        }
        Relationships: []
      }
      risks: {
        Row: {
          action_deadline: string | null
          action_plan_kpmg: string | null
          action_responsible: string | null
          category: string
          consequences: string | null
          control_1_effectiveness: number | null
          control_1_label: string | null
          control_2_effectiveness: number | null
          control_2_label: string | null
          control_3_effectiveness: number | null
          control_3_label: string | null
          control_effectiveness: number | null
          created_at: string
          criticality_label: string | null
          description: string | null
          dmr_label: string | null
          dmr_score: number | null
          existing_controls: string | null
          gross_risk_score: number | null
          id: string
          impact_level: number | null
          last_assessment_date: string | null
          macro_processus: string | null
          mitigation_plan: string | null
          name: string
          next_review_date: string | null
          notes: string | null
          owner_name: string | null
          probability_level: number | null
          processus: string | null
          reference: string
          related_project_id: string | null
          residual_criticality_label: string | null
          residual_impact: number | null
          residual_probability: number | null
          residual_risk_score: number | null
          responsible_direction: string
          risk_factors: string | null
          status: string | null
          strategic_axis: string
          sub_category: string | null
          target_date: string | null
          updated_at: string
        }
        Insert: {
          action_deadline?: string | null
          action_plan_kpmg?: string | null
          action_responsible?: string | null
          category: string
          consequences?: string | null
          control_1_effectiveness?: number | null
          control_1_label?: string | null
          control_2_effectiveness?: number | null
          control_2_label?: string | null
          control_3_effectiveness?: number | null
          control_3_label?: string | null
          control_effectiveness?: number | null
          created_at?: string
          criticality_label?: string | null
          description?: string | null
          dmr_label?: string | null
          dmr_score?: number | null
          existing_controls?: string | null
          gross_risk_score?: number | null
          id?: string
          impact_level?: number | null
          last_assessment_date?: string | null
          macro_processus?: string | null
          mitigation_plan?: string | null
          name: string
          next_review_date?: string | null
          notes?: string | null
          owner_name?: string | null
          probability_level?: number | null
          processus?: string | null
          reference: string
          related_project_id?: string | null
          residual_criticality_label?: string | null
          residual_impact?: number | null
          residual_probability?: number | null
          residual_risk_score?: number | null
          responsible_direction: string
          risk_factors?: string | null
          status?: string | null
          strategic_axis: string
          sub_category?: string | null
          target_date?: string | null
          updated_at?: string
        }
        Update: {
          action_deadline?: string | null
          action_plan_kpmg?: string | null
          action_responsible?: string | null
          category?: string
          consequences?: string | null
          control_1_effectiveness?: number | null
          control_1_label?: string | null
          control_2_effectiveness?: number | null
          control_2_label?: string | null
          control_3_effectiveness?: number | null
          control_3_label?: string | null
          control_effectiveness?: number | null
          created_at?: string
          criticality_label?: string | null
          description?: string | null
          dmr_label?: string | null
          dmr_score?: number | null
          existing_controls?: string | null
          gross_risk_score?: number | null
          id?: string
          impact_level?: number | null
          last_assessment_date?: string | null
          macro_processus?: string | null
          mitigation_plan?: string | null
          name?: string
          next_review_date?: string | null
          notes?: string | null
          owner_name?: string | null
          probability_level?: number | null
          processus?: string | null
          reference?: string
          related_project_id?: string | null
          residual_criticality_label?: string | null
          residual_impact?: number | null
          residual_probability?: number | null
          residual_risk_score?: number | null
          responsible_direction?: string
          risk_factors?: string | null
          status?: string | null
          strategic_axis?: string
          sub_category?: string | null
          target_date?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "risks_related_project_id_fkey"
            columns: ["related_project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      screen_layouts: {
        Row: {
          id: string
          item_order: string[]
          screen_id: string
          tab_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          id?: string
          item_order?: string[]
          screen_id: string
          tab_id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          id?: string
          item_order?: string[]
          screen_id?: string
          tab_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      sla_alerts: {
        Row: {
          actual_duration: number | null
          alert_type: string
          created_at: string
          days_overdue: number | null
          entity_id: string | null
          entity_type: string
          id: string
          message: string | null
          sla_target: number | null
          status: string | null
          title: string
          updated_at: string
        }
        Insert: {
          actual_duration?: number | null
          alert_type: string
          created_at?: string
          days_overdue?: number | null
          entity_id?: string | null
          entity_type: string
          id?: string
          message?: string | null
          sla_target?: number | null
          status?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          actual_duration?: number | null
          alert_type?: string
          created_at?: string
          days_overdue?: number | null
          entity_id?: string | null
          entity_type?: string
          id?: string
          message?: string | null
          sla_target?: number | null
          status?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      strategic_axes: {
        Row: {
          code: string
          color: string | null
          created_at: string
          current_value: number | null
          description: string | null
          display_order: number | null
          icon: string | null
          id: string
          name: string
          target_value: number | null
          updated_at: string
          weight: number | null
        }
        Insert: {
          code: string
          color?: string | null
          created_at?: string
          current_value?: number | null
          description?: string | null
          display_order?: number | null
          icon?: string | null
          id?: string
          name: string
          target_value?: number | null
          updated_at?: string
          weight?: number | null
        }
        Update: {
          code?: string
          color?: string | null
          created_at?: string
          current_value?: number | null
          description?: string | null
          display_order?: number | null
          icon?: string | null
          id?: string
          name?: string
          target_value?: number | null
          updated_at?: string
          weight?: number | null
        }
        Relationships: []
      }
      strategic_objectives: {
        Row: {
          axis: number
          created_at: string
          current_value: string | null
          id: string
          kpi_codes: string[] | null
          objective_label: string
          status: string
          target_2030: string | null
          updated_at: string
        }
        Insert: {
          axis: number
          created_at?: string
          current_value?: string | null
          id?: string
          kpi_codes?: string[] | null
          objective_label: string
          status?: string
          target_2030?: string | null
          updated_at?: string
        }
        Update: {
          axis?: number
          created_at?: string
          current_value?: string | null
          id?: string
          kpi_codes?: string[] | null
          objective_label?: string
          status?: string
          target_2030?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      swot_entries: {
        Row: {
          category: string
          content: string
          created_at: string | null
          display_order: number | null
          id: string
        }
        Insert: {
          category: string
          content: string
          created_at?: string | null
          display_order?: number | null
          id?: string
        }
        Update: {
          category?: string
          content?: string
          created_at?: string | null
          display_order?: number | null
          id?: string
        }
        Relationships: []
      }
      sync_schedule_log: {
        Row: {
          completed_at: string | null
          details: Json | null
          duration_ms: number | null
          error_messages: string[] | null
          id: string
          started_at: string
          status: string
          sync_type: string
          synced_count: number | null
          total_count: number | null
          triggered_by: string | null
        }
        Insert: {
          completed_at?: string | null
          details?: Json | null
          duration_ms?: number | null
          error_messages?: string[] | null
          id?: string
          started_at?: string
          status?: string
          sync_type: string
          synced_count?: number | null
          total_count?: number | null
          triggered_by?: string | null
        }
        Update: {
          completed_at?: string | null
          details?: Json | null
          duration_ms?: number | null
          error_messages?: string[] | null
          id?: string
          started_at?: string
          status?: string
          sync_type?: string
          synced_count?: number | null
          total_count?: number | null
          triggered_by?: string | null
        }
        Relationships: []
      }
      user_preferences: {
        Row: {
          accent_color: string
          created_at: string
          date_format: string
          default_screen: string
          id: string
          language: string
          notif_alertes_critiques: boolean
          notif_approbations: boolean
          notif_email: boolean
          notif_mises_a_jour: boolean
          notif_newsletters: boolean
          notif_push: boolean
          notif_sms: boolean
          theme: string
          updated_at: string
          user_id: string
        }
        Insert: {
          accent_color?: string
          created_at?: string
          date_format?: string
          default_screen?: string
          id?: string
          language?: string
          notif_alertes_critiques?: boolean
          notif_approbations?: boolean
          notif_email?: boolean
          notif_mises_a_jour?: boolean
          notif_newsletters?: boolean
          notif_push?: boolean
          notif_sms?: boolean
          theme?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          accent_color?: string
          created_at?: string
          date_format?: string
          default_screen?: string
          id?: string
          language?: string
          notif_alertes_critiques?: boolean
          notif_approbations?: boolean
          notif_email?: boolean
          notif_mises_a_jour?: boolean
          notif_newsletters?: boolean
          notif_push?: boolean
          notif_sms?: boolean
          theme?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      users_profiles: {
        Row: {
          created_at: string
          direction: string | null
          email: string
          full_name: string
          id: string
          role: string
          screens_access: string[]
        }
        Insert: {
          created_at?: string
          direction?: string | null
          email: string
          full_name: string
          id: string
          role: string
          screens_access?: string[]
        }
        Update: {
          created_at?: string
          direction?: string | null
          email?: string
          full_name?: string
          id?: string
          role?: string
          screens_access?: string[]
        }
        Relationships: []
      }
      vendor_transactions: {
        Row: {
          amount: number | null
          created_at: string
          currency_code: string | null
          d365_data_area: string | null
          description: string | null
          due_date: string | null
          id: string
          invoice_ref: string | null
          is_closed: boolean | null
          offset_voucher: string | null
          purchase_order_ref: string | null
          trans_date: string | null
          trans_type: string | null
          updated_at: string
          vendor_account: string
          vendor_name: string | null
          voucher: string
        }
        Insert: {
          amount?: number | null
          created_at?: string
          currency_code?: string | null
          d365_data_area?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          invoice_ref?: string | null
          is_closed?: boolean | null
          offset_voucher?: string | null
          purchase_order_ref?: string | null
          trans_date?: string | null
          trans_type?: string | null
          updated_at?: string
          vendor_account: string
          vendor_name?: string | null
          voucher: string
        }
        Update: {
          amount?: number | null
          created_at?: string
          currency_code?: string | null
          d365_data_area?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          invoice_ref?: string | null
          is_closed?: boolean | null
          offset_voucher?: string | null
          purchase_order_ref?: string | null
          trans_date?: string | null
          trans_type?: string | null
          updated_at?: string
          vendor_account?: string
          vendor_name?: string | null
          voucher?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      check_stale_data: { Args: never; Returns: undefined }
      get_user_role: { Args: { _user_id: string }; Returns: string }
      get_user_screens: { Args: { _user_id: string }; Returns: string[] }
    }
    Enums: {
      [_ in never]: never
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
  public: {
    Enums: {},
  },
} as const
